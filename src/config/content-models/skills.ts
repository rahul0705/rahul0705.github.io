import { defineModel } from '@rm-industries/content-model';

import { competencyCategories } from '../skill-categories';

export const competencyContentModel = defineModel({
  name: 'skills',
  label: 'Competencies',
  labelSingular: 'Competency',
  folder: 'src/content/skills',
  extensions: ['json'],
  format: 'json',
  slug: '{{fields._slug}}',
  entryLabelField: 'name',
  sort: { fields: ['name'], default: { field: 'name', direction: 'ascending' } },
  fields: {
    name: { kind: 'string', required: true, label: 'Name' },
    category: {
      kind: 'string',
      required: true,
      options: competencyCategories,
      label: 'Category',
    },
    description: {
      kind: 'string',
      required: true,
      label: 'Description',
      multiline: true,
    },
    href: { kind: 'string', label: 'URL' },
    relatedServices: {
      kind: 'reference',
      collection: 'skills',
      multiple: true,
      default: [],
      valueField: 'slug',
      displayFields: ['name'],
      searchFields: ['name'],
      label: 'Related services',
      help: 'Show supporting services in the expertise disclosure when they share a published role. Featured services appear separately.',
    },
    featured: {
      kind: 'boolean',
      default: false,
      label: 'Feature in technical expertise',
      help: 'Only technical entries can be featured. Engineering practices and leadership are described in accomplishments.',
    },
  },
});
