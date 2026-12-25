import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { getCollection } from 'astro:content';
import { expect, it, vi } from 'vitest';

vi.mock('./financial-scopes', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./financial-scopes')>();
  return { ...actual, getFinancialScopeCatalog: async () => actual.financialScopeCatalog };
});

it('exports only published evidence across formats in December 2026', async () => {
  const entries = await getCollection('experience');
  const hidden = {
    ...entries[0],
    id: 'withheld',
    data: {
      ...entries[0].data,
      publication: 'Hidden',
      accomplishments: [
        {
          id: 'example',
          text: 'Example',
          skills: ['typescript'],
          references: [{ label: 'Example', url: 'https://example.org/withheld' }],
        },
      ],
      projectId: undefined,
      organization: 'withheld',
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
    for (const output of [print, resumeMarkdown, resumeText, JSON.stringify(resumeJson)]) {
      for (const paragraph of resumeJson.basics.summary.split('\n\n'))
        expect(output.replaceAll('&#39;', "'").replace(/\s+/g, ' ')).toContain(paragraph);
      expect(output.split('Replaced handwritten clients')).toHaveLength(2);
      expect(output.split('Built a Python uploader')).toHaveLength(2);
      expect(output.split('The GEO Cloud Compute Subsystem (GCCS) modernized')).toHaveLength(2);
    }
    const { experience } = await import('./experience');
    const downloads = [resumeMarkdown, resumeText].map((output) => output.replace(/\s+/g, ' '));
    for (const organization of experience) {
      for (const project of organization.projects) {
        const exported = resumeJson.experienceProjects.find(({ id }) => id === project.id);
        expect(exported?.mission).toBe(project.mission);
        if (project.mission) for (const output of downloads) expect(output).toContain(project.mission);
        for (const role of project.roles) {
          const work = resumeJson.work.find(({ id }) => id === role.id);
          expect(work?.summary).toBe(role.description);
          expect(work?.highlights).toEqual(role.highlights);
          expect(print).toContain('id="' + role.id + '"');
          for (const output of downloads) {
            let offset = output.indexOf(role.description ?? '');
            expect(offset).toBeGreaterThanOrEqual(0);
            for (const line of role.highlights ?? []) {
              offset = output.indexOf(line, offset + 1);
              expect(offset, line).toBeGreaterThanOrEqual(0);
            }
          }
        }
        const links = [
          ...project.additionalInformation,
          ...project.roles.flatMap((role) => role.accomplishments?.flatMap((item) => item.references ?? []) ?? []),
        ];
        for (const link of links) {
          expect(exported?.additionalInformation).toContainEqual(link);
          for (const output of [print, ...downloads]) {
            expect(output).toContain(link.label);
            expect(output).toContain(link.url);
          }
        }
      }
    }
    expect(resumeJson.competencyEvidence.find((skill) => skill.id === 'typescript')).toMatchObject({
      featured: true,
      months: 65,
      lastUse: '2026-12',
    });
    expect(resumeText).toContain('TypeScript: Extensive, 5y 5m');
    expect(resumeMarkdown).toContain('TypeScript: Extensive, 5y 5m');
    expect(print).toContain('5y 5m');
    expect(print).toContain('href="#harris-rfims"');
    expect(print).toContain('id="2018-07-harris-corporation-rfims-lead-software-engineer"');
    expect(print).not.toContain('Jun 2019 - May 2024');
    const early = print.split('aria-label="Clinical Study Data Migration"')[1].split('</section>')[0];
    expect(early).toContain('May 2012 - Aug 2012');
    expect(early).not.toContain('Career progression');
    expect(early).toContain('Independently designed and built a Perl tool');
    expect(early).toContain('Documented the workflow');
    expect(resumeMarkdown).toContain('[RFIMS · Harris Corporation](#lead-software-engineer-rfims-20182019)');
    for (const output of [resumeMarkdown, resumeText]) {
      expect(output).toContain('September 2021 - May 2024');
      expect(output).toContain('August 2021 - May 2024');
      expect(output).toMatch(/Senior Cloud Software Engineer.*Software Development Engineer.*Chief Software Engineer/s);
    }
    const contribution = 'https://github.com/cdklabs/cdk-monitoring-constructs/pull/86';
    expect(print).toContain(`href="${contribution}"`);
    expect(resumeMarkdown.replace(/\s+/g, ' ')).toContain(`[CloudWatch log query contribution](${contribution})`);
    expect(resumeText).toContain(`CloudWatch log query contribution (${contribution})`);
    const marketing = resumeJson.work.find((role) => role.position === 'Software Development Engineer');
    expect(marketing?.competencies).toContain('TypeScript');
    expect(resumeJson.competencyEvidence.find((skill) => skill.id === 'typescript')?.roleIds).toContain(marketing?.id);
    for (const output of [print, resumeMarkdown, resumeText]) {
      expect(output).not.toContain('Relevant Coursework');
      expect(output).not.toContain('AWS Step Functions');
    }
    expect(marketing?.competencies).toContain('AWS Step Functions');
  } finally {
    vi.useRealTimers();
    vi.doUnmock('astro:content');
  }
});

it('updates both toolkit and expertise when featured skills and published evidence change', async () => {
  const skills = await getCollection('skills');
  const entries = await getCollection('experience');
  const container = await AstroContainer.create();
  const render = async (featured: string[], hidden: boolean) => {
    vi.resetModules();
    vi.doMock('astro:content', () => ({
      getCollection: (name: Parameters<typeof getCollection>[0]) => {
        if (name === 'skills')
          return skills.map(({ id, data }) => ({ id, data: { ...data, featured: featured.includes(id) } }));
        if (name === 'experience')
          return entries.map((entry) =>
            hidden && entry.data.projectId === 'gccs'
              ? { ...entry, data: { ...entry.data, publication: 'Hidden' } }
              : entry,
          );
        return getCollection(name);
      },
    }));
    const { home } = await import('../home');
    const { expertise } = await import('./index');
    const { default: Coverage } = await import('../../components/resume/ExperienceSkillCoverage.astro');
    const { default: Toolkit } = await import('../../components/home/ToolkitSection.astro');
    return Promise.all([
      container.renderToString(Coverage, { props: { groups: expertise } }),
      container.renderToString(Toolkit, { props: home.toolkit }),
    ]);
  };
  vi.setSystemTime(new Date('2026-12-01'));
  try {
    const picks = ['aws', 'typescript', 'python'];
    const [resume, toolkit] = await render(picks, false);
    for (const html of [resume, toolkit]) {
      expect(html).toMatch(/TypeScript.*Python/s);
      expect(html).toContain('AWS');
    }
    expect(resume).toContain('<svg');
    const withoutGccs = await render(picks, true);
    for (const html of withoutGccs) {
      expect(html).toMatch(/Python.*TypeScript/s);
      expect(html).not.toContain('GCCS');
    }
    for (const html of await render(['python'], false)) {
      expect(html).toContain('Python');
      expect(html).not.toContain('TypeScript');
      expect(html).not.toContain('AWS');
    }
  } finally {
    vi.useRealTimers();
    vi.doUnmock('astro:content');
    vi.resetModules();
  }
});
