import { useEffect, useState } from 'preact/hooks';
import type { Progress, ProgressStore } from './store.ts';

/** The progress as it is now; the screen is drawn again when it changes. */
export function useProgress(store: ProgressStore): Progress {
  const [state, setState] = useState(store.state);
  useEffect(() => {
    const update = () => {
      setState(store.state);
    };
    update();
    return store.subscribe(update);
  }, [store]);
  return state;
}
