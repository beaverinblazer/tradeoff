import { useState } from 'preact/hooks';
import { fetchNewest } from './updates.ts';

/** Loads the app again, in its newest version: a plain reload may still open the one that is here. */
export function ReloadButton({ text, isMain }: { text: string; isMain?: boolean }) {
  const [isComing, setIsComing] = useState(false);
  return (
    <button
      type="button"
      class={isMain ? 'button main' : 'button'}
      aria-disabled={isComing}
      onClick={() => {
        if (isComing) return;
        setIsComing(true);
        void fetchNewest().then(() => {
          setIsComing(false);
          location.reload();
        });
      }}
    >
      {isComing ? 'One moment…' : text}
    </button>
  );
}
