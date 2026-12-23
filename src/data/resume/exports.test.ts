import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { getCollection } from 'astro:content';
import { expect, it, vi } from 'vitest';

it('exports only published evidence across formats in December 2026', async () => {
  const entries = await getCollection('experience');
  const hidden = {
    ...entries[0],
    id: 'withheld',
    data: {
      ...entries[0].data,
      publication: 'Hidden',
      project: 'withheld',
      leadershipHighlight: 'withheld',
      skills: ['typescript'],
    },
  };
  vi.doMock('astro:content', () => ({
    getCollection: (name: Parameters<typeof getCollection>[0]) =>
      name === 'experience' ? [...entries, hidden] : getCollection(name),
  }));
  vi.setSystemTime(new Date('2026-12-01'));
  try {
    const { resumeJson, resumeMarkdown, resumeText } = await import('./index');
    const { default: Print } = await import('../../components/resume/ResumePrintView.astro');
    const print = await (await AstroContainer.create()).renderToString(Print);
    for (const output of [print, resumeMarkdown, resumeText, JSON.stringify(resumeJson)])
      expect(output).not.toContain('withheld');
    expect(resumeJson.skillEvidence.find((skill) => skill.id === 'typescript')).toMatchObject({
      featured: true,
      months: 65,
      lastUse: '2026-12',
    });
    expect(resumeText).toContain('TypeScript: Extensive, 5y 5m');
    expect(resumeMarkdown).toContain('TypeScript: Extensive, 5y 5m');
    expect(print).toContain('5y 5m');
  } finally {
    vi.useRealTimers();
    vi.doUnmock('astro:content');
  }
});
