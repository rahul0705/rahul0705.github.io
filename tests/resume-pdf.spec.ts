import { execFileSync } from 'node:child_process';

import { expect, test } from '@playwright/test';

import { publicSiteURL, sitePath } from './support/site';

const compact = (text: string) => text.normalize('NFKC').replace(/\s/g, '');

test('PDF preserves project context and ordered accomplishments across pages', async ({ page, browserName }, info) => {
  test.skip(
    browserName !== 'chromium' || process.platform !== 'darwin',
    'PDF extraction requires macOS PDFKit and Chromium',
  );
  await page.goto(sitePath('/resume/'));
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const read = async (name: string) => {
    const path = info.outputPath(name);
    await page.pdf({ path, format: 'Letter' });
    const output = execFileSync(
      'swift',
      [
        '-e',
        `
 import PDFKit
 let pdf = PDFDocument(url: URL(fileURLWithPath: CommandLine.arguments[1]))!
 let pages = (0..<pdf.pageCount).map { pdf.page(at: $0)! }
 let links = pages.flatMap { $0.annotations }.compactMap { annotation -> String? in
   if let action = annotation.action as? PDFActionURL { return action.url?.absoluteString }
   if let action = annotation.action as? PDFActionGoTo, action.destination.page != nil { return "#" }
   return nil
 }
 let result = ["pages": pages.map { $0.string! }, "links": links]
 print(String(data: try JSONSerialization.data(withJSONObject: result), encoding: .utf8)!)
 `,
        path,
      ],
      { encoding: 'utf8' },
    );
    const { pages, links } = JSON.parse(output) as { pages: string[]; links: string[] };
    return { pages: pages.map(compact), links };
  };
  const { pages, links } = await read('resume.pdf');
  const text = pages.join('');
  expect(pages[0]).toContain(compact('Support Services Systems Lead'));
  expect(text.split(compact('The GEO Cloud Compute Subsystem (GCCS) modernized'))).toHaveLength(2);
  expect(text).not.toMatch(/https?:\/\/|mailto:|www\.|\(#/i);
  expect(text).toContain('LinkedInGitHub');
  const expected = await page
    .locator('.resume-print a[href]:visible')
    .evaluateAll((anchors) =>
      anchors.map((anchor) =>
        anchor.getAttribute('href')?.startsWith('#') ? '#' : (anchor as HTMLAnchorElement).href,
      ),
    );
  expect(links).toContain(publicSiteURL + '/blog/2012-11-01-tcp-keepalive');
  expect(links).toContain('https://www.nesdis.noaa.gov/our-satellites/currently-flying/solar-1-launch');
  expect(links).toContain('#');
  expect(new Set(links)).toEqual(new Set(expected));
  const { work, projects, experienceProjects } = (await (await page.request.get(sitePath('/resume.json'))).json()) as {
    experienceProjects: { mission?: string; additionalInformation: { label: string; url: string }[] }[];
    work: Entry[];
    projects: Entry[];
  };
  for (const project of experienceProjects) {
    if (project.mission) expect(text.split(compact(project.mission))).toHaveLength(2);
    for (const link of project.additionalInformation) {
      expect(text).toContain(compact(link.label));
      expect(links).toContain(link.url);
    }
  }
  for (const entry of [...work, ...projects]) {
    let offset = 0;
    for (const line of [entry.summary ?? entry.description, ...(entry.highlights ?? [])]) {
      if (!line) continue;
      const value = compact(line);
      expect(text.indexOf(value)).toBeGreaterThanOrEqual(offset);
      expect(text.lastIndexOf(value)).toBe(text.indexOf(value));
      offset = text.indexOf(value) + value.length;
    }
  }
  const fixture = Array.from({ length: 100 }, (_, i) => `Milestone ${i} delivered successfully for the project.`);
  await page
    .locator('article[id] ul.list-disc')
    .first()
    .evaluate((list, lines) => {
      for (const line of lines) {
        const item = document.createElement('li');
        item.textContent = line;
        list.append(item);
      }
    }, fixture);
  const { pages: long } = await read('long.pdf');
  expect(long.length).toBeGreaterThan(pages.length);
  expect(long.join('').replaceAll('•', '')).toContain(compact(fixture.join('')));
});
type Entry = { summary?: string; description?: string; highlights?: string[] };
