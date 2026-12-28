import assert from 'node:assert/strict';

import { describe, expect, it } from 'vitest';

import { blogContentModel } from '../../config/content-models/blog';
import { experienceContentModel } from '../../config/content-models/experience';
import { financialScopeContentModel } from '../../config/content-models/financial-scopes';
import { contentModels } from '../../config/content-models/registry';
import { competencyContentModel } from '../../config/content-models/skills';
import { siteConfig } from '../../config/site';
import { competencyCategories } from '../../config/skill-categories';
import { sveltiaConfig } from './config';

function namedFields(collection: (typeof sveltiaConfig.collections)[number] | undefined) {
  assert(collection && 'fields' in collection && collection.fields, 'Expected collection fields');
  const { fields } = collection;
  assert(
    fields.every((field) => 'name' in field),
    'Expected individually named fields',
  );
  return fields;
}

describe('Sveltia CMS configuration', () => {
  it('omits undefined values from the configuration passed to Sveltia', () => {
    expect(sveltiaConfig).toStrictEqual(JSON.parse(JSON.stringify(sveltiaConfig)));
  });

  it('registers every shared content model', () => {
    expect(sveltiaConfig.collections.map((collection) => collection.name)).toEqual([
      ...contentModels.map((model) => model.name),
      'resume',
    ]);
  });

  it('limits the ordered résumé list to three optional interests', () => {
    expect(sveltiaConfig.collections.find((collection) => collection.name === 'resume')).toMatchObject({
      files: [
        {
          name: 'exploring',
          file: 'src/data/resume/exploring.json',
          fields: [{ name: 'interests', widget: 'list', required: false, max: 3 }],
        },
        { name: 'training', file: 'src/data/resume/training.json' },
      ],
    });
  });

  it('derives the Blog Posts collection from the shared model', () => {
    const blog = sveltiaConfig.collections.find((collection) => collection.name === blogContentModel.name);
    assert(blog && 'fields' in blog, 'Expected the configured content collection');

    expect(blog).toMatchObject({
      name: blogContentModel.name,
      label: blogContentModel.label,
      label_singular: blogContentModel.labelSingular,
      folder: blogContentModel.folder,
      slug: blogContentModel.slug,
    });
    const frontmatterFieldNames = Object.keys(blogContentModel.fields);

    expect(namedFields(blog).map((field) => field.name)).toEqual([...frontmatterFieldNames, 'body']);
  });

  it('keeps CMS transport settings separate from the shared content fields', () => {
    const blog = sveltiaConfig.collections.find((collection) => collection.name === blogContentModel.name);
    assert(blog && 'fields' in blog, 'Expected the configured content collection');

    expect(sveltiaConfig).toMatchObject({
      load_config_file: false,
      publish_mode: 'editorial_workflow',
      media_folder: 'public/assets',
      public_folder: '/assets',
      output: {
        omit_empty_optional_fields: true,
      },
    });
    expect(blog.fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'section', widget: 'select', required: true }),
        expect.objectContaining({
          name: 'coverImage',
          widget: 'image',
          required: false,
          media_folder: '/src/assets/{{year}}',
          public_folder: '../../assets/{{year}}',
        }),
        expect.objectContaining({ name: 'description', widget: 'text' }),
        expect.objectContaining({ name: 'draft', default: true }),
        expect.objectContaining({ name: 'title', required: true }),
        expect.objectContaining({ name: 'coverImageAlt', required: false }),
      ]),
    );
  });

  it('uses the site branding in the CMS', () => {
    expect(sveltiaConfig).toMatchObject({
      app_title: 'Rahul Mohandas Content Manager',
      backend: { repo: `${siteConfig.repository.owner}/${siteConfig.repository.name}` },
      logo: {
        src: '/favicon.svg',
      },
    });
  });

  it('uses descriptive commit messages for content and media changes', () => {
    expect(sveltiaConfig.backend.commit_messages).toEqual({
      create: 'content({{collection}}): create {{slug}}',
      update: 'content({{collection}}): update {{slug}}',
      delete: 'content({{collection}}): delete {{slug}}',
      uploadMedia: 'content(assets): upload {{path}}',
      deleteMedia: 'content(assets): delete {{path}}',
    });
  });

  it('exposes experience entries as individual JSON files', () => {
    const experience = sveltiaConfig.collections.find((collection) => collection.name === experienceContentModel.name);
    const fields = namedFields(experience);

    expect(experience).toMatchObject({
      name: 'experience',
      folder: 'src/content/experience',
      format: 'json',
      extension: 'json',
      slug: { editable: true },
      summary: "{{startDate | date('YYYY-MM')}} | {{title}} | {{projectId}}{{project}}",
      sortable_fields: {
        fields: ['startDate'],
        default: { field: 'startDate', direction: 'descending' },
      },
    });
    expect(fields.map((field) => field.name)).toEqual([
      'title',
      'projectId',
      'organization',
      'organizationUrl',
      'project',
      'projectUrl',
      'additionalInformation',
      'financialScopeIds',
      'startDate',
      'endDate',
      'description',
      'teamSize',
      'directReports',
      'teamsLed',
      'engineersLed',
      'leadershipHighlight',
      'accomplishments',
      'highlights',
      'skills',
      'skillDetails',
      'classification',
      'publication',
      'draft',
    ]);
    expect(fields.find((field) => field.name === 'skills')).toMatchObject({
      widget: 'relation',
      collection: 'skills',
      value_field: '{{slug}}',
      display_fields: ['name'],
      search_fields: ['name', 'description'],
      multiple: true,
    });
    expect(fields.find((field) => field.name === 'financialScopeIds')).toMatchObject({
      widget: 'relation',
      collection: 'financial-scopes',
      value_field: '{{slug}}',
      display_fields: ['name'],
      search_fields: ['name'],
      multiple: true,
    });
    expect(fields.find((field) => field.name === 'startDate')).toMatchObject({
      widget: 'datetime',
      type: 'date',
      format: 'YYYY-MM-DD',
      required: true,
    });
    expect(fields.find((field) => field.name === 'endDate')).toMatchObject({
      widget: 'datetime',
      type: 'date',
      format: 'YYYY-MM-DD',
      required: false,
    });
  });

  it('exposes skills and financial scopes as stable-ID JSON collections', () => {
    const skills = sveltiaConfig.collections.find((collection) => collection.name === competencyContentModel.name);
    assert(skills && 'fields' in skills, 'Expected the configured content collection');
    const financialScopes = sveltiaConfig.collections.find(
      (collection) => collection.name === financialScopeContentModel.name,
    );
    assert(financialScopes && 'fields' in financialScopes, 'Expected the financial scopes collection');

    for (const collection of [skills, financialScopes]) {
      expect(collection).toMatchObject({
        format: 'json',
        extension: 'json',
        identifier_field: 'name',
        slug: { editable: true },
        sortable_fields: { fields: ['name'], default: { field: 'name', direction: 'ascending' } },
      });
    }
    expect(skills.folder).toBe('src/content/skills');
    expect(namedFields(skills).find((field) => field.name === 'category')).toMatchObject({
      widget: 'select',
      required: true,
      options: competencyCategories,
    });
    expect(financialScopes.folder).toBe('src/content/financial-scopes');
  });
});
it('protects shared records from deletion and links by filename', () => {
  for (const name of ['organizations', 'projects'])
    expect(sveltiaConfig.collections.find((c) => c.name === name)).toMatchObject({ delete: false });
  for (const [name, field, collection] of [
    ['experience', 'projectId', 'projects'],
    ['projects', 'organizationId', 'organizations'],
  ]) {
    const model = sveltiaConfig.collections.find((c) => c.name === name);
    expect(namedFields(model).find((f) => f.name === field)).toMatchObject({
      widget: 'relation',
      collection,
      value_field: '{{slug}}',
    });
  }
});
