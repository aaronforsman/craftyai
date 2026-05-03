type Level = 'debug' | 'info' | 'warn' | 'error';

function fmt(level: Level, msg: string, meta?: Record<string, unknown>): string {
  const ts = new Date().toISOString();
  const m = meta ? ` ${JSON.stringify(meta)}` : '';
  return `[${ts}] ${level.toUpperCase()} ${msg}${m}`;
}

export const log = {
  debug: (msg: string, meta?: Record<string, unknown>) => {
    if (process.env.NODE_ENV !== 'production') console.log(fmt('debug', msg, meta));
  },
  info: (msg: string, meta?: Record<string, unknown>) => console.log(fmt('info', msg, meta)),
  warn: (msg: string, meta?: Record<string, unknown>) => console.warn(fmt('warn', msg, meta)),
  error: (msg: string, meta?: Record<string, unknown>) => console.error(fmt('error', msg, meta)),
};
