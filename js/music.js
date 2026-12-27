// One soundscape, with the same control available inside each modal.
(() => {
  'use strict';
  const music = document.querySelector('#soundtrack');
  const button = document.querySelector('header .sound');
  if (!music || !button) return;
  for (const close of document.querySelectorAll('#backHome, #closeQuick, #close, .sheetTop [data-dismiss]')) {
    close.before(button.cloneNode(true));
  }
  const buttons = document.querySelectorAll('.sound');
  const key = 'fengyulu:music-off';
  let off = false, waiting = false, resume = true, fade = 0, request = 0;
  try { off = localStorage.getItem(key) === '1'; } catch {}

  function display(playing) {
    const label = playing ? '关闭背景音乐' : '开启背景音乐';
    for (const b of buttons) {
      b.hidden = false;
      b.title = label + ' · 晨光过桥';
      b.setAttribute('aria-label', label);
      b.classList.toggle('audible', playing);
    }
  }

  function stop() {
    ++request;
    cancelAnimationFrame(fade);
    music.pause();
    display(false);
  }

  async function start() {
    if (off || document.hidden || !music.paused) return;
    const id = ++request;
    waiting = false;
    // The MP3 is also mixed quietly for devices with hardware-only volume.
    music.volume = .03;
    try {
      await music.play();
    } catch (error) {
      if (id !== request) return;
      waiting = error.name === 'NotAllowedError';
      display(false);
      return;
    }
    if (id !== request || music.paused) return;
    display(true);
    const begin = performance.now();
    function rise(now) {
      const t = Math.min(1, Math.max(0, now - begin) / 950);
      music.volume = .03 + .67 * t * (2 - t);
      if (t < 1) fade = requestAnimationFrame(rise);
    }
    fade = requestAnimationFrame(rise);
  }

  for (const b of buttons) b.onclick = () => {
    off = !music.paused;
    waiting = false;
    try { localStorage.setItem(key, off ? '1' : '0'); } catch {}
    if (off) stop();
    else start();
  };
  music.addEventListener('play', () => display(!music.paused));
  music.addEventListener('pause', () => {
    if (!music.paused) return;
    cancelAnimationFrame(fade);
    display(false);
  });
  music.addEventListener('error', () => {
    stop();
    for (const b of buttons) b.hidden = true;
  });

  // An audible play() may require a trusted gesture. Never override an opt-out.
  function unlock(e) {
    if (!waiting || off || !e.isTrusted || e.target.closest('.sound')) return;
    if (e.type === 'keydown' && !['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    if (e.type === 'pointerup' && e.button !== 0) return;
    start();
  }
  for (const event of ['pointerup', 'click', 'keydown']) {
    document.addEventListener(event, unlock, true);
  }

  function suspend() {
    if (document.hidden && !music.paused) {
      resume = true;
      stop();
    } else if (!document.hidden && resume) {
      resume = false;
      start();
    }
  }
  document.addEventListener('visibilitychange', suspend);
  window.addEventListener('pageshow', suspend);
  display(false);
  suspend();
})();
