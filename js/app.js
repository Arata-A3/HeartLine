'use strict';

const APP_VERSION = '1.7';
const SAVE_KEY = 'heartline_save';
const SAVE_VERSION = 1;

const PERIODS = ['朝', '昼', '夕', '夜'];
const STAGES = [
    { name: '知り合い', fp: 0 },
    { name: '顔なじみ', fp: 10 },
    { name: '仲良し', fp: 30 },
    { name: '友人', fp: 60 },
    { name: '親友', fp: 100 },
];
const LOVE_STAGE = 5;
const FP = { like: 4, normal: 1, meetLike: 5, meetNormal: 1, giftFav: 8, giftAll: 5, giftNormal: 2, giftFest: 8, dateLike: 12, dateNormal: 6,
    storyLike: 8, storyNormal: 4, planLike: 10, planNormal: 5, want: 6 };
const FP_MAX = 999;
const EX_FP = 10;              // 別れたあとの友好度
const WORK_PAY = 25;
const START_GOLD = 50;
const LEVEL_GOLD = [0, 20, 40, 60, 100];
const LOVE_GOLD = 150;
const TALK_GAP = [1, 3];       // 雑談の間隔（時間帯の数）
const CONFESS_WAIT = 8;        // 告白を待ってもらってから、また届くまで（時間帯の数）
const ASK_OPEN = 2;            // こちらから想いを伝えられる段階
const ASK_OK = 3;              // 想いを受け入れてもらえる段階
const ASK_WAIT = 8;            // 断られてから、また伝えられるまで（時間帯の数）
const JEALOUS_FP = 20;         // ほかの人と恋人になったときに下がる友好度
const STORY_LOVE_FP = 150;     // 恋人の物語の最後の話が始まる友好度
const STORY_COUNT = 4;         // 一人あたりの物語の話の数。最後まで見ると指輪を渡せる
const CONFESS_STORY = 3;       // 告白が届くのに要る、見た物語の話の数
const BUMP_RATE = 0.35;        // 配達の途中で知り合いに会う割合
const INVITE_RATE = 0.45;      // 朝に誰かから誘いが届く割合
const WANT_RATE = 0.35;        // 朝に誰かから頼みごとが届く割合
const WANT_DAYS = 2;           // 頼みごとの期限（日）
const PLAN_MISS_FP = 5;        // 誘いの約束に行かなかったときに下がる友好度
const ONCE_RATE = 0.6;         // 雑談の代わりに、一度きりの話が届く割合
const DATE_PERIOD = 2;          // デートの時間帯（夕）
const DATE_MISS_FP = 10;       // デートに行かなかったときに下がる友好度
const FEST_EVERY = 7;          // 祭りが来る間隔（日）
const FEST_PAY = 1.5;          // 祭りの日の配達の報酬の倍率
const NAG_AFTER = 2;           // 返事をしないと追いメッセージが届くまで（時間帯の数）
const LOG_MAX = 80;
const DIALOG_GUARD_MS = 400;
const AV_ZOOM = 2.2;           // 丸いアイコンで絵を何倍に拡大するか
const PORTRAIT_RATIO = 423 / 400; // 人物の絵の縦と横の比

// ---------- 小道具 ----------

const $ = (s, el = document) => el.querySelector(s);
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICON_PATHS = {
    heart: 'M12 20s-7.5-4.6-9.2-9.3A4.9 4.9 0 0 1 12 7.1a4.9 4.9 0 0 1 9.2 3.6C19.5 15.4 12 20 12 20z',
    heartBroken: 'M12 20s-7.5-4.6-9.2-9.3A4.9 4.9 0 0 1 12 7.1a4.9 4.9 0 0 1 9.2 3.6C19.5 15.4 12 20 12 20zM12 7.1l-1.8 4 3 2-1.6 4',
    chat: 'M20.5 12a8.5 8.5 0 0 1-12.3 7.6L3.5 20.5l1-4.4A8.5 8.5 0 1 1 20.5 12z',
    town: 'M3 11l9-7 9 7M5.5 9.5V20h13V9.5M10 20v-5.5h4V20',
    people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14a6.5 6.5 0 0 1 3.5 6',
    settings: 'M4 6h9M17 6h3M15 4v4M4 12h3M11 12h9M9 10v4M4 18h11M19 18h1M17 16v4',
    back: 'M15 18l-6-6 6-6',
    close: 'M6 6l12 12M18 6L6 18',
    coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z',
    bag: 'M5 8h14l-1.2 12H6.2L5 8zM9 8V6.5a3 3 0 0 1 6 0V8',
    box: 'M3.5 7.5L12 3.5l8.5 4v9L12 20.5l-8.5-4v-9zM3.5 7.5L12 11.5l8.5-4M12 11.5v9',
    moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
    cup: 'M5 9h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9zM16 10.5h1.5a2.3 2.3 0 0 1 0 4.6H16M8 3.5v2.5M12 3.5v2.5',
    gift: 'M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20M12 7.5C10.5 4 6.5 4 7.2 6.6 7.6 7.8 12 7.5 12 7.5zM12 7.5c1.5-3.5 5.5-3.5 4.8-.9-.4 1.2-4.8.9-4.8.9z',
    star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z',
    pin: 'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z',
    up: 'M12 19V5M6 11l6-6 6 6',
    down: 'M12 5v14M6 13l6 6 6-6',
    letter: 'M3.5 6h17v12h-17zM3.5 6.5l8.5 6.5 8.5-6.5',
};
function icon(name, cls = '') {
    return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS[name]}"/></svg>`;
}
function fillIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
}

// ---------- 状態 ----------

let state;
let resetting = false;
const ui = { tab: 'town', chat: null };

function defaultState() {
    return {
        saveVersion: SAVE_VERSION, appVersion: APP_VERSION,
        started: false, name: '', gender: 'n',
        day: 1, period: 0, gold: START_GOLD, items: {},
        met: [], chat: {}, seq: 0, workCount: 0,
        appearance: 'auto', endings: [], engaged: null, date: null, plans: [], used: {},
    };
}
function defaultChat() {
    return {
        log: [], unread: 0, fp: 0, love: 0, ex: 0,
        talk: null, talkAt: 0, waitSince: 0, used: {}, confessAt: 0, askAt: 0,
        nagN: 0, gifted: 0, loveGiftDone: 0, visitedDay: 0, lastSeq: 0,
        flags: {}, story: 0, onceUsed: [], want: null, bumpDay: 0,
    };
}

function saveGame() {
    if (resetting || !state) return;
    try { state.appVersion = APP_VERSION; localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
    catch (err) { console.error(err); }
}
function loadGame() {
    state = defaultState();
    let raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (err) { console.error(err); }
    if (!raw) return;
    let p;
    try {
        p = JSON.parse(raw);
        if (!p || typeof p !== 'object') throw new Error('invalid save');
    } catch (err) {
        try { localStorage.setItem(SAVE_KEY + '_corrupted', raw); } catch (e) { }
        setTimeout(() => toast('記録が読めなかったので、はじめからにしました'), 0);
        return;
    }
    const def = defaultState();
    Object.keys(def).forEach(k => {
        if (def[k] !== null && typeof def[k] === 'object' && !Array.isArray(def[k])) state[k] = { ...def[k], ...(p[k] || {}) };
        else if (p[k] !== undefined) state[k] = p[k];
    });
    sanitize();
}
function sanitize() {
    const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
    state.day = Math.max(1, Math.floor(num(state.day, 1)));
    state.period = Math.min(3, Math.max(0, Math.floor(num(state.period))));
    state.gold = Math.max(0, Math.floor(num(state.gold)));
    state.seq = num(state.seq);
    if (!Array.isArray(state.met)) state.met = [];
    state.met = state.met.filter(id => PEOPLE[id]);
    Object.keys(state.items).forEach(k => { if (!ITEMS[k] || !(num(state.items[k]) > 0)) delete state.items[k]; });
    state.met.forEach(id => {
        const c = { ...defaultChat(), ...(state.chat[id] || {}) };
        c.fp = Math.min(FP_MAX, Math.max(0, num(c.fp)));
        if (!Array.isArray(c.log)) c.log = [];
        if (!c.used || typeof c.used !== 'object') c.used = {};
        if (!c.flags || typeof c.flags !== 'object' || Array.isArray(c.flags)) c.flags = {};
        if (!Array.isArray(c.onceUsed)) c.onceUsed = [];
        c.story = Math.min(STORY_COUNT, Math.max(0, Math.floor(num(c.story))));
        if (c.want && !(PEOPLE[id].wants?.[c.want.i] && Number.isFinite(c.want.until))) c.want = null;
        if (c.talk !== null && !talkData(id, c.talk)) c.talk = null;
        state.chat[id] = c;
    });
    if (!['auto', 'light', 'dark'].includes(state.appearance)) state.appearance = 'auto';
    if (!Array.isArray(state.endings)) state.endings = [];
    state.endings = [...new Set(state.endings.filter(id => PEOPLE[id]))];
    if (!state.met.includes(state.engaged)) state.engaged = null;
    const d = state.date;
    if (!d || typeof d !== 'object' || !state.met.includes(d.id) || !state.chat[d.id].love || !DATE_SPOTS[d.dest] || !Number.isFinite(d.day)) state.date = null;
    if (!['m', 'f', 'n'].includes(state.gender)) state.gender = 'n';
    if (!Array.isArray(state.plans)) state.plans = [];
    state.plans = state.plans.filter(p => p && state.met.includes(p.id) && PEOPLE[p.id].invites?.[p.i] && Number.isFinite(p.day) && Number.isFinite(p.period));
    if (!state.used || typeof state.used !== 'object' || Array.isArray(state.used)) state.used = {};
    state.saveVersion = SAVE_VERSION;
}

function resetGame() {
    resetting = true;
    [SAVE_KEY, SAVE_KEY + '_corrupted'].forEach(k => { try { localStorage.removeItem(k); } catch (e) { } });
    location.reload();
}

// ---------- 計算 ----------

const now = () => (state.day - 1) * 4 + state.period;   // 時間帯を通しで数えた番号

function stageOf(c) {
    if (c.love) return LOVE_STAGE;
    let s = 0;
    STAGES.forEach((st, i) => { if (c.fp >= st.fp) s = i; });
    return s;
}
function stageName(c, id) { return id && state.engaged === id ? '婚約者' : c.love ? '恋人' : STAGES[stageOf(c)].name; }
function gauge(c) {   // 次の段階までの割合
    const s = stageOf(c);
    if (s >= 4) return 1;
    const a = STAGES[s].fp, b = STAGES[s + 1].fp;
    return Math.min(1, (c.fp - a) / (b - a));
}
function perkValue(id) {
    const c = state.chat[id];
    if (!c || c.ex) return 0;
    return stageOf(c) * PEOPLE[id].perk.per;
}
function perkTotal(key) {
    return state.met.reduce((sum, id) => sum + (PEOPLE[id].perk.key === key ? perkValue(id) : 0), 0);
}
function workPay() { return Math.round(WORK_PAY * (1 + perkTotal('work')) * (festivalOf() ? FEST_PAY : 1)); }
// その日の祭り。なければ null
function festivalOf(day = state.day) {
    if (day % FEST_EVERY) return null;
    const i = (day / FEST_EVERY - 1) % FESTIVALS.length;
    return { ...FESTIVALS[i], i };
}
function nextFestival() {
    const day = (Math.floor(state.day / FEST_EVERY) + 1) * FEST_EVERY;
    return { ...festivalOf(day), day };
}
function onSale(k) {
    const it = ITEMS[k];
    if (it.ring) return ringOnSale();
    if (it.fest !== undefined) return festivalOf()?.i === it.fest;
    return true;
}
function itemPrice(key) { return Math.max(1, Math.round(ITEMS[key].price * (1 - perkTotal('shop')))); }
function chan() { return { m: 'くん', f: 'ちゃん', n: 'さん' }[state.gender] || 'さん'; }
function fill(text) { return String(text).replaceAll('{name}', state.name).replaceAll('{chan}', chan()); }
function itemCount() { return Object.values(state.items).reduce((a, b) => a + b, 0); }

function talkData(id, key) {
    const P = PEOPLE[id];
    if (key === null || key === undefined) return null;
    if (['greet', 'confess', 'reunion', 'plead'].includes(key)) return P[key] || null;
    const [pool, i] = String(key).split(':');
    const e = P[pool] && P[pool][Number(i)];
    if (!e) return null;
    if (pool === 'once') return e.t;
    if (pool === 'invites') return e.ask;
    return e;
}
// 出していない番号から選ぶ。出し切ったら、直前の 1 つだけ残して使い直す
function pickIndex(usedMap, pool, n) {
    let used = usedMap[pool] || [];
    const all = [...Array(n).keys()];
    let avail = all.filter(i => !used.includes(i));
    if (!avail.length) {
        used = used.slice(-1);
        avail = all.filter(i => !used.includes(i));
        if (!avail.length) avail = [0];
    }
    const i = avail[rand(0, avail.length - 1)];
    usedMap[pool] = [...used, i];
    return i;
}
function pickFrom(c, id, pool) { return pickIndex(c.used, pool, PEOPLE[id][pool].length); }

// ---------- 覚えていること ----------

// need は「+」でつないだ条件。met_<id> はその人と知り合い、love は恋人、ほかは覚えている印
function hasNeed(id, need) {
    if (!need) return true;
    const c = state.chat[id];
    return String(need).split('+').every(n => {
        if (n.startsWith('met_')) return state.met.includes(n.slice(4));
        if (n === 'love') return !!c.love;
        if (n.startsWith('stage')) return stageOf(c) >= Number(n.slice(5));
        return !!c.flags[n];
    });
}
function setFlag(id, flag) { if (flag) state.chat[id].flags[flag] = 1; }
// 物語などの行。{ need, text } の形の行は、条件を満たすときだけ出す
function linesOf(id, lines) {
    return lines.filter(s => typeof s === 'string' || hasNeed(id, s.need)).map(s => lineStep(typeof s === 'string' ? s : s.text));
}
// 今届けられる一度きりの話の番号
function onceAvail(id) {
    const c = state.chat[id];
    return (PEOPLE[id].once || []).map((e, i) => i).filter(i => !c.onceUsed.includes(i) && hasNeed(id, PEOPLE[id].once[i].need));
}

// ---------- 予定と物語 ----------

function isHere(id, period = state.period) { return period < 3 && !!(PEOPLE[id].hours || [1, 1, 1])[period]; }
function hoursText(id) { return PERIODS.filter((p, i) => i < 3 && isHere(id, i)).join('・'); }
// 次に見られる物語の話。まだなら null
function storyReady(id) {
    const c = state.chat[id];
    const ch = PEOPLE[id].story?.[c.story];
    if (!ch || c.ex || state.engaged) return null;
    if (ch.at === 'love') return c.love && c.fp >= STORY_LOVE_FP ? ch : null;
    return stageOf(c) >= ch.at ? ch : null;
}

// ---------- 会話の記録 ----------

function pushLog(id, entry) {
    const c = state.chat[id];
    state.seq += 1;
    c.lastSeq = state.seq;
    c.log.push({ ...entry, d: state.day, p: state.period });
    if (c.log.length > LOG_MAX) c.log.splice(0, c.log.length - LOG_MAX);
}
function receive(id, text, extra = {}) {
    const c = state.chat[id];
    pushLog(id, { text: fill(text), ...extra });
    if (ui.chat === id && ui.tab === 'chat') c.unread = 0;
    else c.unread += 1;
}
function sys(id, text, kind) { pushLog(id, { sys: text, kind }); }

function deliver(id, key) {
    const c = state.chat[id];
    const t = talkData(id, key);
    c.talk = key;
    c.waitSince = now();
    c.nagN = 0;
    receive(id, t[0]);
}

// ---------- 友好度 ----------

function addFp(id, n) {
    const c = state.chat[id];
    const before = stageOf(c);
    c.fp = Math.min(FP_MAX, c.fp + n);
    const after = stageOf(c);
    if (after <= before || c.love) return;
    for (let s = before + 1; s <= after; s++) {
        sys(id, `友好度が「${STAGES[s].name}」に上がった`, 'up');
        if (!c.ex && s > c.gifted) {
            c.gifted = s;
            const g = LEVEL_GOLD[s];
            state.gold += g;
            receive(id, PEOPLE[id].gifts[s - 1], { g });
            toast(`${PEOPLE[id].name}から ${g}G 届いた`);
        }
    }
}

// ---------- 時間の流れ ----------

function chatTick() {
    const t = now();
    const arrived = [];
    state.met.forEach(id => {
        const c = state.chat[id];
        const P = PEOPLE[id];
        if (c.talk === null) {
            const once = c.ex ? [] : onceAvail(id);
            if (!c.love && !state.engaged && stageOf(c) >= 4 && (c.ex || c.story >= CONFESS_STORY) && t >= c.confessAt) {
                deliver(id, c.ex ? 'reunion' : 'confess');
                arrived.push(id);
            } else if (t >= c.talkAt && once.length && Math.random() < ONCE_RATE) {
                const i = once[rand(0, once.length - 1)];
                c.onceUsed.push(i);
                deliver(id, `once:${i}`);
                arrived.push(id);
            } else if (t >= c.talkAt) {
                let pools;
                if (c.ex) pools = ['exTalks'];
                else if (c.love) pools = Math.random() < 0.6 ? ['talks3'] : ['talks', 'talks2'];
                else pools = stageOf(c) >= 2 ? ['talks', 'talks2'] : ['talks'];
                const pool = pools[rand(0, pools.length - 1)];
                deliver(id, `${pool}:${pickFrom(c, id, pool)}`);
                arrived.push(id);
            }
        } else if (P.nags && !c.ex && c.nagN < P.nags.length && t - c.waitSince >= NAG_AFTER + c.nagN) {
            receive(id, P.nags[c.nagN], { nag: 1 });
            c.nagN += 1;
            arrived.push(id);
        }
    });
    if (arrived.length) {
        const names = [...new Set(arrived)].map(id => PEOPLE[id].name).join('・');
        toast(`${names}から通信が届いた`);
    }
    return arrived;
}

function nextPeriod() {
    state.period = Math.min(3, state.period + 1);
    checkDate();
    checkPlans();
    chatTick();
}

// 誘いの約束の時間を過ぎても行かなかった
function checkPlans() {
    state.plans = state.plans.filter(pl => {
        if (now() <= (pl.day - 1) * 4 + pl.period) return true;
        const c = state.chat[pl.id];
        const P = PEOPLE[pl.id];
        receive(pl.id, P.planMissed);
        c.fp = Math.max(0, c.fp - PLAN_MISS_FP);
        sys(pl.id, `${P.name}との約束に行かなかった。友好度が下がった`, 'down');
        toast(`${P.name}との約束を破ってしまった`);
        return false;
    });
}

// 朝、誰かから誘いや頼みごとが届く
function morningEvents() {
    const msgs = [];
    const open = state.met.filter(id => { const c = state.chat[id]; return !c.ex && !state.engaged && stageOf(c) >= 1; });
    state.met.forEach(id => {
        const c = state.chat[id];
        if (c.want && state.day > c.want.until) {
            c.want = null;
            sys(id, '頼みごとの期限が過ぎた', 'down');
        }
    });
    const inv = open.filter(id => state.chat[id].talk === null && PEOPLE[id].invites && !state.plans.some(p => p.id === id));
    if (inv.length && Math.random() < INVITE_RATE) {
        const id = inv[rand(0, inv.length - 1)];
        deliver(id, `invites:${pickFrom(state.chat[id], id, 'invites')}`);
        msgs.push(`${PEOPLE[id].name}から誘いが届いた`);
    }
    const ask = open.filter(id => !state.chat[id].want && PEOPLE[id].wants);
    if (ask.length && Math.random() < WANT_RATE) {
        const id = ask[rand(0, ask.length - 1)];
        const c = state.chat[id];
        const i = pickFrom(c, id, 'wants');
        c.want = { i, until: state.day + WANT_DAYS };
        receive(id, PEOPLE[id].wants[i][0]);
        sys(id, `${ITEMS[PEOPLE[id].wants[i][1]].name}を頼まれた`, 'want');
        msgs.push(`${PEOPLE[id].name}から頼みごとが届いた`);
    }
    return msgs;
}

// 約束の時間を過ぎてもデートに行かなかった
function checkDate() {
    const d = state.date;
    if (!d || now() <= (d.day - 1) * 4 + DATE_PERIOD) return;
    state.date = null;
    const c = state.chat[d.id];
    const P = PEOPLE[d.id];
    receive(d.id, P.dateMissed);
    c.fp = Math.max(0, c.fp - DATE_MISS_FP);
    sys(d.id, `${P.name}とのデートに行かなかった。友好度が下がった`, 'down');
    toast(`${P.name}とのデートの約束を破ってしまった`);
}

// 祭りの日の朝、知り合いから祭りの話が届く
function festTalks() {
    const f = festivalOf();
    if (!f) return [];
    const got = [];
    state.met.forEach(id => {
        const c = state.chat[id];
        if (c.ex || !PEOPLE[id].fest) return;
        if (c.talk !== null && !/^talks\d?:/.test(String(c.talk))) return;   // 告白などの返事待ちは上書きしない
        deliver(id, `fest:${f.i}`);
        got.push(id);
    });
    return got;
}

function sleep() {
    if (state.period < 3) return;
    state.day += 1;
    state.period = 0;
    const msgs = [];
    const g = Math.round(perkTotal('morning'));
    if (g > 0) { state.gold += g; msgs.push(`ミナの差し入れで ${g}G 浮いた`); }
    checkDate();
    checkPlans();
    msgs.push(...morningEvents());
    const f = festivalOf();
    if (f) {
        const got = festTalks();
        msgs.push(`今日は${f.name}。${got.length ? `${got.map(id => PEOPLE[id].name).join('・')}から通信が届いた` : '配達の報酬が増える'}`);
    }
    chatTick();
    if (msgs.length) toast(msgs.join('　'));
    saveGame();
    render();
}

function rest() {
    if (state.period >= 3) return;
    nextPeriod();
    saveGame();
    render();
}

// ---------- 行動 ----------

function nextToMeet() {
    const m = MEET_ORDER.find(x => !state.met.includes(x.id));
    return m && state.day >= m.day ? m.id : null;
}

function work() {
    if (state.period >= 3) return;
    const pay = workPay();
    state.gold += pay;
    state.workCount += 1;
    const who = nextToMeet();
    if (who) {
        const P = PEOPLE[who];
        runScene({
            who, place: P.place,
            steps: [...P.meetScene.map(lineStep), { text: `${P.name}と通信石の番号を交換した。配達の報酬 ${pay}G を受け取った。` }],
            onEnd: () => { meet(who); nextPeriod(); saveGame(); render(); },
        });
        return;
    }
    runScene({ ...deliveryScene(pay), onEnd: () => { nextPeriod(); saveGame(); render(); } });
}

// 配達の途中の出来事。知り合いにばったり会うか、町の人の小さな出来事
function deliveryScene(pay) {
    const paid = { text: `配達の報酬 ${pay}G を受け取った。` };
    const near = state.met.filter(id => !state.chat[id].ex && state.chat[id].bumpDay !== state.day && PEOPLE[id].bumps);
    if (near.length && Math.random() < BUMP_RATE) {
        const id = near[rand(0, near.length - 1)];
        const c = state.chat[id];
        const P = PEOPLE[id];
        c.bumpDay = state.day;
        const place = DELIVERY_PLACES[rand(0, DELIVERY_PLACES.length - 1)];
        const [line, choices, like] = P.bumps[pickFrom(c, id, 'bumps')];
        return {
            who: id, place,
            steps: [{ text: `${place}へ荷物を届けた帰り道、${P.name}とばったり会った。` }, {
                speaker: P.name, text: fill(line),
                choices: choices.map(ch => fill(ch[0])),
                onChoice: (i) => {
                    const liked = i === like;
                    setFlag(id, choices[i][2]);
                    addFp(id, liked ? FP.meetLike : FP.meetNormal);
                    return [{ speaker: P.name, text: fill(choices[i][1]), mark: liked ? 'うれしそう' : '' }, paid];
                },
            }],
        };
    }
    const e = ERRANDS[pickIndex(state.used, 'errands', ERRANDS.length)];
    return {
        place: e.place,
        steps: [...e.lines.map(lineStep), {
            ...lineStep(e.ask),
            choices: e.choices.map(ch => ch[0]),
            onChoice: (i) => {
                const [, text, got = {}] = e.choices[i];
                const after = [];
                if (got.gold) { state.gold += got.gold; after.push(`お礼に ${got.gold}G もらった。`); }
                if (got.item) { state.items[got.item] = (state.items[got.item] || 0) + 1; after.push(`${ITEMS[got.item].name}をもらった。`); }
                return [lineStep(text), ...after.map(t => ({ text: t })), paid];
            },
        }],
    };
}

function meet(id) {
    if (state.met.includes(id)) return;
    state.met.push(id);
    state.chat[id] = defaultChat();
    deliver(id, 'greet');
}

function lineStep(s) {
    const t = fill(s);
    const i = t.indexOf('|');
    return i < 0 ? { text: t } : { speaker: t.slice(0, i), text: t.slice(i + 1) };
}

function visit(id) {
    const c = state.chat[id];
    if (state.period >= 3 || c.visitedDay === state.day || !isHere(id)) return;
    c.visitedDay = state.day;
    const P = PEOPLE[id];
    // 話のあとに、贈り物を渡す・想いを伝えるを選べる。どちらも一度ずつ
    const giftStep = (done = {}) => {
        const keys = Object.keys(state.items).filter(k => state.items[k] > 0 && !ITEMS[k].ring);
        const acts = [];
        if (canRing(id) && !done.ring) acts.push('ring');
        if (keys.length && !done.gift) acts.push('gift');
        if (c.want && state.items[P.wants[c.want.i][1]] > 0 && !done.want) acts.push('want');
        if (canAsk(id) && !done.ask) acts.push('ask');
        if (c.love && !state.date && !done.date) acts.push('date');
        if (!acts.length) return [];
        const label = { ring: '指輪を渡す', gift: '贈り物を渡す', ask: '想いを伝える', date: 'デートに誘う', want: c.want ? `頼まれた${ITEMS[P.wants[c.want.i][1]].name}を渡す` : '' };
        return [{
            speaker: P.name, text: '……ほかに、何かある？',
            choices: [...acts.map(a => label[a]), 'そろそろ帰る'],
            onChoice: (i) => {
                const a = acts[i];
                if (a === 'want') return [...giveWant(id), ...giftStep({ ...done, want: 1, gift: 1 })];
                if (a === 'gift') return [{
                    text: '何を渡そう？',
                    choices: [...keys.map(k => `${ITEMS[k].name}  残り${state.items[k]}`), 'やめておく'],
                    onChoice: (j) => j < keys.length ? [...giveGift(id, keys[j]), ...giftStep({ ...done, gift: 1 })] : giftStep(done),
                }];
                if (a === 'ring') return [{
                    text: 'この人と生きていくと決めて、指輪を渡そう。',
                    choices: ['指輪を渡す', 'まだやめておく'],
                    onChoice: (j) => j === 0 ? giveRing(id) : giftStep({ ...done, ring: 1 }),
                }];
                if (a === 'date') {
                    const spots = Object.keys(DATE_SPOTS).filter(k => DATE_SPOTS[k].price <= state.gold);
                    return [{
                        text: '明日の夕方、どこへ誘おう？',
                        choices: [...spots.map(k => `${DATE_SPOTS[k].name}  ${DATE_SPOTS[k].price ? `${DATE_SPOTS[k].price}G` : 'お金はかからない'}`), 'やめておく'],
                        onChoice: (j) => [...(j < spots.length ? planDate(id, spots[j]) : []), ...giftStep({ ...done, date: 1 })],
                    }];
                }
                if (a === 'ask') return [{
                    text: c.ex ? 'もう一度、やり直したいと伝えよう。' : '思い切って、気持ちを伝えよう。',
                    choices: [c.ex ? 'もう一度、そばにいたい' : 'あなたが好きです', 'やっぱりやめておく'],
                    onChoice: (j) => j === 0 ? askLove(id) : giftStep({ ...done, ask: 1 }),
                }];
                return [];
            },
        }];
    };
    const ch = storyReady(id);
    let steps;
    if (ch) {   // 物語の続き。見終わると話の数が進む
        const n = c.story + 1;
        const [line, choices, like] = ch.ask;
        steps = [{ text: `ふたりの話 ${n}「${ch.title}」` }, ...linesOf(id, ch.lines), {
            ...lineStep(line),
            choices: choices.map(x => fill(x[0])),
            onChoice: (i) => {
                const liked = i === like;
                c.story = n;
                setFlag(id, `story${n}`);
                setFlag(id, choices[i][2]);
                addFp(id, liked ? FP.storyLike : FP.storyNormal);
                sys(id, `ふたりの話 ${n}「${ch.title}」`, 'story');
                const tail = n >= STORY_COUNT ? [{ text: '市場に、約束の指輪が並ぶようになった。' }] : [];
                return [{ ...lineStep(choices[i][1]), mark: liked ? 'うれしそう' : '' }, ...linesOf(id, ch.end || []), ...tail, ...giftStep()];
            },
        }];
    } else {
        const pool = c.ex ? 'exMeets' : c.love ? 'loveMeets' : 'meets';
        const [line, choices, like] = P[pool][pickFrom(c, id, pool)];
        steps = [{
            speaker: P.name, text: fill(line),
            choices: choices.map(x => fill(x[0])),
            onChoice: (i) => {
                const liked = i === like;
                setFlag(id, choices[i][2]);
                addFp(id, liked ? FP.meetLike : FP.meetNormal);
                return [{ speaker: P.name, text: fill(choices[i][1]), mark: liked ? 'うれしそう' : '' }, ...giftStep()];
            },
        }];
    }
    runScene({
        who: id, place: P.place, steps,
        onEnd: () => { nextPeriod(); saveGame(); render(); if (ui.ending) showEnding(ui.ending); },
    });
}

// 頼まれた品を渡す
function giveWant(id) {
    const c = state.chat[id];
    const P = PEOPLE[id];
    const [, key, thanks] = P.wants[c.want.i];
    state.items[key] -= 1;
    if (state.items[key] <= 0) delete state.items[key];
    c.want = null;
    setFlag(id, `gift_${key}`);
    addFp(id, FP.want + FP.giftNormal);
    sys(id, `頼まれた${ITEMS[key].name}を渡した`, 'up');
    return [{ speaker: P.name, text: fill(thanks), mark: 'とてもうれしそう' }];
}

// 誘いの約束の場所へ出かける
function goPlan(n) {
    const pl = state.plans[n];
    if (!pl || pl.day !== state.day || pl.period !== state.period) return;
    const P = PEOPLE[pl.id];
    const inv = P.invites[pl.i];
    const [line, choices, like] = inv.talk;
    state.plans.splice(n, 1);
    runScene({
        who: pl.id, place: inv.place,
        steps: [...linesOf(pl.id, inv.lines), {
            speaker: P.name, text: fill(line),
            choices: choices.map(x => fill(x[0])),
            onChoice: (i) => {
                const liked = i === like;
                setFlag(pl.id, choices[i][2]);
                setFlag(pl.id, `inv${pl.i}`);
                addFp(pl.id, liked ? FP.planLike : FP.planNormal);
                return [{ speaker: P.name, text: fill(choices[i][1]), mark: liked ? 'うれしそう' : '' }];
            },
        }],
        onEnd: () => { sys(pl.id, `${P.name}と${inv.place}で過ごした`, 'love'); nextPeriod(); saveGame(); render(); },
    });
}

function planDate(id, dest) {
    const S = DATE_SPOTS[dest];
    state.gold -= S.price;
    state.date = { id, dest, day: state.day + 1 };
    return [{ text: `${PEOPLE[id].name}はうれしそうにうなずいた。明日の夕方、${S.name}へ出かける約束をした。` }];
}

function goDate() {
    const d = state.date;
    if (!d || d.day !== state.day || state.period !== DATE_PERIOD) return;
    const P = PEOPLE[d.id];
    const S = DATE_SPOTS[d.dest];
    const [line, choices, like] = P.dates[d.dest];
    state.date = null;
    runScene({
        who: d.id, place: S.name,
        steps: [{ text: S.intro }, {
            speaker: P.name, text: fill(line),
            choices: choices.map(ch => fill(ch[0])),
            onChoice: (i) => {
                const liked = i === like;
                setFlag(d.id, 'date');
                setFlag(d.id, `date_${d.dest}`);
                setFlag(d.id, choices[i][2]);
                addFp(d.id, liked ? FP.dateLike : FP.dateNormal);
                return [{ speaker: P.name, text: fill(choices[i][1]), mark: liked ? 'とてもうれしそう' : '' },
                    { text: `${P.name}と過ごす${S.name}の時間は、あっという間に過ぎていった。` }];
            },
        }],
        onEnd: () => { sys(d.id, `${P.name}と${S.name}でデートした`, 'love'); nextPeriod(); saveGame(); render(); },
    });
}

function giveGift(id, key) {
    const c = state.chat[id];
    const P = PEOPLE[id];
    state.items[key] -= 1;
    if (state.items[key] <= 0) delete state.items[key];
    const fav = P.favs.includes(key);
    const fest = ITEMS[key].fest !== undefined;
    if (!c.ex) setFlag(id, `gift_${key}`);
    const base = fav ? FP.giftFav : fest ? FP.giftFest : ITEMS[key].all ? FP.giftAll : FP.giftNormal;
    addFp(id, Math.round(base * (1 + perkTotal('gift'))));
    const text = c.ex ? P.giftLines.ex : (fav || fest || ITEMS[key].all) ? P.giftLines.fav : P.giftLines.normal;
    return [{ speaker: P.name, text: fill(text), mark: fav && !c.ex ? 'とてもうれしそう' : '' }];
}

function buy(key) {
    const price = itemPrice(key);
    if (state.gold < price) { toast('お金が足りない'); return; }
    state.gold -= price;
    state.items[key] = (state.items[key] || 0) + 1;
    saveGame();
    renderShop();
    renderTop();
    toast(`${ITEMS[key].name}を買った`);
}

// ---------- 返事 ----------

function reply(id, idx) {
    const c = state.chat[id];
    const key = c.talk;
    const t = talkData(id, key);
    if (!t) return;
    const P = PEOPLE[id];
    const [meText, theirText] = t[1][idx];
    pushLog(id, { text: fill(meText), me: 1 });
    c.talk = null;
    c.nagN = 0;
    if (key === 'confess' || key === 'reunion') {
        if (idx === 0) {
            receive(id, theirText);
            becomeLovers(id);
        } else {
            receive(id, theirText);
            c.confessAt = now() + CONFESS_WAIT;
        }
        c.talkAt = now() + rand(...TALK_GAP);
    } else if (key === 'plead') {
        if (idx === 0) breakUp(id);
        else { receive(id, theirText); c.talkAt = now() + rand(...TALK_GAP); }
    } else if (String(key).startsWith('invites:')) {   // 誘いに乗ると、明日の約束になる
        receive(id, theirText);
        c.talkAt = now() + rand(...TALK_GAP);
        if (idx === 0) {
            const i = Number(String(key).split(':')[1]);
            const period = P.invites[i].when;
            state.plans.push({ id, i, day: state.day + 1, period });
            sys(id, `明日の${PERIODS[period]}、${P.invites[i].place}で会う約束をした`, 'love');
        }
    } else {
        const like = t[2];
        setFlag(id, t[1][idx][2]);
        receive(id, theirText, idx === like ? { like: 1 } : {});
        c.talkAt = now() + rand(...TALK_GAP);
        addFp(id, idx === like ? FP.like : FP.normal);
    }
    if (ui.chat === id) c.unread = 0;
    saveGame();
    render();
}

function becomeLovers(id) {
    const c = state.chat[id];
    const P = PEOPLE[id];
    c.love = 1;
    c.ex = 0;
    c.used = {};
    if (c.talk === 'confess' || c.talk === 'reunion') c.talk = null;
    sys(id, `${P.name}と恋人になった`, 'love');
    jealousy(id);
    if (!c.loveGiftDone) {
        c.loveGiftDone = 1;
        state.gold += LOVE_GOLD;
        receive(id, P.loveGift, { g: LOVE_GOLD });
    }
    toast(`${P.name}と恋人になった`);
}

// ほかの恋人が拗ねて、友好度が下がる
function jealousy(newId) {
    state.met.forEach(id => {
        const c = state.chat[id];
        if (id === newId || !c.love) return;
        receive(id, fill(PEOPLE[id].jealous).replaceAll('{other}', PEOPLE[newId].name));
        c.fp = Math.max(0, c.fp - JEALOUS_FP);
        sys(id, `${PEOPLE[id].name}が拗ねている。友好度が下がった`, 'down');
    });
}

function canRing(id) {
    const c = state.chat[id];
    return c.love && !state.engaged && c.story >= STORY_COUNT && state.items.ring > 0;
}
function ringOnSale() {
    return !state.engaged && !state.items.ring && state.met.some(id => state.chat[id].love && state.chat[id].story >= STORY_COUNT);
}

// 指輪を渡して一人に決める。ほかの恋人とは別れる
function giveRing(id) {
    const P = PEOPLE[id];
    state.items.ring -= 1;
    if (state.items.ring <= 0) delete state.items.ring;
    state.engaged = id;
    if (!state.endings.includes(id)) state.endings.push(id);
    state.met.forEach(o => { if (o !== id && state.chat[o].love) breakUp(o); });
    sys(id, `${P.name}と婚約した`, 'love');
    ui.ending = id;
    return P.ending.map(lineStep);
}

function canAsk(id) {
    const c = state.chat[id];
    return !c.love && !state.engaged && stageOf(c) >= ASK_OPEN && now() >= c.askAt;
}

// 会いに行った場面で、こちらから想いを伝える
function askLove(id) {
    const c = state.chat[id];
    const P = PEOPLE[id];
    const ok = stageOf(c) >= ASK_OK;
    if (ok) {
        becomeLovers(id);
        c.talkAt = now() + rand(...TALK_GAP);
    } else {
        c.askAt = now() + ASK_WAIT;
    }
    const L = P.askLines;
    const text = c.ex ? (ok ? L.exYes : L.exNo) : (ok ? L.yes : L.no);
    return [{ speaker: P.name, text: fill(text), mark: ok ? '想いが通じた' : '' }];
}

function askBreakUp(id) {
    const c = state.chat[id];
    if (!c.love || c.talk === 'plead' || state.engaged === id) return;
    confirmBox(`${PEOPLE[id].name}に別れを告げますか？`, '別れを告げる', () => {
        pushLog(id, { text: '別れよう。', me: 1 });
        if (PEOPLE[id].plead) deliver(id, 'plead');
        else breakUp(id);
        saveGame();
        render();
    });
}

function breakUp(id) {
    if (state.date?.id === id) state.date = null;
    state.plans = state.plans.filter(p => p.id !== id);
    const c = state.chat[id];
    c.want = null;
    const P = PEOPLE[id];
    receive(id, P.exBye);
    c.love = 0;
    c.ex = 1;
    c.fp = EX_FP;
    c.used = {};
    c.talk = null;
    c.nagN = 0;
    c.confessAt = 0;
    c.talkAt = now() + rand(...TALK_GAP);
    sys(id, `${P.name}と別れた`, 'ex');
    if (ui.chat === id) c.unread = 0;
}

// ---------- 描画 ----------

function avatar(id, cls = '') {
    const P = PEOPLE[id];
    if (cls === 'portrait') return `<img class="portrait-img" src="img/${id}.webp" alt="" draggable="false">`;
    // 丸の中に顔が来るよう、絵を拡大して顔の位置に合わせる
    const [fx, fy] = P.face;
    const px = ((AV_ZOOM * fx - 0.5) / (AV_ZOOM - 1)) * 100;
    const ph = AV_ZOOM * PORTRAIT_RATIO;
    const py = ((ph * fy - 0.5) / (ph - 1)) * 100;
    return `<span class="av ${cls}" style="--c:${P.color};background-image:url(img/${id}.webp);background-position:${px.toFixed(1)}% ${py.toFixed(1)}%" aria-hidden="true"></span>`;
}

function render() {
    if (!state.started) { showRegister(); return; }
    $('#register').hidden = true;
    $('#app').hidden = false;
    renderTop();
    document.querySelectorAll('.nav-btn').forEach(b => b.setAttribute('aria-current', b.dataset.tab === ui.tab ? 'page' : 'false'));
    document.querySelectorAll('.view').forEach(v => { v.hidden = v.id !== `view-${ui.tab}`; });
    if (ui.tab === 'town') renderTown();
    if (ui.tab === 'chat') renderChat();
    if (ui.tab === 'people') renderPeople();
    if (ui.tab === 'settings') renderSettings();
    const unread = state.met.reduce((a, id) => a + state.chat[id].unread, 0);
    const badge = $('#chat-badge');
    badge.textContent = unread > 99 ? '99+' : unread;
    badge.hidden = unread === 0;
}

function renderTop() {
    $('#day').textContent = `${state.day}日目`;
    $('#period').textContent = PERIODS[state.period];
    $('#period-icon').innerHTML = icon(state.period === 3 ? 'moon' : 'star');
    $('#gold').textContent = state.gold.toLocaleString();
}

function renderTown() {
    const v = $('#view-town');
    const night = state.period >= 3;
    const met = state.met;
    const pay = workPay();
    const visits = met.map(id => {
        const c = state.chat[id];
        const P = PEOPLE[id];
        const done = c.visitedDay === state.day;
        const here = isHere(id);
        const off = night || done || !here;
        const story = !done && storyReady(id);
        const want = c.want ? `・${ITEMS[P.wants[c.want.i][1]].name}を頼まれている` : '';
        const sub = !night && !done && !here ? P.away : `${P.name}・${stageName(c, id)}${c.ex ? '・元恋人' : ''}${want}`;
        const tail = done ? '今日は会った' : night ? '' : !here ? `${hoursText(id)}にいる` : story ? `${icon('star')}話がありそう` : '会いに行く';
        return `<button class="row-btn" data-visit="${id}" ${off ? 'disabled' : ''}>
            ${avatar(id)}
            <span class="row-main"><span class="row-title">${esc(P.place)}</span><span class="row-sub">${esc(sub)}</span></span>
            <span class="row-tail ${story && !off ? 'hot' : ''}">${tail}</span>
        </button>`;
    }).join('');
    const fest = festivalOf();
    const nf = nextFestival();
    let dateCard = '';
    if (state.date) {
        const d = state.date;
        const today = d.day === state.day;
        const go = today && state.period === DATE_PERIOD;
        const msg = `${today ? '今日' : '明日'}の夕方、${PEOPLE[d.id].name}と${DATE_SPOTS[d.dest].name}へ出かける約束`;
        dateCard = `<section class="card date-card">
            <div class="date-main">${avatar(d.id)}<span>${esc(msg)}</span></div>
            ${go ? `<button class="big-btn love" id="btn-date">${icon('heart')}<span>デートに出かける</span></button>` : ''}
        </section>`;
    }
    const planCards = state.plans.map((pl, n) => {
        const inv = PEOPLE[pl.id].invites[pl.i];
        const today = pl.day === state.day;
        const go = today && pl.period === state.period;
        const msg = `${today ? '今日' : '明日'}の${PERIODS[pl.period]}、${PEOPLE[pl.id].name}と${inv.place}で会う約束`;
        return `<section class="card date-card">
            <div class="date-main">${avatar(pl.id)}<span>${esc(msg)}</span></div>
            ${go ? `<button class="big-btn love" data-plan="${n}">${icon('pin')}<span>約束の場所へ行く</span></button>` : ''}
        </section>`;
    }).join('');
    const inv = Object.keys(state.items).map(k => `<span class="chip">${esc(ITEMS[k].name)} <b>${state.items[k]}</b></span>`).join('');
    v.innerHTML = `
        <section class="card time-card">
            <div class="time-main">${icon(night ? 'moon' : 'star')}<span>${night ? '夜になった。今日の仕事はおしまい。' : `${PERIODS[state.period]}の依頼を受けられる。`}</span></div>
            <div class="time-steps">${PERIODS.map((p, i) => `<span class="step ${i < state.period ? 'done' : i === state.period ? 'now' : ''}">${p}</span>`).join('')}</div>
            ${fest ? `<div class="fest-line">${icon('star')}<span>今日は${esc(fest.name)}。${esc(fest.desc)}</span></div>`
                : `<div class="muted small">${esc(nf.name)}まで、あと${nf.day - state.day}日</div>`}
        </section>
        ${dateCard}${planCards}
        ${night ? `<button class="big-btn primary" id="btn-sleep">${icon('moon')}<span>眠って次の日へ</span></button>` : `
        <button class="big-btn primary" id="btn-work">${icon('box')}<span class="big-main"><span>配達の仕事</span><span class="big-sub">報酬 ${pay}G${fest ? '・祭りの日' : ''}</span></span></button>`}
        <h2 class="sec">${icon('pin')}会いに行く</h2>
        ${met.length ? `<div class="list">${visits}</div>` : '<p class="empty">まだ知り合いがいない。配達の仕事で町の人に会える。</p>'}
        <h2 class="sec">${icon('bag')}市場と持ち物</h2>
        <div class="inv">${inv || '<span class="muted">持ち物はない</span>'}</div>
        <div class="btn-row">
            <button class="btn" id="btn-shop">${icon('bag')}<span>市場へ</span></button>
            ${night ? '' : `<button class="btn" id="btn-rest">${icon('cup')}<span>ひと休み</span></button>`}
        </div>`;
    v.querySelector('#btn-work')?.addEventListener('click', work);
    v.querySelector('#btn-sleep')?.addEventListener('click', sleep);
    v.querySelector('#btn-date')?.addEventListener('click', goDate);
    v.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => goPlan(Number(b.dataset.plan))));
    v.querySelector('#btn-rest')?.addEventListener('click', rest);
    v.querySelector('#btn-shop').addEventListener('click', openShop);
    v.querySelectorAll('[data-visit]').forEach(b => b.addEventListener('click', () => visit(b.dataset.visit)));
}

function renderChat() {
    const v = $('#view-chat');
    if (ui.chat && state.chat[ui.chat]) { renderConversation(v, ui.chat); return; }
    ui.chat = null;
    const ids = [...state.met].sort((a, b) => state.chat[b].lastSeq - state.chat[a].lastSeq);
    v.innerHTML = ids.length ? `<div class="list">${ids.map(id => {
        const c = state.chat[id];
        const last = [...c.log].reverse().find(e => !e.sys);
        const preview = last ? (last.me ? 'あなた: ' : '') + last.text.split('\n')[0] : '';
        return `<button class="row-btn" data-open="${id}">
            ${avatar(id)}
            <span class="row-main"><span class="row-title">${esc(PEOPLE[id].name)}${c.love ? icon('heart', 'love-ic') : ''}</span><span class="row-sub">${esc(preview)}</span></span>
            <span class="row-tail">${c.unread ? `<span class="badge">${c.unread}</span>` : c.talk !== null ? '<span class="wait">返事待ち</span>' : ''}</span>
        </button>`;
    }).join('')}</div>` : '<p class="empty">まだ誰とも番号を交換していない。</p>';
    v.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => { ui.chat = b.dataset.open; render(); }));
}

function renderConversation(v, id) {
    const c = state.chat[id];
    const P = PEOPLE[id];
    c.unread = 0;
    const st = stageOf(c);
    const t = talkData(id, c.talk);
    const logHtml = c.log.map(e => {
        if (e.sys) return `<div class="sys sys-${e.kind}">${icon({ love: 'heart', ex: 'heartBroken', down: 'down', story: 'star', want: 'gift' }[e.kind] || 'up')}<span>${esc(e.sys)}</span></div>`;
        const marks = [e.like ? `<span class="mark">${icon('star')}うれしそう</span>` : '', e.g ? `<span class="mark gold">${icon('coin')}${e.g}G 受け取った</span>` : ''].join('');
        return `<div class="msg ${e.me ? 'me' : 'them'}">${e.me ? '' : avatar(id, 'small')}<div class="bubble-wrap"><div class="bubble">${esc(e.text)}</div>${marks}</div></div>`;
    }).join('');
    v.innerHTML = `<div class="convo">
        <div class="convo-head">
            <button class="icon-btn" id="btn-back" aria-label="一覧に戻る">${icon('back')}</button>
            ${avatar(id)}
            <div class="convo-info">
                <div class="convo-name">${esc(P.name)}<span class="stage ${c.love ? 'love' : ''}">${esc(stageName(c, id))}</span>${c.ex ? '<span class="stage ex">元恋人</span>' : ''}</div>
                <div class="convo-perk">${esc(P.role)}</div>
            </div>
            ${c.love && c.talk !== 'plead' && state.engaged !== id ? `<button class="icon-btn" id="btn-break" aria-label="別れを告げる">${icon('heartBroken')}</button>` : ''}
        </div>
        <div class="convo-log" id="convo-log">${logHtml}</div>
        <div class="convo-foot">${t ? t[1].map((ch, i) => `<button class="reply-btn" data-reply="${i}">${esc(fill(ch[0]))}</button>`).join('') : `<p class="muted center">${st >= 0 ? '返事を待つ話はない' : ''}</p>`}</div>
    </div>`;
    v.querySelector('#btn-back').addEventListener('click', () => { ui.chat = null; render(); });
    v.querySelector('#btn-break')?.addEventListener('click', () => askBreakUp(id));
    v.querySelectorAll('[data-reply]').forEach(b => b.addEventListener('click', () => reply(id, Number(b.dataset.reply))));
    const log = v.querySelector('#convo-log');
    log.scrollTop = log.scrollHeight;
}

function renderPeople() {
    const v = $('#view-people');
    if (!state.met.length) { v.innerHTML = '<p class="empty">まだ知り合いがいない。</p>'; return; }
    v.innerHTML = `<div class="people">${state.met.map(id => {
        const c = state.chat[id];
        const P = PEOPLE[id];
        const st = stageOf(c);
        const perk = perkValue(id);
        const favs = P.favs.map((k, i) => st >= i + 1 || c.love ? esc(ITEMS[k].name) : '？？？').join('、');
        const g = gauge(c);
        const near = g < 0.34 ? 'まだ遠い' : g < 0.67 ? '半分ほど' : 'もう少し';
        const next = st < 4 ? `次の「${STAGES[st + 1].name}」まで ${near}` : state.engaged === id ? '婚約者' : c.love ? (c.story >= STORY_COUNT ? '指輪を渡せる' : '') : c.ex ? '仲が深まれば、何か届くかも' : '想いが届くかも';
        const ready = storyReady(id);
        const nextCh = P.story?.[c.story];
        const storyNote = c.story >= STORY_COUNT ? 'すべて見た' : ready ? '会いに行くと続きがありそう' : c.ex || state.engaged ? ''
            : nextCh?.at === 'love' ? (c.love ? '恋人として仲を深めると続きがありそう' : '恋人になると続きがありそう') : '仲が深まると続きがありそう';
        const titles = (P.story || []).slice(0, c.story).map(x => `「${x.title}」`).join('');
        const want = c.want ? `${ITEMS[P.wants[c.want.i][1]].name}を頼まれている。${['今日まで', '明日まで', '明後日まで'][Math.max(0, Math.min(2, c.want.until - state.day))]}` : '';
        const hints = P.hints.slice(0, c.love ? P.hints.length : st);
        return `<article class="card person">
            <div class="person-head">${avatar(id, 'large')}<div><div class="person-name">${esc(P.name)}${c.love ? icon('heart', 'love-ic') : ''}</div><div class="muted">${esc(P.role)}</div></div></div>
            <div class="person-stage"><span class="stage ${c.love ? 'love' : ''}">${esc(stageName(c, id))}</span>${c.ex ? '<span class="stage ex">元恋人</span>' : ''}<span class="muted small">${esc(next)}</span></div>
            <dl>
                <dt>会える場所</dt><dd>${esc(P.place)}・${esc(hoursText(id))}</dd>
                <dt>ふたりの話</dt><dd>${c.story} / ${STORY_COUNT}${titles ? ` ${esc(titles)}` : ''}${storyNote ? `<br><span class="muted small">${esc(storyNote)}</span>` : ''}</dd>
                ${want ? `<dt>頼みごと</dt><dd>${esc(want)}</dd>` : ''}
                <dt>好きなもの</dt><dd>${favs}</dd>
                <dt>${esc(P.perk.label)}</dt><dd>${perk > 0 ? esc(P.perk.desc(perk)) : '仲良くなると効く'}</dd>
            </dl>
            <div class="hints"><div class="hints-title">${icon('star')}<span>好みの手がかり</span></div>${hints.length ? `<ul>${hints.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : '<p class="muted small">仲良くなると分かってくる</p>'}</div>
        </article>`;
    }).join('')}</div>`;
}

function renderSettings() {
    const v = $('#view-settings');
    const g = { m: '男性', f: '女性', n: '選ばない' }[state.gender];
    v.innerHTML = `
        <section class="card">
            <h2 class="sec">配達人の登録票</h2>
            <dl><dt>名前</dt><dd>${esc(state.name)}</dd><dt>性別</dt><dd>${g}</dd><dt>配達した数</dt><dd>${state.workCount}件</dd><dt>見た結末</dt><dd>${state.endings.length ? state.endings.map(id => esc(PEOPLE[id].name)).join('、') : 'まだない'}</dd></dl>
        </section>
        <section class="card">
            <h2 class="sec">画面の明るさ</h2>
            <div class="seg" role="group" aria-label="画面の明るさ">
                ${[['auto', '端末に合わせる'], ['light', 'ライト'], ['dark', 'ダーク']].map(([k, l]) => `<button class="seg-btn" data-appearance="${k}" aria-pressed="${state.appearance === k}">${l}</button>`).join('')}
            </div>
        </section>
        <section class="card">
            <h2 class="sec">記録</h2>
            <p class="muted small">遊んだ内容は自動で記録される。</p>
            <button class="btn danger" id="btn-reset">はじめからやり直す</button>
        </section>`;
    v.querySelectorAll('[data-appearance]').forEach(b => b.addEventListener('click', () => {
        state.appearance = b.dataset.appearance;
        applyAppearance();
        saveGame();
        renderSettings();
    }));
    v.querySelector('#btn-reset').addEventListener('click', () => confirmBox('いままでの記録をすべて消して、はじめからやり直しますか？ 元に戻せません。', 'やり直す', resetGame));
}

function applyAppearance() {
    const a = state.appearance;
    if (a === 'light' || a === 'dark') document.documentElement.dataset.theme = a;
    else delete document.documentElement.dataset.theme;
    const bg = getComputedStyle(document.body).getPropertyValue('--bg').trim();
    if (bg) $('meta[name="theme-color"]').setAttribute('content', bg);
}

// ---------- 市場 ----------

function openShop() {
    renderShop();
    openDialog($('#shop'));
}
function renderShop() {
    const d = $('#shop-body');
    const disc = perkTotal('shop');
    const f = festivalOf();
    d.innerHTML = `${f ? `<p class="fest-line small">${icon('star')}<span>${esc(f.name)}の品が並んでいる。誰にでも喜ばれる品だ。</span></p>` : ''}${disc > 0 ? `<p class="muted small">セイルの口添えで ${Math.round(disc * 100)}% 安くなっている。</p>` : ''}
        <div class="list">${Object.keys(ITEMS).filter(onSale).sort((a, b) => (ITEMS[b].fest !== undefined) - (ITEMS[a].fest !== undefined)).map(k => {
            const price = itemPrice(k);
            return `<div class="shop-row">
                <span class="row-main"><span class="row-title">${esc(ITEMS[k].name)}</span><span class="row-sub">${ITEMS[k].all ? '誰にでも喜ばれる・' : ''}${ITEMS[k].ring ? '一人に決めた相手に渡す・' : ''}${ITEMS[k].fest !== undefined ? '今日だけの品・' : ''}持っている数 ${state.items[k] || 0}</span></span>
                <button class="btn small" data-buy="${k}" ${state.gold < price ? 'disabled' : ''}>${icon('coin')}<span>${price}G</span></button>
            </div>`;
        }).join('')}</div>`;
    $('#shop-gold').textContent = `${state.gold.toLocaleString()}G`;
    d.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buy(b.dataset.buy)));
}

// ---------- ダイアログ ----------

let dialogOpenedAt = 0;
function guardMs() { return window.__heartlineGuardMs ?? DIALOG_GUARD_MS; }
function openDialog(d) {
    dialogOpenedAt = performance.now();
    if (!d.open) d.showModal();
}
function setupDialogGuard(d) {
    ['pointerdown', 'pointerup', 'click'].forEach(type => d.addEventListener(type, (e) => {
        if (performance.now() - dialogOpenedAt < guardMs()) { e.preventDefault(); e.stopPropagation(); }
    }, true));
}

function confirmBox(message, okLabel, onOk) {
    const d = $('#confirm');
    $('#confirm-text').textContent = message;
    const ok = $('#confirm-ok');
    ok.textContent = okLabel;
    ok.onclick = () => { d.close(); onOk(); };
    $('#confirm-cancel').onclick = () => d.close();
    openDialog(d);
}

// 場面（出会い・会いに行く）の表示。steps を 1 つずつ見せ、choices があれば選ばせる。
let scene = null;
function runScene(opts) {
    scene = { ...opts, queue: [...opts.steps] };
    const d = $('#scene');
    const P = opts.who ? PEOPLE[opts.who] : null;
    $('#scene-place').innerHTML = opts.place ? `${icon('pin')}<span>${esc(opts.place)}</span>` : '';
    $('#scene-portrait').innerHTML = P ? avatar(opts.who, 'portrait') : '';
    openDialog(d);
    sceneNext();
}
function sceneNext() {
    const step = scene.queue.shift();
    if (!step) { endScene(); return; }
    scene.step = step;
    $('#scene-speaker').textContent = step.speaker || '';
    $('#scene-speaker').hidden = !step.speaker;
    $('#scene-text').textContent = step.text;
    $('#scene-mark').innerHTML = step.mark ? `${icon('star')}<span>${esc(step.mark)}</span>` : '';
    const box = $('#scene-choices');
    if (step.choices) {
        box.innerHTML = step.choices.map((c, i) => `<button class="reply-btn" data-choice="${i}">${esc(c)}</button>`).join('');
        box.querySelectorAll('[data-choice]').forEach(b => b.addEventListener('click', () => {
            const more = step.onChoice ? step.onChoice(Number(b.dataset.choice)) || [] : [];
            scene.queue.unshift(...more);
            sceneNext();
        }));
    } else {
        box.innerHTML = '<button class="reply-btn next" data-next>次へ</button>';
        box.querySelector('[data-next]').addEventListener('click', sceneNext);
    }
}
function endScene() {
    const s = scene;
    scene = null;
    $('#scene').close();
    if (s && s.onEnd) s.onEnd();
}

// ---------- 通知 ----------

let toastTimer = 0;
function toast(text) {
    const t = $('#toast');
    t.textContent = text;
    try { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } catch (e) { t.classList.add('show-fallback'); }
    t.classList.remove('show');
    void t.offsetWidth;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.classList.remove('show', 'show-fallback'); try { t.hidePopover(); } catch (e) { } }, 2600);
}

// ---------- 結末 ----------

function showEnding(id) {
    ui.ending = null;
    const P = PEOPLE[id];
    const d = $('#ending');
    $('#ending-portrait').innerHTML = avatar(id, 'portrait');
    $('#ending-title').textContent = `${P.name}との結末`;
    $('#ending-sub').textContent = P.endTitle;
    $('#ending-count').textContent = `見た結末 ${state.endings.length} / ${Object.keys(PEOPLE).length}`;
    openDialog(d);
}

// 見た結末と画面の明るさだけ残して、はじめから遊ぶ
function newGame() {
    resetting = true;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ endings: state.endings, appearance: state.appearance })); } catch (e) { }
    location.reload();
}

// ---------- 登録 ----------

function showRegister() {
    $('#app').hidden = true;
    const r = $('#register');
    r.hidden = false;
    let gender = state.gender || 'n';
    const update = () => r.querySelectorAll('[data-gender]').forEach(b => b.setAttribute('aria-pressed', b.dataset.gender === gender));
    update();
    r.querySelectorAll('[data-gender]').forEach(b => { b.onclick = () => { gender = b.dataset.gender; update(); }; });
    const input = $('#reg-name');
    const go = $('#reg-go');
    const check = () => { go.disabled = !input.value.trim(); };
    input.oninput = check;
    check();
    r.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        const name = input.value.trim().slice(0, 8);
        if (!name) return;
        state.name = name;
        state.gender = gender;
        state.started = true;
        saveGame();
        render();
        runScene({ place: '配達ギルド', steps: PROLOGUE.map(lineStep), onEnd: () => render() });
    };
}

// ---------- 起動 ----------

function setup() {
    loadGame();
    applyAppearance();
    fillIcons();
    document.querySelectorAll('.nav-btn').forEach(b => b.addEventListener('click', () => {
        if (ui.tab === b.dataset.tab && b.dataset.tab === 'chat') ui.chat = null;
        ui.tab = b.dataset.tab;
        render();
        $('main').scrollTop = 0;
    }));
    ['#scene', '#shop', '#confirm', '#ending'].forEach(s => setupDialogGuard($(s)));
    $('#ending-continue').addEventListener('click', () => $('#ending').close());
    $('#ending-new').addEventListener('click', () => confirmBox('見た結末と画面の明るさだけ残して、はじめから遊びますか？ いまの記録は消えます。', 'はじめから遊ぶ', newGame));
    $('#scene').addEventListener('cancel', (e) => e.preventDefault());   // 場面は Esc で閉じない
    $('#shop-close').addEventListener('click', () => { $('#shop').close(); render(); });
    $('#shop').addEventListener('close', () => render());
    [$('#shop'), $('#confirm')].forEach(d => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyAppearance);
    $('#version').textContent = `v${APP_VERSION}`;
    if (window.VersionHistory) VersionHistory.attach($('#version'), 'version.json');
    setInterval(saveGame, 10000);
    window.addEventListener('beforeunload', saveGame);
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
    render();
}

setup();
