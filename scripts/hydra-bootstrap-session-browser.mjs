// Shared browser exercise. Callers own the browser and suppress diagnostics.
import assert from 'node:assert/strict';

export async function exerciseBootstrapBrowser({ browser, origin, email, password, ignoreHTTPSErrors = false }) {
  const unexpected = [];
  async function limitToOrigin(context) {
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) { unexpected.push(url.origin); await route.abort(); }
      else await route.continue();
    });
  }
  const context = await browser.newContext({ ignoreHTTPSErrors });
  try {
    await limitToOrigin(context);
    const page = await context.newPage(); page.setDefaultTimeout(60000); page.setDefaultNavigationTimeout(60000);
    await page.goto(`${origin}/login`);
    await page.getByLabel('Email').fill(email); await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByTestId('zitadel-input-password').fill(password); await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL(`${origin}/app`); await page.getByRole('heading', { name: 'Signed in', exact: true }).waitFor();
    const oldCookie = (await context.cookies(origin)).find(c => c.name === '__Host-zitadel_session'); assert.ok(oldCookie?.value);
    await page.getByRole('button', { name: 'Sign out', exact: true }).click(); await page.waitForURL(`${origin}/login`);
    const replay = await browser.newContext({ ignoreHTTPSErrors });
    try {
      await limitToOrigin(replay); await replay.addCookies([oldCookie]);
      const replayPage = await replay.newPage(); replayPage.setDefaultNavigationTimeout(60000);
      await replayPage.goto(`${origin}/app`); await replayPage.waitForURL(`${origin}/login`);
    } finally { await replay.close(); }
    assert.deepEqual(unexpected, []);
    return { officialLogin: true, managedLogout: true, replayDenied: true };
  } finally { await context.close(); }
}
