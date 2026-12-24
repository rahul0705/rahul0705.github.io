import type { ContentLink } from '../../lib/content-link';
import { sitePath } from '../../lib/site-url';
import { siteTheme } from '../../themes/site-theme';

type PreviewElement = unknown;
type CreateElement = (type: string, props: Record<string, unknown> | null, ...children: unknown[]) => PreviewElement;
interface PreviewEntry {
  getIn: (path: string[]) => unknown;
}

interface ExperiencePreviewProps {
  document: { documentElement: Pick<HTMLElement, 'dataset'> };
  window: { parent: object };
  entry: PreviewEntry;
  fieldsMetaData?: { get: (field: string) => unknown };
}

export interface ExperiencePreviewData {
  title: string;
  organization: string;
  project: string;
  classification: string;
  publication: string;
  projectUrl: string;
  additionalInformation: ContentLink[];
  financialScopeIds: string[];
  startDate: string;
  endDate: string;
  teamSize: string;
  directReports: string;
  teamsLed: string;
  engineersLed: string;
  leadershipHighlight: string;
  description: string;
  highlights: string[];
  skills: string[];
  organizationUrl: string;
}

export const getCreateElement = (window: object): CreateElement => {
  if (!('createElement' in window) || typeof window.createElement !== 'function') {
    throw new Error('The CMS preview requires a callable createElement in its parent window');
  }
  // Sveltia supplies this rendering API; validate its presence before applying the callable contract.
  return window.createElement as CreateElement;
};

const getString = (entry: PreviewEntry, field: string) => {
  const value = entry.getIn(['data', field]);

  return typeof value === 'string' ? value : '';
};

const getStringList = (entry: PreviewEntry, field: string) => {
  const value = entry.getIn(['data', field]);
  const items =
    value && typeof value === 'object' && 'toArray' in value && typeof value.toArray === 'function'
      ? value.toArray()
      : value;

  return Array.isArray(items) ? items.filter((item): item is string => typeof item === 'string') : [];
};

export const toPlainValue = (value: unknown): unknown =>
  value && typeof value === 'object' && 'toJS' in value && typeof value.toJS === 'function' ? value.toJS() : value;

const isContentLink = (value: unknown): value is ContentLink => {
  const plainValue = toPlainValue(value);

  return (
    plainValue !== null &&
    plainValue !== undefined &&
    typeof plainValue === 'object' &&
    'label' in plainValue &&
    typeof plainValue.label === 'string' &&
    'url' in plainValue &&
    typeof plainValue.url === 'string'
  );
};

const relationLabels = (fieldsMetaData: ExperiencePreviewProps['fieldsMetaData'], field: string, ids: string[]) => {
  const metadata = toPlainValue(fieldsMetaData?.get(field));
  const records = Array.isArray(metadata)
    ? metadata
    : metadata && typeof metadata === 'object'
      ? Object.values(metadata)
      : [];

  return ids.map((id, index) => {
    const candidate = toPlainValue(records[index]);
    const data =
      candidate && typeof candidate === 'object' && 'data' in candidate ? toPlainValue(candidate.data) : candidate;
    return data && typeof data === 'object' && 'name' in data && typeof data.name === 'string' ? data.name : id;
  });
};

const getObjects = (entry: PreviewEntry, field: string): unknown[] => {
  const value = entry.getIn(['data', field]);
  const items =
    value && typeof value === 'object' && 'toArray' in value && typeof value.toArray === 'function'
      ? value.toArray()
      : value;

  return Array.isArray(items) ? items.map(toPlainValue) : [];
};

export const getExperiencePreviewData = (entry: PreviewEntry): ExperiencePreviewData => ({
  title: getString(entry, 'title'),
  organization: getString(entry, 'organization'),
  project: getString(entry, 'projectId') || getString(entry, 'project'),
  classification: getString(entry, 'classification') || 'Employment',
  publication: getString(entry, 'publication') || 'Automatic',
  projectUrl: getString(entry, 'projectUrl'),
  additionalInformation: getObjects(entry, 'additionalInformation').filter(isContentLink),
  financialScopeIds: getStringList(entry, 'financialScopeIds'),
  startDate: getString(entry, 'startDate'),
  endDate: getString(entry, 'endDate'),
  teamSize: getString(entry, 'teamSize'),
  directReports: getString(entry, 'directReports'),
  teamsLed: getString(entry, 'teamsLed'),
  engineersLed: getString(entry, 'engineersLed'),
  leadershipHighlight: getString(entry, 'leadershipHighlight'),
  description: getString(entry, 'description'),
  highlights: getStringList(entry, 'highlights'),
  skills: getStringList(entry, 'skills'),
  organizationUrl: getString(entry, 'organizationUrl'),
});

const formatDate = (value: string) => {
  const date = new Date(value);

  return Number.isNaN(date.valueOf())
    ? value
    : new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date);
};

const renderSection = (h: CreateElement, title: string, content: PreviewElement) =>
  h(
    'section',
    { className: 'mt-6 border-t border-base-300 pt-5' },
    h('h2', { className: 'mb-3 text-sm font-bold uppercase tracking-widest text-primary' }, title),
    content,
  );

const renderHeader = (h: CreateElement, data: ExperiencePreviewData) => {
  const organizationAndProject = [data.organization, data.title && data.project, data.classification, data.publication]
    .filter(Boolean)
    .join(' · ');
  const dateRange = data.startDate
    ? `${formatDate(data.startDate)} to ${data.endDate ? formatDate(data.endDate) : 'Present'}`
    : data.endDate
      ? formatDate(data.endDate)
      : '';

  return h(
    'header',
    { className: 'border-b border-base-300 pb-5' },
    h('h1', { className: 'text-3xl font-bold tracking-tight text-base-content' }, data.title || data.project),
    organizationAndProject
      ? h('p', { className: 'mt-2 text-lg font-medium text-primary' }, organizationAndProject)
      : null,
    dateRange ? h('p', { className: 'mt-2 text-sm text-base-content/70' }, dateRange) : null,
  );
};

const renderHighlights = (h: CreateElement, highlights: string[]) =>
  highlights.length
    ? renderSection(
        h,
        'Highlights',
        h(
          'ul',
          { className: 'list-disc space-y-2 pl-5 leading-relaxed text-base-content/85' },
          ...highlights.map((highlight) => h('li', null, highlight)),
        ),
      )
    : null;

const renderBadges = (h: CreateElement, title: string, labels: string[]) =>
  labels.length
    ? renderSection(
        h,
        title,
        h(
          'div',
          { className: 'flex flex-wrap gap-2' },
          ...labels.map((label) => h('span', { className: 'badge badge-outline badge-primary' }, label)),
        ),
      )
    : null;

const renderLinks = (h: CreateElement, title: string, links: ContentLink[]) =>
  links.length
    ? renderSection(
        h,
        title,
        h(
          'ul',
          { className: 'space-y-2' },
          ...links.map(({ label, url }) =>
            h(
              'li',
              null,
              h(
                'a',
                { className: 'link link-primary break-all', href: sitePath(url), rel: 'noreferrer', target: '_blank' },
                label,
              ),
            ),
          ),
        ),
      )
    : null;

export const renderExperiencePreview = ({ document, entry, fieldsMetaData, window }: ExperiencePreviewProps) => {
  document.documentElement.dataset.theme = siteTheme;

  const h = getCreateElement(window.parent);
  const data = getExperiencePreviewData(entry);
  const details = getObjects(entry, 'skillDetails');
  const accomplishments = getObjects(entry, 'accomplishments').flatMap((item) => {
    if (!item || typeof item !== 'object' || !('text' in item) || typeof item.text !== 'string') return [];
    return [
      {
        text: item.text,
        skills:
          'skills' in item && Array.isArray(item.skills)
            ? item.skills.filter((skill): skill is string => typeof skill === 'string')
            : [],
        references:
          'references' in item && Array.isArray(item.references)
            ? item.references
                .filter(isContentLink)
                .filter(({ url }) => URL.canParse(url) && new URL(url).protocol === 'https:')
            : [],
      },
    ];
  });
  const warnings: string[] = [];
  const labels = relationLabels(fieldsMetaData, 'skills', data.skills).map((name, index) => {
    const detail = details.find(
      (item) => item && typeof item === 'object' && 'skill' in item && item.skill === data.skills[index],
    );
    const value = (key: string) => {
      if (!detail || typeof detail !== 'object') return '';
      const field: unknown = Reflect.get(detail, key);
      return typeof field === 'string' ? field : '';
    };
    if (
      value('involvement') === 'Core' &&
      !accomplishments.some((item) => item.text.trim() && item.skills.includes(data.skills[index]))
    )
      warnings.push('No linked accomplishment for ' + name);
    const start = value('startDate') || data.startDate;
    const end = value('endDate') || data.endDate;
    return `${name} · ${value('involvement') || 'Regular'} · ${formatDate(start)} to ${end ? formatDate(end) : 'Present'}`;
  });

  return h(
    'article',
    { className: 'mx-auto max-w-3xl rounded-box bg-base-200 p-6 text-base-content shadow-sm sm:p-8' },
    renderHeader(h, data),
    data.description ? h('p', { className: 'mt-5 leading-relaxed text-base-content/85' }, data.description) : null,
    data.teamSize ? h('p', null, 'Team size: ', data.teamSize) : null,
    data.directReports ? h('p', null, 'Direct reports: ', data.directReports) : null,
    data.teamsLed ? h('p', null, 'Teams led: ', data.teamsLed) : null,
    data.engineersLed ? h('p', null, 'Engineers led: ', data.engineersLed) : null,
    data.leadershipHighlight ? h('p', null, 'Leadership highlight: ', data.leadershipHighlight) : null,
    ...accomplishments.map(({ text, skills, references }) =>
      h(
        'section',
        null,
        h('p', null, text),
        renderBadges(h, 'Related competencies', skills),
        renderLinks(h, 'Public references', references),
      ),
    ),
    renderHighlights(h, data.highlights),
    ...warnings.map((message) => h('p', null, message)),
    renderBadges(h, 'Competencies', labels),
    renderLinks(h, 'Primary links', [
      ...(data.organizationUrl ? [{ label: 'Organization', url: data.organizationUrl }] : []),
      ...(data.projectUrl ? [{ label: 'Project homepage', url: data.projectUrl }] : []),
    ]),
    renderBadges(h, 'Financial context', relationLabels(fieldsMetaData, 'financialScopeIds', data.financialScopeIds)),
    renderLinks(h, 'Additional information', data.additionalInformation),
  );
};
