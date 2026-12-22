import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';

/** Whether the browser knows that there is no network. It can't promise that there is one. */
function useIsOffline(): boolean {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const look = () => {
      setIsOffline(!navigator.onLine);
    };
    look();
    addEventListener('online', look);
    addEventListener('offline', look);
    return () => {
      removeEventListener('online', look);
      removeEventListener('offline', look);
    };
  }, []);
  return isOffline;
}

/**
 * A line beside what needs the network, while there is none. Only a hint: the links stay, since the
 * browser may be wrong.
 */
export function WhenOffline({ children }: { children: ComponentChildren }) {
  return <div role="status">{useIsOffline() && <p>You are offline. {children}</p>}</div>;
}
