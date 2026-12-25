import { siteURL } from '../../lib/site-url';
import type { Recognition } from './awards';
import type { ResumeBasics } from './basics';
import type { EducationEntry } from './education';
import { orderedRoles, type ExperienceOrganization } from './experience';
import type { TechnicalEvidence } from './experience-coverage';
import type { CompetencyGroup } from './index';
import type { ResumeInterest } from './interests';
import { competencyCatalog } from './skills';
import type { Training } from './training';

interface ResumeJsonInput {
  leadership?: string[];
  basics: ResumeBasics;
  experience: ExperienceOrganization[];
  independentProjects?: ExperienceOrganization[];
  training?: Training;
  education: EducationEntry[];
  competencyGroups: CompetencyGroup[];
  recognitions: Recognition[];
  technicalEvidence: TechnicalEvidence[];
  interests: ResumeInterest[];
}

export const toResumeJson = ({
  leadership = [],
  basics,
  experience,
  independentProjects = [],
  training = { certifications: [], courses: [] },
  education,
  competencyGroups,
  recognitions,
  technicalEvidence,
  interests,
}: ResumeJsonInput) => ({
  leadership,
  basics: {
    name: basics.name,
    label: basics.label,
    summary: basics.summary,
    email: basics.email,
    url: basics.url,
    profiles: basics.profiles,
  },
  experienceProjects: [...experience, ...independentProjects].flatMap((org) =>
    org.projects
      .filter((project) => project.id)
      .map(({ roles, ...project }) => ({
        ...project,
        organizationId: org.id,
        roleIds: roles.map((role) => role.id),
        additionalInformation: [
          ...project.additionalInformation,
          ...roles.flatMap((role) => role.accomplishments?.flatMap((item) => item.references ?? []) ?? []),
        ],
      })),
  ),
  work: orderedRoles(experience).map(({ organization, role }) => ({
    id: role.id,
    name: organization.name,
    position: role.title,
    url: organization.href,
    startDate: role.startDate,
    endDate: role.endDate,
    summary: role.description,
    highlights: role.highlights,
    skills: role.competencies?.map((skill) => competencyCatalog[skill].name),
  })),
  projects: orderedRoles(independentProjects).map(({ organization: org, project, role }) => ({
    id: role.id,
    name: project.name,
    entity: org.name || undefined,
    roles: role.title ? [role.title] : undefined,
    url: project.href,
    startDate: role.startDate,
    endDate: role.endDate,
    description: role.description,
    highlights: role.highlights,
    keywords: role.competencies?.map((skill) => competencyCatalog[skill].name),
  })),
  ...(training.certifications.length
    ? {
        certificates: training.certifications.map(({ title, issued, ...rest }) => ({
          name: title,
          date: issued,
          ...rest,
        })),
      }
    : {}),
  ...(training.courses.length ? { continuingEducation: training.courses } : {}),
  education: education.map((entry) => ({
    institution: entry.title,
    url: entry.href,
    area: entry.subtitle,
    endDate: entry.endDate,
  })),
  skillEvidence: technicalEvidence.map((skill) => ({
    ...skill,
    featured: Boolean(competencyCatalog[skill.id].featured),
  })),
  skills: [
    { name: 'Programming and tooling', keywords: technicalEvidence.map((skill) => skill.name) },
    ...competencyGroups.map((group) => ({ name: group.name, keywords: group.keywords })),
  ],
  awards: recognitions.map((recognition) => ({
    title: recognition.title,
    date: recognition.date,
    summary: recognition.description,
    highlights: recognition.highlights,
    url: recognition.href ? siteURL(recognition.href) : undefined,
  })),
  interests: interests.map((interest) => ({
    name: interest.name,
    ...(interest.keywords && interest.keywords.length > 0 ? { keywords: interest.keywords } : {}),
  })),
  meta: { canonical: 'https://jsonresume.org/schema', version: '1.0.0', lastModified: '2026-08-12' },
});
