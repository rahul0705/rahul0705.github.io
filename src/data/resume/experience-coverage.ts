import type { CompetencyCategory } from '../../config/skill-categories';
import type { ExperienceOrganization, ExperienceRole } from './experience';
import { isTechnical, competencyCatalog, type CompetencyId } from './skills';

export interface TechnicalEvidence {
  name: string;
  category: CompetencyCategory;
  months: number;
  id: CompetencyId;
  score: number;
  roleIds: string[];
  lastUse: string;
}

export const monthIndex = (date: string) => {
  const [year, month] = date.split('-').map(Number);
  return year * 12 + month - 1;
};

export const flattenExperienceRoles = (experience: ExperienceOrganization[]): ExperienceRole[] =>
  experience.flatMap((organization) => organization.projects.flatMap((project) => project.roles));

const hasStartDate = (role: ExperienceRole): role is ExperienceRole & { startDate: string } => Boolean(role.startDate);

export const yearsOfExperience = (experience: ExperienceOrganization[], currentDate = new Date()) => {
  const roles = flattenExperienceRoles(experience).filter(hasStartDate);
  if (roles.length === 0) return 0;
  const firstMonth = Math.min(...roles.map((role) => monthIndex(role.startDate)));
  const currentMonth = currentDate.getUTCFullYear() * 12 + currentDate.getUTCMonth();
  return Math.floor((currentMonth - firstMonth + 1) / 12);
};

export const orderRolesNewestFirst = (roles: ExperienceRole[]) =>
  [...roles].sort((a, b) => (b.startDate ?? '').localeCompare(a.startDate ?? ''));

const retention = (age: number) => 0.5 ** (Math.max(0, age - 11) / 48);

export const deriveTechnicalEvidence = (
  experience: ExperienceOrganization[],
  currentDate: Date,
): TechnicalEvidence[] => {
  const current = currentDate.getUTCFullYear() * 12 + currentDate.getUTCMonth();
  const evidence = new Map<CompetencyId, { weights: Map<number, number>; roleIds: string[] }>();
  for (const role of flattenExperienceRoles(experience).filter(hasStartDate)) {
    for (const skill of new Set([
      ...(role.competencies ?? []),
      ...(role.competencyUsage ?? []).map((item) => item.competency),
    ])) {
      if (!isTechnical(skill)) continue;
      const usage = role.competencyUsage?.find((item) => item.competency === skill);
      const start = monthIndex(usage?.startDate ?? role.startDate);
      const endDate = usage?.endDate ?? role.endDate;
      const end = endDate ? Math.min(current, monthIndex(endDate)) : current;
      if (start > end) continue;
      const weight = usage?.involvement === 'Core' ? 1.5 : usage?.involvement === 'Occasional' ? 0.5 : 1;
      let data = evidence.get(skill);
      if (!data) {
        data = { weights: new Map(), roleIds: [] };
        evidence.set(skill, data);
      }
      if (role.id) data.roleIds.push(role.id);
      for (let month = start; month <= end; month++)
        data.weights.set(month, Math.max(weight, data.weights.get(month) ?? 0));
    }
  }
  return [...evidence]
    .map(([id, { weights, roleIds }]) => {
      let weighted = 0;
      let recent = 0;
      for (const [month, weight] of weights) {
        const age = current - month;
        weighted += weight * (0.4 + 0.6 * retention(age));
        if (age < 24) recent += weight;
      }
      const last = Math.max(...weights.keys());
      const score =
        (70 * (1 - Math.exp(-weighted / 18)) + (30 * recent) / 36) * (0.6 + 0.4 * retention(current - last));
      const { name, category } = competencyCatalog[id];
      return {
        id,
        name,
        category,
        roleIds,
        months: weights.size,
        score,
        lastUse: new Date(Date.UTC(Math.floor(last / 12), last % 12)).toISOString().slice(0, 7),
      };
    })
    .sort(compareEvidence);
};

export const familiarityLevel = (score: number) => {
  if (score >= 80) return 'Extensive';
  if (score >= 60) return 'Strong';
  if (score >= 40) return 'Established';
  if (score >= 20) return 'Developing';
  return 'Limited';
};

const compareEvidence = (a: TechnicalEvidence, b: TechnicalEvidence) =>
  b.score - a.score || b.months - a.months || a.name.localeCompare(b.name);

export const groupFeaturedExpertise = (coverage: TechnicalEvidence[], featured: ReadonlySet<CompetencyId>) => {
  const selected = coverage.filter((skill) => featured.has(skill.id)).sort(compareEvidence);
  for (const id of featured)
    if (!selected.some((skill) => skill.id === id && skill.roleIds.length))
      throw new Error(`Unsupported featured skill: ${id}`);
  return [
    { name: 'Languages & frameworks', skills: selected.filter((skill) => skill.category === 'languages-frameworks') },
    {
      name: 'Infrastructure & automation',
      skills: selected.filter((skill) => skill.category !== 'languages-frameworks'),
    },
  ].filter((group) => group.skills.length);
};
