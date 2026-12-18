// Small helpers around node:http, so ShelfLife needs no web framework.
import type { IncomingMessage, ServerResponse } from 'node:http';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const text = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Body must be JSON');
  }
}

export function send(res: ServerResponse, status: number, body?: unknown): void {
  // JSON.stringify(undefined) is undefined, so a 204 goes out with no body.
  res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
}
