import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const url = 'https://velmuruganvaradharaj1122.github.io/Digital-seller/';
const outputDirectory = 'docs/screenshots';
await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  for (const view of [
    { name: 'storefront-desktop.png', width: 1440, height: 1000 },
    { name: 'storefront-mobile.png', width: 390, height: 844 },
  ]) {
    const page = await browser.newPage({ viewport: { width: view.width, height: view.height }, deviceScaleFactor: 1 });
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    await page.locator('#home-categories a').first().waitFor({ state: 'visible', timeout: 30000 });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${outputDirectory}/${view.name}`, type: 'png' });
    await page.close();
    console.log(`Captured ${view.width}x${view.height} storefront view at ${url}`);
  }
} finally {
  await browser.close();
}
