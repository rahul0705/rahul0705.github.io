import resumeSchema from '@jsonresume/schema';
import { describe, expect, it } from 'vitest';

import { resumeJson } from './index';
import { interests } from './interests';

describe('JSON Resume serialization', () => {
  it('includes the configured interests', () => {
    expect(resumeJson.interests).toEqual(interests);
  });

  it('conforms to the official JSON Resume schema', () => {
    let validation: { errors: unknown; valid: boolean } | undefined;

    resumeSchema.validate(resumeJson, (errors: unknown, valid: boolean) => {
      validation = { errors, valid };
    });

    expect(validation).toEqual({ errors: null, valid: true });
  });

  it('exports grouped competencies and omits retired fields throughout the download', () => {
    expect(resumeJson.skills[0]).toEqual({
      name: 'Programming and tooling',
      keywords: resumeJson.competencyEvidence.map(({ name }) => name),
    });
    expect(resumeJson).not.toHaveProperty('meta');
    JSON.stringify(resumeJson, (key, value) => {
      expect(['competencies', 'skillEvidence']).not.toContain(key);
      return value;
    });
  });
});

it('links featured evidence to exported roles while retaining keyword groups', () => {
  const roles = [...resumeJson.work, ...resumeJson.projects].map((role) => role.id);
  expect(resumeJson.competencyEvidence.some((skill) => skill.featured)).toBe(true);
  for (const skill of resumeJson.competencyEvidence) {
    expect(resumeJson.skills[0].keywords).toContain(skill.name);
    expect(skill.months).toBeGreaterThan(0);
    expect(skill.lastUse).toMatch(/^\d{4}-\d{2}$/);
    expect(skill.roleIds.length).toBeGreaterThan(0);
    for (const id of skill.roleIds) expect(roles).toContain(id);
  }
});

it('retains the overlapping AWS and part-time RFIMS roles and their May transition', () => {
  expect(resumeJson.work).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ position: 'Software Development Engineer', startDate: '2021-08', endDate: '2024-05' }),
      expect.objectContaining({
        position: 'Senior Cloud Software Engineer',
        startDate: '2021-09',
        endDate: '2024-05',
        summary: expect.stringContaining('part-time'),
      }),
      expect.objectContaining({
        position: 'Cloud Infrastructure Engineer and Deputy Lead',
        startDate: '2024-05',
        endDate: '2025-06',
      }),
    ]),
  );
});

it('exports evidence beyond featured competencies and curated badges', () => {
  const gccs = resumeJson.work.find((role) => role.position === 'Support Services Systems Lead');
  expect(resumeJson.competencyEvidence.map((skill) => skill.name)).toEqual(
    expect.arrayContaining(['TCP/IP', 'AWS KMS']),
  );
  expect(gccs?.skills).toEqual(expect.arrayContaining(['System Architecture', 'Team Leadership']));
  expect(
    resumeJson.competencyEvidence.some(
      ({ category }) => category === 'engineering-practices' || category === 'leadership',
    ),
  ).toBe(false);
});

it('interleaves AWS with the two distinct L3Harris RFIMS roles and retains Harris and early work', () => {
  expect(resumeJson.work.slice(3, 7)).toMatchObject([
    {
      name: 'L3Harris Technologies',
      startDate: '2021-09',
      endDate: '2024-05',
      summary: expect.stringContaining('part-time'),
    },
    { name: 'Amazon Web Services', startDate: '2021-08', endDate: '2024-05' },
    { name: 'L3Harris Technologies', startDate: '2019-06', endDate: '2021-08' },
    { name: 'Harris Corporation', startDate: '2018-07', endDate: '2019-06' },
  ]);
  expect(resumeJson.work.at(-1)).toMatchObject({ name: 'Boston Scientific', startDate: '2012-05', endDate: '2012-08' });
});
