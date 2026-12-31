import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';

import Coverage from '../../components/resume/ExperienceSkillCoverage.astro';
import { experience as recorded } from './experience';
import type { ExperienceOrganization, ExperienceRole } from './experience';
import {
  deriveTechnicalEvidence,
  flattenExperienceRoles,
  orderRolesNewestFirst,
  familiarityLevel,
  yearsOfExperience,
} from './experience-coverage';
import { formatExpertise } from './index';
import type { CompetencyId } from './skills';

const role = (title: string, startDate: string, endDate?: string, competencies?: CompetencyId[]): ExperienceRole => ({
  title,
  startDate,
  endDate,
  competencies,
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
    expect(deriveTechnicalEvidence(experience, new Date('2024-06-15T00:00:00Z'))).toMatchObject([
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
            roles: [{ title: 'Undated role', competencies: ['python'] }],
          },
        ],
      },
    ];
    const today = new Date('2024-06-15T00:00:00Z');
    expect(yearsOfExperience(undated, today)).toBe(0);
    expect(deriveTechnicalEvidence(undated, today)).toEqual([]);
    expect(yearsOfExperience([...experience, ...undated], today)).toBe(yearsOfExperience(experience, today));
    expect(deriveTechnicalEvidence([...experience, ...undated], today)).toEqual(
      deriveTechnicalEvidence(experience, today),
    );
  });
  it('maps coverage to five levels', () => {
    expect([0, 20, 40, 60, 80, 100].map(familiarityLevel)).toEqual([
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
    competencyUsage: [
      { competency: 'aws', startDate, endDate, involvement: 'Core' },
      { competency: 'python', startDate, endDate, involvement: 'Occasional' },
      { competency: 'typescript', startDate, endDate, involvement: startDate === '2024-05' ? 'Core' : 'Regular' },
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
  const coverage = deriveTechnicalEvidence(snapshot, new Date('2026-12-01'));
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
    current.competencyUsage = [{ competency: 'typescript', startDate: '2024-01', involvement }];
    const skills = deriveTechnicalEvidence(copy, new Date('2024-06-01'));
    return container.renderToString(Coverage, {
      props: { groups: formatExpertise([{ name: 'Languages & frameworks', skills }]) },
    });
  };
  const occasional = await render('Occasional');
  const core = await render('Core');
  for (const html of [occasional, core]) expect(html).toContain('2 years, 6 months of experience');
  expect(core).toContain('aria-valuetext="Extensive"');
  expect(occasional).toContain('aria-valuetext="Strong"');
});

function coverageFor(roles: ExperienceRole[]) {
  const copy = structuredClone(experience);
  copy[0].projects[0].roles = roles;
  return deriveTechnicalEvidence(copy, new Date('2026-12-01'));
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
    competencyUsage: [{ competency: 'python', startDate: '2024-01', endDate: '2024-03', involvement: 'Core' }],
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

it('keeps incidental provisioning out of ratings and respects the testing transition', () => {
  const coverage = deriveTechnicalEvidence(recorded, new Date('2026-12-01'));
  expect(coverage.map((skill) => skill.id)).not.toContain('kubernetes');
  expect(coverage.find(({ id }) => id === 'jest')?.lastUse).toBe('2026-09');
  expect(coverage.find(({ id }) => id === 'vitest')?.months).toBe(4);
});

it('credits Amazon EKS work to the deputy and systems lead roles without counting the gap', () => {
  const deputy = flattenExperienceRoles(recorded).find(
    ({ title }) => title === 'Cloud Infrastructure Engineer and Deputy Lead',
  );
  expect(deputy?.competencyUsage).toContainEqual({
    competency: 'amazon-eks',
    involvement: 'Regular',
    startDate: '2024-05',
    endDate: '2025-06',
  });
  const coverage = deriveTechnicalEvidence(recorded, new Date('2026-12-01'));
  const systemsLead = flattenExperienceRoles(recorded).find(({ title }) => title === 'Support Services Systems Lead');
  const eks = coverage.find(({ id }) => id === 'amazon-eks');
  expect(eks).toMatchObject({ months: 20, lastUse: '2026-12' });
  expect(eks?.roleIds).toEqual(expect.arrayContaining([deputy?.id, systemsLead?.id]));
  expect(eks?.roleIds).toHaveLength(2);
});
