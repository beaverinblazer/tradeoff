import type { Diagram as DiagramItem } from '@tradeoff/content/schema';
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  BOX_HEAD,
  LABEL,
  type Layout,
  NOTE,
  PHONE,
  type PlacedArrow,
  type PlacedBox,
  layout,
} from './layout.ts';
import { Icon, MarkSign, type Sign, headOf, lineOf } from './signs.tsx';
import {
  ARROW_WORDS,
  type ArrowKind,
  BOX_WORDS,
  type BoxKind,
  MARK_WORDS,
  type Marks,
  wordsOf,
} from './words.ts';
import './diagram.css';

export interface DiagramProps {
  diagram: DiagramItem;
  step: number;
  /** The ids of the parts that can be chosen, and who hears which one was. */
  choices?: readonly string[];
  onChoose?: (part: string) => void;
  /** What the caller says about parts, by their ids. */
  marks?: Marks;
}

/** How many px one of the layout's units is: more when the learner's browser has larger text. */
const unit = () =>
  Math.max(1, (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16);
const rem = (units: number) => `${units / 16}rem`;

/** The width there is to draw in, in the layout's units, as it changes; a phone's until known. */
function useRoom() {
  const frame = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(PHONE);
  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const measure = () => {
      const { paddingLeft, paddingRight } = getComputedStyle(element);
      const sides = (parseFloat(paddingLeft) || 0) + (parseFloat(paddingRight) || 0);
      const width = element.clientWidth - sides;
      if (width > 0) setRoom(width / unit());
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);
  return { frame, room };
}

function Lines({ lines, x, y, height }: { lines: string[]; x: number; y: number; height: number }) {
  return (
    <text>
      {lines.map((line, i) => (
        <tspan key={i} x={x} y={y + i * height}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function BoxDrawing({ box, sign }: { box: PlacedBox; sign: Sign | undefined }) {
  const left = box.x - box.width / 2;
  const top = box.y - box.height / 2;
  // "New" and the sign keep to the corners: an arrow comes in at the middle of a side.
  return (
    <g class={box.isNew ? 'box new' : 'box'} data-part={box.part.id} data-sign={sign}>
      <rect x={left} y={top} width={box.width} height={box.height} rx="8" />
      <Icon kind={box.part.kind} x={box.x - 8} y={top + 10} />
      <Lines lines={box.lines} x={box.x} y={top + BOX_HEAD + LABEL.size} height={LABEL.line} />
      {box.isNew && (
        <g class="badge" transform={`translate(${left - 4} ${top - 8})`}>
          <rect width="30" height="16" rx="8" />
          <text x="15" y="12">
            New
          </text>
        </g>
      )}
      {sign && <MarkSign sign={sign} x={left + box.width - 8} y={top} />}
    </g>
  );
}

interface ArrowProps {
  arrow: PlacedArrow;
  sign: Sign | undefined;
}

function ArrowLine({ arrow: { part, isNew, points }, sign }: ArrowProps) {
  return (
    <g class={isNew ? 'arrow new' : 'arrow'} data-part={part.id} data-sign={sign}>
      <path class={`line ${part.kind}`} d={lineOf(points)} />
      <path class={`head ${part.kind}`} d={headOf(points)} />
    </g>
  );
}

/** An arrow's label or number, and its sign; an outline round the label is the sign for "open". */
function ArrowNote({ arrow, sign }: ArrowProps) {
  const { part, isNew, lines, number, x, y } = arrow;
  const texts = number === undefined ? lines : [`${number}`];
  if (texts.length === 0) return sign ? <MarkSign sign={sign} x={x} y={y} /> : null;
  const height = texts.length * NOTE.line + 6;
  const width = number === undefined ? arrow.width : 24;
  const top = y - height / 2;
  return (
    <g class={isNew ? 'note new' : 'note'} data-part={part.id} data-sign={sign}>
      <rect x={x - width / 2} y={top} width={width} height={height} rx="11" />
      <Lines lines={texts} x={x} y={top + NOTE.size + 2} height={NOTE.line} />
      {sign && sign !== 'open' && <MarkSign sign={sign} x={x + width / 2 + 2} y={top - 3} />}
    </g>
  );
}

/** What the marks on this diagram mean; only those that are on it. */
function Key({ boxes, arrows }: Layout) {
  const boxKinds = (Object.keys(BOX_WORDS) as BoxKind[]).filter((kind) =>
    boxes.some(({ part }) => part.kind === kind),
  );
  const arrowKinds = (Object.keys(ARROW_WORDS) as ArrowKind[]).filter((kind) =>
    arrows.some(({ part }) => part.kind === kind),
  );
  const line = [
    { x: 1, y: 8 },
    { x: 31, y: 8 },
  ];
  return (
    <ul class="key" aria-hidden="true">
      {boxKinds.map((kind) => (
        <li key={kind}>
          <svg viewBox="0 0 16 16" width="16" height="16">
            <Icon kind={kind} x={0} y={0} />
          </svg>
          {BOX_WORDS[kind]}
        </li>
      ))}
      {arrowKinds.map((kind) => (
        <li key={kind} class="arrow">
          <svg viewBox="0 0 32 16" width="32" height="16">
            <path class={`line ${kind}`} d={lineOf(line)} />
            <path class={`head ${kind}`} d={headOf(line)} />
          </svg>
          {ARROW_WORDS[kind]}
        </li>
      ))}
      {[...boxes, ...arrows].some(({ isNew }) => isNew) && (
        <li key="new" class="arrow new">
          <svg viewBox="0 0 32 16" width="32" height="16">
            <path class="line" d={lineOf(line)} />
          </svg>
          new at this step
        </li>
      )}
    </ul>
  );
}

/**
 * A diagram as it is at a step. With `choices` and `onChoose` its parts are buttons; it reports the
 * one chosen, and `marks` says what the caller made of it.
 */
export function Diagram({ diagram, step, choices = [], onChoose, marks = {} }: DiagramProps) {
  const title = useId();
  const { frame, room } = useRoom();
  const drawing = useMemo(() => layout(diagram, step, room), [diagram, step, room]);
  const { width, height, boxes, arrows } = drawing;
  const words = wordsOf(drawing);
  const canChoose = (id: string) => onChoose !== undefined && choices.includes(id);
  const signOf = (id: string): Sign | undefined =>
    marks[id] ?? (canChoose(id) ? 'open' : undefined);
  /** A right or wrong mark in words; a selected part says so itself, as a pressed button. */
  const graded = (id: string) => {
    const mark = marks[id];
    return mark === undefined || mark === 'selected' ? '' : `, ${MARK_WORDS[mark]}`;
  };
  const inWords = ({ part }: PlacedBox | PlacedArrow) => {
    const mark = marks[part.id];
    const text = words.get(part.id) ?? '';
    return <li key={part.id}>{mark ? `${text}, ${MARK_WORDS[mark]}` : text}</li>;
  };
  // Tab goes through the parts as one reads: row by row on the grid, and along each row.
  const targets = [...boxes, ...arrows]
    .filter(({ part }) => canChoose(part.id))
    .sort((a, b) => a.cell.y - b.cell.y || a.cell.x - b.cell.x);
  const numbered = arrows.filter(({ number }) => number !== undefined);

  return (
    <figure class="diagram">
      <figcaption id={title}>{diagram.title}</figcaption>
      <div
        ref={frame}
        class="frame"
        {...(width > room ? { tabIndex: 0, role: 'group', 'aria-labelledby': title } : {})}
      >
        <div class="canvas" style={{ width: rem(width), height: rem(height) }}>
          <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={title}>
            {arrows.map((arrow) => (
              <ArrowLine key={arrow.part.id} arrow={arrow} sign={signOf(arrow.part.id)} />
            ))}
            {arrows.map((arrow) => (
              <ArrowNote key={arrow.part.id} arrow={arrow} sign={signOf(arrow.part.id)} />
            ))}
            {boxes.map((box) => (
              <BoxDrawing key={box.part.id} box={box} sign={signOf(box.part.id)} />
            ))}
          </svg>
          {targets.map(({ part: { id }, ...area }) => (
            <button
              key={id}
              type="button"
              aria-pressed={marks[id] === 'selected'}
              aria-label={`${words.get(id) ?? ''}${graded(id)}`}
              style={{
                left: rem(area.x - area.width / 2),
                top: rem(area.y - area.height / 2),
                width: rem(area.width),
                height: rem(area.height),
              }}
              onClick={() => onChoose?.(id)}
            />
          ))}
        </div>
      </div>
      {numbered.length > 0 && (
        // Every name and the text version have these labels, and the numbers are only in the picture.
        <ol class="notes" aria-hidden="true">
          {numbered.map(({ part }) => (
            <li key={part.id}>{part.label}</li>
          ))}
        </ol>
      )}
      <Key {...drawing} />
      <details>
        <summary>The diagram in words</summary>
        <ul>{boxes.map(inWords)}</ul>
        {arrows.length > 0 && <ul>{arrows.map(inWords)}</ul>}
      </details>
    </figure>
  );
}
