(() => {
  'use strict';
  const doc = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const store = {
    get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* приватный режим */ } }
  };

  /* ---------- 18+ ---------- */
  const gate = $('#agegate');
  if (gate) {
    const ask = $('.agegate__ask', gate);
    const deny = $('.agegate__deny', gate);
    if (!doc.classList.contains('age-ok')) {
      const first = $('[data-age="yes"]', gate);
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
    }
    gate.addEventListener('click', (e) => {
      const b = e.target.closest('[data-age]');
      if (!b) return;
      const v = b.dataset.age;
      if (v === 'yes') {
        store.set('miami-age', 'ok');
        doc.classList.add('age-ok');
        startEffects();
      } else if (v === 'no') {
        ask.hidden = true; deny.hidden = false;
        $('button', deny).focus();
      } else {
        ask.hidden = false; deny.hidden = true;
        $('[data-age="yes"]', gate).focus();
      }
    });
  }

  /* ---------- шапка, бургер, нижняя панель ---------- */
  const hdr = $('#hdr');
  const dock = $('#dock');
  const booking = $('#booking');
  let lastY = window.scrollY;
  let ticking = false;
  const parallax = reduce ? [] : $$('[data-parallax]');
  const onFrame = () => {
    ticking = false;
    const y = window.scrollY;
    if (hdr) hdr.classList.toggle('is-solid', y > 40);
    if (dock) {
      let hide = false;
      if (booking) {
        const r = booking.getBoundingClientRect();
        hide = r.top < window.innerHeight * 0.6 && r.bottom > 0;
      }
      dock.classList.toggle('is-hidden', hide);
    }
    parallax.forEach((el) => {
      if (y < window.innerHeight * 1.3) el.style.transform = `translate3d(0, ${(y * parseFloat(el.dataset.parallax)).toFixed(1)}px, 0)`;
    });
    lastY = y;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onFrame); }
  }, { passive: true });
  onFrame();

  const burger = $('#burger');
  const menu = $('#menu');
  const setMenu = (open) => {
    if (!burger || !menu) return;
    menu.classList.toggle('is-open', open);
    doc.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    if (hdr) hdr.classList.toggle('is-solid', open || window.scrollY > 40);
  };
  if (burger) burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  if (menu) $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));

  /* ---------- открыто сейчас ---------- */
  const CLOSE = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 3, 6: 3 }; // закрытие (часы следующего дня)
  const mskNow = () => {
    const s = new Date().toLocaleString('en-US', { timeZone: 'Europe/Moscow', hour12: false, weekday: 'short', hour: '2-digit', minute: '2-digit' });
    const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const m = s.match(/(\w{3}),?\s+(\d{1,2}):(\d{2})/);
    if (!m) { const d = new Date(); return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
    return { day: days[m[1]], min: (parseInt(m[2], 10) % 24) * 60 + parseInt(m[3], 10) };
  };
  const pad = (n) => String(n).padStart(2, '0');
  const now = mskNow();
  $$('[data-open]').forEach((el) => {
    const prev = (now.day + 6) % 7;
    let text; let open = true;
    if (now.min < CLOSE[prev] * 60) text = `Открыто до ${pad(CLOSE[prev])}:00`;
    else if (now.min >= 12 * 60) text = `Открыто до ${pad(CLOSE[now.day])}:00`;
    else { text = 'Откроемся сегодня в 12:00'; open = false; }
    el.textContent = text;
    el.classList.toggle('is-closed', !open);
  });
  const hoursList = $('[data-hours]');
  if (hoursList) {
    const today = now.min < CLOSE[(now.day + 6) % 7] * 60 ? (now.day + 6) % 7 : now.day;
    const li = $(`[data-d="${today}"]`, hoursList);
    if (li) li.classList.add('is-today');
  }

  /* ---------- появление ---------- */
  const rv = $$('.rv');
  if (reduce || !('IntersectionObserver' in window)) {
    rv.forEach((el) => el.classList.add('in'));
  } else {
    rv.forEach((el) => {
      const sibs = Array.from(el.parentElement.children).filter((c) => c.classList.contains('rv'));
      const i = sibs.indexOf(el);
      if (i > 0) el.style.setProperty('--d', `${Math.min(i, 4) * 0.08}s`);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    rv.forEach((el) => io.observe(el));
  }
  // одноразовый блик на карточках при появлении
  const sheenEls = $$('.sheen');
  if (!reduce && 'IntersectionObserver' in window) {
    const sio = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); sio.unobserve(en.target); } });
    }, { threshold: 0.5 });
    sheenEls.forEach((el) => sio.observe(el));
  }

  // пауза бесконечных CSS-анимаций вне экрана
  const loopEls = $$('.hero__word, .btn--gold');
  if ('IntersectionObserver' in window) {
    const pio = new IntersectionObserver((entries) => {
      entries.forEach((en) => en.target.classList.toggle('is-paused', !en.isIntersecting));
    });
    loopEls.forEach((el) => pio.observe(el));
  }

  /* ---------- дым (canvas) ---------- */
  const smokeInstances = [];
  function Smoke(canvas) {
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;
    const soft = canvas.dataset.smoke === 'soft';
    const mobile = window.matchMedia('(max-width: 760px)').matches;
    const COUNT = soft ? (mobile ? 8 : 14) : (mobile ? 12 : 22);
    const SCALE = 0.5; // низкое разрешение — дым мягкий сам по себе
    const tints = ['246,236,220', '246,236,220', '246,236,220', '255,79,163', '62,230,214', '216,185,124'];
    const sprites = tints.map((c) => {
      const s = document.createElement('canvas');
      s.width = s.height = 128;
      const g = s.getContext('2d');
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, `rgba(${c},.5)`);
      gr.addColorStop(0.45, `rgba(${c},.18)`);
      gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      return s;
    });
    let w = 1; let h = 1; let parts = []; let raf = 0; let visible = false; let last = 0;
    const size = () => {
      const cw = canvas.clientWidth; const ch = canvas.clientHeight;
      w = Math.max(1, Math.round(cw * SCALE)); h = Math.max(1, Math.round(ch * SCALE));
      canvas.width = w; canvas.height = h;
    };
    const spawn = (p, init) => {
      const base = Math.max(w, h);
      p.r = base * (0.12 + Math.random() * 0.2);
      p.x = Math.random() * w;
      p.y = init ? Math.random() * h : h + p.r * 0.6;
      p.vy = -(0.012 + Math.random() * 0.025) * h / 60;
      p.vx = (Math.random() - 0.5) * 0.01 * w / 60;
      p.life = init ? Math.random() : 0;
      p.dur = 14 + Math.random() * 12; // секунд
      p.o = soft ? 0.22 + Math.random() * 0.2 : 0.22 + Math.random() * 0.26;
      p.s = Math.random() < 0.7 ? 0 : 1 + Math.floor(Math.random() * (sprites.length - 1));
      p.ph = Math.random() * 6.28;
      p.g = 1 + Math.random() * 0.6;
      return p;
    };
    const draw = (dt) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.life += dt / p.dur;
        if (p.life >= 1) { spawn(p, false); continue; }
        p.ph += dt * 0.35;
        p.x += (p.vx + Math.sin(p.ph) * 0.004 * w / 60) * dt * 60;
        p.y += p.vy * dt * 60;
        const r = p.r * (1 + p.life * p.g * 0.6);
        const a = Math.sin(Math.PI * p.life) * p.o;
        if (a <= 0.003) continue;
        ctx.globalAlpha = a;
        ctx.drawImage(sprites[p.s], p.x - r, p.y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
    };
    const loop = (t) => {
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
      last = t;
      draw(dt);
      raf = requestAnimationFrame(loop);
    };
    const api = {
      start() {
        if (raf || reduce || document.hidden || !visible || !doc.classList.contains('age-ok')) return;
        last = 0; raf = requestAnimationFrame(loop);
      },
      stop() { if (raf) cancelAnimationFrame(raf); raf = 0; },
      setVisible(v) { visible = v; if (v) api.start(); else api.stop(); },
      resize() { size(); parts.forEach((p) => spawn(p, true)); draw(0); }
    };
    size();
    parts = Array.from({ length: COUNT }, () => spawn({}, true));
    for (let i = 0; i < 3; i++) draw(0.016); // статичный кадр (в т.ч. для reduced-motion)
    return api;
  }
  $$('canvas[data-smoke]').forEach((c) => {
    const inst = Smoke(c);
    if (!inst) return;
    smokeInstances.push(inst);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => inst.setVisible(en[0].isIntersecting), { rootMargin: '80px' }).observe(c);
    } else inst.setVisible(true);
  });
  function startEffects() { smokeInstances.forEach((s) => s.start()); }
  document.addEventListener('visibilitychange', () => {
    smokeInstances.forEach((s) => (document.hidden ? s.stop() : s.start()));
  });
  let rz = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => smokeInstances.forEach((s) => s.resize()), 200);
  }, { passive: true });

  /* ---------- карусель ---------- */
  const car = $('[data-carousel]');
  if (car) {
    const track = $('.carousel__track', car);
    const slides = $$('.slide', track);
    const cur = $('[data-cur]', car);
    const bar = $('[data-bar]', car);
    const prev = $('[data-prev]', car);
    const next = $('[data-next]', car);
    const step = () => (slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth);
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const i = Math.round(track.scrollLeft / step());
      const idx = Math.min(slides.length - 1, Math.max(0, i));
      cur.textContent = pad(idx + 1);
      const ratio = max > 0 ? track.scrollLeft / max : 1;
      bar.style.transform = `scaleX(${(0.12 + ratio * 0.88).toFixed(3)})`;
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft > max - 4;
    };
    let t2 = false;
    track.addEventListener('scroll', () => { if (!t2) { t2 = true; requestAnimationFrame(() => { t2 = false; update(); }); } }, { passive: true });
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
    });
    // перетаскивание мышью на десктопе
    if (finePointer) {
      let down = false; let sx = 0; let sl = 0; let moved = false;
      track.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse') return;
        down = true; moved = false; sx = e.clientX; sl = track.scrollLeft;
        track.style.scrollSnapType = 'none';
      });
      window.addEventListener('pointermove', (e) => {
        if (!down) return;
        const dx = e.clientX - sx;
        if (Math.abs(dx) > 5) moved = true;
        track.scrollLeft = sl - dx;
      }, { passive: true });
      window.addEventListener('pointerup', () => {
        if (!down) return;
        down = false;
        track.style.scrollSnapType = '';
        const i = Math.round(track.scrollLeft / step());
        track.scrollTo({ left: i * step(), behavior: 'smooth' });
      });
      track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    }
    update();

    /* ---------- лайтбокс ---------- */
    const lb = $('#lb');
    const items = $$('[data-lb]', track);
    const img = $('.lb__img', lb);
    const cap = $('.lb__cap', lb);
    let li = 0; let opener = null;
    const show = (i, anim) => {
      li = (i + items.length) % items.length;
      const it = items[li];
      const set = () => {
        img.src = it.dataset.src;
        img.alt = it.querySelector('img').alt;
        cap.innerHTML = `<b>${pad(li + 1)} / ${pad(items.length)}</b>${it.dataset.cap}`;
      };
      if (anim && !reduce) {
        img.classList.add('is-swap');
        setTimeout(() => { set(); img.classList.remove('is-swap'); }, 180);
      } else set();
    };
    const open = (i, from) => {
      opener = from; show(i, false);
      lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false');
      doc.classList.add('menu-open');
      $('[data-lb-close]', lb).focus();
    };
    const close = () => {
      lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true');
      doc.classList.remove('menu-open');
      if (opener) opener.focus({ preventScroll: true });
    };
    items.forEach((b, i) => b.addEventListener('click', () => open(i, b)));
    $('[data-lb-close]', lb).addEventListener('click', close);
    $('[data-lb-prev]', lb).addEventListener('click', () => show(li - 1, true));
    $('[data-lb-next]', lb).addEventListener('click', () => show(li + 1, true));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(li + 1, true);
      if (e.key === 'ArrowLeft') show(li - 1, true);
      if (e.key === 'Tab') { // фокус внутри
        const f = $$('button', lb); const a = f[0]; const z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
    let tx = null; let ty = 0;
    lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (tx === null) return;
      const dx = e.changedTouches[0].clientX - tx; const dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(li + (dx < 0 ? 1 : -1), true);
      tx = null;
    }, { passive: true });
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && menu.classList.contains('is-open')) setMenu(false); });

  /* ---------- вкладки-фильтр (кальяны) ---------- */
  $$('[data-filter]').forEach((tabs) => {
    const grid = $(tabs.dataset.filter);
    const cards = $$('[data-cat]', grid);
    const btns = $$('[data-f]', tabs);
    btns.forEach((b) => b.addEventListener('click', () => {
      btns.forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      const f = b.dataset.f;
      cards.forEach((c) => {
        const ok = f === 'all' || c.dataset.cat.split(' ').includes(f);
        c.classList.toggle('is-out', !ok);
        c.classList.remove('is-enter');
        if (ok) { c.classList.add('in'); void c.offsetWidth; if (!reduce) c.classList.add('is-enter'); }
      });
    }));
  });

  /* ---------- вкладки-панели (бар) ---------- */
  $$('[data-tabs]').forEach((tabs) => {
    const btns = $$('[role="tab"]', tabs);
    const activate = (b, focus) => {
      btns.forEach((x) => {
        const on = x === b;
        x.setAttribute('aria-selected', String(on));
        x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) {
          p.classList.toggle('is-active', on);
          if (on) $$('.rv', p).forEach((el) => el.classList.add('in'));
        }
      });
      if (focus) b.focus();
    };
    btns.forEach((b, i) => {
      b.tabIndex = b.getAttribute('aria-selected') === 'true' ? 0 : -1;
      b.addEventListener('click', () => activate(b));
      b.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') activate(btns[(i + 1) % btns.length], true);
        if (e.key === 'ArrowLeft') activate(btns[(i - 1 + btns.length) % btns.length], true);
      });
    });
  });

  /* ---------- бронь ---------- */
  const form = $('#book-form');
  if (form) {
    const date = $('#f-date', form);
    const time = $('#f-time', form);
    const guests = $('#f-guests', form);
    const phone = $('#f-phone', form);
    const name = $('#f-name', form);
    const done = $('#book-done');
    const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const today = new Date();
    date.min = iso(today);
    const maxD = new Date(); maxD.setDate(maxD.getDate() + 60); date.max = iso(maxD);
    date.value = iso(today);
    const dayOf = (v) => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };
    const fillTimes = () => {
      const keep = time.value;
      const close = date.value ? CLOSE[dayOf(date.value)] : 1;
      const opts = [];
      for (let m = 12 * 60; m <= (24 + close) * 60 - 60; m += 30) {
        const hh = Math.floor(m / 60) % 24;
        opts.push(`${pad(hh)}:${pad(m % 60)}`);
      }
      time.innerHTML = '<option value="">Выберите</option>' + opts.map((o) => `<option${o === keep ? ' selected' : ''}>${o}</option>`).join('');
      if (!keep || !opts.includes(keep)) time.value = opts.includes('20:00') ? '20:00' : '';
    };
    fillTimes();
    date.addEventListener('change', fillTimes);

    phone.addEventListener('input', () => {
      let d = phone.value.replace(/\D/g, '');
      if (d.startsWith('8')) d = '7' + d.slice(1);
      if (d && !d.startsWith('7')) d = '7' + d;
      d = d.slice(0, 11);
      let out = d ? '+7' : '';
      if (d.length > 1) out += ` (${d.slice(1, 4)}`;
      if (d.length >= 4) out += ')';
      if (d.length > 4) out += ` ${d.slice(4, 7)}`;
      if (d.length > 7) out += `-${d.slice(7, 9)}`;
      if (d.length > 9) out += `-${d.slice(9, 11)}`;
      phone.value = out;
    });

    // кнопки VIP предзаполняют зону
    $$('[data-zone]').forEach((a) => a.addEventListener('click', () => {
      const r = form.querySelector(`input[name="zone"][value="${a.dataset.zone}"]`);
      if (r) r.checked = true;
      if (a.dataset.zone === 'vip-big' && +guests.value < 5) guests.value = '6';
      if (done && !done.hidden) { done.hidden = true; form.hidden = false; }
    }));

    const setErr = (key, msg) => {
      const el = form.querySelector(`[data-err="${key}"]`);
      if (el) { el.textContent = msg || ''; el.parentElement.classList.toggle('is-err', !!msg); }
    };
    const zoneNames = { hall: 'Основной зал', 'vip-small': 'Малая VIP-room', 'vip-big': 'Большая VIP-room' };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true; let firstBad = null;
      const fail = (k, m, el) => { setErr(k, m); ok = false; if (!firstBad) firstBad = el; };
      ['date', 'time', 'guests', 'name', 'phone'].forEach((k) => setErr(k, ''));
      if (!date.value || date.value < date.min) fail('date', 'Выберите дату не раньше сегодняшней', date);
      if (!time.value) fail('time', 'Выберите время', time);
      const zone = form.querySelector('input[name="zone"]:checked').value;
      const g = +guests.value;
      if (zone === 'vip-small' && g > 5) fail('guests', 'Малая VIP-room — до 5 гостей. Выберите большую комнату или зал', guests);
      if (zone === 'vip-big' && g > 8) fail('guests', 'Большая VIP-room — до 8 гостей. Для большой компании — зал', guests);
      if (name.value.trim().length < 2) fail('name', 'Укажите имя', name);
      if (phone.value.replace(/\D/g, '').length !== 11) fail('phone', 'Номер в формате +7 (900) 123-45-67', phone);
      if (!ok) { firstBad.focus(); return; }
      const [y, m, d] = date.value.split('-');
      const sum = [
        ['Дата', `${d}.${m}.${y}`], ['Время', time.value], ['Гостей', g === 9 ? '9 и больше' : String(g)], ['Зона', zoneNames[zone]], ['Телефон', phone.value]
      ];
      $('[data-done-text]', done).textContent = `${name.value.trim()}, администратор перезвонит в ближайшее время и подтвердит бронь.`;
      $('[data-done-sum]', done).innerHTML = sum.map(([a, b]) => `<li><span>${a}</span><b>${b.replace(/</g, '')}</b></li>`).join('');
      form.hidden = true; done.hidden = false; done.focus();
    });
    $('[data-again]', done).addEventListener('click', () => {
      form.reset(); date.value = iso(today); fillTimes();
      done.hidden = true; form.hidden = false; name.focus();
    });
  }
})();
