import { defineModel } from '@rm-industries/content-model';

import { financialScopeContentModel } from './financial-scopes';
import { contentLinkFields } from './shared-fields';
import { competencyContentModel } from './skills';

const projectFields = {
  projectUrl: {
    kind: 'string',
    label: 'Project URL',
    help: 'Optional public page with more information about the project.',
  },
  additionalInformation: {
    kind: 'list',
    items: {
      kind: 'object',
      required: true,
      fields: contentLinkFields,
      label: 'Link',
    },
    label: 'Additional information',
    help: 'Optional repository, demo, contracts, awards, reports, presentations, articles, or other project resources.',
    itemLabel: '{{fields.label}}',
  },
  financialScopeIds: {
    kind: 'reference',
    default: [],
    collection: financialScopeContentModel.name,
    multiple: true,
    valueField: 'slug',
    displayFields: ['name'],
    searchFields: ['name'],
    label: 'Financial scopes',
    help: 'Programs, contracts, budgets, investments, or other financial scope represented by this work.',
  },
} as const;
const sharedFields = {
  name: { kind: 'string', required: true, label: 'Name' },
  draft: { kind: 'boolean', default: false, label: 'Draft' },
  hidden: { kind: 'boolean', default: false, label: 'Hidden' },
} as const;
export const organizationModel = defineModel({
  name: 'organizations',
  label: 'Organizations',
  labelSingular: 'Organization',
  folder: 'src/content/organizations',
  extensions: ['json'],
  format: 'json',
  slug: '{{fields._slug}}',
  entryLabelField: 'name',
  fields: { ...sharedFields, organizationUrl: { kind: 'string', label: 'Organization URL' } },
});
export const projectModel = defineModel({
  name: 'projects',
  label: 'Projects',
  labelSingular: 'Project',
  folder: 'src/content/projects',
  extensions: ['json'],
  format: 'json',
  slug: '{{fields._slug}}',
  entryLabelField: 'name',
  fields: {
    ...sharedFields,
    organizationId: {
      kind: 'reference',
      help: 'Required except for standalone independent projects.',
      collection: 'organizations',
      valueField: 'slug',
      displayFields: ['name'],
      searchFields: ['name'],
      label: 'Organization',
    },
    relatedProjectId: { kind: 'string', label: 'Related project ID' },
    mission: { kind: 'string', multiline: true, label: 'Mission' },
    audience: { kind: 'string', label: 'Audience' },
    constraints: { kind: 'string', multiline: true, label: 'Constraints' },
    ...projectFields,
  },
});
const competencyField = {
  kind: 'reference',
  default: [],
  collection: competencyContentModel.name,
  multiple: true,
  valueField: 'slug',
  displayFields: ['name'],
  searchFields: ['name', 'description'],
  label: 'Competencies',
  help: 'Select personal contributions. Regular involvement and role dates apply by default. Up to six technical badges are selected automatically. Describe leadership and engineering practices in the highlights.',
} as const;
export const experienceContentModel = defineModel({
  name: 'experience',
  label: 'Experience',
  labelSingular: 'Experience Entry',
  folder: 'src/content/experience',
  extensions: ['json'],
  format: 'json',
  slug: '{{fields._slug}}',
  sort: {
    fields: ['startDate'],
    default: { field: 'startDate', direction: 'descending' },
  },
  fields: {
    title: { kind: 'string', label: 'Role title', help: 'Optional for independent contributions.' },
    projectId: {
      kind: 'reference',
      collection: 'projects',
      valueField: 'slug',
      displayFields: ['name'],
      searchFields: ['name'],
      label: 'Shared project',
      help: 'Leave legacy organization, project, links and scopes empty when linking a project.',
    },
    organization: { kind: 'string', label: 'Legacy organization' },
    organizationUrl: { kind: 'string', label: 'Organization URL' },
    project: { kind: 'string', label: 'Legacy project or team' },
    ...projectFields,
    startDate: {
      kind: 'date',
      required: true,
      label: 'Start date',
      help: 'Choose the start date. Resume output displays only its year and month.',
    },
    endDate: {
      kind: 'date',
      label: 'End date',
      help: 'Choose the end date, or leave blank for a current role.',
    },
    description: {
      kind: 'string',
      required: true,
      label: 'Resume summary',
      help: 'Describe your contribution and maintenance history. Use separate dated entries for distinct periods.',
      multiline: true,
    },
    teamSize: { kind: 'string', label: 'Team size', help: 'Use 8, ~8 or 8+. Leave blank if unconfirmed.' },
    directReports: { kind: 'string', label: 'Direct reports', help: 'Use 8, ~8 or 8+. Leave blank if unconfirmed.' },
    teamsLed: { kind: 'string', label: 'Teams led', help: 'Use 8, ~8 or 8+. Leave blank if unconfirmed.' },
    engineersLed: {
      kind: 'string',
      label: 'Engineers led',
      help: 'Use 8, ~8 or 8+. Count concurrent engineers only, excluding yourself.',
    },
    leadershipHighlight: {
      kind: 'string',
      label: 'Leadership highlight',
      help: 'One verified example of direction, delivery or developing people.',
    },
    accomplishments: {
      kind: 'list',
      default: [],
      label: 'Accomplishments',
      itemLabel: '{{fields.text}}',
      items: {
        kind: 'object',
        required: true,
        label: 'Accomplishment',
        fields: {
          id: {
            kind: 'string',
            required: true,
            label: 'Stable ID',
            help: 'Use lowercase words separated by hyphens. Keep unchanged after publication.',
          },
          text: { kind: 'string', required: true, multiline: true, label: 'Contribution' },
          skills: { ...competencyField, help: 'Select only competencies used in this role.' },
          references: {
            ...projectFields.additionalInformation,
            label: 'Public references',
            help: 'Use public HTTPS links.',
          },
        },
      },
    },
    highlights: {
      kind: 'list',
      default: [],
      items: { kind: 'string', required: true, label: 'Highlight' },
      label: 'Legacy highlights',
    },
    skills: competencyField,
    skillDetails: {
      kind: 'list',
      default: [],
      label: 'Competency details',
      itemLabel: '{{fields.skill}}',
      help: 'Choose a selected competency once to change its involvement or narrow its dates. Include meaningful maintenance and set an end date when use stops.',
      items: {
        kind: 'object',
        required: true,
        label: 'Competency usage',
        fields: {
          skill: {
            kind: 'reference',
            required: true,
            collection: competencyContentModel.name,
            valueField: 'slug',
            displayFields: ['name'],
            searchFields: ['name'],
            label: 'Competency',
          },
          involvement: {
            kind: 'string',
            default: 'Regular',
            label: 'Involvement',
            options: ['Occasional', 'Regular', 'Core'].map((value) => ({ value, label: value })),
            help: 'Occasional for periodic use or review, Regular for recurring implementation, review or design, Core for central implementation or technical decisions.',
          },
          startDate: { kind: 'date', label: 'First use' },
          endDate: { kind: 'date', label: 'Last use' },
        },
      },
    },
    classification: {
      kind: 'string',
      label: 'Classification',
      default: 'Employment',
      options: ['Employment', 'Business', 'Independent'].map((value) => ({ value, label: value })),
    },
    publication: {
      kind: 'string',
      label: 'Résumé publication',
      default: 'Automatic',
      options: ['Automatic', 'Selected', 'Hidden'].map((value) => ({ value, label: value })),
      help: 'Automatic includes employment only. Select business and independent work only after confirming ownership, dates, contributions and permission. Drafts are always excluded.',
    },
    draft: { kind: 'boolean', default: false, label: 'Draft', help: 'Exclude this role from the public résumé.' },
  },
});
