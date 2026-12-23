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
});

it('links featured evidence to exported roles while retaining keyword groups', () => {
  const roles = [...resumeJson.work, ...resumeJson.projects].map((role) => role.id);
  expect(resumeJson.skillEvidence.some((skill) => skill.featured)).toBe(true);
  for (const skill of resumeJson.skillEvidence) {
    expect(resumeJson.skills[0].keywords).toContain(skill.name);
    expect(skill.months).toBeGreaterThan(0);
    expect(skill.lastUse).toMatch(/^\d{4}-\d{2}$/);
    expect(skill.roleIds.length).toBeGreaterThan(0);
    for (const id of skill.roleIds) expect(roles).toContain(id);
  }
});
