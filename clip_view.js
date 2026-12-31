// R447: KLIPP: tar opp 3D-bildet av turen over broen (uten knapper) med lydeffektene, og viser videoen med DEL KLIPPET. Klippet blir på telefonen til spilleren selv deler det.
import { CLIP, clipSupport, clipSize, clipName, clipExt } from './clip_logic.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `
#bld .cliprec{display:none;position:absolute;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 56px);transform:translateX(-50%);z-index:30;padding:6px 14px;border-radius:999px;background:#0b1020e6;border:2px solid #ff6a5a;color:#fff;font:800 14px system-ui;pointer-events:none;white-space:nowrap}
#bld.clipping .cliprec{display:block}
#bld .clipbox{display:none;position:absolute;inset:0;z-index:42;align-items:center;justify-content:center;background:#000b;padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));box-sizing:border-box}
#bld .clipbox.on{display:flex}
#bld .clipcard{box-sizing:border-box;max-width:440px;width:100%;max-height:100%;display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:18px;background:#17203a;border:2px solid #6ab8ff;color:#fff}
#bld .clipcard video{flex:1 1 auto;min-height:0;width:100%;max-height:62vh;object-fit:contain;border-radius:12px;background:#000;pointer-events:auto}
#bld .clipcard p{margin:0;font:600 14px/1.35 system-ui;color:#cfe0ff;text-align:center}
#bld .clipcard div{display:flex;flex-direction:column;gap:8px}
#bld .clipcard button{min-height:50px;margin:0;border-radius:14px;border:2px solid #ffffff55;background:#22304f;color:#fff;font:800 16px system-ui;pointer-events:auto;touch-action:manipulation}
#bld .clipcard button.go{border-color:#3df0b0;background:#1f7a52}
@media (orientation:landscape) and (max-height:520px){#bld .clipcard{max-width:720px;flex-direction:row;align-items:center}#bld .clipcard video{width:0;flex:1 1 0;height:calc(100vh - 60px);max-height:none}#bld .clipcard div{flex:0 0 210px;width:210px}}
`;
// ctx: root, T, toast, logEv, buzz, src() (3D-lerretet), over() (byggeskjermens lerret når det skal være med, ellers null), audio() (lydmotoren)
export function createClip(ctx, w = window) {
  const { root, T, toast, logEv, buzz } = ctx, type = clipSupport(w); let el = null, box = null, rec = null, cv = null, g = null, tap = null, chunks = [], frames = 0, t0 = 0, url = null, file = null, n = 0, blobType = '', poster = '', mid = false;
  function mk() {
    if (el) return; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    el = document.createElement('div'); el.className = 'cliprec'; root.appendChild(el); box = document.createElement('div'); box.className = 'clipbox'; root.appendChild(box);
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel']) box.addEventListener(ev, (e) => e.stopPropagation());
    box.addEventListener('click', (e) => { e.stopPropagation(); const k = e.target.closest?.('[data-clip]')?.dataset.clip; if (k === 'share') share(); else if (k === 'close' || e.target === box) close(); });
  }
  function untap() { if (!tap) return; try { tap.from.disconnect(tap.to); } catch { /* alt koblet fra */ } tap = null; }
  function free() { untap(); for (const t of rec?.stream?.getTracks?.() || []) t.stop(); rec = null; cv?.remove(); cv = null; g = null; root.classList.remove('clipping'); }
  // starter opptaket. Usann = nettleseren sa nei (da sier vi fra, og ingenting annet skjer)
  function start() {
    if (!type || rec) return false; mk(); const s = ctx.src(); if (!s?.width) return false; const z = clipSize(s.width, s.height);
    cv = document.createElement('canvas'); cv.width = z.w; cv.height = z.h; cv.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none'; document.body.appendChild(cv); g = cv.getContext('2d', { alpha: false }); draw();
    let snd = false; const run = (withSound) => {
      const st = cv.captureStream(CLIP.fps); if (withSound) { const a = ctx.audio?.(); if (!a?.tap || a.ctx.state !== 'running') return false; const to = a.ctx.createMediaStreamDestination(); a.tap.connect(to); tap = { from: a.tap, to }; for (const t of to.stream.getAudioTracks()) st.addTrack(t); }
      chunks = []; rec = new w.MediaRecorder(st, { mimeType: type, videoBitsPerSecond: CLIP.bps }); rec.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); }; rec.start(CLIP.slice); snd = withSound; return true;
    };
    try { if (!run(true)) run(false); } catch { untap(); rec = null; try { run(false); } catch (e) { logEv('klipp', `opptak nektet: ${e?.name || 'feil'}`); free(); toast(T('clip.fail')); return false; } }
    frames = 0; mid = false; poster = ''; t0 = performance.now(); el.textContent = '● ' + T('clip.rec'); root.classList.add('clipping'); logEv('klipp', `opptak startet ${z.w}×${z.h}, ${type}, ${snd ? 'med lyd' : 'uten lyd'}`); return true;
  }
  function draw() {
    if (!g) return; const s = ctx.src(), o = ctx.over?.(); g.drawImage(s, 0, 0, cv.width, cv.height); if (o?.width) g.drawImage(o, 0, 0, cv.width, cv.height);
    const f = Math.max(14, Math.round(Math.min(cv.width, cv.height) * 0.036)); g.font = `800 ${f}px system-ui`; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.lineWidth = f / 5; g.lineJoin = 'round'; g.strokeStyle = '#0008'; g.fillStyle = '#ffffffe6'; g.strokeText('tinylittleme', cv.width - f, cv.height - f); g.fillText('tinylittleme', cv.width - f, cv.height - f);
  }
  // hvert bilde, rett etter at 3D-bildet er tegnet
  function frame() { if (!rec) return; draw(); frames++; if (frames === 1 || (!mid && performance.now() - t0 > 4000)) { mid = frames > 1; try { poster = cv.toDataURL('image/jpeg', 0.8); } catch { poster = ''; } } }
  const tooLong = () => !!rec && performance.now() - t0 > CLIP.maxS * 1000;
  function stop(show) {
    if (!rec) return; const r = rec, s = (performance.now() - t0) / 1000; blobType = r.mimeType || type;
    const end = () => { free(); if (!show) { chunks = []; return; } const b = new Blob(chunks, { type: blobType.split(';')[0] }); chunks = []; if (b.size < 2000) { logEv('klipp', 'tomt opptak'); toast(T('clip.fail')); return; } logEv('klipp', `klipp klart: ${s.toFixed(1)} s, ${(b.size / 1e6).toFixed(1)} MB, ${Math.round(frames / Math.max(0.1, s))} bilder per sekund`); open(b); };
    r.onstop = end; r.onerror = end; try { r.stop(); } catch { end(); } root.classList.remove('clipping');
  }
  const canShare = () => { try { return !!(file && navigator.canShare?.({ files: [file] })); } catch { return false; } };
  function open(b) {
    file = new File([b], clipName(blobType, ++n), { type: b.type }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b);
    box.innerHTML = `<div class="clipcard" role="dialog" aria-label="${esc(T('clip.title'))}"><video playsinline controls loop${poster ? ` poster="${poster}"` : ''}></video><div><p>${esc(T(canShare() ? 'clip.say' : 'clip.sayFile'))}</p><button type="button" class="go" data-clip="share">${esc(T(canShare() ? 'clip.share' : 'clip.save'))}</button><button type="button" data-clip="close">${esc(T('clip.close'))}</button></div></div>`;
    const v = box.querySelector('video'); v.src = url; v.muted = true; v.play?.()?.catch?.(() => {}); box.classList.add('on'); buzz?.(12);
  }
  async function share() {
    if (!file) return; if (canShare()) { try { await navigator.share({ files: [file] }); logEv('klipp', 'delt'); return; } catch (e) { if (e?.name === 'AbortError') { logEv('klipp', 'deling avbrutt'); return; } logEv('klipp', `deling feilet: ${e?.name}`); } }
    const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); logEv('klipp', `lagret som ${clipExt(blobType)}`);
  }
  function close() { if (!box?.classList.contains('on')) return; box.classList.remove('on'); box.innerHTML = ''; if (url) URL.revokeObjectURL(url); url = null; file = null; }
  return { type, start, frame, stop, tooLong, close, share, get on() { return !!rec; }, get open() { return !!box?.classList.contains('on'); }, get file() { return file; } };
}
