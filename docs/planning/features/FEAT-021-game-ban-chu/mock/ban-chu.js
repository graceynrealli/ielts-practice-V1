const PALETTE = [
  { bg: '#3aa0ff', edge: '#1c72c4', fg: '#04213f' },
  { bg: '#ffc21a', edge: '#d99a00', fg: '#4a2f00' },
  { bg: '#3fd08a', edge: '#178f58', fg: '#06301d' },
  { bg: '#ff8177', edge: '#d24a40', fg: '#45100b' },
];
const ROCK = { bg: '#c3d0c8', edge: '#8fa297', fg: '#1e2b25' };
const COLORS = PALETTE.map((p) => p.bg);
const R = 31, TOP = 127, ROW = 56, MAX_ROW = 8, MIN_ROW = 3, SX = 195, SY = 736;
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

class Component extends DCLogic {
  state = { phase: 'idle', limit: 90, left: 90, score: 0, combo: 0, best: 0, misses: 0, right: 0, shots: 0, bubbles: [], cur: null, nxt: null, angle: -Math.PI / 2, shot: null, ghosts: [], bits: [], message: '', flash: null, bomb: false, missed: [], mood: 'happy', floats: [] };
  componentWillUnmount() { this.stop(); (this.timers || []).forEach(clearTimeout); }
  reduce() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  later(fn, ms) { this.timers = this.timers || []; this.timers.push(setTimeout(fn, ms)); }
  stop() { clearInterval(this.clock); cancelAnimationFrame(this.raf); }

  cols(r, shift) { return (r + shift) % 2 ? 5 : 6; }
  xy(b, shift) { return [35 + b.c * 64 + ((b.r + shift) % 2 ? 32 : 0), TOP + b.r * ROW]; }
  draw(used) {
    for (let n = 0; n < WORDS.length; n++) {
      if (!this.deck || !this.deck.length) this.deck = shuffle(WORDS);
      const w = this.deck.pop();
      if (!used.has(w[0])) { used.add(w[0]); return w; }
    }
    return null;
  }
  pushRow(list) {
    this.shift = (this.shift + 1) % 2;
    const used = new Set(list.filter((b) => b.w).map((b) => b.w[0]));
    const out = list.map((b) => ({ ...b, r: b.r + 1 }));
    for (let c = 0; c < this.cols(0, this.shift); c++) {
      const w = this.draw(used);
      if (!w) continue;
      const same = out.find((o) => o.r === 1 && o.w && Math.abs(this.xy(o, this.shift)[0] - this.xy({ r: 0, c }, this.shift)[0]) < 40);
      const prev = out[out.length - 1];
      const roll = Math.random();
      const color = prev && prev.r === 0 && roll < 0.28 ? prev.color : same && roll < 0.48 ? same.color : Math.floor(Math.random() * COLORS.length);
      out.push({ id: ++this.uid, r: 0, c, w, color });
    }
    return out;
  }

  trace(list, angle) {
    let x = SX, y = SY, vx = Math.cos(angle) * 4;
    const vy = Math.sin(angle) * 4;
    const path = [[x, y]];
    const pts = list.map((b) => [b, this.xy(b, this.shift)]);
    for (let i = 0; i < 1200; i++) {
      x += vx; y += vy;
      if (x < R) { x = 2 * R - x; vx = -vx; }
      if (x > 390 - R) { x = 2 * (390 - R) - x; vx = -vx; }
      path.push([x, y]);
      const hit = pts.find(([, p]) => Math.hypot(p[0] - x, p[1] - y) < 52);
      if (hit) return { hit: hit[0], path };
      if (y <= TOP) return { hit: null, path };
    }
    return { hit: null, path };
  }
  reachable(list) {
    const seen = new Map();
    for (let d = 12; d <= 168; d += 1.5) {
      const hit = this.trace(list, -d * Math.PI / 180).hit;
      if (hit && hit.w) seen.set(hit.w[0], hit.w);
    }
    return [...seen.values()];
  }
  pickWord(list, avoid, open = this.reachable(list)) {
    const fresh = open.filter((w) => !avoid.includes(w[0]));
    const pool = fresh.length ? fresh : open.length ? open : list.filter((b) => b.w).map((b) => b.w);
    return pool[Math.floor(Math.random() * pool.length)] || null;
  }

  begin() {
    this.stop();
    (this.timers || []).forEach(clearTimeout);
    this.shift = 0; this.uid = 0; this.deck = null;
    let list = [];
    for (let i = 0; i < 5; i++) list = this.pushRow(list);
    const cur = this.pickWord(list, []);
    const nxt = this.pickWord(list, [cur[0]], this.reachable(list));
    this.setState({ phase: 'play', left: this.state.limit, score: 0, combo: 0, best: 0, misses: 0, right: 0, shots: 0, bubbles: list, cur, nxt, shot: null, ghosts: [], bits: [], message: 'Kéo để ngắm, thả để bắn. Bắn được cả qua tường.', flash: null, bomb: false, missed: [], mood: 'happy', floats: [], angle: -Math.PI / 2 });
    let last = performance.now();
    this.clock = setInterval(() => {
      const now = performance.now();
      const left = this.state.left - (now - last) / 1000;
      last = now;
      if (left <= 0) { this.stop(); this.setState({ phase: 'done', left: 0, shot: null }); return; }
      this.setState({ left });
    }, 100);
  }

  aim(e) {
    const box = e.currentTarget.getBoundingClientRect();
    const k = 390 / box.width;
    const x = (e.clientX - box.left) * k, y = (e.clientY - box.top) * k + 96;
    const a = Math.atan2(Math.min(y - SY, -1), x - SX);
    const angle = Math.max(-168 * Math.PI / 180, Math.min(-12 * Math.PI / 180, a));
    this.setState({ angle });
    return angle;
  }

  fire(angle) {
    const s = this.state;
    if (s.phase !== 'play' || s.shot || !s.cur) return;
    const t = this.trace(s.bubbles, angle);
    if (this.reduce()) { this.land(t); return; }
    let i = 0, last = performance.now();
    const tick = (now) => {
      i += Math.max(1, Math.round(Math.min(40, now - last) * 0.37));
      last = now;
      if (i >= t.path.length - 1) { this.land(t); return; }
      this.setState({ shot: t.path[i] });
      this.raf = requestAnimationFrame(tick);
    };
    this.setState({ shot: t.path[0] });
    this.raf = requestAnimationFrame(tick);
  }

  near(a, b) { const p = this.xy(a, this.shift), q = this.xy(b, this.shift); return Math.hypot(p[0] - q[0], p[1] - q[1]); }
  flood(list, starts, same) {
    const seen = new Set(starts.map((b) => b.id));
    const stack = starts.slice();
    while (stack.length) {
      const a = stack.pop();
      for (const b of list) if (!seen.has(b.id) && this.near(a, b) < 70 && same(b)) { seen.add(b.id); stack.push(b); }
    }
    return seen;
  }
  ghost(list, kind) {
    if (this.reduce() || !list.length) return;
    const add = list.map((b) => { const [x, y] = this.xy(b, this.shift); return { key: kind + b.id, x: x - R, y: y - R, b, kind }; });
    this.setState((s) => ({ ghosts: s.ghosts.concat(add) }));
    this.later(() => this.setState((s) => ({ ghosts: s.ghosts.filter((g) => !add.includes(g)) })), 750);
  }
  burst(x, y) {
    if (this.reduce()) return;
    this.wave = (this.wave || 0) + 1;
    const bits = Array.from({ length: 24 }, (_, i) => {
      const a = i * 0.2618, d = 40 + (i % 4) * 24;
      return { id: this.wave + '-' + i, x: x - 6, y: y - 6, c: COLORS[i % 4], dx: Math.round(Math.cos(a) * d) + 'px', dy: Math.round(Math.sin(a) * d) + 'px' };
    });
    this.setState({ bits });
    this.later(() => this.setState({ bits: [] }), 750);
  }
  float(x, y, text) {
    if (this.reduce()) return;
    const item = { id: ++this.uid, x: x - 60, y: y - 20, text };
    this.setState((s) => ({ floats: s.floats.concat([item]) }));
    this.later(() => this.setState((s) => ({ floats: s.floats.filter((f) => f !== item) })), 900);
  }
  freeCell(list, hit, end) {
    let best = null, dist = 1e9;
    for (let r = 0; r <= MAX_ROW + 1; r++) for (let c = 0; c < this.cols(r, this.shift); c++) {
      if (list.some((b) => b.r === r && b.c === c)) continue;
      const cell = { r, c };
      if (hit ? this.near(cell, hit) >= 70 : r !== 0) continue;
      const p = this.xy(cell, this.shift), d = Math.hypot(p[0] - end[0], p[1] - end[1]);
      if (d < dist) { dist = d; best = cell; }
    }
    return best;
  }

  land(t) {
    const s = this.state;
    const [en, vi] = s.cur;
    const end = t.path[t.path.length - 1];
    const ok = !!(t.hit && t.hit.w && t.hit.w[0] === en);
    let list = s.bubbles, score = s.score, combo = 0, misses = s.misses, left = s.left, bomb = s.bomb, message = '', flash = null, missed = s.missed;
    if (ok) {
      const gone = bomb
        ? new Set(list.filter((b) => this.near(b, t.hit) < 140).map((b) => b.id))
        : this.flood(list, [t.hit], (b) => !!b.w && b.color === t.hit.color);
      const popped = list.filter((b) => gone.has(b.id));
      let rest = list.filter((b) => !gone.has(b.id));
      const held = this.flood(rest, rest.filter((b) => b.r === 0), () => true);
      const fallen = rest.filter((b) => !held.has(b.id));
      rest = rest.filter((b) => held.has(b.id));
      combo = s.combo + 1;
      const mult = Math.min(5, 1 + Math.floor(combo / 2));
      const gain = (10 * popped.length + 20 * fallen.length) * mult;
      score += gain;
      this.ghost(popped, 'pop');
      this.ghost(fallen, 'fall');
      const [hx, hy] = this.xy(t.hit, this.shift);
      this.burst(hx, hy);
      this.float(hx, hy, '+' + gain);
      message = en + ' = ' + vi;
      if (fallen.length >= 3) { left += 3; message += '  ·  rơi ' + fallen.length + ' bóng, +3 giây'; }
      bomb = combo % 4 === 0;
      if (bomb) message += '  ·  được bóng nổ';
      list = rest;
      if (!list.length) { score += 500; message = 'Dọn sạch bảng! +500'; }
    } else {
      misses += 1;
      const goal = list.find((b) => b.w && b.w[0] === en);
      flash = goal ? goal.id : null;
      message = 'Trượt: ' + vi + ' = ' + en;
      if (!missed.some((m) => m[0] === en)) missed = missed.concat([s.cur]);
      const cell = this.freeCell(list, t.hit, end);
      if (cell) list = list.concat([{ id: ++this.uid, r: cell.r, c: cell.c, w: null, color: -1 }]);
      if (flash) this.later(() => this.setState({ flash: null }), 1400);
    }
    const deepest = () => list.reduce((m, b) => Math.max(m, b.r), -1);
    if (misses >= 3) { misses = 0; list = this.pushRow(list); message += '  ·  trần dồn xuống'; }
    if (!list.length) for (let i = 0; i < 4; i++) list = this.pushRow(list);
    while (deepest() < MIN_ROW) list = this.pushRow(list);
    if (deepest() > MAX_ROW) { list = list.filter((b) => b.r < 6); left = Math.max(1, left - 10); message = 'Chạm vạch! Mất 10 giây'; }
    const stays = (w) => w && w[0] !== en && list.some((b) => b.w && b.w[0] === w[0]);
    let open = this.reachable(list);
    if (!open.length) {
      list = list.filter((b) => b.w);
      const held = this.flood(list, list.filter((b) => b.r === 0), () => true);
      list = list.filter((b) => held.has(b.id));
      while (deepest() < MIN_ROW) list = this.pushRow(list);
      open = this.reachable(list);
      message += '  ·  đá vỡ';
    }
    const cur = stays(s.nxt) && open.some((w) => w[0] === s.nxt[0]) ? s.nxt : this.pickWord(list, [en], open);
    let nxt = this.pickWord(list, [en, cur[0]], open);
    if (nxt[0] === cur[0]) nxt = list.find((b) => b.w && b.w[0] !== cur[0]).w;
    this.setState({ bubbles: list, score, combo, best: Math.max(s.best, combo), misses, left, bomb, message, flash, missed, shot: null, cur, nxt, mood: ok ? 'cheer' : 'sad', right: s.right + (ok ? 1 : 0), shots: s.shots + 1 });
  }

  swap() {
    const s = this.state;
    if (s.phase !== 'play' || s.shot) return;
    this.setState({ cur: s.nxt, nxt: s.cur });
  }

  view(b, x, y, extra) {
    const rock = !b.w;
    const text = rock ? '' : b.w[0];
    const p = rock ? ROCK : PALETTE[b.color];
    return { x, y, text, bg: p.bg, edge: p.edge, fg: p.fg, fs: text.length > 6 ? 12 : text.length > 5 ? 13 : 15, ...extra };
  }

  renderVals() {
    const s = this.state;
    const playing = s.phase === 'play';
    const dots = playing && !s.shot && s.bubbles.length
      ? this.trace(s.bubbles, s.angle).path.filter((_, i) => i % 7 === 5).slice(0, 20).map(([x, y], i) => ({ k: i, x: Math.round(x) - 6, y: Math.round(y) - 6, o: (1 - i * 0.032).toFixed(2) }))
      : [];
    const secs = Math.ceil(s.left);
    const hurry = playing && secs <= 10;
    const mood = s.phase === 'done' ? 'cheer' : hurry ? 'time' : s.mood;
    const tone = !s.shots ? { c: '#1e2b25', b: '#d6e3d9', f: '#ffffff' } : s.mood === 'sad' ? { c: '#a82a21', b: '#ffb3ac', f: '#ffe4e1' } : { c: '#0d6b3f', b: '#9be0bd', f: '#dff6e9' };
    return {
      time: Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'),
      bar: Math.max(0, (s.left / s.limit) * 100).toFixed(1) + '%',
      barColor: hurry ? '#ff5a4e' : '#22b573', timeInk: hurry ? '#a82a21' : '#1e2b25',
      score: s.score, hasCombo: s.combo > 1, combo: 'x' + s.combo,
      pips: [0, 1, 2].map((i) => ({ k: i, bg: i < s.misses ? '#ff5a4e' : '#ffffff' })),
      cells: s.bubbles.map((b) => { const [x, y] = this.xy(b, this.shift); return this.view(b, x - R, y - R, { ring: b.id === s.flash ? '0 0 0 4px #fff, 0 0 0 8px #1e2b25' : '0 4px 0 rgba(30,43,37,.14)' }); }),
      ghosts: s.ghosts.map((g) => this.view(g.b, g.x, g.y, { anim: g.kind === 'pop' ? 'pop .35s ease-out forwards' : 'fall .7s ease-in forwards' })),
      bits: s.bits, floats: s.floats, dots, message: s.message, tone, hasMessage: playing && !!s.message,
      mHappy: mood === 'happy', mCheer: mood === 'cheer', mSad: mood === 'sad', mTime: mood === 'time',
      playing, idle: s.phase === 'idle', done: s.phase === 'done', menu: !playing,
      ammo: s.cur ? s.cur[1] : '', next: s.nxt ? s.nxt[1] : '',
      ax: (s.shot ? Math.round(s.shot[0]) : SX) - 44, ay: (s.shot ? Math.round(s.shot[1]) : SY) - 44,
      ammoEdge: s.bomb ? '#ff5a4e' : '#22b573', ammoBg: s.bomb ? '#fff3cc' : '#ffffff', bomb: s.bomb,
      times: [60, 90, 120].map((n) => ({ label: n + 's', bg: s.limit === n ? '#fff3cc' : '#ffffff', edge: s.limit === n ? '#d99a00' : '#d6e3d9', on: s.limit === n ? 'true' : 'false', pick: () => this.setState({ limit: n, left: n }) })),
      statRight: s.right + '/' + s.shots, statBest: s.best,
      finalScore: s.score,
      hasMissed: s.missed.length > 0,
      missed: s.missed.slice(-6).map(([en, vi]) => ({ en, vi })),
      startLabel: s.phase === 'done' ? 'Chơi lại' : 'Bắt đầu',
      start: () => this.begin(),
      swap: () => this.swap(),
      down: (e) => { if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId); this.held = true; this.aim(e); },
      move: (e) => { if (this.state.phase === 'play') this.aim(e); },
      up: (e) => { if (!this.held) return; this.held = false; this.fire(this.aim(e)); },
    };
  }
}
