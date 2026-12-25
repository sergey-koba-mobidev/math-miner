import { test, expect, type Page } from '@playwright/test';

const COLS = 12;
const IOS_MAX_CANVAS_AREA = 16_777_216;

const open = async (page: Page) => {
  // Record the largest canvas ever allocated, including off-screen ones.
  await page.addInitScript(() => {
    (window as any).maxCanvasArea = 0;
    for (const prop of ['width', 'height'] as const) {
      const original = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, prop)!;
      Object.defineProperty(HTMLCanvasElement.prototype, prop, {
        ...original,
        set(value) {
          original.set!.call(this, value);
          (window as any).maxCanvasArea = Math.max((window as any).maxCanvasArea, this.width * this.height);
        },
      });
    }
  });
  await page.goto('');
  await expect(page.locator('[data-testid=mine] canvas')).toBeVisible();
};

// Number of visible cells whose centre has not been painted.
const countBlankCells = (page: Page) => page.evaluate(async (cols) => {
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const canvas = document.querySelector<HTMLCanvasElement>('[data-testid=mine] canvas')!;
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  const ctx = copy.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0);
  const tile = canvas.width / cols;
  let blank = 0;
  for (let y = tile / 2; y < canvas.height; y += tile) {
    for (let c = 0; c < cols; c++) {
      if (ctx.getImageData((c + 0.5) * tile, y, 1, 1).data[3] !== 255) blank++;
    }
  }
  return blank;
}, COLS);

// The first frames can take seconds with the software renderer used in CI containers.
const expectPainted = (page: Page) => expect.poll(() => countBlankCells(page), { timeout: 12_000 }).toBe(0);

const expectMineFits = async (page: Page) => {
  const view = page.viewportSize()!;
  const mine = (await page.locator('[data-testid=mine]').boundingBox())!;
  const canvas = (await page.locator('[data-testid=mine] canvas').boundingBox())!;
  expect(canvas.x).toBeGreaterThanOrEqual(mine.x);
  expect(canvas.x + canvas.width).toBeLessThanOrEqual(view.width + 0.5);
  expect(mine.y + mine.height).toBeCloseTo(view.height, 0);
  expect(mine.height).toBeGreaterThan(view.height * 0.5);
};

const clickCell = async (page: Page, row: number, col: number) => {
  const box = (await page.locator('[data-testid=mine] canvas').boundingBox())!;
  const tile = box.width / COLS;
  await page.mouse.click(box.x + (col + 0.5) * tile, box.y + (row + 0.5) * tile);
};

test('mine cells are painted at the top and after scrolling', async ({ page }) => {
  await open(page);
  await expectPainted(page);
  for (const position of [0.37, 1]) {
    await page.locator('[data-testid=mine]').evaluate((el, p) => { el.scrollTop = el.scrollHeight * p; }, position);
    await expectPainted(page);
  }
  expect(await page.evaluate(() => (window as any).maxCanvasArea)).toBeLessThan(IOS_MAX_CANVAS_AREA);
});

test('mine and HUD fit the screen, also after rotation', async ({ page }) => {
  await open(page);
  const { width, height } = page.viewportSize()!;
  for (const size of [{ width, height }, { width: height, height: width }]) {
    await page.setViewportSize(size);
    await expect(async () => {
      await expectMineFits(page);
      for (const item of await page.locator('[data-testid=hud] button, [data-resource-icon]').all()) {
        const box = (await item.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(size.width);
        expect(box.y + box.height).toBeLessThanOrEqual(size.height);
      }
    }).toPass({ timeout: 12_000 });
    await expectPainted(page);
  }
});

test('tapping a cell opens a problem that fits, and solving it digs the cell', async ({ page }) => {
  await open(page);
  await clickCell(page, 1, 4); // directly below the starting cave
  const form = page.locator('form');
  await expect(form).toBeVisible();

  const { width, height } = page.viewportSize()!;
  for (const button of await form.locator('button').all()) {
    const box = (await button.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
  }

  // Problems this close to the surface are always additions.
  const question = (await page.getByText('= ?').textContent())!;
  const [a, b] = question.match(/\d+/g)!.map(Number);
  await form.locator('input').fill(String(a + b));
  await form.locator('button[type=submit]').click();
  await expect(form).toBeHidden();

  // Only the dug cell is saved...
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mineDugTiles'))).toBe(JSON.stringify([1 * COLS + 4]));
  // ...and it is still dug after a reload: the cell below can be reached now.
  await page.reload();
  await clickCell(page, 2, 4);
  await expect(form).toBeVisible();
});

test('a wrong answer blocks answering for a few seconds, even in another cell', async ({ page }) => {
  await open(page);
  await clickCell(page, 1, 4);
  const form = page.locator('form');
  const check = form.locator('button[type=submit]');
  await form.locator('input').fill('999');
  await check.click();
  await expect(check).toBeDisabled();
  await expect(form.getByRole('status')).toContainText('Not quite');

  await form.getByRole('button', { name: 'Cancel' }).click();
  await clickCell(page, 1, 5);
  await expect(check).toBeDisabled();
  await expect(check).toBeEnabled({ timeout: 6000 });
});

test('bestiary shows every monster once', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('currentMobIndex', '30'));
  await open(page);
  await page.locator('[data-testid=hud]').getByRole('button', { name: 'Bestiary' }).click();
  await expect(page.locator('[data-testid=mob-list] canvas')).toHaveCount(32); // 31 discovered + the next one
  // One more canvas for the details and up to five for the loot icons
  expect(await page.locator('.fixed canvas').count()).toBeLessThanOrEqual(38);
});
