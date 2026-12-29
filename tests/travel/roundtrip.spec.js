import { test, expect } from '@playwright/test';
import { createGame, SAVE_KEY, snapshot } from '../../src/state.js';

// Keep the combat tests in e2e. Give each viewport its own quiet world
// so that a knockback, death or random spawn does not mask a blocked road.
const views = [[320,568],[1280,800],[390,844],[1536,864],[360,760],[1024,768],
  [412,915],[1440,900],[375,667],[1920,1080],[430,932],[1680,1050]];
const classes = ['knight','hunter','herbalist','beast','rogue','priest'];

async function walk(page, touch, axis, goal) {
  const world = page.locator('#world');
  const read = async () => Number(await world.getAttribute('data-position-' + axis));
  const start = await read();
  const sign = Math.sign(goal - start);
  const reached = (margin = 5) => page.waitForFunction(({axis,goal,sign,margin}) => {
    const value = Number(document.querySelector('#world').getAttribute('data-position-' + axis));
    return sign * (value - goal) >= -margin;
  }, {axis, goal, sign, margin}, {timeout: 9000});
  if (Math.abs(start - goal) > 9) {
    if (touch) {
      const box = await page.locator('#touch-stick').boundingBox();
      const center = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
      const radius = Math.min(box.width, box.height) * 0.34;
      const tilt = amount => ({ ...center, [axis]: center[axis] + sign * radius * amount });
      const session = await page.context().newCDPSession(page);
      const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', {type,touchPoints});
      try {
        await send('touchStart', [center]);
        // Release close to the doorway at walking speed even on slow devices.
        if (Math.abs(start - goal) > 70) {
          await send('touchMove', [tilt(1)]);
          await reached(52);
        }
        if (sign * (goal - await read()) > 5) {
          await send('touchMove', [tilt(0.54)]);
          await reached();
        }
      } finally {
        await send('touchEnd', []);
        await session.detach();
      }
    } else {
      const key = axis === 'x' ? (sign > 0 ? 'd' : 'a') : (sign > 0 ? 's' : 'w');
      await page.keyboard.down(key);
      try { await reached(); } finally { await page.keyboard.up(key); }
    }
  }
  await page.waitForTimeout(165);
  expect(Math.abs(await read() - goal), axis + ' → ' + goal).toBeLessThan(35);
  const visible = await world.evaluate(el => {
    const [x,y,z] = el.dataset.camera.split(',').map(Number);
    const px = (+el.dataset.positionX - x) * z;
    const py = (+el.dataset.positionY - y) * z;
    return px > 8 && px < el.width - 8 && py > 35 && py < el.height - 8;
  });
  expect(visible).toBe(true);
}

for (const [i,[width,height]] of views.entries()) {
  const touch = height > width;
  test.describe(width + '×' + height, () => {
    test.use({ viewport:{width,height}, hasTouch:touch, isMobile:touch,
      reducedMotion:i%3 === 0 ? 'reduce' : 'no-preference' });
    test('방울다리와 샘터를 돌아 광장에 재접속', async ({page}) => {
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const game = createGame(classes[i % classes.length]);
      Object.assign(game.player, {x:292,y:390,level:10});
      Object.assign(game.quests, {hunt:'done',provisionIndex:8,well:'restored',
        restore:'restored',forest:'scout',secondSkill:true,training:'learned'});
      for (const m of game.monsters) {
        if (m.kind !== 'training') Object.assign(m, {health:0,respawn:999});
      }
      await page.addInitScript(([key,data]) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(data));
      }, [SAVE_KEY,snapshot(game)]);
      await page.goto('/');
      const world = page.locator('#world');
      await expect(world).toBeFocused();
      const press = sel => touch ? page.locator(sel).tap() : page.locator(sel).click();
      const map = async () => {
        await press('#map-toggle');
        await press('#map-zoom');
        if (touch) await page.setViewportSize({width:height,height:width});
        for (const id of ['large-map','close-map','map-zoom'])
          await expect(page.locator('#' + id)).toBeInViewport({ratio:1});
        await press('#map-zoom');
        await press('#close-map');
        if (touch) {
          await page.setViewportSize({width,height});
          await expect(page.locator('#touch-stick')).toBeInViewport({ratio:1});
          await page.waitForFunction(w => innerWidth === w, width);
          await page.evaluate(() => new Promise(resolve =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        }
        await expect(world).toBeFocused();
      };
      const X = x => walk(page,touch,'x',x);
      const Y = y => walk(page,touch,'y',y);
      // A delayed key release can overshoot the narrow doorway even within
      // the 35px walking tolerance. Re-align using actual movement input.
      const alignGate = async () => {
        await Y(465);
        const offset = async () => Math.abs(Number(await world.getAttribute('data-position-y')) - 465);
        if (await offset() > 13) await Y(465);
        expect(await offset()).toBeLessThanOrEqual(24);
      };
      await Y(90); await Y(-104); await map();
      await Y(-392); await X(369); await Y(-475); await X(455); await Y(-538);
      await X(350); await Y(-416); await X(292); await Y(-105); await Y(130); await Y(401);
      await X(403); await alignGate(); await X(824); await Y(285); await X(1610);
      await X(1930); await Y(516); await map();
      await X(1985); await Y(584); await X(1233); await alignGate(); await X(408);
      await Y(395); await X(292);
      await page.waitForTimeout(380);
      await page.reload();
      await expect(world).toBeFocused();
      expect(Math.abs(Number(await world.getAttribute('data-position-x')) - 292)).toBeLessThan(40);
      expect(Math.abs(Number(await world.getAttribute('data-position-y')) - 395)).toBeLessThan(40);
      expect(errors).toEqual([]);
    });
  });
}
