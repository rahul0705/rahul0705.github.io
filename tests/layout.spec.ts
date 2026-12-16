import assert from 'node:assert/strict';

import { expect, test } from '@playwright/test';

import { sitePath } from './support/site';
import { sitemapLocations } from './support/sitemap';

for (const width of [320, 375, 390, 640, 768, 820, 1024]) {
  test(`every public page fits the ${width}px viewport`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 844 });

    const sitemapIndex = await request.get(sitePath('/sitemap-index.xml'));
    expect(sitemapIndex.ok()).toBe(true);

    const sitemapUrls = sitemapLocations(await sitemapIndex.text());
    expect(sitemapUrls.length).toBeGreaterThan(0);

    const pagePaths: string[] = [sitePath('/this-page-does-not-exist/')];
    for (const sitemapUrl of sitemapUrls) {
      const sitemap = await request.get(new URL(sitemapUrl).pathname);
      expect(sitemap.ok()).toBe(true);
      pagePaths.push(...sitemapLocations(await sitemap.text()).map((location) => new URL(location).pathname));
    }

    expect(pagePaths.length).toBeGreaterThan(0);
    for (const path of pagePaths) {
      await test.step(path, async () => {
        await page.goto(path);
        await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
          'content',
          'width=device-width, initial-scale=1',
        );
        await expect(page.locator('main')).toBeVisible();

        await page.evaluate(() => document.fonts.ready);
        await page.locator('footer').scrollIntoViewIfNeeded();
        const viewport = await page.evaluate(() => ({
          clientWidth: document.documentElement.clientWidth,
          innerWidth: window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
        }));
        expect(viewport.clientWidth).toBe(width);
        expect(viewport.innerWidth).toBe(width);
        expect(viewport.scrollWidth).toBeLessThanOrEqual(viewport.clientWidth);
      });
    }
  });
}

test('long inline code wraps within the article column on narrow phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(sitePath('/blog/2018-10-08-peer-reviews/'));
  await page.evaluate(() => document.fonts.ready);
  const code = page.locator('p > code').filter({ hasText: 'calculate_tax(taxable_amount, tax_rate)' });
  await expect(code).toHaveCount(1);
  const bounds = await code.evaluate((element) => {
    if (!element.parentElement) throw new Error('Expected inline code to have a parent');
    const parent = element.parentElement.getBoundingClientRect();
    return {
      left: parent.left,
      right: parent.right,
      fragments: [...element.getClientRects()].map((rect) => ({ left: rect.left, right: rect.right })),
    };
  });
  for (const fragment of bounds.fragments) {
    expect(fragment.left).toBeGreaterThanOrEqual(bounds.left);
    expect(fragment.right).toBeLessThanOrEqual(bounds.right);
  }
});

test('About mobile hero appears before the lede and reserves space while its image loads', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { promise: imageReady, resolve: releaseImage } = Promise.withResolvers<void>();
  await page.route('**/_astro/rahul-and-luna*', async (route) => {
    await imageReady;
    await route.continue();
  });
  try {
    await page.goto(sitePath('/about/'), { waitUntil: 'domcontentloaded' });
    await page.evaluate(() =>
      Promise.all([
        document.fonts.load('400 18px "Fira Sans"'),
        document.fonts.load('500 20px "Fira Sans"'),
        document.fonts.load('700 48px "Fira Sans"'),
      ]),
    );
    const heading = await page.getByRole('heading', { level: 1 }).boundingBox();
    const image = await page.getByAltText('Rahul relaxing on the couch with Luna, his Border Collie.').boundingBox();
    const lede = page.locator('.hero-lede');
    const before = await lede.boundingBox();
    assert(heading && image && before, 'Expected hero heading, image, and lede layout bounds');
    expect(heading.y + heading.height).toBeLessThan(image.y);
    expect(image.y + image.height).toBeLessThan(844);
    expect(image.y + image.height).toBeLessThanOrEqual(before.y);
    releaseImage();
    await page.getByAltText('Rahul relaxing on the couch with Luna, his Border Collie.').evaluate((image) => {
      if (!(image instanceof HTMLImageElement)) throw new Error('Expected the hero image element');
      return image.decode();
    });
    const after = await lede.boundingBox();
    assert(after, 'Expected the lede to remain visible after image loading');
    expect(after.y).toBeCloseTo(before.y, 1);
  } finally {
    releaseImage();
  }
});

test('public page content starts close to the navigation on mobile and desktop', async ({ page }) => {
  const navbar = page.locator('body > header');

  for (const { width, gap } of [
    { width: 390, gap: 24 },
    { width: 1280, gap: 32 },
  ]) {
    await page.setViewportSize({ width, height: 844 });

    for (const { path, content } of [
      { path: '/', content: 'main .hero-content > div' },
      { path: '/about/', content: 'main article > header' },
      { path: '/blog/', content: 'main .hero-content > div' },
      { path: '/blog/2018-10-08-peer-reviews/', content: 'main article > header' },
      { path: '/dotfiles/', content: 'main h1' },
      { path: '/privacy/', content: 'main h1' },
      { path: '/resume/', content: 'main .hero-content > div' },
    ]) {
      await test.step(`${path} at ${width}px`, async () => {
        await page.goto(sitePath(path));
        const toolbar =
          path === '/resume/'
            ? page.locator('main .no-print').filter({ has: page.getByRole('button', { name: 'Export Resume' }) })
            : undefined;
        const startBounds = await (toolbar ?? navbar).boundingBox();
        const contentBounds = await page.locator(content).boundingBox();
        assert(startBounds && contentBounds, 'Expected the navigation or export bar and opening content');
        expect(contentBounds.y - (startBounds.y + startBounds.height)).toBeCloseTo(gap, 0);

        if (toolbar) {
          const navbarBounds = await navbar.boundingBox();
          assert(navbarBounds, 'Expected the navigation above the export bar');
          expect(startBounds.y).toBeCloseTo(navbarBounds.y + navbarBounds.height, 0);
          await page.emulateMedia({ media: 'print' });
          const printView = await page.locator('.resume-print').boundingBox();
          assert(printView, 'Expected the printable resume');
          expect(printView.y).toBeCloseTo(0, 0);
          await page.emulateMedia({ media: 'screen' });
        }
      });
    }
  }
});
