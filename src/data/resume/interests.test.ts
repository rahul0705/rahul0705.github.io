import { expect, it, vi } from 'vitest';

import { home } from '../home';
import { featuredSkillGroups, resume } from './index';
import { readInterests } from './interests';

it('preserves up to three edited names across a JSON reload', () => {
  const names = ['C', 'A', 'B'];
  expect(readInterests(JSON.parse(JSON.stringify({ interests: names })))).toEqual(names.map((name) => ({ name })));
  expect(readInterests({})).toEqual([]);
  expect(() => readInterests({ interests: [...names, 'D'] })).toThrow();
});

vi.mock('./exploring.json', () => ({ default: { interests: ['Learning only'] } }));

it('keeps learning interests out of featured expertise and the homepage toolkit', () => {
  expect(resume.interests).toEqual([{ name: 'Learning only' }]);
  for (const group of featuredSkillGroups)
    expect(group.skills.map((skill) => skill.name)).not.toContain('Learning only');
  expect(home.toolkit.items).not.toContain('Learning only');
});
