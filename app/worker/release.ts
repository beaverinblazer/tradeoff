// One built version of the app, as its worker knows it: what it is made of, and how to tell that a
// file is that one.

/** The app's page, by its address: the one file that is not told by a hash. */
export const PAGE = '/';

export interface Release {
  version: string;
  /** Every file of the app but the page, by its address, with the SHA-256 of its bytes. */
  files: Readonly<Record<string, string>>;
}

/** How the page names its version. The build puts it in place of "dev". */
export const versionTag = (version: string) => `<meta name="version" content="${version}">`;

export async function hashOf(bytes: Uint8Array<ArrayBuffer> | ArrayBuffer): Promise<string> {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Whether these bytes are that file of that release. The page is told by the version it names, and
 * not by its hash: Cloudflare may add a line of its own to a page.
 */
export async function isFrom(release: Release, path: string, bytes: ArrayBuffer): Promise<boolean> {
  if (path === PAGE) return new TextDecoder().decode(bytes).includes(versionTag(release.version));
  return (await hashOf(bytes)) === release.files[path];
}
