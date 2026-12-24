import { expect, it, vi } from 'vitest';

import { readTraining } from './training';

const certificate = { issuer: 'Institute', title: 'Sample', issued: '2020-02-29', draft: false };
it('expires at midnight UTC after the last valid day', () => {
  const records = { certifications: [{ ...certificate, expires: '2024-02-29' }] };
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date('2024-02-29T23:59:59.999Z'));
    expect(readTraining(records).certifications[0].expired).toBe(false);
    vi.advanceTimersByTime(1);
    expect(readTraining(records).certifications[0].expired).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});

const drafts = {
  certifications: [{ ...certificate, draft: true }],
  courses: [{ provider: 'College', course: 'Hidden', date: '2021-01-01', status: 'Completed', draft: true }],
};

it('publishes only confirmed records and honors the last valid day', () => {
  const records = {
    certifications: [certificate, { ...certificate, expires: '2021-01-01' }, { ...certificate, draft: true }],
    courses: [{ provider: 'College', course: 'Hidden', date: '2021-01-01', status: 'Completed' }],
  };
  expect(readTraining(records, '2021-01-02')).toMatchObject({
    certifications: [{ expired: false }, { expired: true }],
    courses: [],
  });
  expect(readTraining(records, '2021-01-01').certifications[1].expired).toBe(false);
  for (const patch of [
    { issued: '2021-02-29' },
    { expires: '2019-01-01' },
    { url: 'not a URL' },
    { url: 'javascript:alert(1)' },
    { url: 'https://user:secret@example.org' },
  ])
    expect(() => readTraining({ certifications: [{ ...certificate, ...patch }] })).toThrow();
});

it('exports published training separately from formal education and work', async () => {
  const { toResumeText, toResumeMarkdown } = await import('./text');
  const { toResumeJson } = await import('./json');
  const { basics } = await import('./basics');
  const training = readTraining({
    certifications: [
      certificate,
      { ...certificate, title: 'Old', expires: '2021-01-01', url: 'https://example.org/check' },
    ],
    courses: [{ provider: 'College', course: 'Systems', status: 'In progress', draft: false, date: '2022-01-01' }],
  });
  const input = {
    basics,
    training,
    experience: [],
    education: [],
    skillGroups: [],
    recognitions: [],
    experienceSkillCoverage: [],
    interests: [],
  };
  for (const output of [toResumeText(input), toResumeMarkdown(input)]) {
    expect(output).toContain('Expired 2021-01-01');
    expect(output).toContain('https://example.org/check');
    expect(output).toContain('In progress');
    expect(output).toContain('Sample');
  }
  for (const records of [{}, drafts]) {
    const hidden = { ...input, training: readTraining(records) };
    expect(toResumeJson(hidden)).not.toHaveProperty('certificates');
    expect(toResumeJson(hidden)).not.toHaveProperty('continuingEducation');
    for (const output of [toResumeText(hidden), toResumeMarkdown(hidden)])
      expect(output).not.toMatch(/certifications|continuing education|Sample|Hidden/i);
  }
  const json = toResumeJson(input);
  expect(json).toMatchObject({
    work: [],
    education: [],
    certificates: [{ name: 'Sample' }, { name: 'Old', expired: true }],
    continuingEducation: training.courses,
  });
  const { default: schema } = await import('@jsonresume/schema');
  schema.validate(json, (errors: unknown, valid: boolean) =>
    expect({ errors, valid }).toEqual({ errors: null, valid: true }),
  );
});

it('renders the same published sections for screen and print and hides empty groups', async () => {
  const { experimental_AstroContainer: Container } = await import('astro/container');
  const { default: Training } = await import('../../components/resume/ResumeTraining.astro');
  const container = await Container.create();
  const render = (data: unknown, print = false) =>
    container.renderToString(Training, { props: { print, training: readTraining(data) } });
  for (const records of [{}, drafts])
    for (const print of [true, false]) expect((await render(records, print)).trim()).toBe('');
  const output = await render({
    certifications: [
      certificate,
      { ...certificate, title: 'Retired', expires: '2021-01-01' },
      { ...certificate, title: 'Hidden', draft: true },
    ],
    courses: [{ course: 'Systems', provider: 'College', date: '2022-01-01', status: 'Completed', draft: false }],
  });
  expect(output).toContain('Sample');
  expect(output).toContain('Expired 2021-01-01');
  expect(output).toContain('Completed 2022-01-01');
  expect(output).not.toContain('Hidden');
});
