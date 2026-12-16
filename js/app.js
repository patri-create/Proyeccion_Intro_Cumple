/* =================================================================
   BRIEFING DE OPERACIÓN — lógica
   HTML + CSS + JS puro. Sin dependencias.
   Versión reducida del motor de "Expediente Clasificado":
   navegación, música, efectos y texto tecleado. Nada más.
   ================================================================= */
(function () {
  'use strict';

  /* =================================================================
     1) AUDIO
     MÚSICA: se declara con data-music en una diapositiva; las
             siguientes la heredan y suena sin cortes.
     EFECTOS: nombre corto aquí, y en el HTML data-sfx (al entrar en
              la diapositiva) o data-click-sfx (al pulsar un elemento).
     ================================================================= */
  const SFX = {
    acceso:  './assets/audio/sfx-acceso.mp3',
    alerta:  './assets/audio/sfx-alerta.mp3',
    beep:    './assets/audio/sfx-beep.mp3',
    click:   './assets/audio/sfx-click.mp3',
    reveal:  './assets/audio/sfx-revelar.mp3',
    type:    './assets/audio/sfx-tecla.mp3'
  };

  const CONFIG = {
    audioVersion: 1,     // súbelo si cambias un mp3 sin cambiarle el nombre
    sfxVolume:    0.65,
    musicDb:      -16,   // la música, 16 dB por debajo de los efectos
    get musicVolume() { return this.sfxVolume * Math.pow(10, this.musicDb / 20); },
    fadeDuration: 1600,
    typeSpeed:    26,    // ms por carácter
    typeSfxEvery: 3,     // suena 'type' cada N caracteres (0 = mudo)
    loopMusic:    true
  };

  const AudioManager = {
    unlocked: false, muted: false,
    currentSrc: null, currentAudio: null,
    sfxCache: Object.create(null),

    unlock() {
      if (this.unlocked) return;
      Object.keys(SFX).forEach((n) => this._load(n));
      this.unlocked = true;
    },
    _url(src) { return src + (src.indexOf('?') === -1 ? '?a=' : '&a=') + CONFIG.audioVersion; },
    _load(name) {
      if (this.sfxCache[name]) return this.sfxCache[name];
      if (!SFX[name]) return null;
      const a = new Audio(this._url(SFX[name]));
      a.preload = 'auto';
      a.volume = CONFIG.sfxVolume;
      this.sfxCache[name] = a;
      return a;
    },
    playSfx(name, scale) {
      if (!name || this.muted || !this.unlocked) return;
      const base = this._load(name);
      if (!base) return;
      const node = base.cloneNode(true);
      node.volume = Math.max(0, Math.min(1, CONFIG.sfxVolume * (scale || 1)));
      const p = node.play();
      if (p && p.catch) p.catch(() => {});   // si falta el mp3, se ignora
    },
    playMusic(src) {
      if (!src || !this.unlocked) return;
      if (this.currentSrc === src && this.currentAudio) {
        const a = this.currentAudio;
        a.loop = CONFIG.loopMusic;
        if (a.paused && !this.muted) { const r = a.play(); if (r && r.catch) r.catch(() => {}); }
        return;                               // misma pista: nunca se corta
      }
      const previous = this.currentAudio;
      this.currentSrc = src;
      const next = new Audio(this._url(src));
      next.loop = CONFIG.loopMusic;
      next.volume = 0;
      this.currentAudio = next;
      const p = next.play();
      if (p && p.catch) p.catch(() => {});
      this._fade(next, this.muted ? 0 : CONFIG.musicVolume, CONFIG.fadeDuration);
      if (previous) this._fade(previous, 0, CONFIG.fadeDuration, () => { previous.pause(); previous.src = ''; });
    },
    _fade(audio, to, ms, done) {
      const from = audio.volume;
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / ms);
        audio.volume = Math.max(0, Math.min(1, from + (to - from) * t));
        if (t < 1) requestAnimationFrame(step);
        else if (done) done();
      };
      requestAnimationFrame(step);
    },
    toggleMute() {
      this.muted = !this.muted;
      if (this.currentAudio) {
        if (this.muted) this.currentAudio.pause();
        else { const p = this.currentAudio.play(); if (p && p.catch) p.catch(() => {}); this.currentAudio.volume = CONFIG.musicVolume; }
      }
      return this.muted;
    }
  };

  /* =================================================================
     2) EFECTOS DE DIAPOSITIVA
     ================================================================= */

  /** Escribe el texto de data-type carácter a carácter. */
  function typewriter(el) {
    const text  = el.dataset.type || '';
    const delay = parseInt(el.dataset.typeDelay || '0', 10);
    const speed = parseInt(el.dataset.typeSpeed || CONFIG.typeSpeed, 10);
    const cada  = text.length > 120 ? 7 : CONFIG.typeSfxEvery;
    el.textContent = '';
    el.classList.remove('is-typing');

    const run = () => {
      el.classList.add('is-typing');
      let i = 0;
      const tick = () => {
        if (!el.isConnected) return;
        el.textContent = text.slice(0, ++i);
        if (cada && i % cada === 0) AudioManager.playSfx('type', 0.35);
        if (i < text.length) el._typeTimer = setTimeout(tick, speed);
        else el.classList.remove('is-typing');
      };
      tick();
    };
    clearTimeout(el._typeDelay);
    clearTimeout(el._typeTimer);
    el._typeDelay = setTimeout(run, delay);
  }

  /** Muestra el elemento cuando pasan sus data-reveal-after milisegundos. */
  function revealLater(el) {
    const wait = parseInt(el.dataset.revealAfter || '0', 10);
    clearTimeout(el._revealTimer);
    el.classList.add('is-pending');
    el.classList.remove('is-revealed');
    el._revealTimer = setTimeout(() => {
      el.classList.remove('is-pending');
      el.classList.add('is-revealed');
      if (el.dataset.revealSfx) AudioManager.playSfx(el.dataset.revealSfx);
    }, wait);
  }

  function runSlideEffects(slide) {
    slide.querySelectorAll('[data-type]').forEach(typewriter);
    slide.querySelectorAll('[data-reveal-after]').forEach(revealLater);
  }

  /** Bloques que se destapan con un clic: el botón lleva data-toggle con
      el id del bloque. Al salir de la diapositiva vuelven a taparse. */
  function resetToggles(slide) {
    slide.querySelectorAll('[data-toggle]').forEach((btn) => {
      const destino = document.getElementById(btn.dataset.toggle);
      if (destino) destino.hidden = true;
      btn.hidden = false;
    });
  }

  function stopSlideEffects(slide) {
    resetToggles(slide);
    slide.querySelectorAll('[data-type]').forEach((el) => {
      clearTimeout(el._typeDelay); clearTimeout(el._typeTimer);
    });
    slide.querySelectorAll('[data-reveal-after]').forEach((el) => {
      clearTimeout(el._revealTimer);
      el.classList.add('is-pending');
      el.classList.remove('is-revealed');
    });
  }

  /* =================================================================
     3) NAVEGACIÓN
     ================================================================= */
  const intro       = document.getElementById('intro');
  const deck        = document.getElementById('deck');
  const slides      = Array.from(document.querySelectorAll('.slide'));
  const startBtn    = document.getElementById('startBtn');
  const muteBtn     = document.getElementById('muteBtn');
  const hud         = document.getElementById('hud');
  const slideNum    = document.getElementById('slideNum');
  const slideTotal  = document.getElementById('slideTotal');
  const progress    = document.getElementById('progress');
  const progressBar = document.getElementById('progressBar');
  const frame       = document.getElementById('frame');
  const prevBtn     = document.getElementById('prevBtn');
  const nextBtn     = document.getElementById('nextBtn');

  let index = 0;
  let started = false;

  const pad = (n) => String(n).padStart(2, '0');
  slideTotal.textContent = pad(slides.length);

  /** Música que corresponde a una slide (heredando la de las anteriores). */
  function musicFor(i) {
    for (let k = i; k >= 0; k--) if (slides[k].dataset.music) return slides[k].dataset.music;
    return null;
  }

  function goTo(i, opts) {
    const options = opts || {};
    const target = Math.max(0, Math.min(slides.length - 1, i));
    if (target === index && started && !options.force) return;

    stopSlideEffects(slides[index]);
    slides.forEach((s, k) => s.classList.toggle('is-active', k === target));
    index = target;

    slideNum.textContent = pad(index + 1);
    progressBar.style.width = ((index + 1) / slides.length * 100) + '%';
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === slides.length - 1;

    const music = musicFor(index);
    if (music) AudioManager.playMusic(music);
    const sfx = slides[index].dataset.sfx;
    if (sfx && !options.silent) AudioManager.playSfx(sfx);

    runSlideEffects(slides[index]);

    if (started && window.history && history.replaceState) {
      history.replaceState(null, '', '#' + (index + 1));
    }
  }

  function next() { if (index < slides.length - 1) goTo(index + 1); }
  function prev() { if (index > 0) goTo(index - 1); }

  /** Entra en la presentación (desde el botón o desde la URL …/#4). */
  function arrancar(idx, silent) {
    if (!started) {
      started = true;
      intro.classList.add('is-hidden');
      setTimeout(() => { intro.style.display = 'none'; }, 700);
      deck.hidden = false;
      [muteBtn, hud, progress, frame, prevBtn, nextBtn].forEach((el) => { el.hidden = false; });
    }
    goTo(idx || 0, { force: true, silent: !!silent });
  }

  /** Salto directo: por URL (…/#5), con las teclas 1-9 o Presentacion.irA(5) */
  function irA(numero) {
    const idx = Math.max(0, Math.min(slides.length - 1, Number(numero) - 1));
    if (Number.isNaN(idx)) return;
    arrancar(idx, true);
  }
  function slideDeLaUrl() {
    const m = (location.hash || '').match(/^#(\d+)$/);
    return m ? Number(m[1]) : null;
  }

  startBtn.addEventListener('click', () => {
    AudioManager.unlock();
    AudioManager.playSfx('acceso');
    arrancar(0);
  });

  /* -------------------- Teclado -------------------- */
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) return;
    if (!started) {
      // En la portada también valen la pantalla completa y el silencio
      if (e.key === 'f' || e.key === 'F') { toggleFullscreen(); return; }
      if (e.key === 'm' || e.key === 'M') { setMuteUI(AudioManager.toggleMute()); return; }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startBtn.click(); }
      return;
    }
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
    else if (e.key === 'Home') goTo(0);
    else if (e.key === 'End')  goTo(slides.length - 1);
    else if (e.key === 'm' || e.key === 'M') setMuteUI(AudioManager.toggleMute());
    else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    else if (/^[1-9]$/.test(e.key)) irA(Number(e.key));
  });

  /* -------------------- Gestos táctiles -------------------- */
  let touchX = null, touchY = null;
  deck.addEventListener('touchstart', (e) => {
    touchX = e.changedTouches[0].clientX;
    touchY = e.changedTouches[0].clientY;
  }, { passive: true });
  deck.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
    touchX = touchY = null;
  }, { passive: true });

  /* -------------------- Controles -------------------- */
  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);

  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-toggle]');
    if (toggle) {
      const destino = document.getElementById(toggle.dataset.toggle);
      if (destino) {
        destino.hidden = false;
        if (toggle.dataset.toggleHide !== 'no') toggle.hidden = true;
      }
    }
    const el = e.target.closest('[data-click-sfx]');
    if (el) AudioManager.playSfx(el.dataset.clickSfx);
  });

  function setMuteUI(muted) {
    muteBtn.classList.toggle('is-muted', muted);
    muteBtn.setAttribute('aria-label', muted ? 'Activar audio' : 'Silenciar audio');
  }
  muteBtn.addEventListener('click', () => setMuteUI(AudioManager.toggleMute()));

  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
  }

  document.addEventListener('visibilitychange', () => {
    const a = AudioManager.currentAudio;
    if (!a) return;
    if (document.hidden) a.pause();
    else if (!AudioManager.muted) { const p = a.play(); if (p && p.catch) p.catch(() => {}); }
  });

  /* El navegador no deja sonar nada hasta el primer gesto del usuario. */
  ['pointerdown', 'keydown', 'touchstart'].forEach((evento) => {
    document.addEventListener(evento, function abrir() {
      AudioManager.unlock();
      if (started) { const m = musicFor(index); if (m) AudioManager.playMusic(m); }
      ['pointerdown', 'keydown', 'touchstart'].forEach((e2) =>
        document.removeEventListener(e2, abrir, true));
    }, true);
  });

  if (slideDeLaUrl()) irA(slideDeLaUrl());
  window.addEventListener('hashchange', () => {
    const n = slideDeLaUrl();
    if (n && n - 1 !== index) irA(n);
  });

  // Desde la consola: Presentacion.irA(5)
  window.Presentacion = { goTo, irA, next, prev, AudioManager, CONFIG, SFX };
})();
