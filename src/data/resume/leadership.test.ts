import { expect, it } from 'vitest';

import { peakEngineers } from './leadership';

it('uses only the largest concurrent engineering scope and retains its qualifier', () => {
  expect(peakEngineers([undefined])).toBeUndefined();
  expect(peakEngineers(['9', '30+', '~12'])).toBe('30+');
  expect(peakEngineers(['~15', '8'])).toBe('~15');
  expect(peakEngineers(['12'])).toBe('12');
  expect(() => peakEngineers(['-3'])).toThrow();
});

it('publishes leadership before skills across resume formats', async () => {
  const { resumeJson, resumeText, resumeMarkdown } = await import('./index');
  expect(resumeJson.leadership).toHaveLength(3);
  for (const output of [resumeText, resumeMarkdown]) {
    expect(output).toMatch(/technical leadership and delivery[\s\S]+EVMS[\s\S]+competencies/i);
  }
});
