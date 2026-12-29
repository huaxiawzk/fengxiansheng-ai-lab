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
  // Every new page starts quiet. Only a sound button may opt in.
  let off = true, fade = 0, request = 0;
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
    // The MP3 is also mixed quietly for devices with hardware-only volume.
    music.volume = .03;
    try {
      await music.play();
    } catch (error) {
      if (id !== request) return;
      off = true;
      display(false);
      return;
    }
    if (id !== request || music.paused) return;
    display(true);
    const begin = performance.now();
    function rise(now) {
      const t = Math.min(1, Math.max(0, now - begin) / 950);
      music.volume = .03 + .24 * t * (2 - t);
      if (t < 1) fade = requestAnimationFrame(rise);
    }
    fade = requestAnimationFrame(rise);
  }

  for (const b of buttons) b.onclick = () => {
    off = !music.paused;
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

  function suspend() {
    off = true;
    stop();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  window.addEventListener('pagehide',suspend);
  display(false);
})();
