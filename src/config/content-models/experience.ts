import { defineModel } from '@rm-industries/content-model';

import { financialScopeContentModel } from './financial-scopes';
import { contentLinkFields } from './shared-fields';
import { skillContentModel } from './skills';

export const experienceContentModel = defineModel({
  name: 'experience',
  label: 'Experience',
  labelSingular: 'Experience Entry',
  folder: 'src/content/experience',
  extensions: ['json'],
  format: 'json',
  slug: "{{startDate | date('YYYY-MM')}}-{{organization}}-{{project}}-{{title}}",
  sort: {
    fields: ['startDate'],
    default: { field: 'startDate', direction: 'descending' },
  },
  fields: {
    title: { kind: 'string', required: true, label: 'Role title' },
    organization: { kind: 'string', required: true, label: 'Organization' },
    organizationUrl: { kind: 'string', label: 'Organization URL' },
    project: { kind: 'string', required: true, label: 'Project or team' },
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
      help: 'Optional contracts, awards, reports, presentations, articles, or other project resources.',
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
    highlights: {
      kind: 'list',
      default: [],
      items: { kind: 'string', required: true, label: 'Highlight' },
      label: 'Highlights',
    },
    skills: {
      kind: 'reference',
      default: [],
      collection: skillContentModel.name,
      multiple: true,
      valueField: 'slug',
      displayFields: ['name'],
      searchFields: ['name', 'description'],
      label: 'Skills',
      help: 'Select skills you personally used. Regular involvement and role dates apply unless changed below.',
    },
    skillDetails: {
      kind: 'list',
      default: [],
      label: 'Skill details',
      itemLabel: '{{fields.skill}}',
      help: 'Choose a selected skill once to change its involvement or narrow its dates. Include meaningful maintenance and set an end date when use stops.',
      items: {
        kind: 'object',
        required: true,
        label: 'Skill usage',
        fields: {
          skill: {
            kind: 'reference',
            required: true,
            collection: skillContentModel.name,
            valueField: 'slug',
            displayFields: ['name'],
            searchFields: ['name'],
            label: 'Skill',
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
    draft: { kind: 'boolean', default: false, label: 'Draft', help: 'Exclude this role from the public résumé.' },
  },
});
