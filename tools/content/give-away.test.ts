// The give-away rule: each part of it on made-up lines, then what it catches and misses on whole
// scenarios, those of Phase 0 and the ones in give-away-fixtures/.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { OptionId } from '../../content/schema/index.ts';
import { contentProblems } from './check.ts';
import {
  type Changes,
  type FixturePath,
  TODAY,
  filesWith,
  itemWith,
  problemsAfter,
  refused,
} from './fixture.ts';
import { sentences, stem } from './words.ts';

const FORK = 'scenarios/fixture-fork.json';
const PRICE = 'scenarios/fixture-price.json';
const COMPARE = 'scenarios/fixture-compare.json';
const NOTE = 'scenarios/fixture-note.json';
const DECISION = 'decisions/13-fixture.json';

// A decision with real words in it. The answer of the fixture's fork is A.
const OPTIONS = [
  ['Cache with expiry', 'Readers accept an old copy', ['Redis', 'TTL', 'cache-aside']],
  ['Read replicas', 'Every question is different', ['replica', 'Redis', 'TTL view', 'cache view']],
  ['Tune the database', 'One slow plan scans whole tables', ['index', 'Redis replacement']],
] as const;

const decision = itemWith(
  DECISION,
  Object.fromEntries<unknown>(
    OPTIONS.flatMap(([name, winsWhen, givenAwayBy], i) => [
      [`options[${i}].name`, name],
      [`options[${i}].winsWhen`, winsWhen],
      [`options[${i}].givenAwayBy`, givenAwayBy],
    ]),
  ),
);

/** What the check says about a fork with this text, whose answer is A unless changed. */
const about = (text: string, changes: Changes = {}) =>
  contentProblems(
    filesWith({
      [DECISION]: decision,
      [FORK]: itemWith(FORK, {
        text,
        'key.decidedBy': [text],
        'key.accepted': [],
        ...changes,
      }),
    }),
    TODAY,
  );

const reasons = (text: string, changes: Changes = {}) =>
  about(text, changes).map(({ reason }) => reason);

function passes(name: string, text: string, changes: Changes = {}) {
  test(name, () => {
    assert.deepEqual(about(text, changes), []);
  });
}

function refuses(name: string, text: string, reason: string, changes: Changes = {}) {
  test(name, () => {
    assert.deepEqual(about(text, changes), [{ file: FORK, at: 'text', reason }]);
  });
}

// Words

test('a word is the same word whatever its ending', () => {
  for (const [a, b] of [
    ['caches', 'Cache'],
    ['cached', 'caching'],
    ['replicas', 'replica'],
    ['retries', 'retry'],
    ['stopped', 'stops'],
    ['queueing', 'queue'],
  ] as const) {
    assert.equal(stem(a), stem(b), `${a}, ${b}`);
  }
});
test('a short word keeps its ending', () => {
  assert.notEqual(stem('ring'), stem('red'));
  assert.equal(stem('SQS'), 'sqs');
});
test('words are read sentence by sentence, without articles and the ’s of an owner', () => {
  assert.deepEqual(
    sentences('The team’s 2.5 GB. A write-through?').map((one) => one.map((word) => word.stem)),
    [
      ['team', '2', '5', 'gb'],
      ['writ', 'through'],
    ],
  );
});

// Naming the answer

refuses(
  'a scenario does not name its answer',
  'A cache with expiry it is.',
  'names its answer: "cache with expiry"',
);
refuses(
  'a scenario does not use a word that belongs to its answer',
  'Sessions sit in Redis.',
  'names its answer: "Redis"',
);
refuses(
  'a name is found whatever its case, hyphens and endings',
  'They like Cache Asides.',
  'names its answer: "Cache Asides"',
);
passes(
  'a name does not run over the end of a sentence',
  'It has a cache. Aside from that, it is slow.',
);
passes('a scenario may name another option', 'It has a replica and an index.');
passes('a name inside a longer name of another option is not the answer’s', 'It has a TTL view.');
passes('nor is it after a telling phrase', 'The team already runs a cache view.');
refuses(
  'a name beside a longer name of another option is still the answer’s',
  'It has a TTL view and a TTL.',
  'names its answer: "TTL"',
);
test('a word that belongs to every option gives nothing away', () => {
  const shared = structuredClone(decision) as { options: { givenAwayBy: string[] }[] };
  for (const option of shared.options) option.givenAwayBy = ['Redis'];
  const files = filesWith({
    [DECISION]: shared,
    [FORK]: itemWith(FORK, { text: 'It has Redis, ten orders a day and two people.' }),
  });
  assert.deepEqual(contentProblems(files, TODAY), []);
});
test('words that give the answer away in two ways are reported once', () => {
  assert.deepEqual(reasons('The team already uses a TTL.'), ['names its answer: "TTL"']);
});
test('a messy case does not name its answer', () => {
  const [found, ...rest] = contentProblems(
    filesWith({
      [DECISION]: decision,
      'scenarios/fixture-messy.json': itemWith('scenarios/fixture-messy.json', {
        text: 'Redis, ten orders a day, two people and one server.',
      }),
    }),
    TODAY,
  );
  assert.deepEqual(rest, []);
  assert.equal(found?.reason, 'names its answer: "Redis"');
});

// Telling phrases

refuses(
  'after "already runs" one word of the answer is enough',
  'The team already runs a small cache.',
  'points at its answer after "already runs": "cache"',
);
passes('without such a phrase one word is not enough', 'The small cache is full.');
passes(
  'the phrase reaches to the end of its clause',
  'The team already runs a shop, and a cache is full.',
);
passes(
  'after such a phrase another option may be pointed at',
  'The team already runs a tuned database.',
);
const VERBS =
  'run runs running operate operates operating use uses using own owns maintain maintains host hosts know knows store stores keep keeps generate generates build builds send sends';
const TELLING = [
  ...[...VERBS.split(' '), 'pay for', 'pays for', 'rely on', 'relies on', 'has', 'have', 'had'].map(
    (verb) => `already ${verb}`,
  ),
  ...['run', 'used', 'operated', 'built', 'maintained'].flatMap((done) => [
    `has ${done}`,
    `have ${done}`,
  ]),
  ...['experience', 'experienced', 'expertise', 'skilled', 'familiar', 'comfortable', 'fluent'].map(
    (skill) => `${skill} with`,
  ),
  'skilled in',
  'skilled at',
  'experience with running',
];
for (const phrase of TELLING) {
  refuses(
    `a telling phrase before one word of the answer is refused: ${phrase}`,
    `People here ${phrase} caches.`,
    `points at its answer after "${phrase}": "caches"`,
  );
}
refuses(
  'a product the team already runs must belong to an option',
  'The team already runs a small Varnish Plus setup.',
  'uses a name that no option lists, after "already runs": "Varnish Plus"',
);
passes('a product of another option may be there already', 'The team has used Replica Kit.');
test('after such a phrase a word of every option gives nothing away', () => {
  const clouds = structuredClone(decision) as { options: { givenAwayBy: string[] }[] };
  for (const [i, option] of clouds.options.entries()) option.givenAwayBy = [`cloud ${i}`];
  const text = 'The team already runs a cloud, with ten orders a day and two people.';
  const files = filesWith({ [DECISION]: clouds, [FORK]: itemWith(FORK, { text }) });
  assert.deepEqual(contentProblems(files, TODAY), []);
});
test('a choice card may name what is there, and what somebody proposes', () => {
  const text = 'FIXTURE: they already run Varnish, and a colleague says they should keep it.';
  assert.deepEqual(problemsAfter(PRICE, { text }), []);
});
for (const small of ['in', 'on', 'at', 'to', 'for', 'from', 'by', 'with', 'and']) {
  passes(`a name after "${small}" is no product`, `The firm already sends ${small} Germany.`);
}

const ASKING =
  'suggests suggested suggest proposes proposed propose recommends recommended recommend wonders wondered wonder|notes that|noted that|points out|pointed out|point out|asks whether|asked whether|ask whether|asks if|asks why';
const MAY = [
  ...['can', 'could', 'should', 'might', 'cannot just', 'cannot simply', 'can’t just', 'not just'],
  ...['not simply', 'to just'],
];
const SAYING = ['say', 'says', 'said', 'think', 'thinks', 'thought'];
const OUGHT = ['could', 'should', 'might', 'need to', 'needs to', 'to just'];
const PROPOSALS = [
  ...ASKING.split('|')
    .flatMap((part) => (/ (?:that|out|whether|if|why)$/.test(part) ? [part] : part.split(' ')))
    .map((asks) => `${asks} we could keep old copies`),
  ...MAY.map((may) => `asks why they ${may} keep old copies`),
  ...SAYING.map((says) => `${says} we should keep old copies`),
  ...OUGHT.map((ought) => `says they ${ought} keep old copies`),
  'should just keep old copies',
  'should simply keep old copies',
];
for (const words of PROPOSALS) {
  refuses(
    `nobody in a scenario proposes its answer: ${words}`,
    `A colleague ${words}. Then lunch.`,
    `lets somebody propose what to do: "${words}"`,
  );
}
for (const words of [
  ...['Why not keep old copies', 'Better to keep old copies'],
  ...['Can’t', "Couldn't", 'Shouldn’t'].map((not) => `${not} we keep copies`),
  ...['answer', 'option', 'choice', 'solution', 'design', 'way'].map(
    (one) => `Best ${one} is a copy`,
  ),
]) {
  refuses(
    `a scenario does not say what is best: ${words}`,
    `${words}.`,
    `lets somebody propose what to do: "${words}"`,
  );
}
passes('somebody may propose another option', 'A colleague says they should add an index.');
passes('a contract may say what can happen', 'The contract says prices can change.');

// Shared wording

refuses(
  'a sentence does not share four words with its answer alone',
  'The readers would accept copies that are old, from an expired page.',
  'shares "readers", "accept", "copies", "old", "expired" with its answer and no other: "readers would accept copies that are old, from an expired"',
);
refuses(
  'a shared word is named and counted once',
  'Readers accept old copies, say readers.',
  'shares "Readers", "accept", "old", "copies" with its answer and no other: "Readers accept old copies, say readers"',
);
passes('a fork may share three words with its answer', 'The readers would accept copies.');
passes('the words must be in one sentence', 'The readers would accept it. Copies are old.');
passes(
  'a sentence may share as many words with another option',
  'Readers accept old copies, and one slow plan scans whole tables.',
);

const choices = [
  { id: 'first', text: 'Shoppers see stale prices' },
  { id: 'second', text: 'Shoppers wait longer' },
];
refused(
  'a price card’s text does not repeat its answer',
  PRICE,
  { choices, text: 'FIXTURE: prices were stale for shoppers.' },
  'text',
  'shares "prices", "stale" with its answer and no other: "prices were stale"',
);
refused(
  'a note card’s text does not repeat its answer',
  NOTE,
  {
    choices,
    'key.answer': 'second',
    'key.runs': ['second', 'second', 'second'],
    text: 'FIXTURE: a longer wait.',
  },
  'text',
  'shares "longer", "wait" with its answer and no other: "longer wait"',
);
refused(
  'neither case of a comparison repeats its answer',
  COMPARE,
  { choices, 'cases[1].text': 'FIXTURE: prices were stale.' },
  'cases[1].text',
  'shares "prices", "stale" with its answer and no other: "prices were stale"',
);
test('a choice card may use one word of its answer, or words every choice has', () => {
  assert.deepEqual(problemsAfter(PRICE, { choices, text: 'FIXTURE: shoppers saw prices.' }), []);
});
test('numbers a text shares with its answer tell nothing', () => {
  const numbered = [
    { id: 'first', text: 'It grows from 300 to 900' },
    { id: 'second', text: 'It stays the same' },
  ];
  const text = 'FIXTURE: there are 300 shops and 900 carts.';
  assert.deepEqual(problemsAfter(PRICE, { choices: numbered, text }), []);
});
test('a shift card names its option, and is not checked', () => {
  const path: FixturePath = 'scenarios/fixture-shift.json';
  assert.deepEqual(problemsAfter(path, { text: 'FIXTURE: they chose MadeupB.' }), []);
});

// Words a scenario needs

const why = 'The case is about the bill of this product';
passes('a scenario may name its answer with a written reason', 'Sessions sit in Redis.', {
  namesAnswer: [{ words: 'Redis', why }],
});
refuses(
  'a written reason covers its own words only',
  'Redis has a TTL.',
  'names its answer: "TTL"',
  { namesAnswer: [{ words: 'Redis', why }] },
);
passes(
  'a reason for a name covers the same word after a telling phrase',
  'They already run Redis.',
  {
    namesAnswer: [{ words: 'Redis', why }],
  },
);
test('a reason for a name does not cover a longer give-away around it', () => {
  assert.deepEqual(
    reasons('A colleague says they should buy Redis.', { namesAnswer: [{ words: 'Redis', why }] }),
    ['lets somebody propose what to do: "says they should buy Redis"'],
  );
});
test('a written reason quotes the words exactly as the check does', () => {
  assert.deepEqual(reasons('They use Redis.', { namesAnswer: [{ words: 'use Redis', why }] }), [
    'names its answer: "Redis"',
    '"use Redis" excuses nothing: quote exactly what the check quotes, or take it out',
  ]);
});
test('a written reason that covers nothing is refused', () => {
  assert.deepEqual(about('Sessions sit in files.', { namesAnswer: [{ words: 'files', why }] }), [
    {
      file: FORK,
      at: 'namesAnswer[0].words',
      reason: '"files" excuses nothing: quote exactly what the check quotes, or take it out',
    },
  ]);
});
refused(
  'words that need a reason have one',
  FORK,
  { namesAnswer: [{ words: 'ten', why: '' }] },
  'namesAnswer[0].why',
  'is empty',
);
test('an option says which words give it away, even if there are none', () => {
  const [found] = problemsAfter(DECISION, { 'options[0].givenAwayBy': undefined });
  assert.equal(found?.at, 'options[0].givenAwayBy');
  assert.deepEqual(problemsAfter(DECISION, { 'options[0].givenAwayBy': [] }), []);
});

// Whole scenarios, through the whole check

/** Cards as their writers left them; the content schemas read them once they are files. */
interface Batch {
  decisions: {
    number: number;
    options: { id: OptionId; name: string; winsWhen: string; givenAwayBy: readonly string[] }[];
  }[];
  scenarios: { id: string; decision: number; text: string; answer: OptionId; spoiled: boolean }[];
  choiceCards: {
    id: string;
    decision: number;
    card: 'price' | 'compare';
    option?: OptionId;
    texts: string[];
    choices: { id: string; text: string }[];
    answer: string;
    spoiled: boolean;
  }[];
}

/** A batch as the content files it would be. */
function filesOf({ decisions, scenarios, choiceCards }: Batch) {
  const files: Record<string, unknown> = {};
  for (const { number, options } of decisions) {
    files[`decisions/${String(number).padStart(2, '0')}-batch.json`] = itemWith(
      'decisions/14-fixture.json',
      {
        number,
        options: options.map((option) => ({ ...option, costs: 'Something' })),
        'dimensions[0].values': Object.fromEntries(options.map(({ id }) => [id, 'some'])),
      },
    );
  }
  for (const { id, decision: number, text, answer } of scenarios) {
    files[`scenarios/${id}.json`] = itemWith(FORK, {
      id,
      decision: number,
      text,
      'key.answer': answer,
      'key.accepted': [],
      'key.decidedBy': [text],
      'key.runs': [answer, answer, answer],
    });
  }
  for (const { id, decision: number, card, option, texts, choices: list, answer } of choiceCards) {
    const [first, second] = texts;
    files[`scenarios/${id}.json`] = itemWith(card === 'price' ? PRICE : COMPARE, {
      id,
      decision: number,
      choices: list,
      'key.answer': answer,
      'key.accepted': [],
      'key.runs': [answer, answer, answer],
      ...(card === 'price'
        ? { option, text: first }
        : { 'cases[0].text': first, 'cases[1].text': second }),
    });
  }
  return filesWith(files);
}

/** What the check gets wrong in a batch: spoiled cards it passes, clean ones it refuses. */
function mistakes(batch: Batch) {
  const flagged = new Set(contentProblems(filesOf(batch), TODAY).map(({ file }) => file));
  const cards = [...batch.scenarios, ...batch.choiceCards];
  const wrong = cards.filter((card) => card.spoiled !== flagged.has(`scenarios/${card.id}.json`));
  return {
    missed: wrong.filter((card) => card.spoiled).map(({ id }) => id),
    falseAlarms: wrong.filter((card) => !card.spoiled).map(({ id }) => id),
  };
}

const proof = (name: string) =>
  readFileSync(new URL(`../../docs/proofs/${name}`, import.meta.url), 'utf8');

/** The two decisions of Phase 0, with the course's names; their words are those of its options. */
const PHASE_0 = [
  {
    number: 61,
    options: [
      ['A', 'Direct call', ['synchronous call', 'HTTP', 'gRPC']],
      ['B', 'Queue or pub/sub', ['message queue', 'pub/sub', 'RabbitMQ', 'SQS', 'SNS']],
      ['C', 'Event log', ['Kafka', 'Kinesis']],
      ['D', 'Outbox table', ['outbox', 'table polled as a queue']],
    ],
  },
  {
    number: 62,
    options: [
      ['A', 'Cache with expiry', ['cache-aside', 'TTL', 'Redis']],
      ['B', 'Write-through cache', ['write-through']],
      ['C', 'Read replicas', ['replica']],
      ['D', 'Precomputed view', ['materialized view']],
      ['E', 'Tune the database', ['index']],
    ],
  },
] as const;

test('it catches the 3 give-aways of Phase 0 and passes the 13 clean scenarios', () => {
  const answers = new Map(
    [...proof('author_key.md').matchAll(/^### (D\d-S\d) .*\n- Best: \*\*([A-E])\*\*/gm)].map(
      ([, id = '', answer]) => [id, answer as OptionId],
    ),
  );
  const spoiled = ['D1-S8', 'D2-S1', 'D2-S8'];
  const batch: Batch = {
    decisions: PHASE_0.map(({ number, options }) => ({
      number,
      options: options.map(([id, name, givenAwayBy]) => ({
        id,
        name,
        winsWhen: 'Not written in Phase 0',
        givenAwayBy,
      })),
    })),
    scenarios: [...proof('scenarios.md').matchAll(/^### (D(\d)-S\d)\n(.+)$/gm)].map(
      ([, id = '', number, text = '']) => ({
        id: id.toLowerCase(),
        decision: 60 + Number(number),
        text,
        answer: answers.get(id) ?? 'A',
        spoiled: spoiled.includes(id),
      }),
    ),
    choiceCards: [],
  };
  assert.equal(batch.scenarios.length, 16);
  assert.deepEqual(mistakes(batch), { missed: [], falseAlarms: [] });
});

const batch = (name: string) =>
  JSON.parse(
    readFileSync(new URL(`./give-away-fixtures/${name}.json`, import.meta.url), 'utf8'),
  ) as Batch;

/**
 * What the check gets wrong, card by card, so that a change to the rule shows what it gains and loses.
 * The rule was shaped on sets A and B. Set C came after it was finished: only C says how well it does
 * on scenarios it has not met.
 */
const KNOWN = {
  'set-a': {
    missed: [
      'd1-spoiled-3',
      'd23-spoiled-2',
      'd36-spoiled-3',
      'd75-spoiled-3',
      'd50-spoiled-2',
      'd1-price-spoiled',
      'd23-price-spoiled',
      'd36-price-spoiled',
      'd75-price-spoiled',
      'd50-price-spoiled',
      'd36-compare-spoiled',
      'd7-compare-spoiled',
    ],
    falseAlarms: [],
  },
  'set-b': {
    missed: [
      'd20-spoiled-2',
      'd43-spoiled-3',
      'd24-spoiled-3',
      'd28-spoiled-1',
      'd28-spoiled-3',
      'd31-spoiled-2',
      'd31-spoiled-3',
      'd20-price-spoiled',
      'd43-price-spoiled',
      'd28-price-spoiled',
    ],
    falseAlarms: ['d43-price-clean', 'd70-price-clean'],
  },
  'set-c': {
    missed: [
      'd11-spoiled-1',
      'd11-spoiled-3',
      'd22-spoiled-2',
      'd22-spoiled-3',
      'd35-spoiled-1',
      'd35-spoiled-2',
      'd35-spoiled-3',
      'd48-spoiled-1',
      'd48-spoiled-2',
      'd48-spoiled-3',
      'd53-spoiled-1',
      'd53-spoiled-2',
      'd72-spoiled-1',
      'd72-spoiled-2',
      'd72-spoiled-3',
      'd11-price-spoiled',
      'd22-price-spoiled',
      'd35-price-spoiled',
      'd48-price-spoiled',
      'd53-price-spoiled',
      'd72-price-spoiled',
      'd72-compare-spoiled',
    ],
    falseAlarms: ['d22-price-clean'],
  },
};

for (const [name, known] of Object.entries(KNOWN)) {
  test(`what it misses and wrongly refuses is known: ${name}`, () => {
    assert.deepEqual(mistakes(batch(name)), known);
  });
}

test('the check stays quick with 600 scenarios', () => {
  const { decisions, scenarios, choiceCards } = batch('set-c');
  const many: Batch = {
    decisions,
    choiceCards,
    scenarios: Array.from({ length: 13 }, (_, i) =>
      scenarios.map((one) => ({ ...one, id: `${one.id}-${i}` })),
    ).flat(),
  };
  const files = filesOf(many);
  // Its own computing time: on a busy machine the clock on the wall also counts the waiting.
  const start = process.cpuUsage();
  contentProblems(files, TODAY);
  const { user, system } = process.cpuUsage(start);
  const took = (user + system) / 1000;
  assert.ok(many.scenarios.length > 600 && took < 2000, `took ${Math.round(took)} ms`);
});
