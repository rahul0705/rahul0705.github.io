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
    return execFileSync(
      'swift',
      [
        '-e',
        `
 import PDFKit
 let pdf = PDFDocument(url: URL(fileURLWithPath: CommandLine.arguments[1]))!
 for i in 0..<pdf.pageCount {
 print(pdf.page(at:i)!.string!, terminator:"\\u{c}")
 }
 `,
        path,
      ],
      { encoding: 'utf8' },
    )
      .trim()
      .split('\f')
      .map(compact);
  };
  const pages = await read('resume.pdf');
  const text = pages.join('');
  expect(pages[0]).toContain(compact('Support Services Systems Lead'));
  expect(text.split(compact('The GEO Cloud Compute Subsystem (GCCS) modernized'))).toHaveLength(2);
  expect(text).toContain(compact('https://www.nesdis.noaa.gov/our-satellites/currently-flying/solar-1-launch'));
  expect(text).toContain(compact(publicSiteURL + '/blog/2012-11-01-tcp-keepalive'));
  const { work, projects } = (await (await page.request.get(sitePath('/resume.json'))).json()) as {
    work: Entry[];
    projects: Entry[];
  };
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
  const long = await read('long.pdf');
  expect(long.length).toBeGreaterThan(pages.length);
  expect(long.join('').replaceAll('•', '')).toContain(compact(fixture.join('')));
});
type Entry = { summary?: string; description?: string; highlights?: string[] };
