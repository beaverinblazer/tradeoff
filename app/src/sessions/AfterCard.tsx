// What an answered card offers in the chat: defend the choice, or ask why. Both are optional.
import type { Scenario } from '@tradeoff/content/schema';
import { OptionId } from '@tradeoff/content/schema';
import { useState } from 'preact/hooks';
import type { Given } from '../cards/grade.ts';
import type { Library } from '../cards/library.ts';
import type { Confidence } from '../schedule/history.ts';
import type { PlannedCard } from '../schedule/plan.ts';
import { askPrompt } from './ask.ts';
import { canDefend } from './defend.ts';
import { HandOff } from './HandOff.tsx';
import { changeMemo, useChat } from './memo.ts';
import './sessions.css';

interface AfterCardProps {
  scenario: Scenario;
  library: Library;
  /** The card as the day's plan had it. */
  planned: Pick<PlannedCard, 'part'>;
  given: Given;
  confidence: Confidence;
  /** How many Defends the day's plan still has room for, once this answer is in. */
  defends: number;
}

export function AfterCard(props: AfterCardProps) {
  const { scenario, library, planned, given, confidence, defends } = props;
  const [chat, setChat] = useChat();
  const [isAsking, setAsking] = useState(false);
  const option = OptionId.safeParse(given.picks[0]);

  const defend = () => {
    if (!canDefend(scenario) || !option.success) return;
    changeMemo({
      defend: {
        at: new Date().toISOString(),
        topic: scenario.decision,
        scenario: scenario.id,
        part: planned.part,
        confidence,
        option: option.data,
        ...(given.reason === undefined ? {} : { reason: given.reason }),
        ...(given.cost === undefined ? {} : { cost: given.cost }),
      },
    });
    location.hash = '#/defend';
  };

  return (
    <div class="after-card">
      <p class="actions">
        {defends > 0 && canDefend(scenario) && option.success && (
          <button type="button" class="button" onClick={defend}>
            Defend it in the chat
          </button>
        )}
        <button
          type="button"
          class="button"
          aria-expanded={isAsking}
          onClick={() => {
            setAsking((now) => !now);
          }}
        >
          Ask why
        </button>
      </p>
      {isAsking && (
        <>
          <p>
            Take this card to the chat and ask what you want. Nothing comes back here, and nothing
            is scored.
          </p>
          <HandOff
            prompt={askPrompt(scenario, given, library)}
            start="Open the chat"
            chat={chat}
            onChat={setChat}
          />
        </>
      )}
    </div>
  );
}
