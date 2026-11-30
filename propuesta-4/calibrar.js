/* Calibrar — zona+flecha y medición de placa.
   Endpoints reales (comentados): POST /calibrar/guardar {zona,entrada,area_min}
   POST /calibrar/placa {px}. Demo local sin red. */
(() => {
  'use strict';

  // Tabs
  const tabZ = document.getElementById('tabZona');
  const tabP = document.getElementById('tabPlaca');
  const secZ = document.getElementById('secZona');
  const secP = document.getElementById('secPlaca');
  if (tabZ && tabP) {
    const show = placa => {
      secZ.hidden = placa; secP.hidden = !placa;
      tabZ.setAttribute('aria-selected', String(!placa));
      tabP.setAttribute('aria-selected', String(placa));
      if (placa) fitPlaca(); else fitZona();
    };
    tabZ.addEventListener('click', e => { e.preventDefault(); show(false); });
    tabP.addEventListener('click', e => { e.preventDefault(); show(true); });
    if (location.hash === '#placa') show(true);
  }

  const dark = () => matchMedia('(prefers-color-scheme: dark)').matches;

  // Zona y flecha
  const svg = document.getElementById('foto');
  const cv = document.getElementById('capa');
  const res = document.getElementById('resultado');
  let zona = [[0.12,0.92],[0.32,0.64],[0.68,0.64],[0.88,0.92]];
  let flecha = [[0.5,0.88],[0.5,0.64]];
  let nueva = [], modo = 'zona';

  function fitZona() {
    if (!svg || !cv) return;
    const r = svg.getBoundingClientRect();
    const dpr = devicePixelRatio || 1;
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    drawZona();
  }
  function px(p) { return [p[0] * cv.width, p[1] * cv.height]; }
  function drawZona() {
    if (!cv) return;
    const cx = cv.getContext('2d');
    cx.clearRect(0, 0, cv.width, cv.height);
    const zc = dark() ? '#0A84FF' : '#007AFF';
    const fc = dark() ? '#30D158' : '#34C759';
    const nc = dark() ? '#FF453A' : '#FF3B30';
    const poly = (pts, color, fill) => {
      if (!pts.length) return;
      cx.beginPath();
      pts.forEach((p, i) => { const q = px(p); i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1]); });
      if (fill) { cx.closePath(); cx.fillStyle = color + '44'; cx.fill(); }
      cx.strokeStyle = color; cx.lineWidth = 3 * (devicePixelRatio||1); cx.stroke();
      pts.forEach(p => { const q = px(p); cx.beginPath(); cx.arc(q[0], q[1], 6*(devicePixelRatio||1), 0, 7); cx.fillStyle = color; cx.fill(); });
    };
    poly(zona, zc, true);
    if (flecha.length === 2) {
      const a = px(flecha[0]), b = px(flecha[1]);
      const ang = Math.atan2(b[1]-a[1], b[0]-a[0]);
      cx.strokeStyle = fc; cx.fillStyle = fc; cx.lineWidth = 5*(devicePixelRatio||1);
      cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.stroke();
      const h = 20*(devicePixelRatio||1);
      cx.beginPath(); cx.moveTo(b[0], b[1]);
      cx.lineTo(b[0]-h*Math.cos(ang-0.45), b[1]-h*Math.sin(ang-0.45));
      cx.lineTo(b[0]-h*Math.cos(ang+0.45), b[1]-h*Math.sin(ang+0.45));
      cx.closePath(); cx.fill();
    }
    poly(nueva, nc, false);
  }
  function setMode(m) {
    if (modo === 'zona' && nueva.length >= 3) zona = nueva.slice();
    modo = m; nueva = [];
    document.getElementById('bZona').setAttribute('aria-pressed', String(m === 'zona'));
    document.getElementById('bFlecha').setAttribute('aria-pressed', String(m === 'flecha'));
    document.getElementById('ayuda').textContent = m === 'zona'
      ? 'Hacé clic siguiendo el borde de la vía, punto por punto (3 o más).'
      : 'Hacé un clic donde aparece un camión que entra y otro donde sale.';
    drawZona();
  }
  const area = document.getElementById('area');
  if (area) {
    const show = () => { document.getElementById('areaTxt').textContent = Number(area.value).toFixed(1).replace('.',',') + ' %'; };
    area.addEventListener('input', show); show();
  }
  if (cv) {
    cv.addEventListener('click', e => {
      const r = cv.getBoundingClientRect();
      nueva.push([+(((e.clientX-r.left)/r.width).toFixed(3)), +(((e.clientY-r.top)/r.height).toFixed(3))]);
      if (modo === 'flecha' && nueva.length === 2) { flecha = nueva.slice(); nueva = []; }
      drawZona();
    });
    document.getElementById('bZona').addEventListener('click', () => setMode('zona'));
    document.getElementById('bFlecha').addEventListener('click', () => setMode('flecha'));
    document.getElementById('bDeshacer').addEventListener('click', () => { nueva.pop(); drawZona(); });
    document.getElementById('bGuardar').addEventListener('click', () => {
      if (modo === 'zona' && nueva.length >= 3) zona = nueva.slice();
      nueva = []; drawZona();
      const fail = m => { res.textContent = m; res.style.color = 'var(--bad)'; };
      if (zona.length < 3 || flecha.length !== 2) return fail('Faltan datos: zona (3+ puntos) y flecha (2 puntos).');
      if (![...zona,...flecha].every(p => p.every(v => v >= 0 && v <= 1))) return fail('Hay puntos fuera de la imagen.');
      if (Math.hypot(flecha[1][0]-flecha[0][0], flecha[1][1]-flecha[0][1]) < 0.05) return fail('La flecha es demasiado corta.');
      const a = parseFloat(area.value); if (!(a >= 0.2 && a <= 30)) return fail('El tamaño mínimo debe estar entre 0,2 % y 30 %.');
      res.style.color = 'var(--ok)'; res.textContent = 'Guardado (demo local). El conteo se reiniciaría con lo nuevo.';
    });
    addEventListener('resize', fitZona); if (svg.complete !== false) fitZona(); setTimeout(fitZona, 60);
  }

  // Placa
  const svgP = document.getElementById('fotoP');
  const cvP = document.getElementById('capaP');
  const resP = document.getElementById('resultadoP');
  let pts = [];
  function fitPlaca() {
    if (!svgP || !cvP || secP.hidden) return;
    const r = svgP.getBoundingClientRect(); const dpr = devicePixelRatio || 1;
    cvP.width = Math.max(1, Math.round(r.width * dpr));
    cvP.height = Math.max(1, Math.round(r.height * dpr)); pts = [];
  }
  if (cvP) {
    cvP.addEventListener('click', e => {
      const r = cvP.getBoundingClientRect(); const dpr = devicePixelRatio || 1;
      const cx = cvP.getContext('2d');
      if (pts.length === 2) { pts = []; cx.clearRect(0,0,cvP.width,cvP.height); resP.textContent = ''; }
      pts.push([(e.clientX-r.left)/r.width, (e.clientY-r.top)/r.height]);
      const q = [pts[pts.length-1][0]*cvP.width, pts[pts.length-1][1]*cvP.height];
      cx.fillStyle = dark() ? '#FF453A' : '#FF3B30';
      cx.beginPath(); cx.arc(q[0], q[1], 6*dpr, 0, 7); cx.fill();
      if (pts.length === 2) {
        const a = [pts[0][0]*cvP.width, pts[0][1]*cvP.height];
        const b = [pts[1][0]*cvP.width, pts[1][1]*cvP.height];
        cx.strokeStyle = cx.fillStyle; cx.lineWidth = 3*dpr;
        cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.stroke();
        const d = Math.round(Math.hypot(b[0]-a[0], b[1]-a[1]) / cvP.width * 2592);
        const ok = d >= 130;
        resP.style.color = ok ? 'var(--ok)' : 'var(--bad)';
        resP.textContent = d + ' px ' + (ok ? '· alcanza.' : '· poco: acercá el zoom de CAM-02 (130 px mínimo).');
      }
    });
    addEventListener('resize', fitPlaca);
  }
})();
