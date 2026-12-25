import { expect, it } from 'vitest';

import { siteURL } from './site-url';
import { structuredData } from './structured-data';

const article = {
  type: 'article',
  canonical: siteURL('/blog/example/'),
  image: siteURL('/image.jpg'),
  title: 'Example',
  description: '</script><script>bad()</script>',
} as const;

it('omits structured data for draft articles and non-indexable pages', () => {
  expect(structuredData({ ...article, draft: true })).toBeUndefined();
  expect(structuredData({ ...article, noindex: true })).toBeUndefined();
});

it('escapes HTML delimiters without changing article content', () => {
  const json = structuredData(article);
  expect(json).not.toContain('<');
  expect(JSON.parse(json ?? '')['@graph']).toContainEqual(
    expect.objectContaining({ '@type': 'BlogPosting', description: article.description }),
  );
});
