import type { Request, Response } from "express";
import { subscribe, type ShopEvent } from "./events";

type Client = {
  id: number;
  res: Response;
  accepts: (event: ShopEvent) => boolean;
};

const clients = new Set<Client>();
let nextClientId = 1;

export function formatEvent(name: string, data: unknown): string {
  return `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
}

export function openStream(req: Request, res: Response, accepts: (event: ShopEvent) => boolean): void {
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();

  const client: Client = { id: nextClientId++, res, accepts };
  clients.add(client);
  console.log(`SSE : abonné ${client.id} connecté (${clients.size} abonné(s))`);

  req.on("close", () => {
    clients.delete(client);
    console.log(`SSE : abonné ${client.id} déconnecté (${clients.size} abonné(s))`);
  });
}

subscribe((event) => {
  const message = formatEvent(event.name, event.data);
  for (const client of clients) {
    if (client.accepts(event)) {
      client.res.write(message);
    }
  }
});
