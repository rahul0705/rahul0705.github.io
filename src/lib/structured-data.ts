import portrait from '../assets/about/rahul-and-luna.jpeg';
import { siteConfig } from '../config/site';
import { resumeJson } from '../data/resume';
import { siteURL } from './site-url';

interface Page {
  canonical: string;
  title: string;
  description: string;
  image: string;
  type: 'article' | 'website';
  publishedAt?: Date;
  updatedAt?: Date;
  draft?: boolean;
  noindex?: boolean;
}

// Keep the node identifiers aligned with Forge's default structured-data template.
export function structuredData(page: Page) {
  if (page.draft || page.noindex) return undefined;
  const { canonical, title, description, image } = page;
  const root = siteURL('/');
  const publisher = { '@id': root + '#publisher' };
  const website = { '@id': root + '#website' };
  const webpage = { '@id': canonical + '#webpage' };
  const article = page.type === 'article' ? { '@id': canonical + '#article' } : undefined;
  const resume = canonical === siteURL('/resume/');
  const profile = resume || canonical === siteURL('/about/');
  const segments = canonical.slice(root.length).split('/').filter(Boolean);
  const breadcrumb = segments.length > 1 ? { '@id': canonical + '#breadcrumb' } : undefined;
  const current = resumeJson.work.filter((role) => !role.endDate);
  const nodes: Record<string, unknown>[] = [
    {
      ...publisher,
      '@type': 'Person',
      name: siteConfig.author.name,
      jobTitle: siteConfig.author.role,
      url: root,
      image: new URL(portrait.src, root).href,
      sameAs: resumeJson.basics.profiles.map((profile) => profile.url),
      ...(resume && {
        hasOccupation: current.map((role) => ({ '@type': 'Occupation', name: role.position })),
        worksFor: current.map((role) => ({ '@type': 'Organization', name: role.name, url: role.url })),
        knowsAbout: resumeJson.competencyEvidence.filter((item) => item.featured).map((item) => item.name),
      }),
    },
    { ...website, '@type': 'WebSite', name: siteConfig.title, url: root, publisher },
    {
      ...webpage,
      '@type': profile ? 'ProfilePage' : 'WebPage',
      url: canonical,
      name: title,
      description,
      image,
      isPartOf: website,
      mainEntity: profile ? publisher : article,
      breadcrumb,
    },
  ];
  if (article)
    nodes.push({
      ...article,
      '@type': 'BlogPosting',
      url: canonical,
      headline: title,
      description,
      image,
      datePublished: page.publishedAt?.toISOString(),
      dateModified: (page.updatedAt ?? page.publishedAt)?.toISOString(),
      author: publisher,
      publisher,
      mainEntityOfPage: webpage,
    });
  if (breadcrumb)
    nodes.push({
      ...breadcrumb,
      '@type': 'BreadcrumbList',
      itemListElement: ['', ...segments].map((segment, index) => {
        const path = '/' + segments.slice(0, index).join('/');
        const label = siteConfig.navigation.primary.find((link) => link.href === path)?.label;
        return {
          '@type': 'ListItem',
          position: index + 1,
          name: index === segments.length ? title : label || segment || siteConfig.title,
          item: index ? siteURL(path + '/') : root,
        };
      }),
    });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replaceAll('<', '\\u003c');
}
