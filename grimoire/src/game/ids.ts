/** A fresh id. `randomUUID` wants a secure context, which a grimoire opened over a LAN address is not. */
export const newId = (): string =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
