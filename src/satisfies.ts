import { compare } from './compare.js';
import { CompareOperator, compareSegments, validateAndParse } from './utils.js';

/**
 * Match [npm semver](https://docs.npmjs.com/cli/v6/using-npm/semver) version range.
 *
 * @param version Version number to match
 * @param range Range pattern for version
 * @returns `true` if the version number is within the range, `false` otherwise.
 *
 * @example
 * ```
 * satisfies('1.1.0', '^1.0.0'); // return true
 * satisfies('1.1.0', '~1.0.0'); // return false
 * ```
 */
export const satisfies = (version: string, range: string): boolean => {
  // clean input
  range = range.replace(/([><=]+)\s+/g, '$1');

  // handle multiple comparators
  if (range.includes('||')) {
    return range.split('||').some((r) => satisfies(version, r));
  } else if (range.includes(' - ')) {
    const [a, b] = range.split(' - ', 2);
    return satisfies(version, `>=${a} <=${b}`);
  } else if (range.includes(' ')) {
    return range
      .trim()
      .replace(/\s{2,}/g, ' ')
      .split(' ')
      .every((r) => satisfies(version, r));
  }

  // if no range operator then "="
  const m = range.match(/^([<>=~^]+)/);
  const op = m ? m[1] : '=';

  // if gt/lt/eq then operator compare
  if (op !== '^' && op !== '~') {
    // A partial version after a comparator is an X-range: ">1" means ">=2.0.0"
    if (op !== '=') {
      const [major, minor, patch] = validateAndParse(range);
      const isPartial = (s?: string) => s === undefined || /^[x*]$/i.test(s);
      if (isPartial(minor) || isPartial(patch)) {
        const fixed = isPartial(minor) ? [major] : [major, minor];
        const floor = [...fixed, '0', '0'].slice(0, 3).join('.');
        fixed[fixed.length - 1] = String(Number(fixed[fixed.length - 1]) + 1);
        const next = [...fixed, '0', '0'].slice(0, 3).join('.');
        if (op === '>') return compare(version, next, '>=');
        if (op === '<=') return compare(version, `${next}-0`, '<');
        return compare(version, floor, op as CompareOperator);
      }
    }
    return compare(version, range, op as CompareOperator);
  }

  // else range of either "~" or "^" is assumed
  const [v1, v2, v3, , vp] = validateAndParse(version);
  const [r1, r2, r3, , rp] = validateAndParse(range);
  const v = [v1, v2, v3];
  const r = [r1, r2 ?? 'x', r3 ?? 'x'];

  // Prerelease candidates must match the range's prerelease core.
  if (rp && vp) {
    if (compareSegments(v, r) !== 0) return false;
    if (compareSegments(vp.split('.'), rp.split('.')) === -1) return false;
  }

  // first non-zero number
  const nonZero = r.findIndex((v) => v !== '0') + 1;

  // pointer to where segments can be >=
  // An all-zero prerelease caret range still fixes the patch segment.
  const i = op === '~' ? 2 : nonZero || (rp ? 3 : 1);

  // before pointer must be equal
  if (compareSegments(v.slice(0, i), r.slice(0, i)) !== 0) return false;

  // after pointer must be >=
  if (compareSegments(v.slice(i), r.slice(i)) === -1) return false;

  return true;
};
