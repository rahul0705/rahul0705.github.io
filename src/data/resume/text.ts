import { slug } from 'github-slugger';

import { siteURL } from '../../lib/site-url';
import type { Recognition } from './awards';
import type { ResumeBasics } from './basics';
import type { EducationEntry } from './education';
import {
  orderedRoles,
  projectContext,
  type ExperienceOrganization,
  type ExperienceProject,
  type ExperienceRole,
} from './experience';
import type { ResumeInterest } from './interests';
import { competencyCatalog } from './skills';
import { trainingSections, type Training } from './training';

interface ResumeTextInput {
  expertise?: typeof import('./index').expertise;
  leadership?: string[];
  basics: ResumeBasics;
  experience: ExperienceOrganization[];
  independentProjects?: ExperienceOrganization[];
  training?: Training;
  education: EducationEntry[];
  competencyGroups: Array<{ name: string; keywords: string[] }>;
  recognitions: Recognition[];
  interests: ResumeInterest[];
}

const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const formatDate = (value?: string) => {
  if (!value) return undefined;

  const [year, month] = value.split('-');
  const monthName = month ? monthNames[Number(month) - 1] : undefined;

  return monthName ? `${monthName} ${year}` : year;
};

const formatPeriod = (entry: { startDate?: string; endDate?: string }) => {
  const start = formatDate(entry.startDate);
  const end = entry.endDate ? formatDate(entry.endDate) : entry.startDate ? 'Present' : undefined;

  return [start, end].filter(Boolean).join(' - ');
};

const formatYearPeriod = (entry: { startDate?: string; endDate?: string }) => {
  const start = entry.startDate?.split('-')[0];
  const end = entry.endDate?.split('-')[0] ?? (entry.startDate ? 'Present' : undefined);

  return [start, end].filter(Boolean).join('–');
};

const section = (title: string, content: string[]) =>
  content.length > 0 ? [title, ...content].join('\n\n') : undefined;

const markdownLineLength = 120;

const wrapMarkdown = (value: string, firstPrefix = '', continuationPrefix = '') => {
  const words = value.split(/\s+/);
  const lines: string[] = [];
  let line = firstPrefix;

  words.forEach((word) => {
    const separator = line === firstPrefix || line === continuationPrefix ? '' : ' ';

    if (`${line}${separator}${word}`.length > markdownLineLength && line !== firstPrefix) {
      lines.push(line);
      line = `${continuationPrefix}${word}`;
    } else {
      line = `${line}${separator}${word}`;
    }
  });

  if (line) lines.push(line);

  return lines.join('\n');
};

const roleHighlights = (role: ExperienceRole, markdown: boolean) =>
  role.highlights
    ?.map((highlight, index) => {
      const links = role.accomplishments?.[index]?.references?.map(({ label, url }) =>
        markdown ? `[${label}](${siteURL(url)})` : `${label} (${siteURL(url)})`,
      );
      const value = [highlight, ...(links ?? [])].join(' ');
      return markdown ? wrapMarkdown(value, '- ', '  ') : `- ${value}`;
    })
    .join('\n');

const roleText = (organization: ExperienceOrganization, projectData: ExperienceProject, role: ExperienceRole) => {
  const project = projectData.name;

  return [
    role.title,
    [organization.name, project].filter(Boolean).join(' | '),
    projectData.href ? siteURL(projectData.href) : undefined,
    formatPeriod(role),
    projectContext(projectData, role),
    projectData.relatedProject && projectData.roles[0] === role
      ? `Related work: ${[projectData.relatedProject.name, projectData.relatedProject.organization].filter(Boolean).join(' · ')}`
      : undefined,
    role.description,
    roleHighlights(role, false),
    role.badges && role.badges.length > 0
      ? `Technologies: ${role.badges.map((skill) => competencyCatalog[skill].name).join(', ')}`
      : undefined,
    projectData.additionalInformation.length
      ? `Additional information: ${projectData.additionalInformation.map((output) => `${output.label} (${siteURL(output.url)})`).join(', ')}`
      : undefined,
  ]
    .filter(Boolean)
    .join('\n');
};

const roleMarkdown = (
  relatedAnchor: string | undefined,
  organization: ExperienceOrganization,
  projectData: ExperienceProject,
  role: ExperienceRole,
) => {
  const project = projectData.name;

  return [
    `### ${role.title ? role.title + ': ' : ''}${
      projectData.href ? `[${project}](${siteURL(projectData.href)})` : project
    }${formatYearPeriod(role) ? ` (${formatYearPeriod(role)})` : ''}`,
    organization.name ? `Organization: **${organization.name}**` : undefined,
    formatPeriod(role),
    wrapMarkdown(projectContext(projectData, role)),
    relatedAnchor && projectData.relatedProject && projectData.roles[0] === role
      ? `Related work: [${[projectData.relatedProject.name, projectData.relatedProject.organization].filter(Boolean).join(' · ')}](#${relatedAnchor})`
      : undefined,
    role.description ? wrapMarkdown(role.description) : undefined,
    roleHighlights(role, true),
    role.badges && role.badges.length > 0
      ? wrapMarkdown(`**Technologies:** ${role.badges.map((skill) => competencyCatalog[skill].name).join(', ')}`)
      : undefined,
    projectData.additionalInformation.length
      ? wrapMarkdown(
          `**Additional information:** ${projectData.additionalInformation
            .map((output) => `[${output.label}](${siteURL(output.url)})`)
            .join(', ')}`,
        )
      : undefined,
  ]
    .filter(Boolean)
    .join('\n\n');
};

export const toResumeText = ({
  expertise = [],
  leadership = [],
  basics,
  experience,
  independentProjects = [],
  training = { certifications: [], courses: [] },
  education,
  competencyGroups,
  recognitions,
  interests,
}: ResumeTextInput) => {
  const contact = [
    basics.email,
    basics.url,
    ...basics.profiles.map((profile) => `${profile.network}: ${profile.url}`),
  ].filter(Boolean);
  const experienceContent = (organizations: ExperienceOrganization[]) =>
    orderedRoles(organizations).map(({ organization, project, role }) => roleText(organization, project, role));
  const educationContent = education.map((entry) =>
    [entry.title, entry.subtitle, formatPeriod(entry)].filter(Boolean).join('\n'),
  );
  const skillContent = competencyGroups.map((group) => `${group.name}: ${group.keywords.join(', ')}`);
  const awardContent = recognitions.map((recognition) =>
    [
      recognition.title,
      recognition.date,
      recognition.description,
      recognition.highlights?.map((highlight) => `- ${highlight}`).join('\n'),
    ]
      .filter(Boolean)
      .join('\n'),
  );
  const interestContent = interests.map((interest) =>
    [interest.name, interest.keywords?.join(', ')].filter(Boolean).join(': '),
  );

  return [
    basics.name,
    basics.label,
    contact.join('\n'),
    basics.summary,
    section('CURRENTLY EXPLORING', interestContent),
    section(
      'TECHNICAL LEADERSHIP AND DELIVERY',
      leadership.map((line) => '- ' + line),
    ),
    section(
      'TECHNICAL EXPERTISE',
      expertise.map((group) =>
        [
          group.name,
          ...group.skills.map(
            (skill) =>
              `${skill.name}: ${skill.level}, ${skill.duration} — ${[...new Set(skill.references.map((ref) => ref.project))].join(', ')}`,
          ),
        ].join('\n'),
      ),
    ),
    section('EXPERIENCE', experienceContent(experience)),
    section('SELECTED INDEPENDENT PROJECTS', experienceContent(independentProjects)),
    section('EDUCATION', educationContent),
    ...trainingSections(training).map(({ heading, items }) =>
      section(
        heading.toUpperCase(),
        items.map(({ text, url }) => text + (url ? ' ' + url : '')),
      ),
    ),
    section('ADDITIONAL COMPETENCIES', skillContent),
    section('AWARDS AND ACTIVITIES', awardContent),
  ]
    .filter(Boolean)
    .join('\n\n');
};

export const toResumeMarkdown = ({
  expertise = [],
  leadership = [],
  basics,
  experience,
  independentProjects = [],
  training = { certifications: [], courses: [] },
  education,
  competencyGroups,
  recognitions,
  interests,
}: ResumeTextInput) => {
  const anchors = new Map(
    orderedRoles([...experience, ...independentProjects]).map(({ role, project }) => [
      role.id,
      slug(`${role.title ? role.title + ': ' : ''}${project.name} (${formatYearPeriod(role)})`.trim()),
    ]),
  );
  const projectAnchors = new Map(
    [...experience, ...independentProjects].flatMap((org) =>
      org.projects.map((project) => [project.id, anchors.get(project.roles[0]?.id)] as const),
    ),
  );
  const contact = [
    basics.email && `[${basics.email}](mailto:${basics.email})`,
    basics.url && `[${basics.url}](${basics.url})`,
    ...basics.profiles.map((profile) => `[${profile.network}](${profile.url})`),
  ].filter(Boolean);
  const experienceContent = (organizations: ExperienceOrganization[]) =>
    orderedRoles(organizations).map(({ organization, project, role }) =>
      roleMarkdown(
        project.relatedProject && projectAnchors.get(project.relatedProject.id),
        organization,
        project,
        role,
      ),
    );
  const educationContent = education.map((entry) =>
    [`### ${entry.href ? `[${entry.title}](${entry.href})` : entry.title}`, entry.subtitle, formatPeriod(entry)]
      .filter(Boolean)
      .join('\n\n'),
  );
  const skillContent = competencyGroups.map((group) =>
    wrapMarkdown(`**${group.name}:** ${group.keywords.join(', ')}`, '- ', '  '),
  );
  const awardContent = recognitions.map((recognition) =>
    [
      `### ${recognition.href ? `[${recognition.title}](${siteURL(recognition.href)})` : recognition.title}`,
      recognition.date,
      wrapMarkdown(recognition.description),
      recognition.highlights?.map((highlight) => wrapMarkdown(highlight, '- ', '  ')).join('\n'),
    ]
      .filter(Boolean)
      .join('\n\n'),
  );
  const interestContent = interests.map((interest) =>
    [
      `- ${interest.href ? `[${interest.name}](${siteURL(interest.href)})` : interest.name}`,
      interest.keywords?.join(', '),
    ]
      .filter(Boolean)
      .join(': '),
  );

  return [
    `# ${basics.name}`,
    basics.label,
    wrapMarkdown(contact.join(' | ')),
    ...basics.summary.split('\n\n').map((paragraph) => wrapMarkdown(paragraph)),
    section('## Currently exploring', interestContent),
    section(
      '## Technical leadership and delivery',
      leadership.map((line) => wrapMarkdown(line, '- ', '  ')),
    ),
    section(
      '## Technical expertise',
      expertise.map(
        (group) =>
          `### ${group.name}\n\n` +
          group.skills
            .map((skill) =>
              wrapMarkdown(
                `${skill.name}: ${skill.level}, ${skill.duration} — ${skill.references.map((ref) => `[${ref.project}](#${anchors.get(ref.id)})`).join(', ')}`,
                '- ',
                '  ',
              ),
            )
            .join('\n'),
      ),
    ),
    section('## Experience', experienceContent(experience)),
    section('## Selected Independent Projects', experienceContent(independentProjects)),
    section('## Education', educationContent),
    ...trainingSections(training).map(({ heading, items }) =>
      section(
        '## ' + heading,
        items.map(({ text, url }) => wrapMarkdown(text + (url ? ' <' + url + '>' : ''))),
      ),
    ),
    section('## Additional competencies', skillContent),
    section('## Awards and Activities', awardContent),
  ]
    .filter(Boolean)
    .join('\n\n')
    .concat('\n');
};
