import type { ComponentChildren } from 'preact';
import { Tile } from '../look/Rows.tsx';
import { ReloadButton } from '../offline/ReloadButton.tsx';
import { sizeOf } from './log.ts';
import { lastCopy } from './reminder.ts';
import type { ProgressStore } from './store.ts';
import { useProgress } from './useProgress.ts';
import { NEWER_AND_UNSAVED, PROBLEMS, counted, dayInWords, whatIsIn } from './words.ts';
import './progress.css';

const BackUpLink = () => (
  <a class="button" href="#/backup">
    Back up
  </a>
);

function Notice({ isBad, children }: { isBad?: boolean; children: ComponentChildren }) {
  return (
    <div class={isBad ? 'notice panel bad' : 'notice panel'}>
      <Tile icon={isBad ? 'warning' : 'save'} />
      <div>{children}</div>
    </div>
  );
}

/** The button goes away with its message, so the keyboard goes on from the start of the screen. */
const leave = () => document.querySelector('main')?.focus();

interface NoticesProps {
  store: ProgressStore;
  /** The screen is the back-up page itself. */
  onBackup: boolean;
}

/** What is wrong with the learner's progress, above every screen; nothing when all is well. */
export function Notices({ store, onBackup }: NoticesProps) {
  const { problem, unsaved, unreadable, memo } = useProgress(store);
  const isNewlyUnreadable = unreadable > (memo.toldUnreadable ?? 0);
  const isLosing = sizeOf(unsaved) > 0;
  // Then the copy comes before the reload.
  const losesOnReload = isLosing && problem === 'newer';
  return (
    <div role="alert">
      {problem && (
        <Notice isBad>
          <p>
            {isLosing && <strong>Not saved yet: {whatIsIn(unsaved)}. </strong>}
            {losesOnReload ? NEWER_AND_UNSAVED : PROBLEMS[problem]}
            {isLosing && !losesOnReload && ' An export holds what is not saved.'}
          </p>
          <p class="actions">
            {losesOnReload && !onBackup && <BackUpLink />}
            {problem === 'newer' ? (
              <ReloadButton text="Reload" />
            ) : (
              <button
                type="button"
                class="button"
                onClick={() => void store.load().then(() => store.state.problem ?? leave())}
              >
                Try again
              </button>
            )}
            {!losesOnReload && !onBackup && <BackUpLink />}
          </p>
        </Notice>
      )}
      {isNewlyUnreadable && (
        <Notice isBad>
          <p>
            {counted(unreadable, 'saved entry', 'saved entries')} can’t be read. Nothing was
            deleted, and an export holds everything as it is. The rest of your progress works.
          </p>
          <p class="actions">
            <button
              type="button"
              class="button"
              onClick={() => {
                store.toldUnreadable();
                leave();
              }}
            >
              OK
            </button>
            {!onBackup && <BackUpLink />}
          </p>
        </Notice>
      )}
    </div>
  );
}

/** That a copy is due, under a screen: it is no hurry, and the screen's own thing comes first. */
export function CopyReminder({ store }: { store: ProgressStore }) {
  const { problem, memo, history } = useProgress(store);
  const copy = lastCopy(memo);
  return (
    <div role="status">
      {!problem && store.isExportDue() && (
        <Notice>
          <p>
            {copy
              ? `Your last copy of your progress is from ${dayInWords(copy.on)}.`
              : `Your progress (${counted(history.answers.length, 'answer')} so far) is only in this browser.`}{' '}
            Export a copy when it suits you.
          </p>
          <p class="actions">
            <BackUpLink />
            <button
              type="button"
              class="button plain"
              onClick={() => {
                store.putOffExport();
                leave();
              }}
            >
              Not now
            </button>
          </p>
        </Notice>
      )}
    </div>
  );
}
