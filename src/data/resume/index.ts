import { awards } from './awards';
import { basics } from './basics';
import { education } from './education';
import { referenceMonth, experience as allExperience, experienceEntries } from './experience';
import {
  groupFeaturedExpertise,
  familiarityLevel,
  deriveTechnicalEvidence,
  type TechnicalEvidence,
} from './experience-coverage';
import { interests } from './interests';
import { toResumeJson } from './json';
import { peakEngineers, scopeCount } from './leadership';
import { competencyCatalog, validateCompetencyIds } from './skills';
import { toResumeMarkdown, toResumeText } from './text';
import { readTraining } from './training';
import trainingData from './training.json';

export interface CompetencyGroup {
  name: string;
  keywords: string[];
}

const additionalCompetencies: CompetencyGroup[] = [
  { name: 'Languages', keywords: ['Spanish (fluent)'] },
  { name: 'Operating Systems', keywords: ['Windows', 'macOS', 'GNU/Linux'] },
];

const competencyGroups: CompetencyGroup[] = [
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
  competencies: additionalCompetencies,
  awards,
  interests,
};

for (const entry of education) validateCompetencyIds(entry.skills ?? [], `education entry ${entry.title}`);

const technicalEvidence: TechnicalEvidence[] = deriveTechnicalEvidence(allExperience, referenceMonth);

export const featuredExpertise = groupFeaturedExpertise(
  technicalEvidence,
  new Set(Object.keys(competencyCatalog).filter((id) => competencyCatalog[id].featured)),
);

export const resumeJson = toResumeJson({
  leadership,
  basics,
  experience,
  independentProjects,
  education,
  training,
  competencyGroups,
  recognitions: awards,
  technicalEvidence,
  interests,
});

const duration = new Intl.DurationFormat('en', { style: 'narrow' });
export const formatExpertise = (groups: typeof featuredExpertise) =>
  groups.map((group) => ({
    name: group.name,
    skills: group.skills.map((skill) => ({
      ...skill,
      level: familiarityLevel(skill.score),
      duration: duration.format({ years: Math.floor(skill.months / 12), months: skill.months % 12 }),
      relatedServices: technicalEvidence.filter(
        (service) =>
          competencyCatalog[skill.id].relatedServices?.includes(service.id) &&
          !competencyCatalog[service.id].featured &&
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

export const expertise = formatExpertise(featuredExpertise);

const resumeTextInput = {
  expertise,
  leadership,
  basics,
  experience,
  independentProjects,
  education,
  training,
  competencyGroups: additionalCompetencies,
  recognitions: awards,
  interests,
};

export const resumeText = toResumeText(resumeTextInput);
export const resumeMarkdown = toResumeMarkdown(resumeTextInput);
