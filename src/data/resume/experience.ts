import { getCollection, type CollectionEntry } from 'astro:content';

import type { ContentLink } from '../../lib/content-link';
import { monthIndex } from './experience-coverage';
import { type FinancialScopeId, validateFinancialScopeIds } from './financial-scopes';
import { isTechnical, competencyCatalog, type CompetencyId, validateCompetencyIds } from './skills';

export interface ExperienceRole {
  id?: string;
  title: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  highlights?: string[];
  accomplishments?: ExperienceEntry['data']['accomplishments'];
  badges?: CompetencyId[];
  competencies?: CompetencyId[];
  competencyUsage?: { competency: CompetencyId; involvement: string; startDate: string; endDate?: string }[];
}

export interface ExperienceProject {
  relatedProject?: { id: string; organization: string; name: string };
  id?: string;
  mission?: string;
  audience?: string;
  constraints?: string;
  name: string;
  href?: string;
  additionalInformation: ContentLink[];
  financialScopeIds: FinancialScopeId[];
  roles: ExperienceRole[];
}

export function projectContext(project: ExperienceProject, role: ExperienceRole) {
  return project.roles[0] === role
    ? [project.mission, project.audience, project.constraints].filter(Boolean).join(' ')
    : '';
}

export interface ExperienceOrganization {
  id?: string;
  classification?: string;
  name: string;
  href?: string;
  projects: ExperienceProject[];
}

type ExperienceEntry = CollectionEntry<'experience'>;

const toResumeMonth = (date: Date) => date.toISOString().slice(0, 7);

export const referenceMonth = new Date();

export function selectRoleBadges(usage: NonNullable<ExperienceRole['competencyUsage']>, asOf: Date) {
  const current = asOf.getUTCFullYear() * 12 + asOf.getUTCMonth();
  const byName = (a: CompetencyId, b: CompetencyId) =>
    competencyCatalog[a].name.localeCompare(competencyCatalog[b].name, 'en');
  const candidates = usage
    .filter(
      ({ competency, involvement, startDate }) =>
        isTechnical(competency) && involvement !== 'Occasional' && monthIndex(startDate) <= current,
    )
    .map(({ competency, involvement, startDate, endDate }) => ({
      competency,
      core: involvement === 'Core',
      featured: !!competencyCatalog[competency].featured,
      months: Math.min(current, endDate ? monthIndex(endDate) : current) - monthIndex(startDate) + 1,
    }))
    .sort(
      (a, b) =>
        Number(b.core) - Number(a.core) ||
        Number(b.featured) - Number(a.featured) ||
        b.months - a.months ||
        byName(a.competency, b.competency),
    );
  // Keep up to six Core items. Use Regular items only to fill the first four slots.
  return candidates
    .filter(({ core }, index) => index < 6 && (core || index < 4))
    .map(({ competency }) => competency)
    .sort(byName);
}

const roleFromEntry = (entry: ExperienceEntry): ExperienceRole => {
  validateCompetencyIds(entry.data.skills, entry.id);
  const accomplishments = entry.data.accomplishments ?? [];
  byId(accomplishments);
  for (const { id, text, skills, references } of accomplishments) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || !text.trim())
      throw new Error('Invalid accomplishment in ' + entry.id);
    if (skills?.some((skill) => !entry.data.skills.includes(skill)))
      throw new Error('Unselected accomplishment skill in ' + entry.id);
    for (const { label, url } of references ?? []) {
      if (!label.trim() || !URL.canParse(url) || new URL(url).protocol !== 'https:')
        throw new Error('Invalid accomplishment reference in ' + entry.id);
    }
  }
  const details = new Map((entry.data.skillDetails ?? []).map((detail) => [detail.skill, detail]));
  if (
    details.size !== (entry.data.skillDetails?.length ?? 0) ||
    [...details.keys()].some((skill) => !entry.data.skills.includes(skill))
  ) {
    throw new Error(`Expected unique details for selected skills in ${entry.id}`);
  }

  const competencyUsage = entry.data.skills.map((skill) => {
    const detail = details.get(skill);
    const start = detail?.startDate ?? entry.data.startDate;
    const end = detail?.endDate ?? entry.data.endDate;
    if (start < entry.data.startDate || (end && (end < start || (entry.data.endDate && end > entry.data.endDate))))
      throw new Error(`Invalid dates for ${skill} in ${entry.id}`);
    return {
      competency: skill,
      involvement: detail?.involvement ?? 'Regular',
      startDate: toResumeMonth(start),
      endDate: end ? toResumeMonth(end) : undefined,
    };
  });
  const badges = selectRoleBadges(competencyUsage, referenceMonth);

  return {
    id: entry.id,
    title: entry.data.title ?? '',
    startDate: toResumeMonth(entry.data.startDate),
    endDate: entry.data.endDate ? toResumeMonth(entry.data.endDate) : undefined,
    description: entry.data.description,
    accomplishments,
    highlights: [...accomplishments.map((item) => item.text), ...entry.data.highlights],
    competencies: entry.data.skills,
    badges,
    competencyUsage,
  };
};

const financialScopeIdsFromEntries = (entries: ExperienceEntry[]): FinancialScopeId[] => {
  entries.forEach((entry) => validateFinancialScopeIds(entry.data.financialScopeIds ?? [], entry.id));
  const ids = entries.flatMap((entry) => entry.data.financialScopeIds ?? []);

  return [...new Set(ids)];
};

type ResolvedEntry = ExperienceEntry & {
  data: {
    organization: string;
    project: string;
    organizationId?: string;
    mission?: string;
    audience?: string;
    constraints?: string;
  };
};
const groupExperienceEntries = (entries: ResolvedEntry[]): ExperienceOrganization[] => {
  const organizations: ExperienceOrganization[] = [];

  for (const { entry, role } of entries
    .map((entry) => ({ entry, role: roleFromEntry(entry) }))
    .sort((a, b) => latestActivity(a.role, b.role))) {
    const classification = entry.data.classification ?? 'Employment';
    let organization = organizations.find(
      (candidate) =>
        (entry.data.organizationId && candidate.id
          ? candidate.id === entry.data.organizationId
          : candidate.name === entry.data.organization) && candidate.classification === classification,
    );
    if (!organization) {
      organization = {
        id: entry.data.organizationId,
        classification,
        name: entry.data.organization,
        href: entry.data.organizationUrl,
        projects: [],
      };
      organizations.push(organization);
    }

    if (organization.href !== entry.data.organizationUrl)
      throw new Error('Conflicting organization metadata in ' + entry.id);
    organization.id ??= entry.data.organizationId;
    let project = organization.projects.find((candidate) =>
      candidate.id || entry.data.projectId
        ? candidate.id === entry.data.projectId
        : candidate.name === entry.data.project,
    );
    if (!project) {
      project = {
        id: entry.data.projectId,
        mission: entry.data.mission,
        audience: entry.data.audience,
        constraints: entry.data.constraints,
        name: entry.data.project,
        href: entry.data.projectUrl,
        additionalInformation: entry.data.additionalInformation ?? [],
        financialScopeIds: [...(entry.data.financialScopeIds ?? [])],
        roles: [],
      };
      organization.projects.push(project);
    } else if (
      project.href !== entry.data.projectUrl ||
      JSON.stringify(project.additionalInformation) !== JSON.stringify(entry.data.additionalInformation ?? [])
    ) {
      throw new Error(`Conflicting project metadata for ${entry.data.organization} / ${entry.data.project}`);
    }

    for (const id of entry.data.financialScopeIds ?? []) {
      if (!project.financialScopeIds.includes(id)) {
        project.financialScopeIds.push(id);
      }
    }

    project.roles.push(role);
  }

  return organizations;
};

function byId<T extends { id: string }>(records: T[]) {
  const index = new Map(records.map((record) => [record.id, record]));
  if (index.size !== records.length) throw new Error('Duplicate experience ID');
  return index;
}
export const publishedExperience = (
  entries: ExperienceEntry[],
  projects: CollectionEntry<'projects'>[] = [],
  organizations: CollectionEntry<'organizations'>[] = [],
) => {
  byId(entries);
  const owners = byId(organizations);
  const catalog = byId(projects);
  for (const { id, data } of projects) {
    if (data.organizationId && !owners.has(data.organizationId)) throw new Error('Unknown organization in ' + id);
    validateFinancialScopeIds(data.financialScopeIds ?? [], id);
  }
  const resolved: ResolvedEntry[] = [];
  for (const entry of entries) {
    const { data, id } = entry;
    const independent = data.classification === 'Independent';
    if (!independent && !data.title?.trim()) throw new Error('Missing role title in ' + id);
    if (!data.projectId) {
      if ((!independent && !data.organization) || !data.project)
        throw new Error('Missing organization or project in ' + id);
      resolved.push({ ...entry, data: { ...data, organization: data.organization ?? '', project: data.project } });
      continue;
    }
    if (
      data.organization ||
      data.organizationUrl ||
      data.project ||
      data.projectUrl ||
      data.additionalInformation?.length ||
      data.financialScopeIds?.length
    )
      throw new Error('Conflicting project fields in ' + id);
    const project = catalog.get(data.projectId)?.data;
    if (!project) throw new Error('Unknown project in ' + id);
    const owner = project.organizationId ? owners.get(project.organizationId)?.data : undefined;
    if (!owner && !independent) throw new Error('Missing organization in ' + id);
    if (owner?.hidden || owner?.draft || project.hidden || project.draft) continue;
    const { organizationId, mission, audience, constraints, projectUrl, additionalInformation, financialScopeIds } =
      project;
    resolved.push({
      ...entry,
      data: {
        ...data,
        organizationId,
        organization: owner?.name ?? '',
        organizationUrl: owner?.organizationUrl,
        project: project.name,
        mission,
        audience,
        constraints,
        projectUrl,
        additionalInformation,
        financialScopeIds: financialScopeIds ?? [],
      },
    });
  }
  const published = resolved.filter(
    ({ data }) =>
      !data.draft &&
      (data.publication === 'Selected' ||
        ((data.publication ?? 'Automatic') === 'Automatic' && (data.classification ?? 'Employment') === 'Employment')),
  );
  const experience = groupExperienceEntries(published);
  const visible = new Map(
    experience.flatMap((org) => org.projects.map((project) => [project.id, { project, org }] as const)),
  );
  for (const [id, { project }] of visible) {
    if (!id) continue;
    const target = catalog.get(id)?.data.relatedProjectId;
    if (!target) continue;
    if (!catalog.has(target) || target === id) throw new Error('Invalid related project in ' + id);
    const related = visible.get(target);
    if (related) project.relatedProject = { id: target, organization: related.org.name, name: related.project.name };
  }
  return {
    experienceEntries: published,
    experienceFinancialScopeIds: financialScopeIdsFromEntries(published),
    experience,
  };
};
export const { experienceEntries, experienceFinancialScopeIds, experience } = publishedExperience(
  await getCollection('experience'),
  await getCollection('projects'),
  await getCollection('organizations'),
);

export function latestActivity(a: ExperienceRole, b: ExperienceRole) {
  return (
    (b.endDate ?? (b.startDate ? 'Present' : '')).localeCompare(a.endDate ?? (a.startDate ? 'Present' : '')) ||
    (b.startDate ?? '').localeCompare(a.startDate ?? '') ||
    (a.id ?? '').localeCompare(b.id ?? '')
  );
}

export const orderedRoles = (experience: ExperienceOrganization[]) =>
  experience
    .flatMap((organization) =>
      organization.projects.flatMap((project) => project.roles.map((role) => ({ organization, project, role }))),
    )
    .sort((a, b) => latestActivity(a.role, b.role));
