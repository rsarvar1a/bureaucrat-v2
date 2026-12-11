/** A refusal with a status and a code a client can branch on; thrown anywhere under a route and answered as JSON. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly headers: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** bigints (ids, cursors) go out as strings: JSON has no number that holds them. */
const plain = (_key: string, value: unknown) => (typeof value === 'bigint' ? String(value) : value);

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body, plain), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
  });

export const refusal = (error: ApiError): Response =>
  json({ error: { code: error.code, message: error.message } }, error.status, error.headers);

export type Handler<C> = (request: Request, params: Record<string, string>, context: C) => Promise<Response>;
export type Route<C> = { method: string; pattern: string; handler: Handler<C> };

/** `/games/:game/events` against a path: the named segments, or null when it is another path. */
export const matchPath = (pattern: string, path: string): Record<string, string> | null => {
  const wanted = pattern.split('/').filter(Boolean);
  const given = path.split('/').filter(Boolean);
  if (wanted.length !== given.length) return null;

  const params: Record<string, string> = {};
  for (const [i, part] of wanted.entries()) {
    if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(given[i]!);
    else if (part !== given[i]) return null;
  }
  return params;
};

/**
 * Routes a request to its handler. A handler is a function from a request to
 * a response, so a test calls the router and no socket is opened. Anything
 * thrown that is not an `ApiError` goes to `onError` and is answered as a 500
 * that says nothing of what went wrong.
 */
export const createRouter =
  <C>(routes: Route<C>[], onError: (error: unknown, request: Request) => void) =>
  async (request: Request, context: C): Promise<Response> => {
    const path = new URL(request.url).pathname;
    try {
      let known = false;
      for (const route of routes) {
        const params = matchPath(route.pattern, path);
        if (!params) continue;
        known = true;
        if (route.method === request.method) return await route.handler(request, params, context);
      }
      throw known
        ? new ApiError(405, 'method-not-allowed', 'That path does not take that method.')
        : new ApiError(404, 'not-found', 'No such path.');
    } catch (error) {
      if (error instanceof ApiError) return refusal(error);
      onError(error, request);
      return refusal(new ApiError(500, 'internal', 'Something went wrong.'));
    }
  };
