/* GasFree4you scenarios — 2D maps (fallback for browsers without WebGL). Content lives in data.js. */
import { REDUCED, MOBILE_MQ, PORTAL, MOVE_MS, HOLD_MS, getLang, setLang, isRu, T, fill, fmt, esc, svg, TOKEN_GLYPH, UI, U, CATS, SC, EXTRAS } from './data.js?v=2';

/* ---------------- DOM refs ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const hubEl = $('#hub');
const scnEl = $('#scn');

/* ================= HUB ================= */
const ORDER = SC.map((s) => s.id);
const numOf = (id) => String(ORDER.indexOf(id) + 1).padStart(2, '0');
let hubGoal = 'all';
let hubSel = null;
let sparkTimer = null;

function renderHub() {
  $('#goals').innerHTML = `<span class="goals-label">${U('goals.label')}</span>`
    + `<button type="button" class="chip" data-goal="all" aria-pressed="${hubGoal === 'all'}">${U('goals.all')}</button>`
    + Object.entries(CATS).map(([k, c]) => `<button type="button" class="chip" data-goal="${k}" style="--cc:${c.color}" aria-pressed="${hubGoal === k}"><span class="pip"></span>${T(c.goal)}</button>`).join('');

  const map = $('#map');
  const mobile = MOBILE_MQ.matches;
  const rx = mobile ? 38 : 39, ry = mobile ? 40 : 38;
  const n = SC.length;
  const pts = SC.map((s, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return { s, x: 50 + rx * Math.cos(a), y: 50 + ry * Math.sin(a) };
  });
  map.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <ellipse class="ring" cx="50" cy="50" rx="${rx}" ry="${ry}"/>
      <ellipse class="ring" cx="50" cy="50" rx="${rx * 0.55}" ry="${ry * 0.55}"/>
      ${pts.map((p) => `<path class="mline" data-id="${p.s.id}" stroke="${CATS[p.s.cat].color}" d="M50 50 L${p.x.toFixed(2)} ${p.y.toFixed(2)}"/>`).join('')}
    </svg>
    ${pts.map((p) => `<button type="button" class="mnode" data-id="${p.s.id}" style="left:${p.x}%;top:${p.y}%;--cc:${CATS[p.s.cat].color}" aria-label="${esc(T(p.s.title))}">
        <span class="mic">${svg(p.s.icon)}<span class="mnum">${ORDER.indexOf(p.s.id) + 1}</span></span><span class="mlbl">${T(p.s.short)}</span></button>`).join('')}
    <div class="mcore" id="mcore" aria-live="polite"></div>`;
  map._pts = pts;
  renderCore();
  applyGoal();

  $('#cats').innerHTML = Object.entries(CATS).map(([k, c]) => {
    const items = SC.filter((s) => s.cat === k);
    return `<section class="cat" data-cat="${k}" style="--cc:${c.color}">
      <div class="cat-h"><span class="pip"></span><h2>${T(c.name)}</h2><small>${items.length}</small></div>
      <div class="cards">${items.map((s) => `<a class="card" href="#${s.id}" data-id="${s.id}" style="--cc:${c.color}">
        <div class="card-top"><span class="card-ic">${svg(s.icon)}</span><span class="card-n">${numOf(s.id)}</span></div>
        <h3>${T(s.title)}</h3><p>${T(s.tag)}</p>
        <div class="card-foot"><span class="price${/бесплатно|free/i.test(T(s.meta.price)) ? ' free' : ''}">${T(s.meta.price)}</span><span class="go">${U('cards.go')}</span></div></a>`).join('')}</div>
    </section>`;
  }).join('');
  startSparks();
}

function renderCore() {
  const el = $('#mcore'); if (!el) return;
  const s = SC.find((x) => x.id === hubSel);
  if (!s) {
    el.style.removeProperty('--cc');
    el.innerHTML = `<div class="core-bolt">${svg('core')}</div><div class="mc-cat">${U('core.cat')}</div><h3>${U('core.title')}</h3><p>${U('core.sub')}</p>`;
    return;
  }
  el.style.setProperty('--cc', CATS[s.cat].color);
  el.innerHTML = `<div class="core-bolt">${svg(s.icon)}</div><div class="mc-cat">${numOf(s.id)} · ${T(CATS[s.cat].name)}</div><h3>${T(s.title)}</h3><p>${T(s.tag)}</p><a class="button primary small" href="#${s.id}">${U('core.open')}</a>`;
}

function selectHub(id) {
  hubSel = id;
  $$('#map .mnode').forEach((b) => b.classList.toggle('hot', b.dataset.id === id));
  $$('#map .mline').forEach((l) => l.classList.toggle('hot', l.dataset.id === id));
  renderCore();
}

function applyGoal() {
  $$('#goals .chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.goal === hubGoal)));
  const match = (id) => hubGoal === 'all' || SC.find((s) => s.id === id).cat === hubGoal;
  $$('#map .mnode').forEach((b) => b.classList.toggle('dim', !match(b.dataset.id)));
  $$('#map .mline').forEach((l) => l.classList.toggle('dim', !match(l.dataset.id)));
  $$('#cats .card').forEach((c) => c.classList.toggle('dim', !match(c.dataset.id)));
}

function startSparks() {
  clearInterval(sparkTimer);
  if (REDUCED) return;
  const fire = () => {
    const map = $('#map'); if (!map || hubEl.hidden || !map._pts) return;
    const pool = map._pts.filter((p) => hubGoal === 'all' || p.s.cat === hubGoal);
    const p = pool[Math.floor(Math.random() * pool.length)]; if (!p) return;
    const d = document.createElement('span');
    d.className = 'mspark'; d.style.color = CATS[p.s.cat].color;
    map.insertBefore(d, $('#mcore'));
    const a = d.animate([{ left: '50%', top: '50%', opacity: 0 }, { opacity: 1, offset: 0.2 }, { left: p.x + '%', top: p.y + '%', opacity: 0.9 }], { duration: 1600, easing: 'cubic-bezier(.4,0,.2,1)' });
    a.onfinish = () => d.remove();
  };
  sparkTimer = setInterval(fire, 420);
}

$('#goals').addEventListener('click', (e) => {
  const b = e.target.closest('[data-goal]'); if (!b) return;
  hubGoal = b.dataset.goal; applyGoal();
  if (hubGoal !== 'all' && (!hubSel || SC.find((s) => s.id === hubSel).cat !== hubGoal)) selectHub(SC.find((s) => s.cat === hubGoal).id);
});
$('#map').addEventListener('mouseover', (e) => { const b = e.target.closest('.mnode'); if (b && matchMedia('(hover: hover)').matches) selectHub(b.dataset.id); });
$('#map').addEventListener('focusin', (e) => { const b = e.target.closest('.mnode'); if (b) selectHub(b.dataset.id); });
$('#map').addEventListener('click', (e) => {
  const b = e.target.closest('.mnode'); if (!b) return;
  // touch: first tap previews, second tap opens
  if (!matchMedia('(hover: hover)').matches && hubSel !== b.dataset.id) { selectHub(b.dataset.id); return; }
  location.hash = b.dataset.id;
});

/* ================= PLAYER ================= */
const CANCEL = Symbol('cancel');
const P = { sc: null, sel: {}, vars: {}, steps: [], i: 0, playing: false, done: false, stepDone: false, run: 0, nodes: {}, finished: false };
const S = (x) => fill(T(x), P.vars);
const isMobile = () => MOBILE_MQ.matches;
const ev = (x) => (typeof x === 'function' ? x(P.sel) : x);

function openScenario(sc) {
  P.sc = sc;
  P.sel = {};
  (sc.opts || []).forEach((o) => { P.sel[o.key] = o.options[0].id; });
  if (sc.id === 'calculator') P.sel.n = '100';
  renderScenario();
  restart(!REDUCED);
}

function computeVars() {
  P.vars = P.sc.vars ? P.sc.vars(P.sel) : {};
  P.steps = P.sc.steps.filter((s) => !s.when || s.when(P.sel));
}

function renderScenario() {
  const sc = P.sc; const cat = CATS[sc.cat];
  computeVars();
  scnEl.style.setProperty('--cc', cat.color);
  document.title = `${T(sc.title)} — GasFree4you`;

  // sidebar
  $('#side').innerHTML = `<a class="side-back" href="#">${U('side.back')}</a>` + Object.entries(CATS).map(([k, c]) => `
    <div class="side-group" style="--cc:${c.color}"><h4><span class="pip"></span>${T(c.name)}</h4>
    ${SC.filter((s) => s.cat === k).map((s) => `<a href="#${s.id}" style="--cc:${c.color}" ${s.id === sc.id ? 'aria-current="page"' : ''}><span class="n">${numOf(s.id)}</span>${T(s.short)}</a>`).join('')}</div>`).join('');
  const cur = $('#side [aria-current]'); if (cur && cur.scrollIntoView && innerWidth <= 1120) cur.scrollIntoView({ block: 'nearest', inline: 'center' });

  const idx = ORDER.indexOf(sc.id);
  const prev = SC[idx - 1], next = SC[idx + 1];
  const price = T(sc.meta.price);
  $('#scn-main').innerHTML = `
    <header class="s-head">
      <div class="s-kicker"><span>${T(cat.name)}</span><span class="pos">${numOf(sc.id)} / ${SC.length}</span></div>
      <h1>${T(sc.title)}</h1>
      <p class="s-tag">${T(sc.tag)}</p>
      <div class="meta"><span class="${/бесплатно|free/i.test(price) ? 'free' : ''}"><b>${U('meta.price')}</b>${price}</span><span><b>${U('meta.where')}</b>${T(sc.meta.where)}</span><span><b>${U('meta.who')}</b>${T(sc.meta.who)}</span></div>
    </header>
    ${sc.opts ? `<div class="opts">${sc.opts.map((o) => `<div class="opt"><span class="opt-l">${T(o.label)}</span><div class="seg" role="group" aria-label="${esc(T(o.label))}">${o.options.map((op) => `<button type="button" data-opt="${o.key}" data-val="${op.id}" aria-pressed="${P.sel[o.key] === op.id}">${T(op.label)}</button>`).join('')}</div></div>`).join('')}</div>` : ''}
    <div class="player">
      <div class="stage-box">
        <div class="stage" id="stage" role="img" aria-label="${esc(T(sc.title))}"></div>
        <div class="progress"><i id="prog"></i></div>
        <div class="ctrl">
          <div class="ctrl-cap"><span class="cnum" id="cnum"></span><span class="ctit" id="ctit"></span></div>
          <div class="ctrl-btns">
            <button type="button" class="ib" id="bPrev" aria-label="${U('ctrl.prev')}"></button>
            <button type="button" class="ib play" id="bPlay"></button>
            <button type="button" class="ib" id="bNext" aria-label="${U('ctrl.next')}"></button>
            <button type="button" class="ib" id="bReplay" aria-label="${U('ctrl.replay')}"></button>
          </div>
        </div>
      </div>
      <div class="panel">
        <ol class="steps" id="steps"></ol>
        <div class="result" id="result"></div>
      </div>
    </div>
    <div class="extra">${sc.extra ? EXTRAS[sc.extra]() : ''}</div>
    <p class="kbd-hint">${U('kbd')}</p>
    <nav class="pager" aria-label="Scenarios">
      <a class="prev${prev ? '' : ' hide'}" href="#${prev ? prev.id : ''}"><small>${U('pager.prev')}</small><b>${prev ? T(prev.title) : ''}</b></a>
      <a class="next${next ? '' : ' hide'}" href="#${next ? next.id : ''}"><small>${U('pager.next')}</small><b>${next ? T(next.title) : ''}</b></a>
    </nav>`;
  $('#bPrev').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
  $('#bNext').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
  $('#bReplay').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
  buildStage();
  renderSteps();
  renderResult();
}

function nodePos(n) { return isMobile() ? { x: n.mx ?? n.x, y: n.my ?? n.y } : { x: n.x, y: n.y }; }

function allMoves(steps) {
  const out = [];
  const walk = (f) => { if (f[0] === 'move') out.push(f); else if (f[0] === 'par') f[1].forEach(walk); };
  steps.forEach((s) => s.fx.forEach(walk));
  return out;
}

function curve(a, b) {
  const A = P.sc.nodes.find((n) => n.id === a), B = P.sc.nodes.find((n) => n.id === b);
  const rev = a > b;
  const p = nodePos(rev ? B : A), q = nodePos(rev ? A : B);
  const dx = q.x - p.x, dy = q.y - p.y, k = 0.12;
  const c = { x: (p.x + q.x) / 2 - dy * k, y: (p.y + q.y) / 2 + dx * k };
  return { key: rev ? `${b}|${a}` : `${a}|${b}`, p, q, c, rev };
}

function buildStage() {
  const st = $('#stage'); if (!st) return;
  const edges = new Map();
  allMoves(P.steps).forEach((m) => { const c = curve(m[1], m[2]); edges.set(c.key, c); });
  st.innerHTML = `<svg class="edges" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[...edges.values()].map((c) => `<path class="edge" data-k="${c.key}" d="M${c.p.x} ${c.p.y} Q${c.c.x} ${c.c.y} ${c.q.x} ${c.q.y}"/>`).join('')}</svg><div class="tokens" id="tokens"></div>`;
  P.nodes = {};
  P.sc.nodes.forEach((n) => {
    const el = document.createElement('div');
    const kind = ev(n.kind);
    el.className = 'node' + (kind === 'core' ? ' core' : '');
    const pos = nodePos(n);
    el.style.left = pos.x + '%'; el.style.top = pos.y + '%';
    const sub = n.sub ? S(ev(n.sub)) : '';
    el.innerHTML = `<div class="ic">${svg(kind)}</div><b>${S(ev(n.label))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${n.meter ? '<div class="meter"><i></i></div>' : ''}<div class="nbadge"></div>`;
    st.appendChild(el);
    P.nodes[n.id] = el;
  });
}

function renderSteps() {
  $('#steps').innerHTML = P.steps.map((s, i) => `<li data-i="${i}"><button type="button"><span class="sn">${i + 1}</span><span class="st">${S(s.t)}</span><span class="sd">${S(s.d)}</span></button></li>`).join('');
}

function renderResult() {
  const r = P.sc.result;
  const cells = typeof r.cells === 'function' ? r.cells(P.sel) : r.cells;
  const more = P.sc.more ? `<a class="button small" style="width:100%;margin-top:8px" href="${P.sc.more.href}">${T(P.sc.more.label)}</a>` : '';
  $('#result').innerHTML = `<h4>${U('res.title')}</h4><div class="cells">${cells.map(([k, v, tone]) => `<div class="cell ${fill(tone || '', P.vars).replace('ok', 'good')}"><small>${S(k)}</small><b>${S(v)}</b></div>`).join('')}</div>
    <p class="res-note">${S(r.note)}</p><a class="button primary" href="${P.sc.cta.href}" ${/^https?:/.test(P.sc.cta.href) ? 'target="_blank" rel="noopener"' : ''}>${T(P.sc.cta.label)} →</a>${more}`;
}

/* ---- persistent node state ---- */
function resetNodes() {
  Object.values(P.nodes).forEach((el) => {
    el.classList.remove('on', 'ok', 'stop', 'pulse');
    const b = el.querySelector('.nbadge'); b.className = 'nbadge'; b.textContent = '';
    const m = el.querySelector('.meter i'); if (m) { m.style.transition = 'none'; m.style.width = '0%'; void m.offsetWidth; m.style.transition = ''; }
  });
  const t = $('#tokens'); if (t) t.innerHTML = '';
}
function setBadge(id, text, tone) {
  const b = P.nodes[id]?.querySelector('.nbadge'); if (!b) return;
  b.className = 'nbadge'; void b.offsetWidth;
  b.textContent = text; b.className = 'nbadge show' + (tone ? ' ' + tone : '');
}
function setState(id, st) {
  const el = P.nodes[id]; if (!el) return;
  el.classList.remove('on', 'ok', 'stop');
  if (st) el.classList.add(st);
}
function setMeter(id, v, instant) {
  const m = P.nodes[id]?.querySelector('.meter i'); if (!m) return;
  if (instant) { m.style.transition = 'none'; m.style.width = v + '%'; void m.offsetWidth; m.style.transition = ''; } else m.style.width = v + '%';
}
function pulse(id) {
  const el = P.nodes[id]; if (!el) return;
  el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
}

function sleep(ms, id) {
  return new Promise((res, rej) => setTimeout(() => (id === P.run ? res() : rej(CANCEL)), ms));
}

function move(from, to, kind, label, id) {
  const c = curve(from, to);
  const layer = $('#tokens'); if (!layer) return Promise.resolve();
  const tk = document.createElement('div');
  tk.className = 'tok t-' + kind;
  tk.innerHTML = `<i>${TOKEN_GLYPH[kind] || ''}</i>${label ? `<span>${esc(label)}</span>` : ''}`;
  if (!label) tk.style.paddingRight = '4px';
  layer.appendChild(tk);
  const edge = $(`#stage .edge[data-k="${c.key}"]`); if (edge) edge.classList.add('on');
  const frames = [];
  for (let i = 0; i <= 16; i++) {
    let t = i / 16; if (c.rev) t = 1 - t;
    const x = (1 - t) * (1 - t) * c.p.x + 2 * (1 - t) * t * c.c.x + t * t * c.q.x;
    const y = (1 - t) * (1 - t) * c.p.y + 2 * (1 - t) * t * c.c.y + t * t * c.q.y;
    frames.push({ left: x + '%', top: y + '%', opacity: i === 0 ? 0 : i === 16 ? 0 : 1, transform: `translate(-50%,-50%) scale(${i === 0 || i === 16 ? 0.6 : 1})` });
  }
  const anim = tk.animate(frames, { duration: MOVE_MS, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
  return anim.finished.then(() => {
    tk.remove();
    if (edge) setTimeout(() => edge.classList.remove('on'), 250);
    if (id !== P.run) throw CANCEL;
    pulse(to);
  }, () => { throw CANCEL; });
}

async function runFx(f, animate, id) {
  const op = f[0];
  if (op === 'par') {
    if (animate) await Promise.all(f[1].map((g) => runFx(g, true, id)));
    return;
  }
  if (op === 'move') { if (animate) await move(f[1], f[2], S(f[3]), S(f[4] ?? ''), id); return; }
  if (op === 'wait') { if (animate) await sleep(f[1], id); return; }
  if (op === 'pulse') { if (animate) pulse(f[1]); return; }
  if (op === 'badge') { setBadge(f[1], S(f[2]), S(f[3] ?? '')); return; }
  if (op === 'state') { setState(f[1], S(f[2])); return; }
  if (op === 'meter') { setMeter(f[1], f[2], !animate); return; }
}

function updateUI() {
  const n = P.steps.length;
  $$('#steps li').forEach((li, j) => {
    li.classList.toggle('done', j < P.i || P.finished);
    li.classList.toggle('active', j === P.i && !P.finished);
  });
  const shown = Math.min(P.i, n - 1);
  $('#cnum').textContent = P.finished ? '✓' : `${U('ctrl.step')} ${shown + 1} ${U('ctrl.of')} ${n}`;
  $('#ctit').textContent = P.finished ? T(P.sc.title) : S(P.steps[shown].t);
  $('#prog').style.width = (P.finished ? 100 : ((shown + (P.stepDone ? 1 : 0.5)) / n) * 100) + '%';
  $('#result').classList.toggle('lit', P.finished);
  const play = $('#bPlay');
  if (P.finished) { play.innerHTML = $('#bReplay').innerHTML; play.setAttribute('aria-label', U('ctrl.replay')); }
  else if (P.playing) { play.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'; play.setAttribute('aria-label', U('ctrl.pause')); }
  else { play.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>'; play.setAttribute('aria-label', U('ctrl.play')); }
  $('#bPrev').disabled = P.i === 0 && !P.finished;
  $('#bNext').disabled = P.finished;
  $('#bReplay').hidden = P.finished;
}

async function goTo(i, animate = true) {
  const id = ++P.run;
  P.i = Math.max(0, Math.min(i, P.steps.length - 1));
  P.finished = false; P.stepDone = false;
  resetNodes();
  for (let j = 0; j < P.i; j++) P.steps[j].fx.forEach((f) => runFx(f, false, id));
  updateUI();
  try {
    const anim = animate && !REDUCED;
    for (const f of P.steps[P.i].fx) await runFx(f, anim, id);
    if (id !== P.run) return;
    P.stepDone = true;
    if (P.i === P.steps.length - 1) { await sleep(anim ? 500 : 0, id); finish(); return; }
    updateUI();
    if (P.playing) { await sleep(HOLD_MS, id); if (P.playing) goTo(P.i + 1); }
  } catch (e) { if (e !== CANCEL) throw e; }
}

function finish() {
  P.finished = true; P.playing = false; P.stepDone = true;
  updateUI();
}

function showFinal() {
  const id = ++P.run;
  resetNodes();
  P.steps.forEach((s) => s.fx.forEach((f) => runFx(f, false, id)));
  P.i = P.steps.length - 1;
  finish();
}

function restart(autoplay) {
  P.playing = autoplay;
  if (REDUCED && !autoplay) { showFinal(); return; }
  goTo(0, true);
}

function stepNext() {
  if (P.i >= P.steps.length - 1) showFinal(); else goTo(P.i + 1);
}

function togglePlay() {
  if (P.finished) { restart(true); return; }
  P.playing = !P.playing;
  updateUI();
  if (P.playing && P.stepDone) goTo(P.i + 1);
}

scnEl.addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('#bPlay')) return togglePlay();
  if (t.closest('#bReplay')) return restart(true);
  if (t.closest('#bNext')) { P.playing = false; return stepNext(); }
  if (t.closest('#bPrev')) { P.playing = false; return goTo(P.finished ? P.steps.length - 1 : P.i - 1); }
  const li = t.closest('#steps li');
  if (li) { P.playing = false; return goTo(Number(li.dataset.i)); }
  const ob = t.closest('[data-opt]');
  if (ob) {
    P.sel[ob.dataset.opt] = ob.dataset.val;
    $$(`[data-opt="${ob.dataset.opt}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b === ob)));
    computeVars(); buildStage(); renderSteps(); renderResult();
    return restart(!REDUCED);
  }
  const cp = t.closest('[data-copy]');
  if (cp) {
    const done = () => { cp.textContent = U('copied'); setTimeout(() => { cp.textContent = U('copy'); }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(cp.dataset.copy).then(done, () => {});
    else { const r = document.createRange(); r.selectNodeContents(cp.previousElementSibling); getSelection().removeAllRanges(); getSelection().addRange(r); }
  }
});

document.addEventListener('keydown', (e) => {
  if (scnEl.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (e.key === 'ArrowRight') { P.playing = false; if (!P.finished) stepNext(); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { P.playing = false; goTo(P.finished ? P.steps.length - 1 : P.i - 1); e.preventDefault(); }
  else if (e.key === ' ' && tag !== 'button' && tag !== 'a') { togglePlay(); e.preventDefault(); }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && P.playing) { P.playing = false; if (!scnEl.hidden) updateUI(); }
});

MOBILE_MQ.addEventListener('change', () => {
  if (!hubEl.hidden) renderHub();
  if (!scnEl.hidden && P.sc) { buildStage(); if (P.finished) showFinal(); else goTo(P.i, false); }
});

/* ================= ROUTER & I18N ================= */
function applyStatic() {
  document.documentElement.lang = getLang();
  $$('[data-i18n]').forEach((el) => { el.innerHTML = U(el.dataset.i18n); });
  $$('.lang button').forEach((b) => b.classList.toggle('active', b.dataset.lang === getLang()));
  $('#portalCta').href = PORTAL + 'header';
}

function route() {
  const to3d = $('#to3d'); if (to3d) to3d.href = '/scenarios' + location.hash;
  const id = decodeURIComponent(location.hash.slice(1));
  const sc = SC.find((s) => s.id === id);
  P.run++; P.playing = false;
  if (sc) {
    hubEl.hidden = true; scnEl.hidden = false;
    clearInterval(sparkTimer);
    openScenario(sc);
  } else {
    scnEl.hidden = true; hubEl.hidden = false;
    document.title = U('meta.title');
    renderHub();
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

$$('.lang button').forEach((b) => b.addEventListener('click', () => {
  setLang(b.dataset.lang);
  applyStatic();
  if (!scnEl.hidden && P.sc) {
    const sel = { ...P.sel }; const at = P.i; const fin = P.finished;
    P.run++; P.playing = false;
    renderScenario(); P.sel = sel; computeVars(); buildStage(); renderSteps(); renderResult();
    $$('[data-opt]').forEach((x) => x.setAttribute('aria-pressed', String(P.sel[x.dataset.opt] === x.dataset.val)));
    if (fin) showFinal(); else goTo(at, false);
  } else renderHub();
}));

window.addEventListener('hashchange', route);
applyStatic();
route();
