import { expect, it } from 'vitest';

import { readInterests } from './interests';

it('preserves up to three edited names across a JSON reload', () => {
  const names = ['C', 'A', 'B'];
  expect(readInterests(JSON.parse(JSON.stringify({ interests: names })))).toEqual(names.map((name) => ({ name })));
  expect(readInterests({})).toEqual([]);
  expect(() => readInterests({ interests: [...names, 'D'] })).toThrow();
});
