import { registerPreviewTemplate } from '@sveltia/cms';
import type { CustomPreviewTemplateProps } from '@sveltia/cms';

import { readTraining, trainingSections } from '../../data/resume/training';
import { articleContentClasses } from '../../styles/article-classes';
import { siteTheme } from '../../themes/site-theme';
import { getCreateElement, toPlainValue, renderExperiencePreview } from './experience-preview';

const renderBlogPreview = ({ document, widgetFor }: CustomPreviewTemplateProps) => {
  document.documentElement.dataset.theme = siteTheme;
  document.body.classList.add(...articleContentClasses.split(' '));

  return widgetFor('body');
};

export const registerSveltiaPreviews = () => {
  registerPreviewTemplate('exploring', ({ widgetFor }: CustomPreviewTemplateProps) => widgetFor('interests'));
  registerPreviewTemplate('training', ({ entry, window }: CustomPreviewTemplateProps) => {
    const h = getCreateElement(window.parent);
    try {
      const sections = trainingSections(readTraining(toPlainValue(entry.getIn(['data']))));
      return h(
        'div',
        null,
        ...sections.map(({ heading, items }) =>
          h(
            'section',
            null,
            h('h2', null, heading),
            ...items.map(({ text, url }) => h('p', null, text, url && h('a', { href: url }, ' Verify'))),
          ),
        ),
      );
    } catch {
      return h('p', null, 'Check required fields, dates and public HTTPS links.');
    }
  });
  registerPreviewTemplate('blog', renderBlogPreview);
  registerPreviewTemplate('experience', renderExperiencePreview);
};
