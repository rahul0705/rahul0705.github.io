import assert from 'node:assert/strict';

import { expect, test } from '@playwright/test';

import exploring from '../src/data/resume/exploring.json' with { type: 'json' };
import { sitePath } from './support/site';

const names = 'interests' in exploring && Array.isArray(exploring.interests) ? exploring.interests : [];
for (const width of [390, 1280]) {
  test(`currently exploring follows editorial order at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(sitePath('/resume/'));
    await page.reload();
    const headings = (await page.getByRole('heading').allTextContents()).map((text) => text.trim());
    const start = headings.indexOf('Currently exploring');
    if (!names.length) {
      expect(start).toBe(-1);
      return;
    }
    expect(start).toBeGreaterThanOrEqual(0);
    expect(headings.slice(start + 1, start + names.length + 2)).toEqual([...names, 'Experience']);
  });
}

test('resume actions remain usable within the mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(sitePath('/resume/'));
  await page.getByRole('button', { name: 'Export Resume' }).click();

  const menu = page.locator('#resume-actions-menu');
  const background = await menu.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(background).not.toBe('rgba(0, 0, 0, 0)');
  expect(background).not.toBe('transparent');
  await expect(menu.locator(':scope > li')).toHaveCount(4);
  await expect(menu.locator(':scope > li > :is(a, button)')).toHaveCount(4);
  await expect(page.getByRole('button', { name: 'Print Resume' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download JSON' })).toHaveAttribute(
    'download',
    'rahul-mohandas-resume.json',
  );
  await expect(page.getByRole('link', { name: 'Download TXT' })).toHaveAttribute(
    'download',
    'rahul-mohandas-resume.txt',
  );
  await expect(page.getByRole('link', { name: 'Download Markdown' })).toHaveAttribute(
    'download',
    'rahul-mohandas-resume.md',
  );
  for (const format of ['JSON', 'TXT', 'Markdown']) {
    await expect(page.getByRole('link', { name: `Download ${format}` })).toHaveAttribute('rel', 'nofollow');
  }
  const box = await menu.boundingBox();
  assert(box, 'Expected a visible element with layout bounds');
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
});

test('the resume has a compact print presentation', async ({ page }) => {
  await page.goto(sitePath('/resume/'));
  const resumeJson = await page.request.get(sitePath('/resume.json'));
  const resume: unknown = await resumeJson.json();
  assert(resume && typeof resume === 'object', 'Expected a resume object in JSON');
  assert('work' in resume && Array.isArray(resume.work), 'Expected resume work entries');
  assert('education' in resume && Array.isArray(resume.education), 'Expected resume education entries');
  assert('awards' in resume && Array.isArray(resume.awards), 'Expected resume award entries');
  assert('projects' in resume && Array.isArray(resume.projects));
  expect(resume).toMatchObject({
    skills: expect.arrayContaining([expect.objectContaining({ keywords: expect.arrayContaining(['TypeScript']) })]),
    work: expect.arrayContaining([expect.objectContaining({ skills: expect.arrayContaining(['TypeScript']) })]),
    competencyEvidence: expect.arrayContaining([expect.objectContaining({ id: 'typescript' })]),
  });
  expect(resume).not.toHaveProperty('skillEvidence');
  expect(resume).not.toHaveProperty('competencies');
  const printEntryCount = resume.work.length + resume.projects.length + resume.education.length + resume.awards.length;
  await page.emulateMedia({ media: 'print' });

  await expect(page.locator('article[id]').first()).toBeVisible();
  await expect(page.locator('.resume-print')).toBeVisible();
  await expect(page.locator('.resume-print .print-skill')).toHaveCount(await page.locator('[role=meter]').count());
  const printed = page.locator('.print-skill').filter({ hasText: 'TypeScript' });
  await expect(printed.locator('span')).toHaveText(['Extensive', /\d+[ym]/]);
  await expect(page.locator('.resume-print-entry, .experience article')).toHaveCount(printEntryCount);
  await expect(page.getByRole('heading', { name: 'Experience', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Additional competencies', exact: true })).toBeVisible();
});

test('resume text endpoints provide plain text and Markdown', async ({ request }) => {
  const plainText = await request.get(sitePath('/resume.txt'));
  const markdown = await request.get(sitePath('/resume.md'));

  expect(plainText.headers()['content-type']).toContain('text/plain');
  expect(await plainText.text()).toContain('EXPERIENCE');
  expect(markdown.headers()['content-type']).toContain('text/markdown');
  expect(await markdown.text()).toContain('## Experience');
  for (const output of [await markdown.text(), await plainText.text()]) {
    expect(output).toMatch(/TypeScript: .+?, \d+[ym]/);
    if (!names.length) expect(output).not.toMatch(/currently exploring/i);
  }
});

test('resume role skills retain their documentation links and descriptions', async ({ page }) => {
  await page.goto(sitePath('/resume/'));

  const softwareDevelopmentSkills = page.getByRole('list', { name: 'Software Development Engineer competencies' });
  await expect(softwareDevelopmentSkills.getByRole('listitem')).toHaveCount(6);
  const gccs = page.getByRole('list', { name: 'Support Services Systems Lead competencies' });
  const typeScriptSkill = gccs.locator('a[aria-label="TypeScript: Programming Language"]');
  await expect(typeScriptSkill).toHaveAttribute('href', 'https://www.typescriptlang.org/');
  expect(await page.locator('li.tooltip[data-tip="Programming Language"]').count()).toBeGreaterThan(0);
  const seniorCloudSkills = page.getByRole('list', { name: 'Senior Cloud Software Engineer competencies' });
  expect(await seniorCloudSkills.getByRole('link').count()).toBeLessThanOrEqual(6);
  await expect(seniorCloudSkills.getByText('YAML', { exact: true })).toBeHidden();
  expect(await gccs.getByRole('listitem').count()).toBeLessThanOrEqual(6);
  await expect(gccs.getByText('Team Leadership', { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Show .* more skills/)).toHaveCount(0);
  await expect(page.getByText('TCP/IP', { exact: true })).toBeVisible();
});

for (const width of [320, 375, 390, 640, 768, 820, 1024]) {
  test(`expanded resume controls fit at ${width}px`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height: 844 });
    await page.goto(sitePath('/resume/'));
    await page.evaluate(() => document.fonts.ready);
    await page.getByRole('button', { name: 'Export Resume' }).click();
    const menu = page.locator('#resume-actions-menu');
    const box = await menu.boundingBox();
    assert(box, 'Expected a visible element with layout bounds');
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

for (const width of [390, 1280]) {
  test(`leadership scope fits the homepage and resume at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(sitePath('/'));
    await expect(page.getByText('Engineers led', { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.goto(sitePath('/resume/'));
    const leadership = page.getByRole('region', { name: 'Technical leadership and delivery' });
    await expect(leadership.getByRole('listitem')).toHaveCount(4);
    await expect(leadership).toContainText('EVMS');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByRole('heading', { name: 'Technical leadership and delivery' })).toBeVisible();
  });
}

test.describe('technical expertise without JavaScript', () => {
  test.use({ javaScriptEnabled: false, hasTouch: true });
  const fragment = '#2024-05-l3harris-technologies-gccs-cloud-infrastructure-engineer-and-deputy-lead--training';
  test('opens a shared accomplishment directly', async ({ page }) => {
    await page.goto(sitePath('/resume/') + fragment);
    await expect(page.locator(':target')).toContainText('Advocated for AWS CDK');
    await expect(page.locator(':target')).toBeInViewport();
  });
  for (const width of [360, 1280])
    test(`featured skills at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(sitePath('/resume/'));
      const explanation = page.getByText('How is familiarity rated?');
      await explanation.press('Enter');
      await expect(page.getByText(/Ratings reflect how long/)).toBeVisible();
      await explanation.press('Enter');
      const languages = page.getByRole('region', { name: 'Languages & frameworks' });
      const platforms = page.getByRole('region', { name: 'Infrastructure & automation' });
      for (const group of [languages, platforms]) {
        const meters = group.getByRole('meter');
        expect(await meters.count()).toBeGreaterThanOrEqual(5);
        expect(await meters.count()).toBeLessThanOrEqual(6);
        for (const meter of await meters.all())
          await expect(meter).toHaveAttribute('aria-valuetext', /^(Limited|Developing|Established|Strong|Extensive)$/);
      }
      const pipeline = platforms.locator('summary').filter({ hasText: 'CI/CD' });
      await expect(pipeline.locator('svg[aria-hidden="true"]')).toBeVisible();
      await expect(pipeline.getByRole('meter', { name: 'CI/CD familiarity' })).toBeVisible();
      const cloud = platforms.locator('summary').filter({ hasText: 'AWS Cloud' });
      const services = platforms.getByRole('list', { name: 'Related services' });
      await expect(services).toBeHidden();
      await cloud.press('Enter');
      await expect(services.getByRole('link', { name: 'AWS Lambda' })).toHaveAttribute(
        'href',
        'https://aws.amazon.com/lambda/',
      );
      await expect(services.getByRole('listitem')).toHaveCount(6);
      await expect(platforms.getByRole('meter')).toHaveCount(6);
      expect(await platforms.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await cloud.tap();
      await expect(services).toBeHidden();
      const toggle = languages.locator('summary').filter({ hasText: 'TypeScript' });
      await expect(toggle).toContainText('Extensive');
      const duration = languages
        .locator('details')
        .filter({ has: page.locator('summary', { hasText: 'TypeScript' }) })
        .getByText('of experience across');
      await expect(duration).toBeHidden();
      await toggle.press('Enter');
      await expect(duration).toBeVisible();
      const evidence = languages.getByRole('link', { name: /Advocated for AWS CDK/ });
      await expect(evidence).toHaveAttribute('href', fragment);
      await evidence.press('Enter');
      await expect(page.locator(':target')).toBeFocused();
      await page.goBack();
      await evidence.tap();
      await expect(page.locator(':target')).toContainText('Advocated for AWS CDK');
      await page.goBack();
      const link = languages.getByRole('link', { name: /Marketing Technology/i }).first();
      await expect(link).toBeVisible();
      await expect(languages.getByRole('link', { name: 'TypeScript documentation' })).toHaveAttribute(
        'href',
        'https://www.typescriptlang.org/',
      );
      await toggle.tap();
      await expect(link).toBeHidden();
      await toggle.tap();
      await link.click();
      await expect(page.locator(':target')).toContainText('Software Development Engineer');
      await toggle
        .getByText('TypeScript', { exact: true })
        .evaluate((el) => (el.textContent = 'LongTechnologyName'.repeat(5)));
      for (const theme of ['latte', 'frappe', 'macchiato', 'mocha']) {
        await page.locator('html').evaluate((el, value) => (el.dataset.theme = value), theme);
        expect(await languages.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
        const [a, b] = await Promise.all([languages.boundingBox(), platforms.boundingBox()]);
        expect(a?.y === b?.y).toBe(width === 1280);
      }
    });
});

for (const width of [360, 1280])
  test(`homepage toolkit matches résumé expertise at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(sitePath('/resume/'));
    const expected: string[] = [];
    for (const name of ['Languages & frameworks', 'Infrastructure & automation']) {
      const meters = page.getByRole('region', { name }).getByRole('meter');
      for (const meter of (await meters.all()).slice(0, 3))
        expected.push(((await meter.getAttribute('aria-label')) ?? '').replace(/ familiarity$/, ''));
    }
    await page.goto(sitePath('/'));
    const toolkit = page.getByRole('list', { name: 'Technical toolkit' });
    await expect(toolkit.getByRole('listitem')).toHaveText(expected);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });

test.describe('project timeline', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });

  test('GCCS keeps one overview above or beside the roles without scripts', async ({ page }) => {
    await page.goto(sitePath('/resume/'));
    const project = page.getByRole('region', { name: 'GCCS', exact: true });
    const roles = project.getByRole('article');
    await expect(roles).toHaveCount(3);
    await expect(project).toContainText('May 2024 - Present · 3 roles');
    const menu = project.getByRole('navigation', { name: 'Career progression' });
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(menu).toBeVisible({ visible: width === 1280 });
      await expect(project.getByRole('link', { name: 'NOAA SOLAR-1 mission' })).toBeVisible();
      const mission = await project.getByText('The GEO Cloud Compute Subsystem (GCCS) modernized').boundingBox();
      const role = await roles.first().boundingBox();
      assert(mission && role);
      if (width === 390) expect(mission.y + mission.height).toBeLessThan(role.y);
      else expect(mission.x + mission.width).toBeLessThan(role.x);
    }
    const link = menu.getByRole('link', { name: /Infrastructure Team Lead/ });
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(roles.nth(1)).toBeInViewport();
    await expect(roles.nth(1)).toBeFocused();
  });
});
