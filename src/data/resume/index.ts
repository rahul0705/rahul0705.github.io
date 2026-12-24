import { awards } from './awards';
import { basics } from './basics';
import { education } from './education';
import { referenceMonth, experience as allExperience, experienceEntries } from './experience';
import {
  groupFeaturedSkills,
  skillLevel,
  deriveSkillExperienceCoverage,
  type SkillExperienceCoverage,
} from './experience-coverage';
import { interests } from './interests';
import { toResumeJson } from './json';
import { peakEngineers, scopeCount } from './leadership';
import { skillCatalog, validateSkillIds } from './skills';
import { toResumeMarkdown, toResumeText } from './text';
import { readTraining } from './training';
import trainingData from './training.json';

export interface SkillGroup {
  name: string;
  keywords: string[];
}

const additionalCompetencies: SkillGroup[] = [
  { name: 'Languages', keywords: ['Spanish (fluent)'] },
  { name: 'Operating Systems', keywords: ['Windows', 'macOS', 'GNU/Linux'] },
];

const skillGroups: SkillGroup[] = [
  ...additionalCompetencies,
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
const training = readTraining(trainingData);
export const resume = {
  leadership,
  engineersLed,
  basics,
  experience,
  independentProjects,
  education,
  training,
  skills: additionalCompetencies,
  awards,
  interests,
};

for (const entry of education) validateSkillIds(entry.skills ?? [], `education entry ${entry.title}`);

const experienceSkillCoverage: SkillExperienceCoverage[] = deriveSkillExperienceCoverage(allExperience, referenceMonth);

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
  training,
  skillGroups,
  recognitions: awards,
  experienceSkillCoverage,
  interests,
});

const duration = new Intl.DurationFormat('en', { style: 'narrow' });
export const formatExpertise = (groups: typeof featuredSkillGroups) =>
  groups.map((group) => ({
    name: group.name,
    skills: group.skills.map((skill) => ({
      ...skill,
      level: skillLevel(skill.score),
      duration: duration.format({ years: Math.floor(skill.months / 12), months: skill.months % 12 }),
      relatedServices: experienceSkillCoverage.filter(
        (service) =>
          skillCatalog[skill.id].relatedServices?.includes(service.id) &&
          !skillCatalog[service.id].featured &&
          service.roleIds.some((id) => skill.roleIds.includes(id)),
      ),
      references: experienceEntries
        .filter((entry) => skill.roleIds.includes(entry.id))
        .map(({ id, data }) => ({
          id,
          accomplishments: data.accomplishments?.filter((item) => item.skills?.includes(skill.id)),
          project: data.project,
          organization: data.organization,
          title: data.title,
        })),
    })),
  }));

export const expertise = formatExpertise(featuredSkillGroups);

const resumeTextInput = {
  expertise,
  leadership,
  basics,
  experience,
  independentProjects,
  education,
  training,
  skillGroups: additionalCompetencies,
  recognitions: awards,
  interests,
};

export const resumeText = toResumeText(resumeTextInput);
export const resumeMarkdown = toResumeMarkdown(resumeTextInput);
