// 自動テスト: node tests/run.mjs
// 小さな HTTP サーバーでゲームを配信し、ヘッドレス Chrome を DevTools プロトコルで操作して確かめる。
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync, existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = join(ROOT, p);
    if (!f.startsWith(ROOT) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' });
    res.end(readFileSync(f));
}).listen(0);
const BASE = `http://127.0.0.1:${server.address().port}/`;

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'hl-'))}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let targets = [];
for (let i = 0; i < 50 && !targets.length; i++) { try { targets = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).filter(t => t.type === 'page'); } catch { } await sleep(200); }
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let mid = 0; const waits = new Map(); const errors = [];
ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
});
const send = (method, params = {}) => new Promise(r => { const i = ++mid; waits.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval error');
    return r.result.result.value;
};
await send('Page.enable');
await send('Runtime.enable');
async function open(width = 390, height = 844) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await send('Page.navigate', { url: 'about:blank' });
    await sleep(200);
    await send('Page.navigate', { url: BASE + 'index.html' });
    await sleep(800);
    await evaluate('window.__heartlineGuardMs = 0;');
}
async function fresh() {
    await send('Page.navigate', { url: BASE + 'index.html' });
    await sleep(500);
    await evaluate('localStorage.clear(); resetting = true;');
    await open();
}

let failed = 0;
async function test(name, fn) {
    try { await fn(); console.log('ok   ' + name); }
    catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + e.message); }
}
const assert = (c, msg) => { if (!c) throw new Error(msg); };

// 画面の場面を最後まで「次へ」で送る（選択肢は 0 番）
const PLAY_SCENE = `
    for (let i = 0; i < 30 && document.querySelector('#scene').open; i++) {
        const b = document.querySelector('#scene-choices button'); b.click();
    }`;

await test('登録して序章を見ると町の画面になる', async () => {
    await fresh();
    const r = await evaluate(`
        const before = !document.querySelector('#register').hidden;
        document.querySelector('#reg-name').value = 'アオイ';
        document.querySelector('#reg-name').dispatchEvent(new Event('input'));
        document.querySelector('[data-gender="f"]').click();
        document.querySelector('#reg-go').click();
        const sceneOpen = document.querySelector('#scene').open;
        const firstText = document.querySelector('#scene-text').textContent;
        ${PLAY_SCENE}
        return { before, sceneOpen, firstText, app: !document.querySelector('#app').hidden, work: !!document.querySelector('#btn-work'), name: state.name, gender: state.gender };
    `);
    assert(r.before && r.sceneOpen && r.app && r.work, JSON.stringify(r));
    assert(r.name === 'アオイ' && r.gender === 'f', JSON.stringify(r));
});

await test('配達でミナに会い、あいさつが届く。返事で友好度が上がる', async () => {
    const r = await evaluate(`
        document.querySelector('#btn-work').click();
        const who = document.querySelector('#scene-speaker').textContent || document.querySelector('#scene-text').textContent;
        ${PLAY_SCENE}
        const c = state.chat.mina;
        const greetWaiting = c.talk === 'greet' && c.unread === 1;
        document.querySelector('[data-tab="chat"]').click();
        document.querySelector('[data-open="mina"]').click();
        const replies = document.querySelectorAll('[data-reply]').length;
        document.querySelector('[data-reply="0"]').click();
        return { met: state.met, greetWaiting, replies, fp: c.fp, talk: c.talk, period: state.period, gold: state.gold, unread: c.unread };
    `);
    assert(r.met.includes('mina') && r.greetWaiting && r.replies === 2, JSON.stringify(r));
    assert(r.fp === 4 && r.talk === null && r.period === 1 && r.gold === 75 && r.unread === 0, JSON.stringify(r));
});

await test('時間が進むと雑談が届き、夜には眠って次の日へ進める', async () => {
    const r = await evaluate(`
        state.chat.mina.talkAt = now() + 1;
        document.querySelector('[data-tab="town"]').click();
        document.querySelector('#btn-rest').click();
        const t1 = state.chat.mina.talk;
        document.querySelector('#btn-rest').click();
        const night = state.period === 3 && !!document.querySelector('#btn-sleep');
        document.querySelector('#btn-sleep').click();
        return { t1, night, day: state.day, period: state.period };
    `);
    assert(String(r.t1).startsWith('talks:') && r.night && r.day === 2 && r.period === 0, JSON.stringify(r));
});

await test('段階が上がると贈り物が届き、親友で告白、受けると恋人と記念の贈り物', async () => {
    const r = await evaluate(`
        const c = state.chat.mina;
        c.talk = null; c.story = 3;
        const g0 = state.gold;
        addFp('mina', 100);
        const gifted = c.gifted, gold1 = state.gold - g0;
        c.confessAt = 0; c.talkAt = 0;
        chatTick();
        const confess = c.talk;
        reply('mina', 0);
        return { gifted, gold1, confess, love: c.love, gold2: state.gold - g0, stage: stageName(c), marks: c.log.filter(e => e.sys).map(e => e.kind) };
    `);
    assert(r.gifted === 4 && r.gold1 === 20 + 40 + 60 + 100, JSON.stringify(r));
    assert(r.confess === 'confess' && r.love === 1 && r.stage === '恋人' && r.gold2 === r.gold1 + 150, JSON.stringify(r));
});

await test('告白を待ってもらうと、しばらくしてまた届く', async () => {
    const r = await evaluate(`
        meet('seil');
        const c = state.chat.seil;
        reply('seil', 0);
        c.fp = 100; c.story = 3;
        c.confessAt = 0;
        chatTick();
        const first = c.talk;
        reply('seil', 1);
        const soon = (chatTick(), c.talk);
        state.day += 3;
        chatTick();
        return { first, soon, later: c.talk, love: c.love };
    `);
    assert(r.first === 'confess' && r.soon !== 'confess' && r.love === 0, JSON.stringify(r));
});

await test('別れると元恋人になり友好度が下がる。戻すとよりを戻す話が届く', async () => {
    const r = await evaluate(`
        const c = state.chat.mina;
        c.talk = null;
        breakUp('mina');
        const after = { love: c.love, ex: c.ex, fp: c.fp, stage: stageName(c) };
        const g0 = state.gold;
        addFp('mina', 90);
        const noGift = state.gold === g0;
        c.talk = null; c.confessAt = 0;
        chatTick();
        const reunion = c.talk;
        reply('mina', 0);
        return { after, noGift, reunion, love: c.love, ex: c.ex, extraGold: state.gold - g0 };
    `);
    assert(r.after.love === 0 && r.after.ex === 1 && r.after.fp === 10, JSON.stringify(r));
    assert(r.noGift && r.reunion === 'reunion' && r.love === 1 && r.ex === 0 && r.extraGold === 0, JSON.stringify(r));
});

await test('カイは別れを食い下がる。やめると恋人のまま', async () => {
    const r = await evaluate(`
        meet('kai');
        const c = state.chat.kai;
        c.love = 1; c.talk = null;
        ui.tab = 'chat'; ui.chat = 'kai'; render();
        document.querySelector('#btn-break').click();
        document.querySelector('#confirm-ok').click();
        const plead = c.talk;
        reply('kai', 1);
        return { plead, love: c.love };
    `);
    assert(r.plead === 'plead' && r.love === 1, JSON.stringify(r));
});

await test('ミナは返事をしないと追いメッセージを送る', async () => {
    const r = await evaluate(`
        const c = state.chat.mina;
        c.talk = null; c.talkAt = 0;
        chatTick();
        const n0 = c.log.length;
        for (let i = 0; i < 20; i++) { state.period = (state.period + 1) % 4; if (state.period === 0) state.day++; chatTick(); }
        return { nags: c.log.slice(n0).filter(e => e.nag).length, max: PEOPLE.mina.nags.length };
    `);
    assert(r.nags === r.max, JSON.stringify(r));
});

await test('会いに行くと時間が進み、贈り物で好きなものなら大きく上がる', async () => {
    const r = await evaluate(`
        state.period = 0;
        meet('lydia');
        const c = state.chat.lydia;
        c.fp = 0; c.visitedDay = 0;
        state.items = { sweets: 1 };
        ui.tab = 'town'; ui.chat = null; render();
        document.querySelector('[data-visit="lydia"]').click();
        document.querySelector('#scene-choices [data-choice="1"]').click();
        const fp1 = c.fp;
        document.querySelector('#scene-choices [data-next]').click();
        document.querySelector('#scene-choices [data-choice="0"]').click();   // 贈り物を渡す
        document.querySelector('#scene-choices [data-choice="0"]').click();   // 焼き菓子
        const fp2 = c.fp;
        ${PLAY_SCENE}
        return { fp1, fp2, want: Math.round(8 * (1 + perkTotal('gift'))), items: state.items, period: state.period, visited: c.visitedDay === state.day, btnOff: document.querySelector('[data-visit="lydia"]').disabled };
    `);
    assert(r.fp2 - r.fp1 === r.want && !r.items.sweets && r.period === 1 && r.visited && r.btnOff, JSON.stringify(r));
});

await test('会いに行って想いを伝えられる。仲良しでは断られ、友人なら恋人になる', async () => {
    const r = await evaluate(`
        meet('seil');
        const c = state.chat.seil;
        const go = () => {
            state.period = 1; c.visitedDay = 0; state.items = {}; c.story = 2;
            ui.tab = 'town'; ui.chat = null; render();
            document.querySelector('[data-visit="seil"]').click();
            document.querySelector('#scene-choices [data-choice="1"]').click();
            document.querySelector('#scene-choices [data-next]').click();
            const labels = [...document.querySelectorAll('#scene-choices button')].map(b => b.textContent);
            document.querySelector('#scene-choices [data-choice="0"]').click();   // 想いを伝える
            document.querySelector('#scene-choices [data-choice="0"]').click();   // あなたが好きです
            const text = document.querySelector('#scene-text').textContent;
            ${PLAY_SCENE}
            return { labels, text };
        };
        c.love = 0; c.ex = 0; c.askAt = 0; c.fp = 35;
        const a = go();
        const refused = !c.love && c.askAt > now() && !canAsk('seil');
        c.fp = 65; c.askAt = 0;
        const gold = state.gold;
        const b = go();
        return { a, b, refused, love: c.love, gold: state.gold - gold, hidden: !canAsk('seil'), no: fill(PEOPLE.seil.askLines.no), yes: fill(PEOPLE.seil.askLines.yes) };
    `);
    assert(r.a.labels[0] === '想いを伝える' && r.a.text === r.no && r.refused, JSON.stringify(r));
    assert(r.love === 1 && r.b.text === r.yes && r.hidden, JSON.stringify(r));
});

await test('ほかの人と恋人になると、前からの恋人が拗ねて友好度が下がる', async () => {
    const r = await evaluate(`
        state.engaged = null;
        const m = state.chat.mina, s = state.chat.seil;
        m.love = 1; m.ex = 0; m.fp = 150;
        s.love = 0; s.ex = 0; s.fp = 65;
        becomeLovers('seil');
        const last = m.log.filter(e => e.text).at(-1).text;
        return { fp: m.fp, last, seil: s.love };
    `);
    assert(r.fp === 130 && r.last.includes('セイル') && r.seil === 1, JSON.stringify(r));
});

await test('仲の深い恋人に指輪を渡すと結末になり、ほかの恋人とは別れる', async () => {
    const r = await evaluate(`
        state.engaged = null; state.endings = []; delete state.items.ring;
        const l = state.chat.lydia, s = state.chat.seil;
        l.love = 1; l.ex = 0; l.fp = 150; s.love = 1; s.ex = 0;
        l.story = 3;
        const notYet = ringOnSale();
        l.story = 4;
        state.gold = 2000; state.period = 0; l.visitedDay = 0; state.items = {};
        ui.tab = 'town'; ui.chat = null; render();
        document.querySelector('#btn-shop').click();
        const onSale = !!document.querySelector('[data-buy="ring"]');
        document.querySelector('[data-buy="ring"]').click();
        const soldOut = !document.querySelector('[data-buy="ring"]');
        document.querySelector('#shop-close').click();
        document.querySelector('[data-visit="lydia"]').click();
        document.querySelector('#scene-choices [data-choice="1"]').click();
        document.querySelector('#scene-choices [data-next]').click();
        const labels = [...document.querySelectorAll('#scene-choices button')].map(b => b.textContent);
        document.querySelector('#scene-choices [data-choice="0"]').click();
        document.querySelector('#scene-choices [data-choice="0"]').click();
        ${PLAY_SCENE}
        const endOpen = document.querySelector('#ending').open;
        const title = document.querySelector('#ending-title').textContent;
        document.querySelector('#ending-continue').click();
        ui.tab = 'chat'; ui.chat = 'lydia'; render();
        const noBreak = !document.querySelector('#btn-break');
        return { notYet, onSale, soldOut, labels, endOpen, title, closed: !document.querySelector('#ending').open, engaged: state.engaged, endings: state.endings,
            seil: [s.love, s.ex], ring: state.items.ring || 0, noBreak, ask: canAsk('kai'), stage: stageName(l, 'lydia') };
    `);
    assert(!r.notYet && r.onSale && r.soldOut && r.labels[0] === '指輪を渡す', JSON.stringify(r));
    assert(r.endOpen && r.title.includes('リディア') && r.closed && r.engaged === 'lydia' && r.endings.join() === 'lydia', JSON.stringify(r));
    assert(r.seil.join() === '0,1' && r.ring === 0 && r.noBreak && !r.ask && r.stage === '婚約者', JSON.stringify(r));
});

await test('人物の画面に、仲の深さに応じた好みの手がかりが出る', async () => {
    const r = await evaluate(`
        const k = state.chat.kai; k.love = 0; k.ex = 0; k.fp = 35;
        ui.tab = 'people'; render();
        const card = [...document.querySelectorAll('.person')].find(e => e.textContent.includes('カイ'));
        return card.querySelectorAll('.hints li').length;
    `);
    assert(r === 2, String(r));
});

await test('市場で買える。お金が足りないと買えない', async () => {
    const r = await evaluate(`
        state.gold = 25; state.items = {};
        document.querySelector('#btn-shop').click();
        document.querySelector('[data-buy="sweets"]').click();
        const ok = state.items.sweets === 1 && state.gold === 25 - itemPrice('sweets');
        const off = document.querySelector('[data-buy="hairpin"]').disabled;
        document.querySelector('#shop-close').click();
        return { ok, off };
    `);
    assert(r.ok && r.off, JSON.stringify(r));
});

await test('特典が効く: リディアで配達の報酬、セイルで値引き', async () => {
    const r = await evaluate(`
        state.chat.lydia.fp = 60; state.chat.lydia.love = 0; state.chat.lydia.ex = 0;
        state.chat.seil.fp = 30; state.chat.seil.ex = 0; state.chat.seil.love = 0;
        return { pay: workPay(), price: itemPrice('hairpin') };
    `);
    assert(r.pay === 33 && r.price === 108, JSON.stringify(r));
});

await test('恋人をデートに誘うと翌日の夕方に出かけられ、行かないと友好度が下がる', async () => {
    const r = await evaluate(`
        state.engaged = null; state.date = null; state.items = {}; state.gold = 100; state.day = 2; state.period = 0;
        const m = state.chat.mina; m.love = 1; m.ex = 0; m.fp = 150; m.story = 4; m.visitedDay = 0; m.talk = null; m.talkAt = 999;
        ui.tab = 'town'; ui.chat = null; render();
        document.querySelector('[data-visit="mina"]').click();
        document.querySelector('#scene-choices [data-choice="1"]').click();
        document.querySelector('#scene-choices [data-next]').click();
        const labels = [...document.querySelectorAll('#scene-choices button')].map(b => b.textContent);
        document.querySelector('#scene-choices [data-choice="' + labels.indexOf('デートに誘う') + '"]').click();
        const spots = [...document.querySelectorAll('#scene-choices button')].map(b => b.textContent);
        document.querySelector('#scene-choices [data-choice="0"]').click();
        ${PLAY_SCENE}
        const planned = JSON.stringify(state.date), gold = state.gold;
        const card = document.querySelector('.date-card')?.textContent || '';
        state.day = 3; state.period = 2; render();
        const fp0 = m.fp;
        document.querySelector('#btn-date').click();
        ${PLAY_SCENE}
        const gain = m.fp - fp0, after = { date: state.date, period: state.period };
        state.period = 1; state.date = { id: 'mina', dest: 'hill', day: state.day }; render();
        const fp1 = m.fp;
        document.querySelector('#btn-rest').click();
        const stillOn = !!state.date;
        document.querySelector('#btn-rest').click();
        return { labels, spots, planned, gold, card, gain, after, stillOn, drop: fp1 - m.fp, gone: state.date, last: m.log.filter(e => e.text).at(-1).text };
    `);
    assert(r.labels.includes('デートに誘う') && r.spots.length === 5, JSON.stringify(r));
    assert(r.planned === JSON.stringify({ id: 'mina', dest: 'lake', day: 3 }) && r.gold === 70 && r.card.includes('明日'), JSON.stringify(r));
    assert(r.gain === 12 && r.after.date === null && r.after.period === 3, JSON.stringify(r));
    assert(r.stillOn && r.drop === 10 && r.gone === null && r.last.includes('待ってた'), JSON.stringify(r));
});

await test('7日ごとに祭りがあり、通信が届き、報酬が増え、限定の品が並ぶ', async () => {
    const r = await evaluate(`
        state.date = null; state.day = 6; state.period = 3;
        state.met.forEach(id => { state.chat[id].talk = null; });
        const pay0 = workPay();
        ui.tab = 'town'; render();
        document.querySelector('#btn-sleep').click();
        const fest = festivalOf()?.name, talk = state.chat.mina.talk, line = document.querySelector('.fest-line')?.textContent || '';
        const pay1 = workPay();
        document.querySelector('#btn-shop').click();
        const crown = !!document.querySelector('[data-buy="crown"]'), lantern = !!document.querySelector('[data-buy="lantern"]');
        document.querySelector('#shop-close').click();
        const names = [14, 21, 28, 35, 8].map(d => festivalOf(d)?.name || null);
        return { fest, talk, line, pay0, pay1, crown, lantern, names };
    `);
    assert(r.fest === '花祭り' && r.talk === 'fest:0' && r.line.includes('花祭り'), JSON.stringify(r));
    assert(Math.abs(r.pay1 - r.pay0 * 1.5) <= 1 && r.crown && !r.lantern, JSON.stringify(r));
    assert(r.names.join() === '星祭り,収穫祭,雪灯り祭,花祭り,', JSON.stringify(r));
});

await test('配達の途中で町の出来事か、知り合いとの偶然の出会いがある', async () => {
    const r = await evaluate(`
        const rnd = Math.random;
        state.date = null; state.plans = []; state.engaged = null; state.period = 0; state.day = 9;
        ui.tab = 'town'; ui.chat = null; render();
        Math.random = () => 0.99;
        const g0 = state.gold;
        document.querySelector('#btn-work').click();
        const errandOpen = document.querySelector('#scene').open;
        ${PLAY_SCENE}
        const errand = { gold: state.gold - g0, period: state.period, used: (state.used.errands || []).length };
        Math.random = () => 0;
        const id = state.met.find(i => !state.chat[i].ex);
        const fp0 = state.chat[id].fp;
        document.querySelector('#btn-work').click();
        const bumpText = document.querySelector('#scene-text').textContent;
        ${PLAY_SCENE}
        Math.random = rnd;
        return { errandOpen, errand, bumpText, name: PEOPLE[id].name, bumped: state.chat[id].bumpDay === state.day, up: state.chat[id].fp > fp0, period: state.period };
    `);
    assert(r.errandOpen && r.errand.gold >= 30 && r.errand.period === 1 && r.errand.used === 1, JSON.stringify(r));
    assert(r.bumpText.includes(r.name) && r.bumped && r.up && r.period === 2, JSON.stringify(r));
});

await test('相手ごとに会える時間帯があり、いないときは会いに行けない', async () => {
    const r = await evaluate(`
        meet('seil');
        const c = state.chat.seil; c.visitedDay = 0; state.period = 0;
        ui.tab = 'town'; ui.chat = null; render();
        const off = document.querySelector('[data-visit="seil"]').disabled;
        const row = document.querySelector('[data-visit="seil"]').textContent;
        visit('seil');
        const noScene = !document.querySelector('#scene').open && c.visitedDay === 0;
        ui.tab = 'people'; render();
        const card = [...document.querySelectorAll('.person')].find(e => e.textContent.includes('セイル')).textContent;
        state.period = 1; ui.tab = 'town'; render();
        return { off, row, noScene, card, hours: hoursText('seil'), onNow: !document.querySelector('[data-visit="seil"]').disabled };
    `);
    assert(r.off && r.row.includes('いる') && r.noScene && r.card.includes(r.hours) && r.onNow, JSON.stringify(r));
});

await test('ふたりの話が仲に応じて始まり、告白と指輪はその進み具合で決まる', async () => {
    const r = await evaluate(`
        state.engaged = null; state.period = 0;
        meet('kai');
        const c = state.chat.kai; c.love = 0; c.ex = 0; c.story = 0; c.fp = 10; c.visitedDay = 0; c.talk = null;
        ui.tab = 'town'; ui.chat = null; render();
        const hot = document.querySelector('[data-visit="kai"]').textContent.includes('話がありそう');
        document.querySelector('[data-visit="kai"]').click();
        const title = document.querySelector('#scene-text').textContent;
        ${PLAY_SCENE}
        const after = { story: c.story, flag: !!c.flags.story1 };
        c.fp = 100; c.story = 2; c.talk = null; c.confessAt = 0; c.talkAt = 999;
        chatTick();
        const noConfess = c.talk !== 'confess';
        c.story = 3; c.talk = null;
        chatTick();
        const confess = c.talk;
        c.talk = null; c.love = 1; c.fp = 150; c.story = 3; state.items = {};
        state.met.forEach(i => { if (i !== 'kai') state.chat[i].love = 0; });
        const ringBefore = ringOnSale();
        const ready = storyReady('kai')?.at;
        c.story = 4;
        return { hot, title, after, noConfess, confess, ringBefore, ready, ringAfter: ringOnSale() };
    `);
    assert(r.hot && r.title.includes('ふたりの話 1') && r.after.story === 1 && r.after.flag, JSON.stringify(r));
    assert(r.noConfess && r.confess === 'confess' && !r.ringBefore && r.ready === 'love' && r.ringAfter, JSON.stringify(r));
});

await test('一度きりの話は前の返事を覚えていて、一度しか届かない', async () => {
    const r = await evaluate(`
        const c = state.chat.mina;
        const i = PEOPLE.mina.once.findIndex(e => e.need === 'mimi');
        delete c.flags.mimi; c.onceUsed = [];
        const before = onceAvail('mina').includes(i);
        setFlag('mina', 'mimi');
        const after = onceAvail('mina').includes(i);
        const rnd = Math.random; Math.random = () => 0;
        c.ex = 0; c.love = 1; c.talk = null; c.talkAt = 0; c.confessAt = 999;
        let got = [];
        for (let k = 0; k < 40; k++) { c.talk = null; c.talkAt = 0; chatTick(); got.push(c.talk); }
        Math.random = rnd;
        const onceGot = got.filter(t => String(t).startsWith('once:'));
        return { before, after, total: onceGot.length, unique: new Set(onceGot).size, mimi: onceGot.includes('once:' + i) };
    `);
    assert(!r.before && r.after && r.mimi && r.total === r.unique, JSON.stringify(r));
});

await test('誘いに乗ると翌日の約束になり、行けば過ごせて、行かないと友好度が下がる', async () => {
    const r = await evaluate(`
        state.engaged = null; state.date = null; state.plans = [];
        const c = state.chat.mina; c.talk = null; c.ex = 0;
        deliver('mina', 'invites:0');
        reply('mina', 0);
        const inv = PEOPLE.mina.invites[0];
        const plan = JSON.stringify(state.plans);
        const want = JSON.stringify([{ id: 'mina', i: 0, day: state.day + 1, period: inv.when }]);
        state.day += 1; state.period = inv.when;
        ui.tab = 'town'; ui.chat = null; render();
        const fp0 = c.fp;
        document.querySelector('[data-plan="0"]').click();
        ${PLAY_SCENE}
        const went = { left: state.plans.length, flag: !!c.flags.inv0, up: c.fp > fp0, period: state.period };
        state.period = 0; state.plans = [{ id: 'mina', i: 1, day: state.day, period: 0 }]; render();
        const fp1 = c.fp;
        document.querySelector('#btn-rest').click();
        return { plan, want, went, wantPeriod: inv.when + 1, drop: fp1 - c.fp, left: state.plans.length };
    `);
    assert(r.plan === r.want && r.went.left === 0 && r.went.flag && r.went.up && r.went.period === r.wantPeriod, JSON.stringify(r));
    assert(r.drop === 5 && r.left === 0, JSON.stringify(r));
});

await test('頼みごとの品を持って会いに行くと渡せて、期限を過ぎると消える', async () => {
    const r = await evaluate(`
        state.engaged = null; state.date = null; state.plans = []; state.period = 0;
        const c = state.chat.mina; c.story = 4; c.visitedDay = 0; c.talk = null; c.ex = 0;
        const key = PEOPLE.mina.wants[0][1];
        c.want = { i: 0, until: state.day + 2 };
        state.items = { [key]: 1 };
        ui.tab = 'people'; render();
        const card = [...document.querySelectorAll('.person')].find(e => e.textContent.includes('ミナ')).textContent;
        ui.tab = 'town'; ui.chat = null; render();
        document.querySelector('[data-visit="mina"]').click();
        document.querySelector('#scene-choices [data-choice="1"]').click();
        document.querySelector('#scene-choices [data-next]').click();
        const labels = [...document.querySelectorAll('#scene-choices button')].map(b => b.textContent);
        const fp0 = c.fp;
        document.querySelector('#scene-choices [data-choice="' + labels.findIndex(l => l.startsWith('頼まれた')) + '"]').click();
        const gain = c.fp - fp0;
        ${PLAY_SCENE}
        const given = { want: c.want, items: state.items[key] || 0, flag: !!c.flags['gift_' + key] };
        c.want = { i: 0, until: state.day }; state.period = 3;
        const rnd = Math.random; Math.random = () => 0.99;
        render(); document.querySelector('#btn-sleep').click();
        Math.random = rnd;
        return { card, labels, gain, given, expired: c.want };
    `);
    assert(r.card.includes('明後日まで') && r.labels.some(l => l.startsWith('頼まれた')), JSON.stringify(r));
    assert(r.gain === 6 + 2 && r.given.want === null && r.given.items === 0 && r.given.flag && r.expired === null, JSON.stringify(r));
});

await test('記録して開き直すと同じ状態に戻る。壊れた記録でも起動する', async () => {
    const before = await evaluate(`saveGame(); return JSON.stringify({ day: state.day, met: state.met, fp: state.chat.mina.fp, love: state.chat.mina.love });`);
    await open();
    const after = await evaluate(`return JSON.stringify({ day: state.day, met: state.met, fp: state.chat.mina.fp, love: state.chat.mina.love });`);
    assert(before === after, before + ' / ' + after);
    await evaluate(`localStorage.setItem('heartline_save', '{broken'); resetting = true;`);
    await open();
    const r = await evaluate(`return { reg: !document.querySelector('#register').hidden, kept: !!localStorage.getItem('heartline_save_corrupted') };`);
    assert(r.reg && r.kept, JSON.stringify(r));
});

await test('結末のあと、はじめから遊ぶと見た結末は残る', async () => {
    await evaluate(`state.endings = ['kai']; state.appearance = 'dark'; newGame();`);
    await sleep(300);
    await open();
    const r = await evaluate(`return { reg: !document.querySelector('#register').hidden, endings: state.endings, appearance: state.appearance, met: state.met.length };`);
    assert(r.reg && r.endings.join() === 'kai' && r.appearance === 'dark' && r.met === 0, JSON.stringify(r));
});

await test('古い形の記録や足りない項目があっても読める', async () => {
    await evaluate(`localStorage.setItem('heartline_save', JSON.stringify({ started: true, name: 'テスト', day: 3, met: ['mina', 'nobody'], chat: { mina: { fp: 'x', talk: 'talks:99' } } })); resetting = true;`);
    await open();
    const r = await evaluate(`return { met: state.met, fp: state.chat.mina.fp, talk: state.chat.mina.talk, town: !!document.querySelector('#btn-work') };`);
    assert(r.met.length === 1 && r.fp === 0 && r.talk === null && r.town, JSON.stringify(r));
});

await test('版の表示・version.json・読み込みの ?v= がそろっている', async () => {
    const r = await evaluate(`
        const v = await (await fetch('version.json')).json();
        const html = await (await fetch('index.html')).text();
        const qs = [...html.matchAll(/\\?v=([0-9.]+)/g)].map(m => m[1]);
        return { app: APP_VERSION, json: v.version, qs, shown: document.querySelector('#version').textContent };
    `);
    assert(r.app === r.json && r.qs.every(q => q === r.app) && r.shown === 'v' + r.app, JSON.stringify(r));
});

await test('画面とコードに絵文字や括弧の説明がない', async () => {
    const r = await evaluate(`
        const files = await Promise.all(['index.html', 'js/app.js', 'js/data.js', 'js/stories.js'].map(async f => (await fetch(f)).text()));
        const emoji = [...new Set(files.join('').match(/\\p{Extended_Pictographic}/gu) || [])];
        const all = Object.values(PEOPLE).flatMap(P => JSON.stringify(P)).join('') + PROLOGUE.join('') + JSON.stringify(ERRANDS);
        return { emoji, paren: (all.match(/[（(][^)）]*[)）]/g) || []) };
    `);
    assert(!r.emoji.length && !r.paren.length, JSON.stringify(r));
});

await test('狭い画面でも横にはみ出さない', async () => {
    for (const [w, h] of [[360, 640], [390, 844], [667, 375], [1366, 768]]) {
        await open(w, h);
        for (const tab of ['town', 'chat', 'people', 'settings']) {
            const r = await evaluate(`document.querySelector('[data-tab="${tab}"]').click(); if ('${tab}' === 'chat' && state.met.length) document.querySelector('[data-open]')?.click(); return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };`);
            assert(r.sw <= r.cw, `${w}x${h} ${tab} ${JSON.stringify(r)}`);
        }
    }
});

if (errors.length) { failed++; console.log('FAIL ページのエラー\n     ' + errors.join('\n     ')); }
console.log(failed ? `\n${failed} 件失敗` : '\nすべて成功');
ws.close(); chrome.kill(); server.close();
process.exit(failed ? 1 : 0);
