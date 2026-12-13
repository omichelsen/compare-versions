/**
 * Allowed arithmetic operators
 */
export type CompareOperator = '>' | '>=' | '=' | '<' | '<=' | '!=';

export const semver =
  /^[v^~<>=]*?(\d+)(?:\.([x*]|\d+)(?:\.([x*]|\d+)(?:\.([x*]|\d+))?(?:-([\da-z\-]+(?:\.[\da-z\-]+)*))?(?:\+[\da-z\-]+(?:\.[\da-z\-]+)*)?)?)?$/i;

export const validateAndParse = (version: string) => {
  if (typeof version !== 'string') {
    throw new TypeError('Invalid argument expected string');
  }
  const match = version.match(semver);
  if (!match) {
    throw new Error(
      `Invalid argument not valid semver ('${version}' received)`
    );
  }
  match.shift();
  return match;
};

const isWildcard = (s: string) => s === '*' || s === 'x' || s === 'X';

const tryParse = (v: string) => {
  const n = parseInt(v, 10);
  return isNaN(n) ? v : n;
};

const forceType = (a: string | number, b: string | number) =>
  typeof a !== typeof b ? [String(a), String(b)] : [a, b];

const compareStrings = (a: string, b: string) => {
  if (isWildcard(a) || isWildcard(b)) return 0;
  const [ap, bp] = forceType(tryParse(a), tryParse(b));
  if (ap > bp) return 1;
  if (ap < bp) return -1;
  return 0;
};

export const compareSegments = (
  a: string | string[] | RegExpMatchArray,
  b: string | string[] | RegExpMatchArray
) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const r = compareStrings(a[i] || '0', b[i] || '0');
    if (r !== 0) return r;
  }
  return 0;
};

const isNumeric = (s: string) => /^\d+$/.test(s);

/**
 * Compare two pre-release identifiers as defined in SemVer 2.0.0 section 11.4:
 * numeric identifiers are compared numerically, alphanumeric identifiers are
 * compared lexically in ASCII order, and numeric identifiers always have lower
 * precedence than alphanumeric ones.
 */
export const comparePrereleaseIdentifiers = (a: string, b: string) => {
  const aNum = isNumeric(a);
  const bNum = isNumeric(b);
  if (aNum && bNum) {
    // compare as digit strings so that identifiers beyond Number.MAX_SAFE_INTEGER stay exact
    const an = a.replace(/^0+(?=\d)/, '');
    const bn = b.replace(/^0+(?=\d)/, '');
    if (an.length !== bn.length) return an.length > bn.length ? 1 : -1;
    return an > bn ? 1 : an < bn ? -1 : 0;
  }
  if (aNum) return -1;
  if (bNum) return 1;
  return a > b ? 1 : a < b ? -1 : 0;
};
