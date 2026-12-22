// The questions of the two tests with their answers, folded under the result: only once the closing
// unit is done, since it teaches half of what they ask.
import { FeedbackBody } from '../cards/FeedbackView.tsx';
import { Scene } from '../cards/Asked.tsx';
import { domainOf } from '../cards/Card.tsx';
import { type Feedback, RESULT_WORDS, readAgain } from '../cards/feedback.ts';
import { type Given, grade } from '../cards/grade.ts';
import { questionOf } from '../cards/question.ts';
import { reportedCard } from '../cards/reported.ts';
import { Sign } from '../cards/Sign.tsx';
import type { Content } from '../content/content.ts';
import { counted } from '../progress/words.ts';
import { ReportProblem } from '../report/ReportProblem.tsx';
import type { LocalDay } from '../schedule/days.ts';
import { type Deck, topicOf } from '../schedule/deck.ts';
import { answersIn } from '../schedule/figures.ts';
import { mayReadAnswers } from '../schedule/final-test.ts';
import type { Answer, History } from '../schedule/history.ts';
import '../cards/cards.css';
import './growth.css';

type Scenario = Content['scenarios'][number];

interface TestAnswersProps {
  content: Content;
  deck: Deck;
  history: History;
  today: LocalDay;
}

export function TestAnswers({ content, deck, history, today }: TestAnswersProps) {
  if (deck.finalTest.length === 0) return null;
  if (!mayReadAnswers(deck, history, today)) {
    return (
      <p>
        Once every episode is done, the progress screen also has the questions, each with your
        answer, the best one and why.
      </p>
    );
  }
  const asked = deck.finalTest.flatMap(
    (id) => content.scenarios.find((one) => one.id === id) ?? [],
  );
  const answers = answersIn(history, 'final-test');
  const sides = [
    { title: 'Decisions the course taught', isControl: false },
    { title: 'Decisions it had not mentioned', isControl: true },
  ];
  return (
    <details class="test-answers">
      <summary>{counted(asked.length, 'question')} of the final test, with the answers</summary>
      {sides.map(({ title, isControl }) => {
        const own = asked.filter((one) => deck.controls.has(topicOf(one)) === isControl);
        return own.length === 0 ? null : (
          <div key={title}>
            <h3>{title}</h3>
            {own.map((scenario) => (
              <Question
                key={scenario.id}
                scenario={scenario}
                answer={answers.get(scenario.id)}
                content={content}
              />
            ))}
          </div>
        );
      })}
    </details>
  );
}

/** What was chosen, if it was saved and the card still has it. */
function givenIn(scenario: Scenario, answer: Answer | undefined, content: Content) {
  const picks = answer?.picks;
  if (!picks) return undefined;
  const { items } = questionOf(scenario, content);
  const isThere = picks.every((pick) => items.some(({ id }) => id === pick));
  return isThere ? { picks, reason: answer.reason } : undefined;
}

/** What has to be said when the answer can't simply be shown. */
function noteOn(scenario: Scenario, answer: Answer | undefined, given: Given | undefined) {
  if (!answer) return 'You did not answer this question.';
  const was = `Your answer was ${RESULT_WORDS[answer.result].toLowerCase()}.`;
  if (!answer.picks) return `${was} Which one it was is not saved.`;
  if (!given) return `${was} The one you chose is no longer on the card.`;
  return grade(scenario, given) === answer.result
    ? undefined
    : `${was} The card has changed since, so it would count differently today.`;
}

interface QuestionProps {
  scenario: Scenario;
  answer: Answer | undefined;
  content: Content;
}

function Question({ scenario, answer, content }: QuestionProps) {
  const question = questionOf(scenario, content);
  const given = givenIn(scenario, answer, content);
  const feedback: Omit<Feedback, 'result'> = readAgain(scenario, given, content);
  const note = noteOn(scenario, answer, given);
  return (
    <details class="card">
      <summary>
        {answer && <Sign result={answer.result} spoken />} {question.heading} ·{' '}
        {domainOf(scenario, content)}
      </summary>
      <div class="again">
        <p class="about">{question.about}</p>
        <Scene question={question} marks={feedback.marks} />
        {note !== undefined && <p>{note}</p>}
        <FeedbackBody feedback={feedback} />
        <ReportProblem about={reportedCard(scenario, content, false)} />
      </div>
    </details>
  );
}
