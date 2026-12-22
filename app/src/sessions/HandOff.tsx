// The way into the chat: which app, the prompt copied and the chat opened with it, and what to do
// when that fails. The app itself sends nothing: the learner opens a link and presses Send there.
import type { RefObject, TargetedMouseEvent } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { WhenOffline } from '../offline/WhenOffline.tsx';
import type { ChatApp } from '../schedule/history.ts';
import { CHATS } from './chat.ts';
import { canShare, copyLater, copyNow, share } from './clipboard.ts';
import './sessions.css';

type Outcome = 'copied' | 'copied-late' | 'not-copied' | 'shared' | 'not-shared';

interface HandOffProps {
  prompt: string;
  /** On the main button, such as "Start session". */
  start: string;
  chat: ChatApp | undefined;
  onChat: (chat: ChatApp | undefined) => void;
  /** What seeing the prompt would give away; without it the prompt is shown when asked for. */
  givesAway?: string;
}

/** What opens a chat in a tab of its own, which learns nothing about where it came from. */
const newTab = { target: '_blank', rel: 'noopener noreferrer' };

export function HandOff({ prompt, start, chat, onChat, givesAway }: HandOffProps) {
  const [outcome, setOutcome] = useState<Outcome>();
  const id = useId();
  // The button that was pressed goes away, so the keyboard moves on to what took its place.
  const box = useRef<HTMLDivElement>(null);
  const isPicking = useRef(false);
  useEffect(() => {
    if (!isPicking.current) return;
    isPicking.current = false;
    box.current?.querySelector<HTMLElement>('a, button')?.focus();
  }, [chat]);
  const pick = (next: ChatApp | undefined) => {
    isPicking.current = true;
    setOutcome(undefined);
    onChat(next);
  };
  if (chat === undefined) {
    return (
      <div class="hand-off" role="group" aria-labelledby={id} ref={box}>
        <p id={id}>
          <strong>Which chat app do you use?</strong> Tradeoff has no AI of its own: this runs in
          your own account there, and a free one will do, within its daily limits.
        </p>
        <p class="actions">
          {(Object.keys(CHATS) as ChatApp[]).map((one) => (
            <button
              key={one}
              type="button"
              class="button"
              onClick={() => {
                pick(one);
              }}
            >
              {CHATS[one].name}
            </button>
          ))}
        </p>
      </div>
    );
  }

  const { name, home, link, appLink } = CHATS[chat];
  // The prompt is on the clipboard before the chat opens. If that can't be done inside the tap, the
  // chat waits, or it would take the focus that copying needs.
  const copyFirst = (event: TargetedMouseEvent<HTMLAnchorElement>) => {
    if (copyNow(prompt)) {
      setOutcome('copied');
      return;
    }
    event.preventDefault();
    void copyLater(prompt).then((isCopied) => {
      setOutcome(isCopied ? 'copied-late' : 'not-copied');
    });
  };
  const openLink = (
    <a class="button main" href={link(prompt)} {...newTab}>
      Open {name}
    </a>
  );
  const byHand = `If its box is empty, paste the prompt there. If no chat opened, go to ${home} yourself and paste.`;
  return (
    <div class="hand-off" ref={box}>
      <WhenOffline>
        {name} needs a connection. This page stays as it is: start when you are back online.
      </WhenOffline>
      <p class="actions">
        <a class="button main" href={link(prompt)} {...newTab} onClick={copyFirst}>
          {start}
        </a>
        {appLink && (
          <a class="button" href={appLink(prompt)} onClick={copyFirst}>
            In the {name} app
          </a>
        )}
        {canShare() && (
          <button
            type="button"
            class="button"
            onClick={() =>
              void share(prompt).then((isShared) => {
                setOutcome(isShared ? 'shared' : 'not-shared');
              })
            }
          >
            Share the prompt
          </button>
        )}
      </p>
      <div role="status" class="outcome">
        {outcome === 'copied' && (
          <p>
            The prompt is copied, and {name} opens with it in its box. Press Send there. {byHand}
          </p>
        )}
        {outcome === 'copied-late' && (
          <>
            <p>
              The prompt is copied. Open {name} now, and press Send there. {byHand}
            </p>
            <p>{openLink}</p>
          </>
        )}
        {outcome === 'not-copied' && (
          <>
            <p>
              This browser did not let Tradeoff copy the prompt. {name} should still open with it in
              its box. If the box is empty, come back, choose “See the prompt” and copy it by hand.
            </p>
            <p>{openLink}</p>
          </>
        )}
        {outcome === 'shared' && <p>Choose {name} in the share sheet, and press Send there.</p>}
        {outcome === 'not-shared' && (
          <p>This browser could not share the prompt. Use “{start}” instead.</p>
        )}
      </div>
      <p class="aside">
        It opens in {name}, in your own account and under its terms. Tradeoff itself sends nothing.
      </p>
      <p class="actions">
        <button
          type="button"
          class="quiet"
          onClick={() => {
            pick(undefined);
          }}
        >
          Use another chat app
        </button>
        <SeePrompt prompt={prompt} givesAway={givesAway} />
      </p>
    </div>
  );
}

function SeePrompt({ prompt, givesAway }: { prompt: string; givesAway: string | undefined }) {
  const [step, setStep] = useState<'closed' | 'warned' | 'open'>('closed');
  const next = useRef<HTMLElement>(null);
  useEffect(() => {
    next.current?.focus();
  }, [step]);
  if (step === 'closed') {
    return (
      <button
        type="button"
        class="quiet"
        onClick={() => {
          setStep(givesAway === undefined ? 'open' : 'warned');
        }}
      >
        See the prompt
      </button>
    );
  }
  if (step === 'warned') {
    return (
      <span class="warned" role="alert">
        <span>{givesAway}</span>
        <button
          type="button"
          class="button"
          ref={next as RefObject<HTMLButtonElement>}
          onClick={() => {
            setStep('open');
          }}
        >
          Show it anyway
        </button>
      </span>
    );
  }
  return (
    <label class="prompt">
      <span>The prompt: select all of it to copy it by hand</span>
      <textarea
        readOnly
        ref={next as RefObject<HTMLTextAreaElement>}
        rows={10}
        value={prompt}
        onFocus={(event) => {
          event.currentTarget.select();
        }}
      />
    </label>
  );
}
