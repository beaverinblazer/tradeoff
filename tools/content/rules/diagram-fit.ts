// Every step of every diagram, laid out as the app lays it out on a phone: none may need to be
// scrolled sideways. The message says what takes the width, for its writer to change.
import { LABEL, type Layout, PHONE, layout } from '../../../app/src/diagram/layout.ts';
import { longestWord } from '../../../app/src/diagram/text.ts';
import { type Diagram, stepsOf } from '../../../content/schema/index.ts';
import { type Problem, type Rule, problem } from '../content.ts';

/** The boxes that set the width of each column as it is drawn, from left to right. */
function widestBoxes({ boxes }: Layout) {
  const word = (box: Layout['boxes'][number]) => longestWord(box.part.label, LABEL.size);
  return [...new Set(boxes.map(({ cell }) => cell.x))]
    .sort((a, b) => a - b)
    .map((x) =>
      boxes.filter(({ cell }) => cell.x === x).reduce((a, b) => (word(b) > word(a) ? b : a)),
    );
}

/** The arrows that pass left or right of every box, and so make the picture wider. */
function outside({ boxes, arrows }: Layout): string[] {
  const left = Math.min(...boxes.map((box) => box.x - box.width / 2));
  const right = Math.max(...boxes.map((box) => box.x + box.width / 2));
  return arrows
    .filter(({ points }) => points.some(({ x }) => x < left || x > right))
    .map(({ part }) => `"${part.id}"`);
}

function tooWide(drawing: Layout): string {
  const { width, turned } = drawing;
  const columns = widestBoxes(drawing);
  const rest = width - columns.reduce((sum, box) => sum + box.width, 0);
  const round = outside(drawing);
  const field = turned ? 'row' : 'column';
  return [
    `is ${Math.ceil(width - PHONE)}px too wide for a 360px phone, so it would scroll sideways.`,
    `Side by side${turned ? ', drawn on its side' : ''}:`,
    `${columns.map((box) => `"${box.part.label}" ${box.width}px`).join(', ')};`,
    `arrows and gaps take ${Math.ceil(rest)}px more.`,
    ...(round.length > 0 ? [`Going round the outside: ${round.join(', ')}.`] : []),
    `Shorten or hyphenate a long word named here, use fewer different "${field}" values,`,
    'or draw fewer arrows',
  ].join(' ');
}

/** What is wrong with each step, steps in a row with the same trouble told once. */
function troubles(diagram: Diagram) {
  const found: { from: number; to: number; reason: string }[] = [];
  for (let step = 1; step <= stepsOf(diagram); step += 1) {
    const drawing = layout(diagram, step, PHONE);
    if (drawing.width <= PHONE) continue;
    const reason = tooWide(drawing);
    const last = found.at(-1);
    if (last?.to === step - 1 && last.reason === reason) last.to = step;
    else found.push({ from: step, to: step, reason });
  }
  return found;
}

export const diagramFit: Rule = ({ items }) =>
  items.diagrams.flatMap(({ file, value }) =>
    troubles(value).map(({ from, to, reason }): Problem =>
      problem(file, from === to ? `step ${from}` : `steps ${from} to ${to}`, reason),
    ),
  );
