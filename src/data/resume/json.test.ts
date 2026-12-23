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
