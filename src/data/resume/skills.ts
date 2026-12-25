import { getCollection, type CollectionEntry } from 'astro:content';

import { competencyCategories, type CompetencyCategory } from '../../config/skill-categories';

export type CompetencyCatalogEntry = Omit<CollectionEntry<'skills'>['data'], 'category'> & {
  category: CompetencyCategory;
};
export type CompetencyId = CollectionEntry<'skills'>['id'];

const competencyEntries = await getCollection('skills');

export const competencyCatalog: Record<CompetencyId, CompetencyCatalogEntry> = Object.fromEntries(
  competencyEntries.map(({ id, data }) => {
    const category = competencyCategories.find(({ value }) => value === data.category)?.value;
    if (!category) throw new Error(`Unknown skill category in ${id}: ${data.category}`);
    return [id, { ...data, category }];
  }),
);

export const isTechnical = (id: CompetencyId) => {
  const { category } = competencyCatalog[id];
  return category !== 'engineering-practices' && category !== 'leadership';
};

export const categorizedCompetencies = competencyCategories.map((category) => ({
  ...category,
  skills: competencyEntries.filter((entry) => entry.data.category === category.value),
}));

export const validateCompetencyIds = (ids: Iterable<string>, context: string): void => {
  const invalidIds = [...ids].filter((id) => !Object.hasOwn(competencyCatalog, id));
  if (invalidIds.length > 0) throw new Error(`Unknown skill ID in ${context}: ${[...new Set(invalidIds)].join(', ')}`);
};
