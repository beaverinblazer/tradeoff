// A number as people type it: "1 200", "1,200", "1.2k", "3 million", "2e6", "€5k".
const MANY: Readonly<Record<string, number>> = {
  k: 1e3,
  thousand: 1e3,
  m: 1e6,
  mn: 1e6,
  mln: 1e6,
  million: 1e6,
  b: 1e9,
  bn: 1e9,
  billion: 1e9,
};

/** The digits with a plain point, or undefined when the commas and points make no sense. */
function plain(digits: string): string | undefined {
  // A space or an apostrophe only ever parts thousands.
  if (/[\s'’]/.test(digits) && !/^\d{1,3}([\s'’]\d{3})+([.,]\d+)?$/.test(digits)) return undefined;
  const text = digits.replaceAll(/[\s'’]/g, '');
  const isParted = text !== digits;
  if (/^\d*\.?\d+$/.test(text)) return text;
  // Thousands by one sign, and a decimal by the other.
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text) && !text.startsWith('0') && !isParted) {
    return text.replaceAll(',', '');
  }
  if (/^\d{1,3}(\.\d{3}){2,}(,\d+)?$|^\d{1,3}\.\d{3},\d+$/.test(text)) {
    return text.replaceAll('.', '').replace(',', '.');
  }
  return /^\d+,\d+$/.test(text) ? text.replace(',', '.') : undefined;
}

/** The signs that stand for a unit. */
const SIGNS: Readonly<Record<string, RegExp>> = {
  '€': /€|\beuros?\b/i,
  $: /\$|\bdollars?\b/i,
  '£': /£|\bpounds?\b/i,
  '%': /%|\bper ?cent\b/i,
};
const isSignOf = (sign: string, unit: string) => sign === '' || SIGNS[sign]?.test(unit) === true;

const ABOUT = '(?:about |around |ca\\.? |~ ?|≈ ?)?';
const DIGITS = "(\\d[\\d\\s.,'’]*?|\\.\\d+)";
const NUMBER = new RegExp(`^${ABOUT}([€$£]?)\\s*${DIGITS}(e\\d{1,2})?\\s*([a-z]*)\\s*([€$£%]?)$`);
const WITH_ENDING = new RegExp(`^${ABOUT}([€$£]?)\\s*${DIGITS}\\s*([^\\d\\s.,'’]\\D*)?$`);

/** Undefined for what is no number of 0 or more. Its own unit may stand at it, in words or as a sign. */
export function numberFrom(typed: string, unit = ''): number | undefined {
  const text = typed.trim().toLowerCase();
  const end = unit.toLowerCase();
  const bare = end !== '' && text.endsWith(end) ? text.slice(0, -end.length).trim() : text;
  const [, before = '', digits = '', power = '', word = '', after = ''] = NUMBER.exec(bare) ?? [];
  if (!isSignOf(before, unit) || !isSignOf(after, unit)) return undefined;
  const number = plain(digits);
  const times = word === '' ? 1 : Object.hasOwn(MANY, word) ? MANY[word] : undefined;
  if (number === undefined || times === undefined) return undefined;
  // By its text, so that 1.1 million is 1,100,000 to the last digit.
  const zeros = Math.log10(times) + Number(power.slice(1) || 0);
  return Number(`${number}e${zeros}`);
}

/** A number with something at it that is not its unit: "1800 ms", where seconds are asked for. */
export function hasOtherUnit(typed: string, unit: string): boolean {
  if (numberFrom(typed, unit) !== undefined) return false;
  const [match, sign = '', digits = '', ending = ''] =
    WITH_ENDING.exec(typed.trim().toLowerCase()) ?? [];
  if (match === undefined || plain(digits) === undefined) return false;
  if (!isSignOf(sign, unit)) return true;
  // Somebody may be in the middle of typing "million".
  return ending !== '' && !Object.keys(MANY).some((word) => word.startsWith(ending));
}

const FORMAT = new Intl.NumberFormat('en-GB', { maximumSignificantDigits: 15 });

export const written = (number: number) => FORMAT.format(number);

/** "1,800,000 requests a second". */
export const inUnit = (number: number, unit: string) => `${written(number)} ${unit}`;
