// A report of a wrong or unclear item, as the email a learner sends. Pure functions.

/** What a report is about: only what the course calls it, never anything about the learner. */
export interface Reported {
  kind: 'card' | 'test card' | 'defended card' | 'episode' | 'decision' | 'note' | 'AI session';
  /** Left out where it could name an answer that is not shown. */
  id?: string | number;
  /** Where in it, such as one step of a ladder. */
  at?: string;
  title?: string;
}

/** Some mail programs take no link much longer than 2,000 characters; a title is most of ours. */
const LONGEST_TITLE = 140;

/** By whole characters: half of one can't be encoded. */
function shortened(title: string): string {
  const letters = Array.from(title);
  return letters.length > LONGEST_TITLE ? `${letters.slice(0, LONGEST_TITLE).join('')}…` : title;
}

export interface Letter {
  subject: string;
  text: string;
}

/** The email as the learner finds it, with room for their words; without `reported`, about the app. */
export function letterOn(reported: Reported | undefined, version: string): Letter {
  const name = reported
    ? [reported.kind, reported.id].filter((one) => one !== undefined).join(' ')
    : 'the app';
  const about = [
    name,
    ...(reported?.at === undefined ? [] : [reported.at]),
    ...(reported?.title === undefined ? [] : [`“${shortened(reported.title)}”`]),
  ].join(', ');
  return {
    subject: `Tradeoff: ${name}`,
    text: ['What is wrong or unclear?', '', '', `About: ${about}`, `Version: ${version}`].join(
      '\n',
    ),
  };
}

/** Opens the learner's mail program with the email in it. A line ends as RFC 6068 has it. */
export function mailLink(address: string, { subject, text }: Letter): string {
  const to = address.split('@').map(encodeURIComponent).join('@');
  const body = encodeURIComponent(text.replaceAll('\n', '\r\n'));
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${body}`;
}
