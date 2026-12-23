import { PageHead, RunBar } from '../look/Head.tsx';
import type { ProgressStore } from '../progress/store.ts';
import { useProgress } from '../progress/useProgress.ts';

/** In place of a day that can't be planned yet; what is wrong stands in the message over it. */
export function NotReady({
  store,
  isRunning = false,
}: {
  store: ProgressStore;
  isRunning?: boolean;
}) {
  const { problem } = useProgress(store);
  return (
    <>
      {isRunning && <RunBar />}
      <PageHead title="Today" />
      <p class="empty">
        {problem ? 'Your day appears here once your progress can be read.' : 'One moment…'}
      </p>
    </>
  );
}
