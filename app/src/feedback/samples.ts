// Made-up files for tests: the smallest that count as what they are.

const bytes = (text: string) => new Uint8Array(Array.from(text, (letter) => letter.charCodeAt(0)));

/** A photo with a comment in it, which must not go out. */
export const PHOTO = '\xff\xd8\xff\xfe\0\x09Tallinn\xff\xda\0\x02picture\xff\xd9';
export const PHOTO_CLEANED = '\xff\xd8\xff\xda\0\x02picture\xff\xd9';
export const PDF = '%PDF-1.7 by somebody';

/** `type` is what the browser says of it, by its name. */
export const fileOf = (name: string, content: string, type = '') =>
  new File([bytes(content)], name, { type });
