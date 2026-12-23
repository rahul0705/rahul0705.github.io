import { awards } from './awards';
import { basics } from './basics';
import { education } from './education';
import { experience as allExperience, experienceEntries } from './experience';
import {
  groupFeaturedSkills,
  skillLevel,
  deriveSkillExperienceCoverage,
  type SkillExperienceCoverage,
} from './experience-coverage';
import { interests } from './interests';
import { toResumeJson } from './json';
import { peakEngineers, scopeCount } from './leadership';
import { skillCatalog, type SkillId, validateSkillIds } from './skills';
import { toResumeMarkdown, toResumeText } from './text';

export interface SkillGroup {
  name: string;
  keywords: string[];
}

const skillGroups: SkillGroup[] = [
  { name: 'Languages', keywords: ['Spanish (fluent)'] },
  { name: 'Operating Systems', keywords: ['Windows', 'macOS', 'GNU/Linux'] },
  {
    name: 'Specializations',
    keywords: ['Automation', 'DevOps', 'Cloud', 'Embedded Systems', 'Networking', 'Security'],
  },
  {
    name: 'Relevant Coursework',
    keywords: [
      'Data Structures and Algorithms',
      'Computer Architecture',
      'Systems Programming',
      'Analysis of Algorithms',
      'Operating Systems',
      'Compilers',
      'Computer Networks',
      'Cryptography',
      'Information Systems',
      'Computer Security',
      'Relational Database Systems',
      'Programmatic Reverse Engineering of Binary Code',
    ],
  },
];

for (const { data } of experienceEntries) {
  for (const count of [data.teamSize, data.directReports, data.teamsLed]) if (count) scopeCount(count);
}
const leadership = experienceEntries
  .filter(({ data }) => data.leadershipHighlight?.trim())
  .sort((a, b) => b.data.startDate.getTime() - a.data.startDate.getTime())
  .slice(0, 4)
  .map(({ data }) => data.leadershipHighlight ?? '');
const engineersLed = peakEngineers(experienceEntries.map(({ data }) => data.engineersLed));
const experience = allExperience.filter((org) => org.classification !== 'Independent');
const independentProjects = allExperience.filter((org) => org.classification === 'Independent');
export const resume = {
  leadership,
  engineersLed,
  basics,
  experience,
  independentProjects,
  education,
  skills: skillGroups,
  awards,
  interests,
};

for (const entry of education) validateSkillIds(entry.skills ?? [], `education entry ${entry.title}`);

const trackedSkills = new Set<SkillId>(
  Object.entries(skillCatalog)
    .filter(([, skill]) => skill.trackExperienceCoverage || skill.featured)
    .map(([skillId]) => skillId),
);

export const experienceSkillCoverage: SkillExperienceCoverage[] = deriveSkillExperienceCoverage(
  allExperience,
  trackedSkills,
  new Date(),
);

export const featuredSkillGroups = groupFeaturedSkills(
  experienceSkillCoverage,
  new Set(Object.keys(skillCatalog).filter((id) => skillCatalog[id].featured)),
);

export const resumeJson = toResumeJson({
  leadership,
  basics,
  experience,
  independentProjects,
  education,
  skillGroups,
  recognitions: awards,
  experienceSkillCoverage,
  interests,
});

const duration = new Intl.DurationFormat('en', { style: 'narrow' });
export const expertise = featuredSkillGroups.map((group) => ({
  name: group.name,
  skills: group.skills.map((skill) => ({
    ...skill,
    level: skillLevel(skill.score),
    duration: duration.format({ years: Math.floor(skill.months / 12), months: skill.months % 12 }),
    references: experienceEntries
      .filter((entry) => skill.roleIds.includes(entry.id))
      .map(({ id, data }) => ({ id, project: data.project })),
  })),
}));

const resumeTextInput = {
  expertise,
  leadership,
  basics,
  experience,
  independentProjects,
  education,
  skillGroups,
  recognitions: awards,
  interests,
};

export const resumeText = toResumeText(resumeTextInput);
export const resumeMarkdown = toResumeMarkdown(resumeTextInput);
