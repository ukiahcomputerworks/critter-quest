const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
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
    checks: {},
    iphone: {},
    shortViewport: {},
    desktop: {},
    screenshots: [],
    contactSheet: null,
    allPassed: false,
  };

  try {
    // 1) iPhone 390x844 full playtest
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
    await page.waitForTimeout(400);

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
    await page.waitForTimeout(400);

    const shot2 = path.join(SHOT_DIR, '02_overworld_iphone.png');
    await page.screenshot({ path: shot2 });
    report.screenshots.push(shot2);

    // Test touch D-pad quick tap
    const startPos = await page.evaluate(() => ({ px, py }));
    await page.tap('button[data-k="ArrowUp"]');
    await page.waitForTimeout(250);
    const afterTapPos = await page.evaluate(() => ({ px, py }));
    report.checks.dpadTapMoved = afterTapPos.py < startPos.py;

    // Test Heal Pad (2,5) and Professor hint (3,8)
    const worldChecks = await page.evaluate(() => {
      party[0].hp = 10;
      moveTimer = 0;
      px = 3; py = 5;
      movePlayer(-1, 0); // steps onto Heal Pad at (2,5)
      const healedHp = party[0].hp;
      const maxHp = party[0].maxHp;

      moveTimer = 0;
      px = 4; py = 8;
      movePlayer(-1, 0); // steps onto Professor at (3,8)
      const profMsg = battleMsg;

      return {
        healedToFull: healedHp === maxHp,
        profHintShown: /catch 3 critters/i.test(profMsg),
        profMsg,
      };
    });
    report.checks.healPad = worldChecks.healedToFull;
    report.checks.professorHint = worldChecks.profHintShown;
    report.iphone.worldChecks = worldChecks;

    // Walk into tall grass until wild battle starts
    await page.evaluate(() => { px = 5; py = 3; moveTimer = 0; });
    const walkSequence = [
      'ArrowUp', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown',
      'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight',
      'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft',
      'ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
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
    report.checks.battleTriggered = battleCheck.inBattle;
    report.iphone.battleCheck = battleCheck;

    const shot3 = path.join(SHOT_DIR, '03_mid_iphone.png');
    await page.screenshot({ path: shot3 });
    report.screenshots.push(shot3);

    if (battleCheck.inBattle) {
      await page.waitForTimeout(1400);
      // Special Attack
      const spBtn = await page.evaluate(() => {
        if (!battle || !battle.btns || !battle.btns[1]) return null;
        return { x: battle.btns[1].x + 40, y: battle.btns[1].y + 16 };
      });
      if (spBtn) {
        await page.mouse.click(spBtn.x, spBtn.y);
        await page.waitForTimeout(1500);
      }
      const afterSp = await page.evaluate(() => ({
        inBattle: state === STATES.BATTLE,
        enemyHpAfter: battle ? battle.enemy.hp : null,
        isNaN: battle ? Number.isNaN(battle.enemy.hp) : false,
        battleMsg,
      }));
      report.checks.specialAttackNumeric =
        !afterSp.isNaN && (afterSp.enemyHpAfter === null || afterSp.enemyHpAfter < battleCheck.enemyHpBefore);
      report.iphone.afterSpecialAttack = afterSp;

      const shot4 = path.join(SHOT_DIR, '04_battle_action_iphone.png');
      await page.screenshot({ path: shot4 });
      report.screenshots.push(shot4);

      // If still in battle, test Berry heal & Run
      const stillInBattle = await page.evaluate(() => state === STATES.BATTLE);
      if (stillInBattle) {
        await page.waitForTimeout(1300);
        const berryAndRun = await page.evaluate(async () => {
          party[0].hp = Math.max(1, party[0].hp - 10);
          const hpBeforeBerry = party[0].hp;
          useBerry();
          const hpAfterBerry = party[0].hp;
          await new Promise((r) => setTimeout(r, 1800));
          const turnAfterBerry = playerTurn;
          doRun();
          await new Promise((r) => setTimeout(r, 800));
          return {
            hpHealed: hpAfterBerry > hpBeforeBerry,
            turnAfterBerry,
            exitedBattle: state === STATES.OVERWORLD && battle === null,
            playerTurnAfterRun: playerTurn,
          };
        });
        report.checks.berryHeal = berryAndRun.hpHealed && berryAndRun.turnAfterBerry;
        report.checks.runExitsCleanly = berryAndRun.exitedBattle && berryAndRun.playerTurnAfterRun;
        report.iphone.berryAndRun = berryAndRun;
      } else {
        // Enemy fainted in 1 hit; verify Attack/Berry/Run cleanly on a fresh battle
        const freshBattleChecks = await page.evaluate(async () => {
          startBattle(WILD[0]);
          msgTimer = 0;
          party[0].hp = 20;
          const hpBefore = party[0].hp;
          useBerry();
          const hpAfter = party[0].hp;
          await new Promise((r) => setTimeout(r, 1800));
          const turnAfterBerry = playerTurn;
          doRun();
          await new Promise((r) => setTimeout(r, 800));
          return {
            hpHealed: hpAfter > hpBefore,
            turnAfterBerry,
            exitedBattle: state === STATES.OVERWORLD && battle === null,
            playerTurnAfterRun: playerTurn,
          };
        });
        report.checks.berryHeal = freshBattleChecks.hpHealed && freshBattleChecks.turnAfterBerry;
        report.checks.runExitsCleanly = freshBattleChecks.exitedBattle && freshBattleChecks.playerTurnAfterRun;
        report.iphone.berryAndRun = freshBattleChecks;
      }
    }

    // 1-critter faint recovery check (heals all & warps to Heal Pad (2,5))
    const singleFaint = await page.evaluate(async () => {
      party = [makeCritter(TYPES[0], 5)];
      party[0].hp = 1;
      px = 5; py = 7;
      startBattle(WILD[0]);
      msgTimer = 0;
      enemyTurn();
      await new Promise((r) => setTimeout(r, 2900));
      return {
        stateOverworld: state === STATES.OVERWORLD,
        atHealPad: px === 2 && py === 5,
        healedFull: party[0].hp === party[0].maxHp,
        playerTurn,
      };
    });
    report.checks.singleCritterFaintRecovery =
      singleFaint.stateOverworld && singleFaint.atHealPad && singleFaint.healedFull && singleFaint.playerTurn;
    report.iphone.singleFaint = singleFaint;

    // localStorage save & reload persistence check
    await page.evaluate(() => {
      party = [makeCritter(TYPES[0], 5), makeCritter(WILD[0], 4)];
      px = 6; py = 7;
      save();
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const reloadCheck = await page.evaluate(() => ({
      stateOverworld: state === STATES.OVERWORLD,
      partyLen: party.length,
      px,
      py,
    }));
    report.checks.saveReloadPersistence =
      reloadCheck.stateOverworld && reloadCheck.partyLen === 2 && reloadCheck.px === 6 && reloadCheck.py === 7;
    report.iphone.reloadCheck = reloadCheck;

    // 2) Short viewport (390x660) + multi-critter faint-swap regression
    const shortCtx = await browser.newContext({ viewport: { width: 390, height: 660 }, hasTouch: true });
    const sPage = await shortCtx.newPage();
    sPage.on('pageerror', (err) => report.pageErrors.push('short:' + String(err)));
    await sPage.goto(url, { waitUntil: 'networkidle' });
    await sPage.mouse.click(72, 200);
    await sPage.waitForTimeout(300);
    const faintSwap = await sPage.evaluate(async () => {
      party.push(makeCritter(WILD[0], 5));
      party[0].hp = 1;
      startBattle(WILD[4]);
      msgTimer = 0;
      enemyTurn();
      await new Promise((r) => setTimeout(r, 2500));
      const uiTop = H - 152;
      const playerY = Math.min(H * 0.54, uiTop - 42);
      const playerHudY = Math.max(92, playerY - 62);
      return {
        playerTurn,
        activeName: party[0].name,
        activeHp: party[0].hp,
        btnsCount: battle && battle.btns ? battle.btns.length : 0,
        uiTop,
        playerHudBottom: playerHudY + 36,
        overflowY: document.documentElement.scrollHeight > window.innerHeight,
      };
    });
    const shot6 = path.join(SHOT_DIR, '06_faint_swap_short.png');
    await sPage.screenshot({ path: shot6 });
    report.screenshots.push(shot6);
    report.shortViewport = faintSwap;
    report.checks.multiCritterFaintSwap =
      faintSwap.playerTurn &&
      faintSwap.activeHp > 0 &&
      faintSwap.btnsCount === 5 &&
      faintSwap.playerHudBottom < faintSwap.uiTop &&
      !faintSwap.overflowY;
    await shortCtx.close();

    // 3) Desktop 1280x720 check
    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const dPage = await desktopCtx.newPage();
    dPage.on('pageerror', (err) => report.pageErrors.push('desktop:' + String(err)));
    await dPage.goto(url, { waitUntil: 'networkidle' });
    await dPage.waitForTimeout(400);
    const shot5 = path.join(SHOT_DIR, '05_desktop.png');
    await dPage.screenshot({ path: shot5 });
    report.screenshots.push(shot5);
    report.desktop.overflowX = await dPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    report.checks.noOverflow =
      !report.iphone.initialLayout.overflowX &&
      !report.iphone.initialLayout.overflowY &&
      !report.desktop.overflowX;
    await desktopCtx.close();

    // 4) Best-effort 2x2 contact sheet via ffmpeg
    const contactPath = path.join(SHOT_DIR, 'contact_sheet.png');
    const sheetInputs = [shot1, shot2, shot3, shot6];
    if (sheetInputs.every((f) => fs.existsSync(f))) {
      try {
        execFileSync(
          'ffmpeg',
          [
            '-y',
            '-i', shot1,
            '-i', shot2,
            '-i', shot3,
            '-i', shot6,
            '-filter_complex', '[0:v]scale=390:844:force_original_aspect_ratio=decrease,pad=390:844:(ow-iw)/2:(oh-ih)/2[a];[1:v]scale=390:844:force_original_aspect_ratio=decrease,pad=390:844:(ow-iw)/2:(oh-ih)/2[b];[2:v]scale=390:844:force_original_aspect_ratio=decrease,pad=390:844:(ow-iw)/2:(oh-ih)/2[c];[3:v]scale=390:844:force_original_aspect_ratio=decrease,pad=390:844:(ow-iw)/2:(oh-ih)/2[d];[a][b]hstack[top];[c][d]hstack[bot];[top][bot]vstack',
            contactPath,
          ],
          { stdio: 'ignore', timeout: 15000 }
        );
        if (fs.existsSync(contactPath)) report.contactSheet = contactPath;
      } catch (_) {
        // ffmpeg not on PATH or failed; non-fatal
      }
    }

    report.checks.zeroErrors = report.consoleErrors.length === 0 && report.pageErrors.length === 0;
    report.allPassed = Object.values(report.checks).every(Boolean);
  } finally {
    await browser.close();
    server.close();
  }

  console.log(JSON.stringify(report, null, 2));
  if (!report.allPassed) process.exit(1);
})();
