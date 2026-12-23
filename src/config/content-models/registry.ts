import { defineModels } from '@rm-industries/content-model';

import { blogContentModel } from './blog';
import { experienceContentModel, organizationModel, projectModel } from './experience';
import { financialScopeContentModel } from './financial-scopes';
import { skillContentModel } from './skills';

export const contentModels = defineModels([
  blogContentModel,
  skillContentModel,
  financialScopeContentModel,
  organizationModel,
  projectModel,
  experienceContentModel,
]);
