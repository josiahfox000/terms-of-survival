// One night, start to finish: who is here, which trap is next, who moves, who gets sabotaged, who reaches the bunker. No drawing, no network.
import { IDS, byId } from './family.js';
import { stepsFor, applySabotage, leaders, mashWinner, TRAIL, SABS } from './trail.js';
import { idle } from './traps/base.js';
export const MAX = 8, MIN = 2, MOST = 14, NEAR = 0.8;
// how long each part of the night lasts, in ms
export const MS = { go: 3000, intro: 12500, teach: 10000, count: 3000, after: 2000, results: 5500, map: 4500, sabotage: 12000, sabhit: 2400, sabrest: 1000, nosab: 3000, sprint: 5000, mashwait: 3000, mash: 5000, forget: 120000, empty: 120000 };
const STEP = 1 / 60, FAST = 6;
export function createNight({ rng = Math.random, traps: every, lag = () => 0, most = MOST, goal = TRAIL }) {
  let traps = every, said = {};
  const P = new Map();
  const n = { phase: 'lobby', players: P, round: -1, rounds: every.length, trap: null, run: null, double: false, twist: null, order: [], hits: [], gained: {}, place: {}, winner: null, mash: null, ev: [], since: 0, until: 0, startAt: 0, wantBots: 0, only: null };
  const all = () => [...P.values()], people = () => all().filter((p) => !p.bot), bots = () => all().filter((p) => p.bot), seated = () => all().filter((p) => p.seat);
  const emit = (k, o = {}) => n.ev.push({ k, ...o });
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Every trap has a few twists. Each comes up once before any repeats, even from one night to the next.
  const bag = {};
  const twistFor = (t) => { if (!t.twists) return null; if (n.onlyTwist) return t.twists.find((x) => x.id === n.onlyTwist) || t.twists[0]; const ok = (x) => !x.min || seated().length >= x.min; if (!bag[t.id]?.some(ok)) bag[t.id] = shuffle(t.twists); const B = bag[t.id], i = B.findLastIndex(ok); return B.splice(i, 1)[0]; };
  // A night is a race: trap after trap until somebody reaches the bunker, or every trap has been played.
  // Whatever has been played least comes up first, so the ones tonight never got to open the next night.
  const plays = {};
  const plan = () => { const out = [], tonight = (t) => out.filter((x) => x === t).length; while (out.length < most) { const L = shuffle(traps).sort((a, b) => tonight(a) - tonight(b) || (plays[a.id] || 0) - (plays[b.id] || 0)); out.push(L.find((x) => x !== out.at(-1)) || L[0]); } return out; };
  let clock = 0, prev = null, base = {}, left = 0, botN = 0, picks = [], emptyAt = 0;
  const go = (phase, ms, now = clock) => { n.phase = phase; n.since = now; n.until = ms ? now + ms : 0; emit('phase', { phase }); };
  const fresh = (pid, o) => ({ pid, who: null, bot: false, on: true, off: 0, ready: false, seat: false, step: 0, sabs: SABS, picked: false, by: null, bet: null, ...o });
  // robots make room for people, and never share a character
  const fill = () => {
    const mine = people().filter((p) => p.who).map((p) => p.who), want = Math.min(n.wantBots, MAX - people().length);
    const B = bots(); while (B.length > want) P.delete(B.pop().pid);
    while (B.length < want) { const b = fresh('bot' + ++botN, { bot: true, ready: true, seat: false }); P.set(b.pid, b); B.push(b); }
    for (const b of B) if (!b.who || mine.includes(b.who)) { b.who = null; const free = IDS.filter((id) => !all().some((p) => p.who === id)); b.who = free[Math.floor(rng() * free.length)]; }
  };
  n.addBots = (d) => { if (n.phase !== 'lobby') return; n.wantBots = Math.max(0, Math.min(MAX - people().length, bots().length + d)); fill(); };
  n.people = people;
  n.leaders = () => leaders(new Map(seated().map((p) => [p.pid, p])));
  const live = () => people().filter((p) => p.on);
  const canStart = () => live().some((p) => p.ready && p.who) && live().every((p) => p.ready && p.who) && live().length + bots().length >= MIN;
  n.intent = (pid, m, now) => {
    let p = P.get(pid);
    if (m.t === 'join') {
      if (!p) {
        if (people().length >= MAX) { const gone = people().find((x) => !x.on && !x.seat); if (!gone) return; P.delete(gone.pid); }
        P.set(pid, (p = fresh(pid)));
        if (n.phase === 'lobby') fill();
        emit('join', { pid });
      }
      if (!p.on) n.presence(pid, true, now);
      return;
    }
    if (!p) return;
    if (m.t === 'pick' && IDS.includes(m.who) && !p.seat && !p.ready && !people().some((x) => x !== p && x.on && x.who === m.who)) {
      if (p.who === m.who) return;
      if (n.phase === 'lobby') for (const x of people()) if (x !== p && x.who === m.who) P.delete(x.pid);
      p.who = m.who;
      if (n.phase === 'lobby') fill();
      emit('pick', { pid, who: m.who });
    } else if (m.t === 'ready' && p.who && !p.seat && p.ready !== !!m.on) { p.ready = !!m.on; emit(p.ready ? 'ready' : 'unready', { pid }); }
    else if (m.t === 'bots') n.addBots(m.d > 0 ? 1 : -1);
    else if (m.t === 'sab' && n.phase === 'sabotage' && p.seat && !p.picked && p.sabs > 0) {
      if (m.to !== null && (m.to === pid || !P.get(m.to)?.seat)) return;
      p.picked = true;
      if (m.to !== null) picks.push({ from: pid, to: m.to });
      emit('picked', { pid });
    } else if (m.t === 'bet' && mayBet(p) && m.to !== pid && n.run.actors[m.to]?.alive) { p.bet = m.to; emit('picked', { pid }); }
    else if (m.t === 'word' && n.phase === 'play' && Array.isArray(m.path)) said[pid] = m.path.slice(0, 30);
    else if (m.t === 'again' && n.phase === 'ending' && clock - n.since > 2000) n.lobby();
  };
  // Dead people guess who wins this one, as long as it's still anybody's game. Right is worth two steps.
  const mayBet = (p) => n.phase === 'play' && !n.run.over && p.seat && !p.bet && !!n.run.actors[p.pid] && !n.run.actors[p.pid].alive && n.run.living().length > 2 && !n.run.living().some((q) => n.run.actors[q].done);
  n.presence = (pid, on, now) => { const p = P.get(pid); if (!p || p.on === on) return; p.on = on; p.off = on ? 0 : now; emit(on ? 'back' : 'drop', { pid }); };
  n.lobby = () => {
    for (const p of people()) if (!p.on) P.delete(p.pid);
    for (const p of all()) Object.assign(p, { step: 0, sabs: SABS, seat: false, ready: p.bot, picked: false, by: null, bet: null });
    Object.assign(n, { round: -1, trap: null, run: null, winner: null, mash: null, gained: {}, hits: [], startAt: 0 });
    go('lobby'); fill();
  };
  // people who joined late sit down between traps, level with last place. A robot playing their character leaves.
  const seat = () => {
    const before = seated(), low = before.length ? Math.min(...before.map((p) => p.step)) : 0;
    for (const p of people()) if (!p.seat && p.who && p.on) {
      const b = bots().find((x) => x.who === p.who); if (b) P.delete(b.pid);
      const old = people().find((x) => x.seat && x.who === p.who); if (old?.on) { p.who = null; continue; } if (old) P.delete(old.pid); // same person, new phone
      Object.assign(p, { seat: true, step: old ? old.step : low, sabs: old ? old.sabs : 1 }); emit('late', { pid: p.pid });
    }
  };
  // once anybody is on the last stretch, every trap counts double
  const front = () => Math.max(0, ...seated().map((p) => p.step)); n.near = () => front() >= goal * NEAR; n.there = () => front() >= goal;
  const teach = () => {
    seat();
    n.round++; const T = n.order[n.round]; plays[T.id] = (plays[T.id] || 0) + 1;
    Object.assign(n, { trap: n.order[n.round], twist: twistFor(n.order[n.round]), run: null, double: n.near() || n.round === n.order.length - 1, hits: [] });
    go('teach', MS.teach);
  };
  const begin = () => {
    traps = every.filter((t) => t.ready?.() !== false); // the spelling game sits out if its word list didn't load
    for (const p of all()) { p.seat = p.bot || (p.on && p.ready && !!p.who); p.step = 0; p.sabs = SABS; p.by = p.bet = null; }
    n.order = n.only ? [every.find((t) => t.id === n.only)] : plan(); n.rounds = n.order.length; n.round = -1;
    go('intro', MS.intro);
  };
  // n.tick's inputs are running totals; a trap wants to know what is new since the last step
  const news = (inputs) => {
    const out = {}, W = said; said = {};
    for (const p of seated()) {
      if (!n.run.actors[p.pid]) continue;
      if (p.bot || !p.on) { out[p.pid] = { ...idle(), ...n.trap.bot(n.run, p.pid, rng) }; base[p.pid] = null; continue; }
      const i = inputs[p.pid], b = (base[p.pid] ||= { taps: i?.taps || 0, swipes: i?.swipes || 0, shots: i?.shots || 0 });
      if (!i) { out[p.pid] = { ...idle(), ...(W[p.pid] && { word: W[p.pid] }) }; base[p.pid] = null; continue; }
      out[p.pid] = { hold: i.hold, tilt: i.tilt || 0, taps: Math.max(0, (i.taps || 0) - b.taps), swipe: (i.swipes || 0) > b.swipes ? i.dir : null, shot: (i.shots || 0) > b.shots ? { ax: i.ax, ay: i.ay } : null, ax: i.ax, ay: i.ay, ...(W[p.pid] && { word: W[p.pid] }) };
      Object.assign(b, { taps: i.taps || 0, swipes: i.swipes || 0, shots: i.shots || 0 });
    }
    return out;
  };
  const playing = (p) => !p.bot && (p.on || clock - p.off < 12000) && n.run.actors[p.pid]?.alive && !n.run.actors[p.pid].done;
  const score = () => {
    const r = n.run.ranking(); n.gained = n.run.gains ? Object.fromEntries(Object.entries(n.run.gains()).map(([p, s]) => [p, s * (n.double ? 2 : 1)])) : stepsFor(r, n.double); for (const [pid, b] of Object.entries(n.run.bonus || {})) n.gained[pid] = (n.gained[pid] || 0) + b * 2; n.place = {}; n.guessed = {}; for (const p of seated()) { if (p.bet && r[0].includes(p.bet)) { n.guessed[p.pid] = true; n.gained[p.pid] = (n.gained[p.pid] || 0) + 2; } p.bet = null; } let k = 1;
    for (const tie of r) { for (const pid of tie) n.place[pid] = k; k += tie.length; }
    for (const [pid, s] of Object.entries(n.gained)) { const p = P.get(pid); if (p) p.step += s; }
  };
  const finish = () => {
    const top = n.leaders();
    if (top.length > 1) { n.mash = { pids: top, taps: Object.fromEntries(top.map((p) => [p, []])), base: {}, bots: {}, at: clock + MS.mashwait, end: clock + MS.mashwait + MS.mash }; return go('mashoff', MS.mashwait + MS.mash + 400); }
    n.winner = top[0]; go('sprint', MS.sprint);
  };
  const mashing = (inputs, now) => {
    const m = n.mash;
    for (const pid of m.pids) {
      const p = P.get(pid), on = now >= m.at && now < m.end;
      if (p.bot || !p.on) { const b = (m.bots[pid] ??= { at: m.at + rng() * 200, gap: 125 + rng() * 60 }); while (on && b.at <= now) { m.taps[pid].push(b.at); b.at += b.gap * (0.8 + rng() * 0.4); } continue; }
      const t = inputs[pid]?.taps; if (t === undefined) continue;
      const was = m.base[pid] ?? t; m.base[pid] = t;
      if (on) for (let i = Math.max(was, t - 10); i < t; i++) m.taps[pid].push(now);
    }
  };
  n.skip = () => { if (n.phase === 'intro' || n.phase === 'teach' || n.phase === 'results' || n.phase === 'map') n.until = clock; else if (n.phase === 'lobby' && live().some((p) => p.ready && p.who) && live().filter((p) => p.ready && p.who).length + bots().length >= MIN) begin(); };
  n.tick = (now, inputs = {}) => {
    const dt = prev === null ? 0 : Math.min(250, Math.max(0, now - prev));
    prev = clock = now;
    if (n.phase === 'lobby') {
      for (const p of people()) if (!p.on && now - p.off > MS.forget) { P.delete(p.pid); fill(); }
      if (canStart()) { n.startAt ||= now + MS.go; if (now >= n.startAt) begin(); } else n.startAt = 0;
      return;
    }
    for (const p of people()) if (!p.seat && !p.on && now - p.off > MS.forget) P.delete(p.pid);
    if (live().length || n.demoing) emptyAt = 0; else { emptyAt ||= now; if (now - emptyAt > MS.empty) return n.lobby(); }
    if (n.phase === 'play') {
      left += dt / 1000;
      const k = n.demoing || people().some((p) => p.seat && playing(p)) ? 1 : FAST;
      while (left >= STEP && !n.run.over) { left -= STEP; for (let i = 0; i < k && !n.run.over; i++) n.run.step(STEP, news(inputs)); }
      for (const e of n.run.ev.splice(0)) emit('run', { e });
      if (n.run.over) { score(); go('after', MS.after); }
      return;
    }
    if (n.phase === 'mashoff') mashing(inputs, now);
    if (n.phase === 'sabotage' && !n.closing && seated().every((p) => p.picked || p.sabs <= 0 || (!p.on && !p.bot))) { n.closing = true; n.until = Math.min(n.until, now + 800); }
    if (!n.until || now < n.until) {
      if (n.phase === 'sabotage') for (const p of bots()) if (p.seat && !p.picked && now > p.think) { p.picked = true; const t = n.leaders().filter((x) => x !== p.pid); if (p.sabs > 0 && t.length && rng() < 0.5) picks.push({ from: p.pid, to: t[Math.floor(rng() * t.length)] }); emit('picked', { pid: p.pid }); }
      return;
    }
    switch (n.phase) {
      case 'intro': return teach();
      case 'teach': return go('count', MS.count);
      case 'count': base = {}; left = 0; n.run = n.trap.create({ pids: seated().map((p) => p.pid), rng, lag: lag(), twist: n.twist?.id }); return go('play');
      case 'after': return go('results', MS.results);
      case 'results': return go('map', MS.map);
      case 'map':
        if (n.there() || n.round >= n.order.length - 1) return finish();
        if (seated().every((p) => p.sabs <= 0)) return teach(); // nothing left to snitch with
        picks = []; n.closing = false;
        for (const p of all()) { p.picked = false; p.think = now + 1500 + rng() * 4000; }
        return go('sabotage', MS.sabotage);
      case 'sabotage': n.before = Object.fromEntries(seated().map((p) => [p.pid, p.step])); n.hits = applySabotage(P, picks).hits; for (const h of n.hits) P.get(h.to).by = h.from; return go('sabshow', n.hits.length ? n.hits.length * MS.sabhit + MS.sabrest : MS.nosab);
      case 'sabshow': return teach();
      case 'mashoff': n.winner = mashWinner(n.mash.taps); return go('sprint', MS.sprint);
      case 'sprint': return go('ending');
    }
  };
  // robots only, for testing and for watching
  n.demo = (k) => { n.demoing = true; n.wantBots = Math.min(MAX, Math.max(MIN, k)); fill(); begin(); };
  n.drain = () => n.ev.splice(0);
  // What the phones are told. Never who picked whom.
  n.view = () => ({
    g: 'ts', phase: n.phase, round: n.round, near: n.near(), trap: n.trap?.id || null, twist: n.twist?.name || null, starting: !!n.startAt, can: canStart(), winner: n.winner, mash: n.mash?.pids || null, ...(n.run?.board && n.phase === 'play' && { board: n.run.board.join(''), gold: n.run.gold, open: n.run.state === 'go' }),
    players: all().map((p) => ({
      pid: p.pid, who: p.who, bot: p.bot, on: p.on, ready: p.ready, seat: p.seat, step: p.step, sabs: p.sabs, picked: p.picked, ...(n.phase === 'sabotage' && p.by && { by: p.by }), ...(n.phase === 'play' && p.bet && { bet: true }), ...(!p.bot && mayBet(p) && { mayBet: true }),
      ...(n.run?.actors[p.pid] && { out: !n.run.actors[p.pid].alive, safe: !!n.run.actors[p.pid].done, hit: n.run.actors[p.pid].strikes || 0, ...(n.run.actors[p.pid].hot && { hot: true }), ...(n.run.actors[p.pid].deal && !p.bot && { deal: true }), ...(n.run.actors[p.pid].tell && !p.bot && { tell: n.run.actors[p.pid].tell }) }),
      ...(['after', 'results', 'map'].includes(n.phase) && n.gained[p.pid] && { got: n.gained[p.pid], place: n.place[p.pid], ...(n.guessed?.[p.pid] && { guess: true }) }),
    })),
  });
  n.nameOf = (pid) => byId[P.get(pid)?.who]?.name || '?';
  return n;
}
