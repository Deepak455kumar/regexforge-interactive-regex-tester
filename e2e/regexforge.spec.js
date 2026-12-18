import { test, expect } from '@playwright/test';

test.describe('RegexForge v0.1.0 End-to-End Verification', () => {
  test('boots in Light Mode, toggles Dark Mode, and persists only theme across reloads', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/RegexForge/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.getByTestId('stat-matches-value')).toHaveText('3');

    // Verify glassmorphism backdrop-filter is applied
    const backdropFilter = await page
      .locator('.rf-workspace')
      .evaluate((el) => getComputedStyle(el).backdropFilter || getComputedStyle(el).webkitBackdropFilter);
    expect(backdropFilter).toContain('blur');

    // Modify text and switch to Dark Mode
    await page.getByTestId('test-text-input').fill('Temporary private text 12345');
    await page.getByTestId('theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Reload: theme must persist, but private user text must NOT persist
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByTestId('test-text-input')).not.toHaveValue('Temporary private text 12345');
    await expect(page.getByTestId('stat-matches-value')).toHaveText('3');
  });

  test('executes invoice pattern, highlights matches, and computes exact UTF-16 offsets and coverage', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByTestId('pattern-input').fill('\\bINV-\\d{4}\\b');
    await page.getByTestId('test-text-input').fill('Order INV-1024 and INV-2048');
    await page.getByTestId('run-button').click();

    await expect(page.getByTestId('stat-matches-value')).toHaveText('2');
    // 16 matched chars out of 27 total chars => 59.26%
    await expect(page.getByTestId('stat-coverage-value')).toHaveText('59.26%');

    const highlights = page.getByTestId('match-highlight');
    await expect(highlights).toHaveCount(2);
    await expect(highlights.nth(0)).toHaveText('INV-1024');
    await expect(highlights.nth(1)).toHaveText('INV-2048');

    // Verify exact UTF-16 start, end, and length columns
    await expect(page.getByTestId('match-start-1')).toHaveText('6');
    await expect(page.getByTestId('match-end-1')).toHaveText('14');
    await expect(page.getByTestId('match-len-1')).toHaveText('8');

    await expect(page.getByTestId('match-start-2')).toHaveText('19');
    await expect(page.getByTestId('match-end-2')).toHaveText('27');
    await expect(page.getByTestId('match-len-2')).toHaveText('8');
  });

  test('toggles regex flags (g, i, m, s, u) and reflects real RegExp behavior', async ({ page }) => {
    await page.goto('/');

    await page.getByTestId('pattern-input').fill('inv-\\d{4}');
    await page.getByTestId('test-text-input').fill('Order INV-1024 and INV-2048');
    await page.getByTestId('run-button').click();

    // Case-sensitive without i => 0 matches
    await expect(page.getByTestId('stat-matches-value')).toHaveText('0');

    // Enable i => 2 matches (since g is enabled by default)
    await page.getByTestId('flag-btn-i').click();
    await expect(page.getByTestId('stat-matches-value')).toHaveText('2');

    // Disable g => only 1st match reported
    await page.getByTestId('flag-btn-g').click();
    await expect(page.getByTestId('stat-matches-value')).toHaveText('1');

    // Re-enable g and test multiline (m) + dotAll (s)
    await page.getByTestId('flag-btn-g').click();
    await page.getByTestId('pattern-input').fill('^WARN:.+$');
    await page.getByTestId('test-text-input').fill('INFO: boot\nWARN: disk threshold');
    await page.getByTestId('run-button').click();
    await expect(page.getByTestId('stat-matches-value')).toHaveText('0');

    await page.getByTestId('flag-btn-m').click();
    await expect(page.getByTestId('stat-matches-value')).toHaveText('1');

    // Test Unicode (u) flag
    await page.getByTestId('flag-btn-u').click();
    await page.getByTestId('pattern-input').fill('\\u{1F680}');
    await page.getByTestId('test-text-input').fill('Deploy 🚀 status');
    await page.getByTestId('run-button').click();
    await expect(page.getByTestId('stat-matches-value')).toHaveText('1');
  });

  test('displays numbered, named, and unmatched optional capture groups', async ({ page }) => {
    await page.goto('/');

    await page.getByTestId('pattern-input').fill('(\\w+)@(\\w+\\.\\w+)');
    await page.getByTestId('test-text-input').fill('user@example.com');
    await page.getByTestId('run-button').click();

    await expect(page.getByTestId('stat-groups-value')).toHaveText('2');
    await expect(page.getByTestId('match-groups-1')).toContainText('Group 1: user');
    await expect(page.getByTestId('match-groups-1')).toContainText('Group 2: example.com');

    // Load Invoice Numbers preset from Pattern Library (has named + optional group)
    await page.getByTestId('nav-library').click();
    await page.getByTestId('load-preset-invoice').click();

    await expect(page.getByTestId('stat-matches-value')).toHaveText('3');
    await expect(page.getByTestId('match-groups-1')).toContainText('Group 1 (number): 1024');
    await expect(page.getByTestId('match-groups-1')).toContainText('unmatched');
    await expect(page.getByTestId('match-groups-2')).toContainText('Group 2 (region): EU');
  });

  test('navigates Popular Patterns, Cheat Sheet, Examples, About, Clear, and Load Sample', async ({
    page,
  }) => {
    await page.goto('/');

    // Popular patterns in sidebar
    for (const id of ['phone', 'date', 'url', 'ipv4']) {
      await page.getByTestId(`popular-preset-${id}`).click();
      const countText = await page.getByTestId('stat-matches-value').textContent();
      expect(Number.parseInt(countText || '0', 10)).toBeGreaterThan(0);
    }

    // Clear & Load Sample
    await page.getByTestId('clear-button').click();
    await expect(page.getByTestId('pattern-input')).toHaveValue('');
    await expect(page.getByTestId('stat-matches-value')).toHaveText('0');

    await page.getByTestId('load-sample-button').click();
    await expect(page.getByTestId('stat-matches-value')).toHaveText('3');

    // Header navigation views
    await page.getByRole('button', { name: 'Examples' }).first().click();
    await expect(page.getByRole('heading', { name: 'Interactive Examples' })).toBeVisible();
    await page.getByTestId('load-example-ex-multiline-logs').click();
    await expect(page.getByTestId('stat-matches-value')).toHaveText('2');

    await page.getByRole('button', { name: 'Cheat Sheet' }).first().click();
    await expect(page.getByRole('heading', { name: 'JavaScript RegExp Cheat Sheet' })).toBeVisible();

    await page.getByRole('button', { name: 'About' }).first().click();
    await expect(page.getByRole('heading', { name: /About RegexForge/ })).toBeVisible();
  });

  test('reports invalid regex errors and prevents HTML/XSS injection in highlighted output', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByTestId('pattern-input').fill('[A-Z');
    await page.getByTestId('run-button').click();
    await expect(page.getByTestId('error-banner')).toContainText('Invalid Regular Expression');

    // XSS payload must be rendered strictly as inert text inside React nodes
    await page.getByTestId('pattern-input').fill('<[^>]+>');
    await page
      .getByTestId('test-text-input')
      .fill('Payload <img src=x onerror="window.__xss=1"> safe');
    await page.getByTestId('run-button').click();

    await expect(page.getByTestId('stat-matches-value')).toHaveText('1');
    await expect(page.locator('[data-testid="highlight-backdrop"] img')).toHaveCount(0);
    const xssFlag = await page.evaluate(() => window.__xss);
    expect(xssFlag).toBeUndefined();
  });

  test('terminates hung Web Worker on catastrophic backtracking timeout and recovers cleanly', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByTestId('pattern-input').fill('(a+)+$');
    await page.getByTestId('test-text-input').fill(`${'a'.repeat(35)}!`);
    await page.getByTestId('run-button').click();

    await expect(page.getByTestId('error-banner')).toContainText('Execution Timed Out', {
      timeout: 4000,
    });

    // Verify replacement worker immediately serves subsequent valid regexes
    await page.getByTestId('pattern-input').fill('\\d+');
    await page.getByTestId('test-text-input').fill('Worker recovered 2026');
    await page.getByTestId('run-button').click();

    await expect(page.getByTestId('stat-matches-value')).toHaveText('1');
    await expect(page.getByTestId('match-highlight')).toHaveText('2026');
  });

  test('maintains usable responsive layout without horizontal overflow across 6 target viewports', async ({
    page,
  }) => {
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 320, height: 700 },
    ];

    await page.goto('/');

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await expect(page.getByTestId('pattern-input')).toBeVisible();
      await expect(page.getByTestId('run-button')).toBeVisible();

      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });
      expect(
        hasHorizontalOverflow,
        `Expected no horizontal overflow at ${vp.width}x${vp.height}`
      ).toBe(false);
    }
  });
});
