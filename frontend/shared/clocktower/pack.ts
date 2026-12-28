/**
 * Anything that is JSON, as one line of text that can go anywhere a link can: deflated, then
 * written in the URL-safe base64 alphabet (letters, digits, `-` and `_`) behind a marker. The
 * grimoire copies a game out as this and the bot keeps it; neither needs to know what is inside.
 */
const MARK = 'grim1.';

/** The most a packed text may unpack to. A few kilobytes of deflate can claim to be gigabytes. */
export const MAX_UNPACKED = 8 * 1024 * 1024;

const through = async (
  bytes: Uint8Array,
  stream: { readable: ReadableStream; writable: WritableStream },
  limit: number,
) => {
  const reader = new Blob([bytes.slice().buffer as ArrayBuffer]).stream().pipeThrough(stream).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = (await reader.read()) as { done: boolean; value?: Uint8Array };
    if (done || !value) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new Error('too large');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
};

const toText = (bytes: Uint8Array): string => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const toBytes = (text: string): Uint8Array => {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};

/** Whether text looks like something `pack` made, without unpacking it. */
export const isPacked = (text: string): boolean => /^grim1\.[A-Za-z0-9_-]+$/.test(text.trim());

export const pack = async (value: unknown): Promise<string> => {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return MARK + toText(await through(bytes, new CompressionStream('deflate-raw'), Infinity));
};

/**
 * What was packed, or null if the text is not a pack or is damaged. Plain JSON is read too, so
 * whoever has the file an export made can paste that instead.
 */
export const unpack = async (text: string): Promise<unknown> => {
  const trimmed = text.trim();
  try {
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) return JSON.parse(trimmed) as unknown;
    if (!isPacked(trimmed)) return null;
    const bytes = await through(
      toBytes(trimmed.slice(MARK.length)),
      new DecompressionStream('deflate-raw'),
      MAX_UNPACKED,
    );
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch {
    return null;
  }
};
