// What the tab is called when an address names something that isn't there.
import { createContext } from 'preact';
import { useContext, useLayoutEffect } from 'preact/hooks';

/** Tells the shell what the screen says instead; undefined once it is gone. */
export const Missing = createContext<(says: string | undefined) => void>(() => undefined);

/**
 * For a screen that says so. Only the screen knows: something kept back until the end of the course
 * must look the same as something that doesn't exist.
 */
export function useMissing(says: string): void {
  const tell = useContext(Missing);
  useLayoutEffect(() => {
    tell(says);
    return () => {
      tell(undefined);
    };
  }, [tell, says]);
}
