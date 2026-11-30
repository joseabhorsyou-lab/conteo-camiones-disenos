(() => {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // Nav activo
  const page = document.body.dataset.page;
  if (page) {
    const link = document.querySelector('.nav-it[data-p="' + page + '"]');
    if (link) link.setAttribute('aria-current', 'page');
  }

  // Split view (Hoy)
  const list = $('.list-pane');
  const detail = $('.detail-pane');
  if (list && detail) {
    const rows = $$('.list-row', list);
    const showDetail = id => {
      const tpl = document.getElementById(id);
      if (!tpl) return;
      detail.innerHTML = '';
      detail.appendChild(tpl.content.cloneNode(true));
      detail.classList.remove('hidden-mobile');
      rows.forEach(r => r.setAttribute('aria-selected', String(r.dataset.detail === id)));
      // re-wire segmentado en el clon
      const seg = $('.seg', detail);
      if (seg) wireSeg(seg);
      const close = $('[data-close-detail]', detail);
      if (close) close.addEventListener('click', () => {
        detail.innerHTML = '<div class="empty"><svg aria-hidden="true" width="32" height="32"><use href="icons.svg#hoy"></use></svg>Seleccioná un paso de la lista para ver su detalle.</div>';
        detail.classList.add('hidden-mobile');
        rows.forEach(r => r.setAttribute('aria-selected', 'false'));
      });
    };
    rows.forEach(row => row.addEventListener('click', () => showDetail(row.dataset.detail)));
    if (rows[0]) showDetail(rows[0].dataset.detail);
  }

  // Segmentados
  function wireSeg(seg) {
    $$('button', seg).forEach(b => b.addEventListener('click', () => {
      $$('button', seg).forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
    }));
  }
  $$('.seg').forEach(wireSeg);

  // Dialogs
  $$('[data-open]').forEach(btn => {
    btn.addEventListener('click', () => {
      const d = document.getElementById(btn.dataset.open);
      if (d && d.showModal) d.showModal();
    });
  });
  $$('dialog [data-close]').forEach(btn => {
    btn.addEventListener('click', () => btn.closest('dialog').close());
  });

  // Config: modo NVR / switch
  const cfg = $('#cfgForm');
  if (cfg) {
    const sync = () => {
      const nvr = cfg.querySelector('input[name="modo"]:checked').value === 'nvr';
      $('#fNvr').hidden = !nvr;
      $('#fSwitch').hidden = nvr;
    };
    $$('input[name="modo"]', cfg).forEach(r => r.addEventListener('change', sync));
    sync();
    cfg.addEventListener('submit', e => {
      e.preventDefault();
      const err = $('#cfgErr'), ok = $('#cfgOk');
      err.hidden = true; ok.hidden = true;
      const nvr = cfg.querySelector('input[name="modo"]:checked').value === 'nvr';
      if (nvr && cfg.canal_alta.value === cfg.canal_baja.value) {
        err.textContent = 'CAM-01 y CAM-02 tienen que estar en canales distintos.'; err.hidden = false; return;
      }
      if (!nvr) {
        const ip = v => /^\d{1,3}(\.\d{1,3}){3}$/.test(v.trim());
        if (!ip(cfg.ip_alta.value) || !ip(cfg.ip_baja.value)) {
          err.textContent = 'Revisá las direcciones IP.'; err.hidden = false; return;
        }
      }
      ok.hidden = false;
      const toast = $('#cfgToast');
      if (toast) { toast.hidden = false; setTimeout(() => toast.hidden = true, 3000); }
    });
  }

  // Diagnóstico
  const dform = $('#diagForm');
  if (dform) {
    const run = () => {
      const btn = $('#diagBtn'), bar = $('#diagBar'), txt = $('#diagTxt'), res = $('#diagRes'), empty = $('#diagEmpty');
      btn.disabled = true; btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Revisando…'; bar.hidden = false; res.hidden = true; if (empty) empty.hidden = true;
      const steps = ['Red…', 'Usuario y clave…', 'Video…', 'Foto…', 'Hora…', 'IA…'];
      let i = 0;
      const step = () => {
        if (i < steps.length) {
          txt.textContent = 'Revisando: ' + steps[i];
          bar.value = ((i + 1) / steps.length) * 100;
          i++; setTimeout(step, 400);
        } else {
          txt.textContent = 'Listo.'; res.hidden = false; btn.disabled = false; btn.textContent = 'Revisar de nuevo';
        }
      };
      step();
    };
    dform.addEventListener('submit', e => { e.preventDefault(); run(); });
    if (new URLSearchParams(location.search).get('correr') === '1') run();
  }

  // Vivo clock
  const clock = $('#vivoClock');
  if (clock) {
    const tick = () => { clock.textContent = new Date().toLocaleTimeString('es-AR', { hour12: false }); };
    tick(); setInterval(tick, 5000);
  }

  // Guía guardado
  if (new URLSearchParams(location.search).get('guardado') === '1') {
    const b = $('#savedBanner');
    if (b) b.hidden = false;
  }

  // Entrar
  const ent = $('#pinForm');
  if (ent) {
    const back = new URLSearchParams(location.search).get('volver') || '/guia';
    $('#volver').value = (back.startsWith('/') && !back.startsWith('//')) ? back : '/guia';
    ent.addEventListener('submit', e => {
      if ($('#pin').value.trim().length < 4) {
        e.preventDefault();
        const er = $('#pinErr'); er.textContent = 'El PIN tiene al menos 4 dígitos.'; er.hidden = false;
      }
    });
  }
})();
