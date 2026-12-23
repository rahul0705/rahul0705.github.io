import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';

import Coverage from '../../components/resume/ExperienceSkillCoverage.astro';
import { experience as recorded } from './experience';
import type { ExperienceOrganization, ExperienceRole } from './experience';
import {
  deriveSkillExperienceCoverage,
  flattenExperienceRoles,
  orderRolesNewestFirst,
  skillLevel,
  yearsOfExperience,
} from './experience-coverage';
import type { SkillId } from './skills';

const role = (title: string, startDate: string, endDate?: string, skills?: SkillId[]): ExperienceRole => ({
  title,
  startDate,
  endDate,
  skills,
});
const experience: ExperienceOrganization[] = [
  {
    name: 'Example Company',
    projects: [
      {
        name: 'Example Project',
        additionalInformation: [],
        financialScopeIds: [],
        roles: [
          role('Current role', '2024-01', undefined, ['typescript']),
          role('Earlier role', '2022-01', '2023-12', ['typescript', 'python']),
        ],
      },
    ],
  },
];

describe('experience coverage', () => {
  it('flattens and orders roles', () => {
    expect(flattenExperienceRoles(experience).map((entry) => entry.title)).toEqual(['Current role', 'Earlier role']);
    expect(orderRolesNewestFirst(flattenExperienceRoles(experience)).map((entry) => entry.title)).toEqual([
      'Current role',
      'Earlier role',
    ]);
  });
  it('derives experience years from the earliest role', () => {
    expect(yearsOfExperience(experience, new Date('2024-06-15T00:00:00Z'))).toBe(2);
  });
  it('derives ongoing-role coverage', () => {
    expect(
      deriveSkillExperienceCoverage(
        experience,
        new Set<SkillId>(['typescript', 'python']),
        new Date('2024-06-15T00:00:00Z'),
      ),
    ).toMatchObject([
      { name: 'TypeScript', category: 'languages-frameworks', months: 30, lastUse: '2024-06' },
      { name: 'Python', category: 'languages-frameworks', months: 24, lastUse: '2023-12' },
    ]);
  });
  it('ignores undated roles when deriving years and skill coverage', () => {
    const undated: ExperienceOrganization[] = [
      {
        name: 'Undated company',
        projects: [
          {
            name: 'Undated project',
            additionalInformation: [],
            financialScopeIds: [],
            roles: [{ title: 'Undated role', skills: ['python'] }],
          },
        ],
      },
    ];
    const today = new Date('2024-06-15T00:00:00Z');
    const skills = new Set<SkillId>(['typescript', 'python']);
    expect(yearsOfExperience(undated, today)).toBe(0);
    expect(deriveSkillExperienceCoverage(undated, skills, today)).toEqual([]);
    expect(yearsOfExperience([...experience, ...undated], today)).toBe(yearsOfExperience(experience, today));
    expect(deriveSkillExperienceCoverage([...experience, ...undated], skills, today)).toEqual(
      deriveSkillExperienceCoverage(experience, skills, today),
    );
  });
  it('maps coverage to five levels', () => {
    expect([0, 20, 40, 60, 80, 100].map(skillLevel)).toEqual([
      'Limited',
      'Developing',
      'Established',
      'Strong',
      'Extensive',
      'Extensive',
    ]);
  });
});

it('reproduces the December 2026 calibration', () => {
  const snapshot = structuredClone(experience);
  const gccs = (startDate: string, endDate?: string): ExperienceRole => ({
    ...role('GCCS', startDate, endDate, ['aws', 'typescript', 'python']),
    skillUsage: [
      { skill: 'aws', startDate, endDate, involvement: 'Core' },
      { skill: 'python', startDate, endDate, involvement: 'Occasional' },
      { skill: 'typescript', startDate, endDate, involvement: startDate === '2024-05' ? 'Core' : 'Regular' },
    ],
  });
  snapshot[0].projects[0].roles = [
    role('Research', '2013-07', '2013-12', ['java']),
    role('Development', '2014-01', '2016-04', ['python']),
    role('GOES-R', '2016-04', '2016-09', ['java']),
    role('Development', '2016-09', '2018-07', ['python']),
    role('RFIMS', '2018-07', '2019-06', ['aws', 'python']),
    role('RFIMS', '2019-06', '2021-08', ['aws', 'python', 'terraform']),
    role('Marketing', '2021-08', '2024-05', ['aws', 'python', 'typescript', 'java']),
    role('RFIMS', '2021-09', '2024-05', ['aws', 'python']),
    gccs('2024-05', '2025-06'),
    gccs('2025-06', '2026-07'),
    gccs('2026-07'),
  ];
  const coverage = deriveSkillExperienceCoverage(
    snapshot,
    new Set(['aws', 'typescript', 'python', 'java', 'terraform', 'kubernetes']),
    new Date('2026-12-01'),
  );
  expect(coverage.map((s) => [s.id, s.months, Number(s.score.toFixed(1))])).toEqual([
    ['aws', 102, 99.6],
    ['typescript', 65, 90.2],
    ['python', 152, 79.5],
    // The specified formula gives 52.142 for the recorded intervals, unlike #247’s 52.4.
    ['java', 46, 52.1],
    ['terraform', 27, 33.7],
  ]);
});

it('renders a stronger meter for Core use without changing duration', async () => {
  const container = await AstroContainer.create();
  const render = async (involvement: string) => {
    const copy = structuredClone(experience);
    const current = flattenExperienceRoles(copy)[0];
    current.skillUsage = [{ skill: 'typescript', startDate: '2024-01', involvement }];
    const skills = deriveSkillExperienceCoverage(copy, new Set(['typescript']), new Date('2024-06-01'));
    return container.renderToString(Coverage, { props: { groups: [{ name: 'Languages & frameworks', skills }] } });
  };
  const occasional = await render('Occasional');
  const core = await render('Core');
  for (const html of [occasional, core]) expect(html).toContain('2y 6m');
  expect(core).toContain('aria-valuetext="Extensive"');
  expect(occasional).toContain('aria-valuetext="Strong"');
});

function coverageFor(roles: ExperienceRole[]) {
  const copy = structuredClone(experience);
  copy[0].projects[0].roles = roles;
  return deriveSkillExperienceCoverage(copy, new Set(['python']), new Date('2026-12-01'));
}

it.each([
  ['2026-01', 4.61617],
  ['2025-12', 4.55823],
  ['2025-01', 3.99269],
  ['2024-12', 3.17092],
] as const)('scores a single month at %s', (date, score) => {
  expect(coverageFor([role('Short', date, date, ['python'])])[0].score).toBeCloseTo(score, 4);
});

it('keeps the strongest overlap, retirement and resumed use, excluding future evidence', () => {
  const retired = {
    ...role('Retired', '2020-01', undefined, ['python']),
    id: 'old',
    skillUsage: [{ skill: 'python', startDate: '2024-01', endDate: '2024-03', involvement: 'Core' }],
  };
  const overlap = { ...role('Overlap', '2024-02', '2024-03', ['python']), id: 'parallel' };
  const resumed = { ...role('Resumed', '2026-12', '2027-04', ['python']), id: 'new' };
  const future = { ...role('Future', '2027-01', undefined, ['python']), id: 'future' };
  expect(coverageFor([future])).toEqual([]);
  const [old] = coverageFor([retired]);
  expect(old).toMatchObject({ months: 3, lastUse: '2024-03' });
  expect(coverageFor([retired, overlap])[0].score).toBe(old.score);
  const [combined] = coverageFor([overlap, retired, resumed, future]);
  expect(combined).toMatchObject({ months: 4, lastUse: '2026-12', roleIds: ['parallel', 'old', 'new'] });
  expect(combined.score).toBeGreaterThan(old.score);
});

it('keeps EKS evidence distinct from Kubernetes in recorded work', () => {
  const coverage = deriveSkillExperienceCoverage(
    recorded,
    new Set(['amazon-eks', 'kubernetes']),
    new Date('2026-12-01'),
  );
  expect(coverage.map((skill) => skill.id)).toEqual(['amazon-eks']);
  expect(coverage[0].roleIds).toHaveLength(3);
});
