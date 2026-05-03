import type { Response } from 'express';

export interface SseStream {
  send(event: string, data: unknown): void;
  comment(text: string): void;
  end(): void;
  isClosed(): boolean;
}

export function openSseStream(res: Response): SseStream {
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let closed = false;
  res.on('close', () => {
    closed = true;
  });

  const heartbeat = setInterval(() => {
    if (closed) return;
    try {
      res.write(`: ping\n\n`);
    } catch {
      closed = true;
    }
  }, 15_000);

  return {
    send(event: string, data: unknown) {
      if (closed) return;
      try {
        res.write(`event: ${event}\n`);
        res.write(`data: ${JSON.stringify(data)}\n\n`);
      } catch {
        closed = true;
      }
    },
    comment(text: string) {
      if (closed) return;
      try {
        res.write(`: ${text}\n\n`);
      } catch {
        closed = true;
      }
    },
    end() {
      clearInterval(heartbeat);
      if (closed) return;
      try {
        res.end();
      } catch {
        // ignore
      }
      closed = true;
    },
    isClosed() {
      return closed;
    },
  };
}
