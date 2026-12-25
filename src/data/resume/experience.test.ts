import { createAstroSchema } from '@rm-industries/content-model/astro';
import { getCollection } from 'astro:content';
import { describe, expect, it } from 'vitest';

import { experienceContentModel, organizationModel, projectModel } from '../../config/content-models/experience';
import { competencyCategories } from '../../config/skill-categories';
import { selectToolkit } from '../home';
import { education } from './education';
import { experienceEntries, publishedExperience, selectRoleBadges } from './experience';
import { deriveTechnicalEvidence, groupFeaturedExpertise } from './experience-coverage';
import { categorizedCompetencies, competencyCatalog, type CompetencyId, validateCompetencyIds } from './skills';

describe('experience content', () => {
  it('places every catalog skill in exactly one configured category', () => {
    expect(categorizedCompetencies.map(({ value, label }) => ({ value, label }))).toEqual(competencyCategories);
    expect(categorizedCompetencies.every(({ skills }) => skills.length > 0)).toBe(true);
    expect(categorizedCompetencies.flatMap(({ skills }) => skills.map(({ id }) => id)).sort()).toEqual(
      Object.keys(competencyCatalog).sort(),
    );
  });

  it('provides a substantive summary, up to five highlights, and skills for every role', () => {
    experienceEntries.forEach((entry) => {
      expect(entry.data.description.trim().length, entry.id).toBeGreaterThanOrEqual(80);
      expect(entry.data.highlights.length + (entry.data.accomplishments?.length ?? 0), entry.id).toBeLessThanOrEqual(5);
      expect(entry.data.skills.length, entry.id).toBeGreaterThan(0);
    });
  });

  it('only catalogs skills evidenced by experience or education', () => {
    const evidencedSkills = new Set<CompetencyId>([
      ...experienceEntries.flatMap((entry) => entry.data.skills),
      ...education.flatMap((entry) => entry.skills ?? []),
    ]);

    expect(Object.keys(competencyCatalog).filter((skill) => !evidencedSkills.has(skill))).toEqual([]);
  });

  it('resolves every education skill through the catalog', () => {
    education.forEach((entry) =>
      entry.skills?.forEach((skill) => expect(competencyCatalog, `${entry.title}: ${skill}`).toHaveProperty(skill)),
    );
  });

  it('uses readable kebab-case filename IDs for experience relations', () => {
    expect(competencyCatalog['amazon-cloud-watch'].name).toBe('Amazon CloudWatch');
    expect(competencyCatalog['aws-iam'].name).toBe('AWS IAM');
    expect(competencyCatalog['tcp-ip'].name).toBe('TCP/IP');
    expect(Object.keys(competencyCatalog).every((id) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))).toBe(true);
  });

  it('rejects dangling skill relations with their referring content entry', () => {
    expect(() => validateCompetencyIds(['missing-skill'], 'example-experience')).toThrow(
      'Unknown skill ID in example-experience: missing-skill',
    );
  });
});

describe('role badges', () => {
  const now = new Date('2026-12-01');
  const item = (skill: string, involvement = 'Regular', startDate = '2025-01') => ({
    competency: skill,
    involvement,
    startDate,
  });
  it('prioritizes Core, featured, then longer usage and displays results alphabetically', () => {
    const usage = [
      item('perl', 'Core'),
      item('terraform', 'Regular', '2026-11'),
      item('packer'),
      item('ansible'),
      item('gitlab', 'Regular', '2025-02'),
      item('jest', 'Occasional'),
      item('mentoring', 'Core'),
      item('team-leadership', 'Core'),
      item('system-architecture', 'Core'),
      item('python', 'Core', '2027-01'),
    ];
    expect(selectRoleBadges(usage, now)).toEqual(['ansible', 'gitlab', 'perl', 'terraform']);
    expect(selectRoleBadges([item('perl')], now)).toEqual(['perl']);
    expect(selectRoleBadges([item('mentoring', 'Core'), item('c', 'Occasional')], now)).toEqual([]);
  });
  it('breaks equal durations by name and ignores order in the source', () => {
    const usage = ['vitest', 'gitlab', 'ansible', 'jest', 'packer'].map((skill) => item(skill));
    expect(selectRoleBadges(usage, now)).toEqual(['ansible', 'gitlab', 'jest', 'packer']);
    expect(selectRoleBadges(usage.reverse(), now)).toEqual(['ansible', 'gitlab', 'jest', 'packer']);
  });
  it('caps Core badges at six and never pads a full selection', () => {
    const core = ['typescript', 'java', 'react', 'python', 'nodejs', 'c', 'perl'].map((skill) => item(skill, 'Core'));
    expect(selectRoleBadges([...core, item('aws')], now)).toEqual([
      'c',
      'java',
      'nodejs',
      'python',
      'react',
      'typescript',
    ]);
    expect(selectRoleBadges([...core.slice(0, 5), item('aws')], now)).toHaveLength(5);
  });
});

const legacyEntry = {
  ...experienceEntries[0],
  data: {
    ...experienceEntries[0].data,
    projectId: undefined,
    project: 'Example project',
    organization: 'Example organization',
    accomplishments: [],
    skillDetails: [],
    skills: ['c'],
  },
};

describe('published experience', () => {
  const schema = createAstroSchema(experienceContentModel, {
    image: () => {
      throw new Error('No images in experience');
    },
  });
  it('reloads reordered GCCS accomplishments with stable IDs, skills and references', () => {
    const pilot = experienceEntries.find(({ data }) => data.projectId === 'gccs');
    if (!pilot) throw new Error('Expected GCCS role');
    const accomplishments = [...pilot.data.accomplishments].reverse();
    accomplishments[0] = {
      ...accomplishments[0],
      references: [{ label: 'Report', url: 'https://example.org/report' }],
    };
    expect(schema.parse(JSON.parse(JSON.stringify({ ...pilot.data, accomplishments }))).accomplishments).toEqual(
      accomplishments,
    );
  });
  const entry = legacyEntry;
  const role = {
    ...entry.data,
    skillDetails: [],
    skills: ['gitlab', 'c'],
    startDate: new Date('2020-01-01'),
    endDate: new Date('2021-01-01'),
  };
  it('orders ongoing work first and breaks equal activity months by ID', () => {
    const records = ['z', 'a', 'ongoing'].map((id) => ({
      ...entry,
      id,
      data: {
        ...role,
        project: id,
        startDate: new Date(id === 'ongoing' ? '2018-01-01' : '2020-01-01'),
        endDate: id === 'ongoing' ? undefined : role.endDate,
      },
    }));
    expect(publishedExperience(records).experience[0].projects.map((p) => p.name)).toEqual(['ongoing', 'a', 'z']);
  });
  it('only publishes selected business and independent work alongside legacy employment', () => {
    const records = [
      {},
      { classification: 'Business' },
      { classification: 'Independent' },
      { classification: 'Business', publication: 'Selected' },
      { classification: 'Independent', publication: 'Selected' },
      { publication: 'Hidden' },
      { publication: 'Selected', draft: true },
    ].map((fields, index) => ({
      ...entry,
      id: String(index),
      data: schema.parse(JSON.parse(JSON.stringify({ ...role, project: String(index), ...fields }))),
    }));
    const result = publishedExperience(records);
    expect(result.experienceEntries.map(({ data }) => data.project)).toEqual(['0', '3', '4']);
    expect(result.experience.map((org) => org.classification)).toEqual(['Employment', 'Business', 'Independent']);
  });

  it('counts overlapping maintenance once and stops counting retired skills', () => {
    const { experience } = publishedExperience([
      { ...entry, data: { ...role, skills: ['gitlab'], endDate: new Date('2020-02-01') } },
      {
        ...entry,
        id: 'independent',
        data: {
          ...role,
          classification: 'Independent',
          publication: 'Selected',
          startDate: new Date('2020-02-01'),
          endDate: undefined,
          skillDetails: [{ skill: 'c', involvement: 'Regular', startDate: undefined, endDate: new Date('2020-03-01') }],
        },
      },
      { ...entry, id: 'hidden', data: { ...role, publication: 'Hidden', skills: ['python'] } },
    ]);
    const coverage = deriveTechnicalEvidence(experience, new Date('2020-04-01'));
    expect(selectToolkit(groupFeaturedExpertise(coverage, new Set(['gitlab', 'c'])))).toEqual(['C', 'GitLab']);
    expect(coverage).toMatchObject([
      { name: 'GitLab', months: 4 },
      { name: 'C', months: 2 },
    ]);
  });
  it('inherits role dates unless narrowed and excludes draft roles', () => {
    const entries = publishedExperience([
      { ...entry, id: 'draft', data: { ...role, draft: true } },
      {
        ...entry,
        data: schema.parse(
          JSON.parse(
            JSON.stringify({
              ...role,
              skillDetails: [{ skill: 'gitlab', involvement: 'Occasional', startDate: '2020-03-01' }],
            }),
          ),
        ),
      },
    ]);
    expect(entries.experience[0].projects[0].roles).toMatchObject([
      {
        competencyUsage: [
          { competency: 'gitlab', involvement: 'Occasional', startDate: '2020-03', endDate: '2021-01' },
          { competency: 'c', involvement: 'Regular', startDate: '2020-01', endDate: '2021-01' },
        ],
      },
    ]);
  });
  it.each([
    { skill: 'gitlab', startDate: new Date('2019-12-31') },
    { skill: 'gitlab', endDate: new Date('2021-01-02') },
    { skill: 'gitlab', startDate: new Date('2020-05-01'), endDate: new Date('2020-04-30') },
    { skill: 'unknown' },
    { skill: 'python' },
  ])('rejects invalid skill details %o', (detail) => {
    expect(() =>
      publishedExperience([
        {
          ...entry,
          data: {
            ...role,
            skillDetails: [{ involvement: 'Regular', startDate: undefined, endDate: undefined, ...detail }],
          },
        },
      ]),
    ).toThrow(entry.id);
  });
});

it('groups editorial picks by raw score, duration and name and rejects unsupported picks', () => {
  const row = {
    category: 'languages-frameworks' as const,
    months: 12,
    score: 50,
    roleIds: ['role'],
    lastUse: '2026-12',
  };
  const rows = ['Java', 'Python', 'React', 'TypeScript', 'JavaScript'].map((name, i) => ({
    ...row,
    id: name.toLowerCase(),
    name,
    months: i === 2 ? 15 : 12,
    score: i === 3 ? 50.001 : 50,
  }));
  const picks = new Set(['java', 'python', 'react', 'typescript']);
  expect(groupFeaturedExpertise(rows, picks)[0].skills.map((skill) => skill.name)).toEqual([
    'TypeScript',
    'React',
    'Java',
    'Python',
  ]);
  expect(selectToolkit(groupFeaturedExpertise(rows, picks))).toEqual(['TypeScript', 'React', 'Java']);
  picks.delete('java');
  expect(selectToolkit(groupFeaturedExpertise(rows, picks))).toEqual(['TypeScript', 'React', 'Python']);
  expect(selectToolkit(groupFeaturedExpertise(rows, new Set()))).toEqual([]);
  expect(groupFeaturedExpertise(rows, picks)[0].skills).toHaveLength(3);
  rows[1].score = 60;
  const updated = groupFeaturedExpertise(rows, picks);
  expect(updated[0].skills[0].name).toBe('Python');
  expect(selectToolkit(updated)).toEqual(['Python', 'TypeScript', 'React']);
  picks.add('aws');
  expect(() => groupFeaturedExpertise(rows, picks)).toThrow('aws');
});

it('round-trips shared GCCS edits without changing role anchors or publishing hidden ancestors', async () => {
  const entries = (await getCollection('experience')).filter((e) => e.data.projectId === 'gccs');
  const organizations = await getCollection('organizations');
  const projects = await getCollection('projects');
  const project = projects.find((p) => p.id === 'gccs');
  if (!project) throw new Error('Missing GCCS project');
  const schema = createAstroSchema(projectModel, {
    image: () => {
      throw new Error('Unexpected image');
    },
  });
  const edited = {
    ...project,
    data: schema.parse(
      JSON.parse(
        JSON.stringify({
          ...project.data,
          name: 'Renamed',
          mission: 'Edited',
          audience: 'Readers',
          constraints: 'Offline',
        }),
      ),
    ),
  };
  const result = publishedExperience(entries, [edited], organizations);
  expect(result.experience).toMatchObject([
    {
      id: 'l3harris',
      projects: [
        {
          id: 'gccs',
          name: 'Renamed',
          mission: 'Edited',
          audience: 'Readers',
          constraints: 'Offline',
          additionalInformation: [{ label: 'NOAA SOLAR-1 mission' }],
          financialScopeIds: ['ggss', 'goes-r-ground-system'],
        },
      ],
    },
  ]);
  expect(result.experience[0].projects[0].roles.map((r) => r.id)).toEqual([
    '2026-07-l3harris-technologies-gccs-support-services-systems-lead',
    '2025-06-l3harris-technologies-gccs-infrastructure-team-lead',
    '2024-05-l3harris-technologies-gccs-cloud-infrastructure-engineer-and-deputy-lead',
  ]);
  expect(
    publishedExperience(entries, [{ ...edited, data: { ...edited.data, hidden: true } }], organizations)
      .experienceEntries,
  ).toEqual([]);
  expect(
    publishedExperience(
      entries,
      projects,
      organizations.map((o) => ({ ...o, data: { ...o.data, draft: true } })),
    ).experienceFinancialScopeIds,
  ).toEqual([]);
  expect(() => publishedExperience(entries, [], organizations)).toThrow('Unknown project');
  expect(() => publishedExperience(entries, projects, [])).toThrow('Unknown organization');
  expect(() => publishedExperience([...entries, entries[0]], projects, organizations)).toThrow('Duplicate');
  expect(() =>
    publishedExperience(
      [{ ...entries[0], data: { ...entries[0].data, organization: 'Other' } }],
      projects,
      organizations,
    ),
  ).toThrow('Conflicting');
});

it('publishes ordered accomplishment text and rejects ambiguous or invalid evidence', () => {
  const entry = legacyEntry;
  const bullet = { id: 'delivery', text: 'Delivered.', skills: [entry.data.skills[0]], references: [] };
  const publish = (
    accomplishments: { id: string; text: string; skills: string[]; references: { label: string; url: string }[] }[],
  ) => publishedExperience([{ ...entry, data: { ...entry.data, highlights: ['Legacy'], accomplishments } }]).experience;
  expect(publish([bullet])[0].projects[0].roles[0].highlights).toEqual(['Delivered.', 'Legacy']);
  expect(() => publish([bullet, bullet])).toThrow(/duplicate/i);
  expect(() => publish([{ ...bullet, skills: ['missing'] }])).toThrow(/skill/i);
  expect(() => publish([{ ...bullet, references: [{ label: 'Bad', url: 'javascript:alert(1)' }] }])).toThrow(
    /reference/i,
  );
  const date = new Date('2026-12-01');
  expect(deriveTechnicalEvidence(publish([bullet]), date)).toEqual(deriveTechnicalEvidence(publish([]), date));
});

it('links RFIMS only when both employers have eligible roles', async () => {
  const roles = await getCollection('experience'),
    projects = await getCollection('projects'),
    owners = await getCollection('organizations');
  const rfims = (entries: typeof roles) =>
    publishedExperience(entries, projects, owners)
      .experience.flatMap((o) => o.projects)
      .filter((p) => p.name === 'RFIMS');
  expect(rfims(roles)).toMatchObject([
    { id: 'l3harris-rfims', relatedProject: { id: 'harris-rfims', organization: 'Harris Corporation' } },
    { id: 'harris-rfims', relatedProject: { id: 'l3harris-rfims' } },
  ]);
  expect(rfims(roles.filter((e) => e.data.projectId !== 'harris-rfims'))[0].relatedProject).toBeUndefined();
});

it('publishes a selected standalone contribution without an employer or title', () => {
  const options = {
    image: () => {
      throw new Error('Unexpected image');
    },
  };
  const project = {
    id: 'tool',
    collection: 'projects' as const,
    data: createAstroSchema(projectModel, options).parse({
      name: 'Sample tool',
      additionalInformation: [{ label: 'Demo', url: 'https://example.org/demo' }],
    }),
  };
  const entry = {
    id: 'build',
    collection: 'experience' as const,
    data: createAstroSchema(experienceContentModel, options).parse({
      projectId: 'tool',
      classification: 'Independent',
      publication: 'Selected',
      startDate: '2020-01-01',
      description: 'Built a tool.',
      highlights: [],
      skills: ['c'],
    }),
  };
  expect(publishedExperience([entry], [project]).experience).toMatchObject([
    { name: '', projects: [{ name: 'Sample tool', roles: [{ title: '', description: 'Built a tool.' }] }] },
  ]);
  expect(() =>
    publishedExperience([{ ...entry, data: { ...entry.data, classification: 'Business', title: 'Lead' } }], [project]),
  ).toThrow(/organization/i);
});

it('groups selected products and counts shared months only after excluding private ancestors', () => {
  const options = {
    image: () => {
      throw new Error('Unexpected image');
    },
  };
  const owners = ['studio', 'private'].map((id) => ({
    id,
    collection: 'organizations' as const,
    data: createAstroSchema(organizationModel, options).parse({ name: id, draft: id === 'private' }),
  }));
  const projects = ['one', 'two', 'hidden', 'private', 'automatic'].map((id) => ({
    id,
    collection: 'projects' as const,
    data: createAstroSchema(projectModel, options).parse({
      name: id,
      organizationId: id === 'private' ? 'private' : 'studio',
      hidden: id === 'hidden',
      projectUrl: 'https://example.org/' + id,
      relatedProjectId: id === 'one' ? 'hidden' : undefined,
    }),
  }));
  const roles = projects.map(({ id }) => ({
    id: 'role-' + id,
    collection: 'experience' as const,
    data: createAstroSchema(experienceContentModel, options).parse({
      projectId: id,
      classification: 'Business',
      publication: id === 'automatic' ? 'Automatic' : 'Selected',
      title: 'Lead',
      description: 'Built ' + id,
      startDate: '2020-01-01',
      endDate: id === 'one' ? '2020-02-01' : '2020-03-01',
      skills: ['one', 'two'].includes(id) ? ['c'] : ['python'],
    }),
  }));
  const result = publishedExperience(roles, projects, owners);
  expect(result.experience).toMatchObject([{ name: 'studio', projects: [{ name: 'two' }, { name: 'one' }] }]);
  expect(JSON.stringify(result)).not.toMatch(/example.org\/(hidden|private|automatic)|"relatedProject"/);
  expect(deriveTechnicalEvidence(result.experience, new Date('2020-04-01'))).toMatchObject([{ name: 'C', months: 3 }]);
});
