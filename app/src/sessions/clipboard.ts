// Copies and shares a prompt. Both work only inside a tap, so they are called straight from one.

/** The old synchronous copy: it is done before a new tab can take the focus away. */
export function copyNow(text: string): boolean {
  const box = document.createElement('textarea');
  box.value = text;
  box.readOnly = true;
  box.tabIndex = -1;
  // In view, or the browser scrolls to it.
  box.style.cssText = 'position: fixed; top: 0; left: 0; width: 1px; height: 1px; opacity: 0';
  const focused = document.activeElement;
  document.body.append(box);
  box.focus({ preventScroll: true });
  box.setSelectionRange(0, text.length);
  let isCopied = false;
  try {
    // Deprecated, and still the only copy that ends within the tap.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    isCopied = document.execCommand('copy');
  } catch {
    // The learner is told below, like any other failure.
  }
  box.remove();
  if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  return isCopied;
}

/** The browser's own way, which takes a moment. */
export async function copyLater(text: string): Promise<boolean> {
  const { clipboard } = navigator as { clipboard?: Clipboard };
  if (!clipboard) return false;
  return clipboard.writeText(text).then(
    () => true,
    () => false,
  );
}

/** A phone or a tablet that has a share sheet. */
export const canShare = (): boolean =>
  'share' in navigator && matchMedia('(pointer: coarse)').matches;

/** Hands the text to the share sheet; false if that failed. Closing the sheet is no failure. */
export const share = (text: string): Promise<boolean> =>
  navigator.share({ text }).then(
    () => true,
    (error: unknown) => error instanceof DOMException && error.name === 'AbortError',
  );
