const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('C:/Users/Admin/AppData/Local/Programs/CWU-ClaudeCode/node_modules/playwright');

const GAME_DIR = __dirname;
const SHOT_DIR = path.join(GAME_DIR, 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const filePath = path.join(GAME_DIR, cleanUrl === '/' ? 'index.html' : cleanUrl);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        const mime = ext === '.html' ? 'text/html; charset=utf-8' : 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': mime });
        fs.createReadStream(filePath).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

(async () => {
  const { server, url } = await startServer();
  const browser = await chromium.launch({ headless: true });
  const report = {
    url,
    consoleErrors: [],
    pageErrors: [],
    iphone: {},
    desktop: {},
    screenshots: [],
  };

  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') report.consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      report.pageErrors.push(String(err));
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    report.iphone.initialLayout = await page.evaluate(() => {
      const doc = document.documentElement;
      const canvas = document.querySelector('canvas');
      const rect = canvas ? canvas.getBoundingClientRect() : null;
      return {
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        overflowX: doc.scrollWidth > window.innerWidth,
        overflowY: doc.scrollHeight > window.innerHeight,
        canvasRect: rect ? { w: Math.round(rect.width), h: Math.round(rect.height) } : null,
      };
    });

    const shot1 = path.join(SHOT_DIR, '01_title_iphone.png');
    await page.screenshot({ path: shot1 });
    report.screenshots.push(shot1);

    // Tap left starter card (Sparky) on canvas
    await page.mouse.click(72, 240);
    await page.waitForTimeout(600);

    const shot2 = path.join(SHOT_DIR, '02_overworld_iphone.png');
    await page.screenshot({ path: shot2 });
    report.screenshots.push(shot2);

    // Test touch D-pad button (Up)
    const startPos = await page.evaluate(() => ({ px, py }));
    await page.tap('button[data-k="ArrowUp"]');
    await page.waitForTimeout(250);
    const afterTapPos = await page.evaluate(() => ({ px, py }));
    report.iphone.dpadTapMoved = (afterTapPos.py < startPos.py);

    // Walk north into tall grass until battle starts
    const walkSequence = [
      'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp',
      'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft',
      'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown',
      'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft',
      'ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowLeft',
    ];
    for (const k of walkSequence) {
      const inBattle = await page.evaluate(() => state === STATES.BATTLE);
      if (inBattle) break;
      await page.keyboard.down(k);
      await page.waitForTimeout(160);
      await page.keyboard.up(k);
      await page.waitForTimeout(60);
    }

    const battleCheck = await page.evaluate(() => ({
      inBattle: state === STATES.BATTLE,
      enemyName: battle ? battle.enemy.name : null,
      enemyHpBefore: battle ? battle.enemy.hp : null,
    }));
    report.iphone.battleCheck = battleCheck;

    const shot3 = path.join(SHOT_DIR, '03_mid_iphone.png');
    await page.screenshot({ path: shot3 });
    report.screenshots.push(shot3);

    if (battleCheck.inBattle) {
      // Wait for initial encounter message to clear so buttons appear
      await page.waitForTimeout(1600);
      // Click Special Attack button (top-right battle button)
      const spBtn = await page.evaluate(() => {
        if (!battle || !battle.btns || !battle.btns[1]) return null;
        return { x: battle.btns[1].x + 40, y: battle.btns[1].y + 16 };
      });
      if (spBtn) {
        await page.mouse.click(spBtn.x, spBtn.y);
        await page.waitForTimeout(1500);
      }
      const afterSp = await page.evaluate(() => ({
        enemyHpAfter: battle ? battle.enemy.hp : null,
        isNaN: battle ? Number.isNaN(battle.enemy.hp) : false,
        battleMsg,
      }));
      report.iphone.afterSpecialAttack = afterSp;

      const shot4 = path.join(SHOT_DIR, '04_battle_action_iphone.png');
      await page.screenshot({ path: shot4 });
      report.screenshots.push(shot4);
    }

    // Desktop check
    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const dPage = await desktopCtx.newPage();
    dPage.on('pageerror', (err) => report.pageErrors.push('desktop:' + String(err)));
    await dPage.goto(url, { waitUntil: 'networkidle' });
    await dPage.waitForTimeout(400);
    const shot5 = path.join(SHOT_DIR, '05_desktop.png');
    await dPage.screenshot({ path: shot5 });
    report.screenshots.push(shot5);
    report.desktop.overflowX = await dPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  } finally {
    await browser.close();
    server.close();
  }

  console.log(JSON.stringify(report, null, 2));
})();
