import type { Client } from 'discord.js';
import { createRouter } from '../../engine/api/http';
import { logger } from '../../utilities/logger';
import { fault } from '../discord/errors/record';
import { MAX_WAIT, portOf } from './params';
import { routes, type ApiContext } from './routes';

/**
 * Serves the bot interface (ADR-008) when `API_PORT` is set. In the bot's own
 * process because every route needs the live client. It is reached over the
 * private network only; nothing here publishes the port.
 */
export const startApi = (client: Client): void => {
  const port = portOf(process.env);
  if (port === null) return;

  const router = createRouter<ApiContext>(routes, (error, request) =>
    fault('api.request', 'failed', error, { area: 'api', detail: { path: new URL(request.url).pathname } }),
  );
  Bun.serve({
    port,
    // A held feed request is silent for its whole wait, and Bun would otherwise drop it after ten seconds.
    idleTimeout: MAX_WAIT * 2,
    fetch: (request) => router(request, { client }),
  });
  logger.info({ message: `Bot interface listening on port ${port}.` });
};
