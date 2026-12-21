/* ============================================================
   FALLOS: si algo se rompe, el motivo se ve en pantalla
   en vez de dejar la portada con botones que no responden
   ============================================================ */
var fallo = (() => {
  let mostrado = false;
  const casa = location.href.split('#')[0];
  // avisos inofensivos del navegador que no son un fallo del juego
  const ignorar = t => /ResizeObserver|Script error|NotAllowedError|AbortError|play\(\) request|user gesture/i.test(t);
  function mostrar(msg) {
    msg = String(msg || 'error desconocido');
    try { console.error('[Baba Botín]', msg); } catch (e) { /* sin consola */ }
    if (mostrado) return; mostrado = true;
    const poner = () => {
      try {
        const css = (el, s) => { el.style.cssText = s; return el; };
        const caja = css(document.createElement('div'), 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99;pointer-events:none;width:max-content;max-width:min(92vw,520px);box-sizing:border-box;padding:12px 16px 14px;border:3px solid #ffd45c;border-radius:14px;background:#2a1b5e;color:#fff;font:700 14px/1.35 Nunito,system-ui,sans-serif;box-shadow:0 5px 0 #120a33,0 12px 30px rgba(0,0,0,.5)');
        caja.setAttribute('role', 'alert');
        const t = css(document.createElement('div'), 'font-size:16px;color:#ffd45c;margin-bottom:4px');
        t.textContent = 'Algo ha fallado en el juego';
        const m = css(document.createElement('div'), 'opacity:.85;font:12px/1.35 ui-monospace,Menlo,monospace;word-break:break-word;margin-bottom:10px');
        m.textContent = msg.slice(0, 240);
        const fila = css(document.createElement('div'), 'display:flex;gap:8px;flex-wrap:wrap');
        const boton = (txt, fn, fondo) => { const b = css(document.createElement('button'), 'pointer-events:auto;cursor:pointer;border:2px solid #120a33;border-radius:10px;padding:6px 14px;font:800 13px Nunito,system-ui,sans-serif;color:' + (fondo ? '#43230a' : '#fff') + ';background:' + (fondo || '#4a3aa8')); b.type = 'button'; b.textContent = txt; b.onclick = fn; return b; };
        fila.append(boton('Reintentar', () => location.reload(), '#ffc94d'), boton('Cerrar', () => caja.remove()));
        caja.append(t, m, fila); document.body.appendChild(caja);
      } catch (e) { /* nada más que hacer */ }
    };
    if (document.body) poner(); else addEventListener('DOMContentLoaded', poner);
  }
  addEventListener('error', e => {
    const t = e.message || '';
    if (!t || ignorar(t) || (e.filename && e.filename.split('#')[0] !== casa)) return;
    mostrar(t + (e.lineno ? ' (línea ' + e.lineno + ')' : ''));
  });
  addEventListener('unhandledrejection', e => {
    const r = e.reason, t = (r && (r.message || r.name)) || String(r || '');
    if (!t || ignorar(t + ' ' + (r && r.name))) return;
    mostrar(t);
  });
  return e => mostrar(e && (e.stack ? String(e.stack).split('\n').slice(0, 2).join(' ') : e.message) || e);
})();
