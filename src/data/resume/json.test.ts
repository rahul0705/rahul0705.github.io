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
