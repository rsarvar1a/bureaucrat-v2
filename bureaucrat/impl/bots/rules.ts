export const NAME_LENGTH = 32;

export type NameRefusal = 'empty' | 'too-long' | 'reserved' | 'markup';

/**
 * A bot's name is what its seat's webhook is called when nothing else names
 * it, so it has to be one Discord takes: it refuses a webhook called anything
 * with "discord" or "clyde" in it. Mentions and code fences would be read as
 * markup wherever the name is written.
 */
export const nameRefusal = (name: string): NameRefusal | null => {
  if (name.trim() === '') return 'empty';
  if (name.length > NAME_LENGTH) return 'too-long';
  if (/discord|clyde/i.test(name)) return 'reserved';
  if (/[@#:`*_~|<>\n]/.test(name)) return 'markup';
  return null;
};
