// R439: VERKSTED, visning (DOM): kortet i VELG BRETT og panelet i byggeskjermen (gapet, sekken, lagrede broer og egen utfordring). Reglene står i verk_logic.js.
import { VERK, VERK_IDS, readVerk, writeVerk, cleanCh, chLimits, chActive, applyCh, addSave, renameSave, removeSave, saveGrid, useSave } from './verk_logic.js';
import { thumbOf } from './mybridges_logic.js';
import { SACK } from './build_sack_logic.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SAFE_B = 'max(10px,env(safe-area-inset-bottom))', COL = { wood: '#e0a75a', steel: '#9fc0da', rope: '#f1e2b8', cable: '#ff9d6e' };
export const verkMenuHtml = (T, n) => `<button class="mbtn sec" id="mVerk">🧰 ${esc(T('verk.btn'))}<small>${esc(n ? T('verk.subN', { n }) : T('verk.sub'))}</small></button>`;
export const verkCss = () => `
#bld .vkbox{display:none;position:absolute;inset:0;z-index:41;align-items:flex-end;justify-content:center;background:#0009;font-family:system-ui}
#bld.vk-open .vkbox{display:flex}
#bld .vkcard{box-sizing:border-box;width:min(460px,100%);max-height:88%;display:flex;flex-direction:column;gap:10px;padding:14px 12px calc(${SAFE_B} + 4px);background:#17203a;border:2px solid #6ab8ff;border-radius:18px 18px 0 0;color:#fff}
#bld .vkscroll{flex:1 1 auto;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:flex;flex-direction:column;gap:14px}
#bld .vkscroll>*{flex:0 0 auto}
#bld .vkcard h4{margin:0 0 6px;font:800 15px system-ui;color:#cfe8ff}
#bld .vkcard p{margin:0 0 6px;font:600 13px/1.35 system-ui;color:#cfe0ff}
#bld .vkcard button{pointer-events:auto;box-sizing:border-box;min-width:0;margin:0;font-family:system-ui;touch-action:manipulation}
#bld .vkr{display:flex;gap:8px}
#bld .vkr button{flex:1 1 0;min-height:48px;padding:4px 2px;border-radius:14px;border:2px solid #ffffff33;background:#22304f;color:#fff;font-weight:800;font-size:14px;line-height:1.1}
#bld .vkr button.on{border-color:#ffd23f;background:#31507a}
#bld .vkr button[data-vk="save"]{border-color:#3df0b0;background:#1f7a52}
#bld .vkl{display:flex;flex-direction:column;gap:8px}
#bld .vks{display:flex;align-items:center;gap:6px;padding:6px;border-radius:12px;background:#22304f}
#bld .vks svg{flex:0 0 76px;width:76px;height:42px}
#bld .vks div{flex:1 1 0;min-width:0;font:800 14px/1.25 system-ui;overflow:hidden;text-overflow:ellipsis}
#bld .vks div small{display:block;font:600 13px/1.25 system-ui;color:#cfe0ff}
#bld .vks button{flex:0 0 auto;height:46px;min-width:46px;padding:0 8px;border-radius:12px;border:2px solid #6ab8ff;background:#121a2c;color:#cfe8ff;font-weight:800;font-size:14px}
#bld .vks button.no{border-color:#ff9a8a;color:#ffc9bf}
#bld .vks input{flex:1 1 0;min-width:0;height:46px;box-sizing:border-box;border-radius:12px;border:2px solid #ffd23f;background:#0b1020;color:#fff;font:700 16px system-ui;padding:0 8px;-webkit-user-select:text;user-select:text}
#bld .vkn{display:flex;align-items:center;gap:8px;margin-bottom:8px;font:700 14px system-ui}
#bld .vkn span{flex:1 1 0}
#bld .vkn b{min-width:52px;text-align:center;font:800 15px system-ui;color:#ffd23f}
#bld .vkn button{flex:0 0 48px;width:48px;height:48px;border-radius:14px;border:2px solid #6ab8ff;background:#121a2c;color:#cfe8ff;font-weight:800;font-size:22px;padding:0}
#bld .vkcard .vkx{flex:0 0 52px;height:52px;border-radius:14px;border:2px solid #3df0b0;background:#1f7a52;color:#fff;font-weight:800;font-size:16px}
@media (orientation:landscape) and (max-height:520px){#bld .vkcard{max-height:96%;width:min(620px,92%)}}
`;
const svg = (t) => `<svg viewBox="0 0 ${t.w} ${t.h}" fill="none" stroke-linecap="round">${t.lines.map((l) => `<path d="M${l.x1} ${l.y1}L${l.x2} ${l.y2}" stroke="${COL[l.mat] || '#fff'}" stroke-width="2.4"/>`).join('')}</svg>`;

// ctx: root, T, toast, logEv, buzz, store, sites (de tre stedene), getSite(), getB(), goTo(site), costOf(B), isSim(), stopSim(), afterApply(), changed(), maxLen(B)
export function createVerk(ctx) {
  const { root, T, toast, logEv, buzz, store } = ctx, st = readVerk(store);
  let box = null, open = false, sure = null, edit = null;
  const keep = () => writeVerk(store, st), siteOf = (id) => ctx.sites.find((s) => s.id === id), gap = () => ctx.getSite()?.id || st.gap, gapName = (id) => T('lab.name.' + id), sackName = (n) => (n ? T('sack.lv.' + n) : T('verk.sackN'));
  const chOf = () => st.ch[gap()];
  function mk() {
    if (box) return; const s = document.createElement('style'); s.textContent = verkCss(); document.head.appendChild(s);
    box = document.createElement('div'); box.className = 'vkbox'; root.appendChild(box);
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel']) box.addEventListener(ev, (e) => e.stopPropagation());
    box.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === box) { toggle(false); return; } const b = e.target.closest?.('[data-vk]'); if (b) act(b.dataset.vk, b.dataset.v, b.dataset.id); });
    box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && edit) act('nameok', null, edit); });
  }
  const seg = (k, list, cur) => `<div class="vkr">${list.map(([v, t]) => `<button type="button" data-vk="${k}" data-v="${v}" class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(t)}</button>`).join('')}</div>`;
  function saveRow(e) {
    if (edit === e.id) return `<div class="vks"><input type="text" maxlength="${VERK.nameMax}" value="${esc(e.name)}" aria-label="${esc(T('verk.rename'))}"><button type="button" data-vk="nameok" data-id="${e.id}">OK</button></div>`;
    const G = saveGrid(siteOf(e.gap), e), sub = `${gapName(e.gap)} · ${T('myb.cost', { n: e.c })}`;
    return `<div class="vks">${G ? svg(thumbOf(G)) : ''}<div>${esc(e.name)}<small>${esc(sub)}</small></div>` + (sure === e.id
      ? `<button type="button" class="no" data-vk="delyes" data-id="${e.id}">${esc(T('verk.delYes'))}</button><button type="button" data-vk="delno">${esc(T('verk.no'))}</button>`
      : `<button type="button" data-vk="load" data-id="${e.id}">${esc(T('verk.load'))}</button><button type="button" data-vk="name" data-id="${e.id}" aria-label="${esc(T('verk.rename'))}">✎</button><button type="button" class="no" data-vk="del" data-id="${e.id}" aria-label="${esc(T('verk.del'))}">✕</button>`) + '</div>';
  }
  const num = (k, label, v) => `<div class="vkn"><span>${esc(label)}</span><button type="button" data-vk="${k}" data-v="-1" aria-label="${esc(label)} −">−</button><b>${v || esc(T('verk.free'))}</b><button type="button" data-vk="${k}" data-v="1" aria-label="${esc(label)} +">+</button></div>`;
  function render() {
    const c = chOf(), at = box.querySelector('.vkscroll')?.scrollTop || 0;
    box.innerHTML = `<div class="vkcard" role="dialog" aria-label="${esc(T('verk.btn'))}"><div class="vkscroll">`
      + `<section><h4>${esc(T('verk.gap'))}</h4>${seg('gap', VERK_IDS.map((id) => [id, gapName(id)]), gap())}</section>`
      + `<section><h4>${esc(T('verk.sack'))}</h4>${seg('sack', Array.from({ length: SACK.max + 1 }, (_, i) => [String(i), T('verk.sack' + i)]), String(st.lv))}</section>`
      + `<section><h4>${esc(T('verk.mine', { n: st.saves.length, max: VERK.max }))}</h4><div class="vkr" style="margin-bottom:8px"><button type="button" data-vk="save">${esc(T('verk.save'))}</button></div><div class="vkl">${st.saves.length ? st.saves.map(saveRow).join('') : `<p>${esc(T('verk.none'))}</p>`}</div></section>`
      + `<section><h4>${esc(T('verk.ch', { gap: gapName(gap()) }))}</h4><p>${esc(T('verk.chSay'))}</p>${num('rods', T('verk.rods'), c.rods)}${num('cost', T('verk.cost'), c.cost)}<div class="vkr" style="margin-bottom:8px">${VERK.mats.map((m) => `<button type="button" data-vk="mat" data-v="${m}" class="${c.mats.includes(m) ? 'on' : ''}" aria-pressed="${c.mats.includes(m)}">${esc(T('grid.mat.' + m))}</button>`).join('')}</div>`
      + `<div class="vkr"><button type="button" data-vk="chon" class="${chActive(c) ? 'on' : ''}" aria-pressed="${chActive(c)}">${esc(T(chActive(c) ? 'verk.chStop' : 'verk.chStart'))}</button></div></section>`
      + `</div><button type="button" class="vkx" data-vk="close">${esc(T('verk.close'))}</button></div>`;
    const card = box.querySelector('.vkscroll'); card.scrollTop = at; if (edit) { const i = box.querySelector('input'); i?.focus?.(); i?.select?.(); }
  }
  function toggle(v = !open) { mk(); if (v && ctx.isSim()) ctx.stopSim(); open = !!v; sure = edit = null; root.classList.toggle('vk-open', open); if (open) { render(); logEv('verksted', `panel åpnet (${st.saves.length} broer)`); } }
  function rules() { const c = (st.ch[gap()] = cleanCh(chOf())); applyCh(ctx.getSite(), c); keep(); ctx.changed(); }
  function step(k, d) { const c = chOf(), L = VERK[k], s = k === 'cost' ? 2 : 1; c[k] = !c[k] ? (d > 0 ? L.std : 0) : c[k] + d * s < L.min ? 0 : Math.min(L.max, c[k] + d * s); if (!chLimits(c)) c.on = false; rules(); }
  function save() {
    const B = ctx.getB(), k = ctx.costOf(B), r = addSave(st, B, { gap: gap(), word: T('verk.word'), cost: k.cost, parts: k.parts, date: new Date().toISOString().slice(0, 10) });
    if (!r.ok) { toast(T('verk.' + r.why, { max: VERK.max })); buzz?.(12); return false; } keep(); logEv('verksted', `bro lagret på ${gap()} (${r.entry.p} deler, kostnad ${r.entry.c}), ${st.saves.length} i alt`); toast(T('verk.saved', { name: r.entry.name })); buzz?.(10); return true;
  }
  function load(id) {
    const e = st.saves.find((q) => q.id === id), s = e && siteOf(e.gap); if (!s) return false; if (s !== ctx.getSite()) { ctx.goTo(s); setGap(s.id); }
    if (!useSave(ctx.getB(), e)) { toast(T('myb.nofit')); return false; } ctx.afterApply(); logEv('verksted', `bro hentet på ${e.gap} (${e.p} deler)`); toast(T('verk.loaded', { name: e.name })); toggle(false); return true;
  }
  const setGap = (id) => { st.gap = id; keep(); };
  function act(k, v, id) {
    if (k === 'close') { toggle(false); return; }
    if (k !== 'nameok') edit = null; if (k !== 'delyes') sure = null;
    if (k === 'gap') { const s = siteOf(v); if (s && s !== ctx.getSite()) { ctx.goTo(s); setGap(v); logEv('verksted', `gap ${v}`); } }
    else if (k === 'sack') { st.lv = Math.max(0, Math.min(SACK.max, +v || 0)); keep(); logEv('verksted', `sekk ${st.lv}`); }
    else if (k === 'save') save();
    else if (k === 'load') { load(id); return; }
    else if (k === 'name') edit = id;
    else if (k === 'nameok') { if (renameSave(st, id, box.querySelector('input')?.value)) keep(); edit = null; }
    else if (k === 'del') sure = id;
    else if (k === 'delyes') { if (removeSave(st, id)) { keep(); logEv('verksted', `bro slettet, ${st.saves.length} igjen`); } sure = null; }
    else if (k === 'rods' || k === 'cost') step(k, +v);
    else if (k === 'mat') { const c = chOf(), had = c.mats.includes(v), n = had ? c.mats.filter((m) => m !== v) : [...c.mats, v]; if (!n.some((m) => m === 'wood' || m === 'steel')) toast(T('verk.needRoad')); else { c.mats = n; if (!chLimits(c)) c.on = false; rules(); } }
    else if (k === 'chon') { const c = chOf(); if (!chLimits(c)) { toast(T('verk.noRule')); buzz?.(12); } else { c.on = !c.on; rules(); logEv('verksted', c.on ? `utfordring på ${gap()}: staver ${c.rods || 'fritt'}, kostnad ${c.cost || 'fritt'}, ${c.mats.join('+')}` : 'utfordring av'); } }
    render();
  }
  const sync = () => { for (const s of ctx.sites) applyCh(s, st.ch[s.id]); };   // etter innlasting, så en stavgrense aldri fjerner staver fra det du bygde sist
  return { sync, toggle, save, load, act, sackName, get lv() { return st.lv; }, get ch() { return chOf(); }, get state() { return st; }, get open() { return open; }, reset: () => { if (open) toggle(false); } };
}
