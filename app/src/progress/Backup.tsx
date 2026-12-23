import type { TargetedEvent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { PageHead } from '../look/Head.tsx';
import { fetchNewest } from '../offline/updates.ts';
import { ReportProblem } from '../report/ReportProblem.tsx';
import type { History } from '../schedule/history.ts';
import { problemOf } from './database.ts';
import { readFile } from './file.ts';
import { sizeOf, without } from './log.ts';
import { lastCopy } from './reminder.ts';
import type { ProgressStore } from './store.ts';
import { useProgress } from './useProgress.ts';
import { PROBLEMS, REFUSALS, counted, dayInWords, whatIsIn } from './words.ts';
import './progress.css';

/** Hands a text to the browser as a download. */
function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // The browser may still be reading it when click() returns.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}

function ExportPart({ store }: { store: ProgressStore }) {
  const { history, memo, unreadable } = useProgress(store);
  // An import is one too, as the reminder counts it.
  const copy = lastCopy(memo);
  const [said, setSaid] = useState('');
  const run = async () => {
    const file = await store.export().catch(() => 'failed' as const);
    if (file === 'failed') {
      setSaid('The export failed, and there is no file. Your progress is as it was. Try again.');
      return;
    }
    if (!file) {
      const { problem } = store.state;
      setSaid(
        problem ? `Nothing was exported. ${PROBLEMS[problem]}` : 'There is nothing to export yet.',
      );
      return;
    }
    download(file.name, file.text);
    store.exported();
    // The browser does not say whether the file was kept.
    setSaid(`Look for ${file.name} in your downloads. If it is not there, export again.`);
  };
  return (
    <section class="panel">
      <h2>Export</h2>
      <p>
        {sizeOf(history) > 0 && `Here now: ${whatIsIn(history)}. `}
        {unreadable > 0 &&
          `${counted(unreadable, 'more entry', 'more entries')} can’t be read; the file will hold that as it is. `}
        {copy
          ? `Your last copy of your progress is from ${dayInWords(copy.on)}.`
          : 'You have not exported yet.'}
      </p>
      <p>
        <button type="button" class="button main" onClick={() => void run()}>
          Export to a file
        </button>
      </p>
      <p role="status">{said}</p>
      <p class="aside">
        The file holds what you answered and when. It has no name, email or device in it.
      </p>
    </section>
  );
}

/** A file that was read and can be added. */
interface Offer {
  name: string;
  log: History;
  unreadable: number;
}

function ImportPart({ store }: { store: ProgressStore }) {
  const { history, loaded } = useProgress(store);
  const [offer, setOffer] = useState<Offer>();
  const [said, setSaid] = useState('');
  const saidRef = useRef<HTMLParagraphElement>(null);
  // The buttons go away with the offer, so the keyboard moves on to what was said.
  const isDone = useRef(false);
  useEffect(() => {
    if (!isDone.current) return;
    isDone.current = false;
    saidRef.current?.focus();
  }, [said]);

  const finish = (text: string) => {
    isDone.current = true;
    setOffer(undefined);
    setSaid(text);
  };
  const choose = async ({ currentTarget: input }: TargetedEvent<HTMLInputElement>) => {
    const file = input.files?.[0];
    if (!file) return;
    setOffer(undefined);
    setSaid(`Reading ${file.name}…`);
    const content = await readFile(file);
    // So that choosing the same file again counts as a choice.
    input.value = '';
    if ('refused' in content) {
      // So that the reload the learner is told to do brings the newer version.
      if (content.refused === 'newer') void fetchNewest();
      setSaid(`${file.name}: ${REFUSALS[content.refused]} Nothing was changed.`);
      return;
    }
    setSaid('');
    setOffer({ name: file.name, ...content });
  };
  const add = async (log: History) => {
    finish('Adding…');
    try {
      const added = await store.import(log);
      finish(`Done: ${counted(added, 'entry', 'entries')} added.`);
    } catch (error) {
      finish(`Nothing was added. ${PROBLEMS[problemOf(error)]}`);
    }
  };

  const more = offer && without(offer.log, history);
  const alreadyHere = offer && more ? sizeOf(offer.log) - sizeOf(more) : 0;
  return (
    <section class="panel">
      <h2>Import</h2>
      <p>
        Import adds the progress in a file to what is here. Nothing here is changed or removed, and
        what is in both counts once.
      </p>
      {loaded ? (
        <p>
          <label class="file">
            <span>Choose a file exported from Tradeoff</span>
            <input type="file" accept=".json,application/json" onChange={(e) => void choose(e)} />
          </label>
        </p>
      ) : (
        <p>You can import once your saved progress is open.</p>
      )}
      <div role="status">
        {offer && more && (
          <p>
            <strong>{offer.name}</strong>{' '}
            {sizeOf(more) > 0 ? `adds ${whatIsIn(more)}.` : 'has nothing new to add.'}
            {alreadyHere > 0 &&
              ` ${counted(alreadyHere, 'entry', 'entries')} in it ${alreadyHere === 1 ? 'is' : 'are'} here already.`}
            {offer.unreadable > 0 &&
              ` ${counted(offer.unreadable, 'entry', 'entries')} in it can’t be read and will be left out, so keep the file.`}
          </p>
        )}
      </div>
      {offer && more && sizeOf(more) > 0 && (
        <p class="actions">
          <button type="button" class="button main" onClick={() => void add(offer.log)}>
            Add to my progress
          </button>
          <button
            type="button"
            class="button plain"
            onClick={() => {
              finish('Nothing was added.');
            }}
          >
            Cancel
          </button>
        </p>
      )}
      <p role="status" tabIndex={-1} ref={saidRef}>
        {said}
      </p>
    </section>
  );
}

function KeepingPart({ store }: { store: ProgressStore }) {
  const { isKept } = useProgress(store);
  const [wasRefused, setWasRefused] = useState(false);
  const ask = async () => {
    await store.askToKeep();
    setWasRefused(store.state.isKept !== true);
  };
  return (
    <section class="panel">
      <h2>What this browser keeps</h2>
      <p role="status">
        {isKept
          ? 'This browser has agreed not to clear your progress by itself. '
          : 'This browser may clear your progress by itself: when space runs low, or, in Safari, after a week of use without a visit here. '}
        {!isKept &&
          wasRefused &&
          'It has not agreed to keep it for now. Browsers often agree once you have used the site for a while, or have added it to your home screen.'}
      </p>
      {isKept === false && (
        <p>
          <button type="button" class="button" onClick={() => void ask()}>
            Ask it to keep my progress
          </button>
        </p>
      )}
      <p>
        Clearing the browser’s site data deletes your progress, once Tradeoff is closed in every
        tab: an open tab saves what it holds again. A private window forgets it when you close it. A
        file you exported is safe from both.
      </p>
    </section>
  );
}

function InstallPart() {
  return (
    <section class="panel">
      <h2>On your home screen</h2>
      <p>
        You can add Tradeoff to your phone’s home screen or your computer’s apps: look for “Add to
        Home Screen”, “Add to Dock” or “Install” in the browser’s menu or its share menu.
      </p>
      <p>
        An app added from Safari, on an iPhone, an iPad or a Mac, starts with no progress: it keeps
        its own, apart from Safari’s. To go on where you are, export here, then import the file
        there.
      </p>
    </section>
  );
}

/** Export, import, what the browser keeps, and the app on the home screen. */
export function Backup({ store }: { store: ProgressStore }) {
  return (
    <div class="backup">
      <PageHead title="Back up and move" back={{ href: '#/help', name: 'Help' }} />
      <p>
        Your progress is only in this browser, on this device. Export it to have a copy, or to go on
        with it on another device.
      </p>
      <ExportPart store={store} />
      <ImportPart store={store} />
      <KeepingPart store={store} />
      <InstallPart />
      <ReportProblem about={undefined} />
    </div>
  );
}
