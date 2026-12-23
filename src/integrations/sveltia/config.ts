import type { ContentCollectionModel } from '@rm-industries/content-model';
import { createSveltiaCollections, type SveltiaCollectionOptions } from '@rm-industries/content-model/sveltia';
import type { CmsConfig } from '@sveltia/cms';

import { contentModels } from '../../config/content-models/registry';
import { siteConfig } from '../../config/site';
import { sitePath } from '../../lib/site-url';

const collectionOptions = (model: ContentCollectionModel): SveltiaCollectionOptions | undefined => {
  if (model.name === 'projects' || model.name === 'organizations') return { summary: '{{name}}' };
  if (model.name === 'blog')
    return {
      customizeField: (field, context) => {
        if (context.path.endsWith('.draft') && field.widget === 'boolean') return { ...field, default: true };
        if (context.path.endsWith('.coverImage') && field.widget === 'image')
          return {
            ...field,
            media_folder: '/src/assets/{{year}}',
            public_folder: '../../assets/{{year}}',
          };
        return field;
      },
    };
  if (model.name === 'skills' || model.name === 'financial-scopes') return { summary: '{{name}}' };
  if (model.name === 'experience')
    return { summary: "{{startDate | date('YYYY-MM')}} | {{title}} | {{projectId}}{{project}}" };
  return undefined;
};

const config = {
  load_config_file: false,
  publish_mode: 'editorial_workflow',
  app_title: `${siteConfig.title} Content Manager`,
  logo: {
    src: sitePath('/favicon.svg'),
  },
  backend: {
    name: 'github',
    repo: `${siteConfig.repository.owner}/${siteConfig.repository.name}`,
    auth_methods: ['token'],
    commit_messages: {
      create: 'content({{collection}}): create {{slug}}',
      update: 'content({{collection}}): update {{slug}}',
      delete: 'content({{collection}}): delete {{slug}}',
      uploadMedia: 'content(assets): upload {{path}}',
      deleteMedia: 'content(assets): delete {{path}}',
    },
  },
  media_folder: 'public/assets',
  public_folder: sitePath('/assets'),
  output: {
    omit_empty_optional_fields: true,
  },
  collections: [
    ...createSveltiaCollections(contentModels, collectionOptions).map((collection) =>
      collection.name === 'projects' || collection.name === 'organizations'
        ? { ...collection, delete: false, slug: { editable: true } }
        : collection.slug === '{{fields._slug}}'
          ? { ...collection, slug: { editable: true } }
          : collection,
    ),
    {
      name: 'resume',
      label: 'Résumé',
      files: [
        {
          name: 'exploring',
          label: 'Currently exploring',
          file: 'src/data/resume/exploring.json',
          fields: [
            {
              name: 'interests',
              label: 'Currently exploring',
              widget: 'list',
              required: false,
              max: 3,
              field: { name: 'interest', label: 'Interest', widget: 'string' },
            },
          ],
        },
      ],
    },
  ],
} satisfies CmsConfig;

// Sveltia validates JSON data and rejects undefined properties from the content-model adapter.
export const sveltiaConfig = JSON.parse(JSON.stringify(config)) as typeof config;
