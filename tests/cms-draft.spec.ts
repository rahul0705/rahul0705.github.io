import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type BrowserContext, type Page, expect, test as base } from '@playwright/test';
import { parse } from 'yaml';

import { sitePath } from './support/site';

const test = base.extend({
  page: async ({ playwright, browserName, baseURL }, use) => {
    const profile = await mkdtemp(join(tmpdir(), 'cms-save-'));
    let context: BrowserContext | undefined;
    try {
      context = await playwright[browserName].launchPersistentContext(profile, { baseURL });
      await use(await context.newPage());
    } finally {
      await context?.close();
      await rm(profile, { recursive: true, force: true });
    }
  },
});

// WebKit's persistent storage is process-shared; keep these repository fixtures from racing.
test.describe.configure({ mode: 'serial' });

const articlePath = 'src/content/blog/2026-01-01-draft-regression.md';

for (const scenario of [
  { name: 'retains explicit false', initial: false, expected: false },
  { name: 'retains explicit true', initial: true, expected: true },
  { name: 'persists turning Draft off', initial: true, expected: false },
  { name: 'recovers from a WASM load failure', initial: false, expected: false },
  { name: 'defaults new articles to true', initial: undefined, expected: true },
]) {
  test(`CMS ${scenario.name} through formatted saves, recovery, and reopening`, async ({ page, browserName }) => {
    // WebKit on CI can exceed 30 seconds across the saves and reload.
    if (browserName === 'webkit') test.setTimeout(60_000);

    // Match Sveltia's local-backend tests: only replace the native folder dialog with a real browser file handle.
    await page.addInitScript(() => {
      Object.defineProperty(window, 'showDirectoryPicker', {
        value: async () => (await navigator.storage.getDirectory()).getDirectoryHandle('draft-test', { create: true }),
      });
    });
    await page.route('https://*.github.com/**', (route) => route.abort());
    await page.goto(sitePath('/admin/'));
    await page.evaluate(async () => {
      await (await navigator.storage.getDirectory()).removeEntry('draft-test', { recursive: true }).catch(() => {});
    });
    await page.evaluate(
      async ({ path, initial }) => {
        const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('draft-test', { create: true });
        await root.getDirectoryHandle('.git', { create: true });
        if (initial === undefined) return;
        let directory = root;
        const parts = path.split('/');
        const filename = parts.pop();
        if (!filename) throw new Error('Missing article filename');
        for (const part of parts) directory = await directory.getDirectoryHandle(part, { create: true });
        const file = await directory.getFileHandle(filename, { create: true });
        const writer = await file.createWritable();
        await writer.write(
          `---\ntitle: Draft regression\ndraft: ${initial}\ndescription: Original description\nsection: Process\ncoverImage: ../../assets/cover.svg\ncoverImageAlt: Test cover\n---\n\nTest body.\n`,
        );
        await writer.close();
      },
      { path: articlePath, initial: scenario.initial },
    );
    await page.getByRole('button', { name: 'Work with Local Repository' }).click();
    await page.getByRole('treeitem', { name: /^Blog Posts\b/ }).click();
    if (scenario.initial === undefined) {
      await page.getByRole('button', { name: 'Create New Entry', exact: true }).first().click();
    } else {
      await page.getByRole('row', { name: /Draft regression/ }).click();
    }
    const editor = page.getByRole('group', { name: 'Content Editor' });
    const draft = editor.getByRole('switch', { name: 'Draft', exact: true });
    await expect(draft).toBeChecked({ checked: scenario.initial ?? true });
    if (scenario.initial === undefined) {
      await editor.getByRole('textbox', { name: 'Title', exact: true }).fill('Draft regression');
      await editor.getByRole('radio', { name: 'Process', exact: true }).check();
    }
    const readArticle = () =>
      page.evaluate(async () => {
        let directory = await (await navigator.storage.getDirectory()).getDirectoryHandle('draft-test');
        for (const part of ['src', 'content', 'blog']) directory = await directory.getDirectoryHandle(part);
        for await (const handle of directory.values()) {
          if (handle.kind === 'file') return (await handle.getFile()).text();
        }
        return '';
      });
    const original = scenario.initial === undefined ? '' : await readArticle();
    await editor.getByRole('textbox', { name: 'Description', exact: true }).fill('Saved description');
    if (scenario.initial !== scenario.expected && scenario.initial !== undefined) await draft.click();
    if (scenario.name === 'retains explicit true') {
      await editor.getByRole('button', { name: 'Edit in Markdown', exact: true }).click();
      await editor
        .getByRole('textbox', { name: 'Body', exact: true })
        .fill(
          `${'Long article prose with meaningful words for wrapping. '.repeat(1000)}\n\n\`\`\`js\nconst value={hello:"world"};\n\`\`\`\n\n\`\`\`js\nconst = ;\n\`\`\`\n\n\`\`\`yaml\nitems: [\n\`\`\`\n`,
        );
    } else if (scenario.name === 'persists turning Draft off') {
      await editor.getByRole('textbox', { name: 'Body', exact: true }).fill('Rich text editing retains this body.');
    }
    if (scenario.initial !== undefined) {
      const asset =
        scenario.name === 'retains explicit false'
          ? 'policy.json'
          : scenario.name === 'retains explicit true'
            ? 'index.js*'
            : scenario.name === 'recovers from a WASM load failure'
              ? 'generated/engine_bg.wasm'
              : 'worker.js';
      const failurePath = `**/admin/formatter/${asset}`;
      await page.route(failurePath, (route) =>
        asset === 'policy.json' ? route.fulfill({ json: { upstreamVersion: 'invalid', options: {} } }) : route.abort(),
      );
      await editor.getByRole('button', { name: 'Save', exact: true }).click();
      await expect(page.getByRole('alertdialog')).toContainText('Article formatting failed');
      await page.getByRole('alertdialog').getByRole('button', { name: 'OK', exact: true }).press('Enter');
      await expect(editor.getByRole('textbox', { name: 'Description', exact: true })).toHaveValue('Saved description');
      expect(await readArticle()).toBe(original);
      await page.unroute(failurePath);
    }
    await editor.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(editor).not.toBeVisible();

    await expect.poll(readArticle).toContain('description: Saved description');
    const saved = await readArticle();
    expect(saved).toBe(
      execFileSync('node_modules/.bin/oxfmt', ['--stdin-filepath', articlePath], { input: saved, encoding: 'utf8' }),
    );

    const lintFolder = await mkdtemp('src/content/blog/cms-save-test-');
    try {
      const lintFile = join(lintFolder, 'saved.md');
      await writeFile(lintFile, saved);
      execFileSync('node_modules/.bin/markdownlint-cli2', [lintFile], { encoding: 'utf8' });
    } finally {
      await rm(lintFolder, { recursive: true, force: true });
    }
    if (scenario.name === 'retains explicit true') {
      expect(saved.match(/Long\s+article\s+prose/g)).toHaveLength(1000);
      expect(saved).toContain("const value = { hello: 'world' };");
      expect(saved).toContain('```js\nconst = ;\n```');
      expect(saved).toContain('```yaml\nitems: [\n```');
    } else if (scenario.name === 'persists turning Draft off') {
      expect(saved).toContain('Rich text editing retains this body.');
    }
    const frontmatter: unknown = parse(saved.split('---')[1] ?? '');
    expect(frontmatter).toMatchObject({ draft: scenario.expected, description: 'Saved description' });
    // Sign out before reloading: Chromium cannot restore Sveltia's cached browser file handle from IndexedDB.
    await page.getByRole('button', { name: 'Show Account Menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign Out', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Work with Local Repository' })).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Work with Local Repository' }).click();
    await page.getByRole('treeitem', { name: /^Blog Posts\b/ }).click();
    await page.getByRole('row', { name: /Draft regression/ }).click();
    await expect(draft).toBeChecked({ checked: scenario.expected });
    await editor.getByRole('textbox', { name: 'Description', exact: true }).fill('Second saved description');
    await editor.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(editor).not.toBeVisible();
    expect(await readArticle()).toBe(
      saved.replace('description: Saved description', 'description: Second saved description'),
    );
  });
}

async function openLocalRepository(page: Page) {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'showDirectoryPicker', {
      value: async () => (await navigator.storage.getDirectory()).getDirectoryHandle('skill-test', { create: true }),
    }),
  );
  await page.route('https://*.github.com/**', (route) => route.abort());
  await page.goto(sitePath('/admin/'));
  await page.evaluate(async () => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('skill-test', { create: true });
    await root.getDirectoryHandle('.git', { create: true });
    const content = await (
      await root.getDirectoryHandle('src', { create: true })
    ).getDirectoryHandle('content', { create: true });
    const write = async (folder: string, id: string, data: unknown) => {
      const dir = await content.getDirectoryHandle(folder, { create: true });
      const writer = await (await dir.getFileHandle(id + '.json', { create: true })).createWritable();
      await writer.write(JSON.stringify(data));
      await writer.close();
    };
    await write('organizations', 'org', { name: 'Example', organizationUrl: 'https://example.org/' });
    await write('financial-scopes', 'budget', { name: 'Budget', amount: 100 });
    await write('projects', 'shared', {
      name: 'Shared',
      organizationId: 'org',
      mission: 'Original',
      audience: 'Users',
      constraints: 'Time',
      projectUrl: 'https://example.org/project',
      additionalInformation: [{ label: 'Report', url: 'https://example.org/report' }],
      financialScopeIds: ['budget'],
    });
    await write('skills', 'git', { name: 'Git' });
    await write('skills', 'python', { name: 'Python' });
    await write('experience', '2020-01-example-test-engineer', {
      title: 'Engineer',
      project: 'Test',
      organization: 'Example',
      description: 'Development',
      startDate: '2020-01-01',
      skills: ['git', 'python'],
      accomplishments: [
        { id: 'automation', text: 'Automated builds', skills: ['python'] },
        { id: 'delivery', text: 'Delivered changes', skills: ['git'] },
      ],
      skillDetails: [{ skill: 'git', involvement: 'Regular', endDate: '2021-04-01' }],
    });
  });
}

test('CMS preserves shared project references and links across local edits', async ({ page }) => {
  await openLocalRepository(page);
  await page.getByRole('button', { name: 'Work with Local Repository' }).click();
  const editor = page.getByRole('group', { name: 'Content Editor' });
  for (const [collection, row, field, value] of [
    [/^Organizations/, /Example/, 'Name', 'Renamed'],
    [/^Projects/, /Shared/, 'Mission', 'Updated'],
  ] as const) {
    await page.getByRole('treeitem', { name: collection }).click();
    await page.getByRole('row', { name: row }).click();
    await editor.getByRole('textbox', { name: field, exact: true }).fill(value);
    await editor.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(editor).not.toBeVisible();
  }
  const saved = await page.evaluate(async () => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('skill-test');
    const content = await (await root.getDirectoryHandle('src')).getDirectoryHandle('content');
    const read = async (folder: string, file: string) => {
      const directory = await content.getDirectoryHandle(folder);
      const handle = await directory.getFileHandle(file);
      return JSON.parse(await (await handle.getFile()).text());
    };
    return [await read('organizations', 'org.json'), await read('projects', 'shared.json')];
  });
  expect(saved[0]).toMatchObject({ name: 'Renamed', organizationUrl: 'https://example.org/' });
  expect(saved[1]).toMatchObject({
    organizationId: 'org',
    mission: 'Updated',
    audience: 'Users',
    constraints: 'Time',
    projectUrl: 'https://example.org/project',
    additionalInformation: [{ label: 'Report', url: 'https://example.org/report' }],
    financialScopeIds: ['budget'],
  });
});

test('CMS saves skill usage and previews it after reopening', async ({ page }) => {
  await openLocalRepository(page);
  const open = async () => {
    await page.getByRole('button', { name: 'Work with Local Repository' }).click();
    await page.getByRole('treeitem', { name: /^Experience/ }).click();
    await page.getByRole('row', { name: /Engineer/ }).click();
  };
  await open();
  const editor = page.getByRole('group', { name: 'Content Editor' });
  // Sveltia mounts fields as its form scrolls. Target the form even if the preview moves the pointer.
  const title = editor.getByRole('textbox', { name: 'Role title' });
  await expect(title).toBeVisible();
  const core = editor.getByRole('radio', { name: 'Core', exact: true });
  await expect
    .poll(
      async () => {
        if (await core.isVisible()) return true;
        await title.evaluate((field) => {
          for (let parent = field.parentElement; parent; parent = parent.parentElement) {
            if (parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY)) {
              parent.scrollTop += parent.clientHeight;
              return;
            }
          }
        });
        return false;
      },
      { intervals: [150], timeout: 10_000 },
    )
    .toBe(true);
  const preview = editor.frameLocator('iframe').locator('body');
  await expect(preview).toContainText(/git · Regular · Jan 2020 to Apr 2021/i);
  await core.check();
  const items = editor.getByRole('group', { name: '2 Accomplishments' });
  const first = items.getByRole('group', { name: 'Item 1 of 2' });
  await first.getByRole('textbox', { name: 'Contribution' }).fill('Automated releases');
  await first.getByRole('checkbox', { name: 'Git' }).check();
  await first.getByRole('button', { name: 'Move Down' }).click();
  await expect(first.getByRole('textbox', { name: 'Stable ID' })).toHaveValue('delivery');
  await expect(preview).toContainText(/git · Core · Jan 2020 to Apr 2021/i);
  await editor.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(editor).not.toBeVisible();
  await page.getByRole('button', { name: 'Show Account Menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign Out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Work with Local Repository' })).toBeVisible();
  await page.reload();
  await open();
  const saved = await page.evaluate(async () => {
    let directory = await (await navigator.storage.getDirectory()).getDirectoryHandle('skill-test');
    for (const part of ['src', 'content', 'experience']) directory = await directory.getDirectoryHandle(part);
    const file = await directory.getFileHandle('2020-01-example-test-engineer.json');
    return JSON.parse(await (await file.getFile()).text()).accomplishments;
  });
  expect(saved).toMatchObject([
    { id: 'delivery', text: 'Delivered changes', skills: ['git'] },
    { id: 'automation', text: 'Automated releases', skills: expect.arrayContaining(['git', 'python']) },
  ]);
  await expect(preview.locator('section').filter({ hasText: 'Automated releases' })).toContainText(/git/i);
  await expect(preview).toContainText(/git · Core · Jan 2020 to Apr 2021/i);
  await expect(preview).toContainText(/python · Regular · Jan 2020 to Present/i);
});

test('CMS reopens training with expiry and course status', async ({ page }) => {
  await openLocalRepository(page);
  await page.evaluate(async () => {
    let dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('skill-test');
    for (const part of ['src', 'data', 'resume']) dir = await dir.getDirectoryHandle(part, { create: true });
    const writer = await (await dir.getFileHandle('training.json', { create: true })).createWritable();
    await writer.write(
      JSON.stringify({
        certifications: [
          { title: 'Example', issuer: 'Institute', issued: '2019-01-01', expires: '2020-01-01', draft: false },
        ],
        courses: [{ course: 'Systems', provider: 'College', date: '2022-01-01', status: 'In progress', draft: false }],
      }),
    );
    await writer.close();
  });
  const open = async () => {
    await page.getByRole('button', { name: 'Work with Local Repository' }).click();
    await page.getByRole('treeitem', { name: /^Résumé/ }).click();
    await page.getByText('Certifications and continuing education', { exact: true }).first().click();
  };
  await open();
  const editor = page.getByRole('group', { name: 'Content Editor' });
  const preview = editor.frameLocator('iframe').locator('body');
  await expect(preview).toContainText('Expired 2020-01-01');
  await editor.getByRole('textbox', { name: 'Issuer' }).fill('New Institute');
  await editor.getByRole('textbox', { name: 'Issuer' }).hover();
  await page.mouse.wheel(0, 700);
  await editor.getByRole('textbox', { name: 'Course', exact: true }).fill('New Systems');
  await editor.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(editor).not.toBeVisible();
  await page.getByRole('button', { name: 'Show Account Menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign Out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Work with Local Repository' })).toBeVisible();
  await page.reload();
  await open();
  await expect(preview).toContainText('New Institute');
  await expect(preview).toContainText('New Systems — College — In progress');
});
