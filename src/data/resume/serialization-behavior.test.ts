import { describe, expect, it } from 'vitest';

import { siteURL } from '../../lib/site-url';
import { deriveTechnicalEvidence } from './experience-coverage';
import { toResumeJson } from './json';
import { toResumeMarkdown, toResumeText } from './text';

const input = {
  basics: { name: 'Example Person', label: 'Engineer', summary: 'Example summary.', email: '', url: '', profiles: [] },
  experience: [
    {
      name: 'Example Organization',
      projects: [
        {
          name: 'Example Project',
          additionalInformation: [],
          financialScopeIds: [],
          roles: [
            {
              title: 'Earlier role',
              startDate: '2023-02',
              endDate: '2024-05',
              highlights: ['Delivered a useful result'],
            },
            { title: 'Current role', startDate: '2024-05' },
            { title: 'Undated role' },
          ],
        },
      ],
    },
  ],
  education: [],
  competencyGroups: [],
  recognitions: [],
  interests: [],
};

describe('resume serialization behavior', () => {
  it.each([
    ['text', toResumeText],
    ['Markdown', toResumeMarkdown],
  ] as const)('orders %s roles newest first without mutating the source chronology', (_, serialize) => {
    const original = structuredClone(input);
    const output = serialize(input);

    for (const title of ['Current role', 'Earlier role', 'Undated role']) expect(output).toContain(title);
    expect(output.indexOf('Current role')).toBeLessThan(output.indexOf('Earlier role'));
    expect(output.indexOf('Earlier role')).toBeLessThan(output.indexOf('Undated role'));
    expect(output).toContain('Delivered a useful result');
    expect(input).toEqual(original);
    expect(output).toContain('February 2023 - May 2024');
    expect(output).toContain('May 2024 - Present');
    expect(output.slice(output.indexOf('Undated role'))).not.toContain('Present');
  });

  it.each([
    ['text', toResumeText],
    ['Markdown', toResumeMarkdown],
  ] as const)('omits empty optional sections and absent role metadata from %s', (_, serialize) => {
    const output = serialize(input);

    expect(output).not.toMatch(/EDUCATION|## Education|AWARDS|## Awards|CURRENTLY EXPLORING|## Currently exploring/);
    expect(output).not.toMatch(/Skills:|Additional information:|undefined|null/);
  });

  it('preserves exact JSON dates and leaves ongoing or undated dates absent on the wire', () => {
    const output = JSON.parse(JSON.stringify(toResumeJson({ ...input, technicalEvidence: [] })));

    expect(output.work).toEqual([
      { name: 'Example Organization', position: 'Current role', startDate: '2024-05' },
      {
        name: 'Example Organization',
        position: 'Earlier role',
        startDate: '2023-02',
        endDate: '2024-05',
        highlights: ['Delivered a useful result'],
      },
      { name: 'Example Organization', position: 'Undated role' },
    ]);
  });

  it('keeps interest names while omitting empty JSON keyword lists', () => {
    const output = toResumeJson({
      ...input,
      technicalEvidence: [],
      interests: [
        { name: 'Outdoors' },
        { name: 'Reading', keywords: [] },
        { name: 'Making', keywords: ['Electronics'] },
      ],
    });

    expect(output.interests).toEqual([
      { name: 'Outdoors' },
      { name: 'Reading' },
      { name: 'Making', keywords: ['Electronics'] },
    ]);
  });

  it('makes internal links portable when resume documents are opened away from the site', () => {
    const linked = {
      ...input,
      recognitions: [{ title: 'Example recognition', description: 'An outcome', href: '/blog/example/' }],
      experience: [
        {
          ...input.experience[0],
          projects: [
            {
              ...input.experience[0].projects[0],
              href: '/blog/project/',
              additionalInformation: [{ label: 'Poster', url: '/assets/poster.pdf' }],
            },
          ],
        },
      ],
    };
    expect(toResumeMarkdown(linked)).toContain(`[Example Project](${siteURL('/').replace(/\/$/, '')}/blog/project/)`);
    expect(toResumeMarkdown(linked)).toContain(`[Poster](${siteURL('/').replace(/\/$/, '')}/assets/poster.pdf)`);
    expect(toResumeText(linked)).toContain(`Poster (${siteURL('/').replace(/\/$/, '')}/assets/poster.pdf)`);
    expect(toResumeJson({ ...linked, technicalEvidence: [] }).awards[0].url).toBe(
      `${siteURL('/').replace(/\/$/, '')}/blog/example/`,
    );
  });
});
it('separates independent projects from professional roles', () => {
  const sample = { ...input, experience: [], independentProjects: input.experience };
  expect(toResumeText(sample)).toContain('SELECTED INDEPENDENT PROJECTS');
  expect(toResumeMarkdown(sample)).toContain('## Selected Independent Projects');
  const json = toResumeJson({ ...sample, technicalEvidence: [] });
  expect(json.work).toEqual([]);
  expect(json.projects[0].name).toBe('Example Project');
});

it('exports standalone work without empty employer or role labels', () => {
  const sample = {
    ...input,
    experience: [],
    independentProjects: [
      {
        name: '',
        projects: [
          {
            ...input.experience[0].projects[0],
            href: 'https://example.org/demo',
            roles: [{ title: '', startDate: '2024-01', description: 'Maintained a tool.' }],
          },
        ],
      },
    ],
  };
  const json = JSON.parse(JSON.stringify(toResumeJson({ ...sample, technicalEvidence: [] })));
  expect(json.projects[0]).not.toHaveProperty('entity');
  expect(json.projects[0]).not.toHaveProperty('roles');
  expect(toResumeMarkdown(sample)).toContain('### [Example Project]');
  expect(toResumeMarkdown(sample)).not.toContain('Organization:');
  expect(toResumeText(sample)).toContain('https://example.org/demo');
});

it('lets clients join technical evidence without rating qualitative roles', () => {
  const roles = [
    { id: 'lead', title: 'Lead', startDate: '2026-12', competencies: ['team-leadership'] },
    {
      id: 'mixed',
      title: 'Engineer',
      startDate: '2026-01',
      competencies: ['system-architecture', 'python'],
      competencyUsage: [{ competency: 'python', involvement: 'Occasional', startDate: '2026-12' }],
    },
  ];
  const experience = [{ name: 'Example', projects: [{ ...input.experience[0].projects[0], roles }] }];
  const technicalEvidence = deriveTechnicalEvidence(experience, new Date('2026-12-01'));
  const json = toResumeJson({ ...input, experience, technicalEvidence });
  const serialized = JSON.parse(JSON.stringify(json)) as typeof json;
  expect(serialized.work.map(({ competencies }) => competencies)).toEqual([
    ['Team Leadership'],
    ['System Architecture', 'Python'],
  ]);
  expect(serialized.competencies[0].keywords).toEqual(['Python']);
  expect(serialized.competencyEvidence).toMatchObject([
    { id: 'python', months: 1, lastUse: '2026-12', roleIds: ['mixed'], featured: expect.any(Boolean) },
  ]);
  const ratings = serialized.work.map((role) =>
    serialized.competencyEvidence.filter((row) => role.id && row.roleIds.includes(role.id)).map((row) => row.score),
  );
  expect(ratings).toEqual([[], [expect.any(Number)]]);
  expect(ratings[1][0]).toBeGreaterThan(0);
  const { projects } = toResumeJson({ ...input, experience: [], independentProjects: experience, technicalEvidence });
  expect(projects.map((project) => project.competencies)).toEqual(serialized.work.map((role) => role.competencies));
  for (const project of projects) expect(project).not.toHaveProperty('keywords');
});
