(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (tag, text) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    return node;
  };
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#' + name);
    svg.setAttribute('aria-hidden','true');
    svg.append(use);
    return svg;
  }

  const menu = document.querySelector('.menu');
  const nav = $('nav');
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
    menu.querySelector('use').setAttribute('href', open ? '#x' : '#menu-2');
    nav.classList.toggle('open', open);
  }
  menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!menu.contains(e.target) && !nav.contains(e.target)) toggleMenu(false);
  });
  matchMedia('(max-width:740px)').addEventListener('change', () => toggleMenu(false));

  const model = $('model');
  const scenes = $('scenes');
  let selected = 0;
  function showScene(index) {
    if (!scenes.childElementCount) return;
    selected = (index + scenes.childElementCount) % scenes.childElementCount;
    Array.from(scenes.children).forEach((button, i) => {
      const active = selected === i;
      button.setAttribute('aria-pressed', active);
      const image = model.children[i];
      image.classList.toggle('active', active);
      image.setAttribute('aria-hidden', !active);
    });
  }
  function renderScenes(items) {
    const icons = ['building-skyscraper','building-bridge','building-tunnel'];
    scenes.replaceChildren();
    const photos = items.map(({label,image}, i) => {
      const button = el('button');
      button.append(icon(icons[i] || 'world'), label);
      button.onclick = () => showScene(i);
      scenes.append(button);
      const img = i === 0 ? model.firstElementChild : new Image();
      img.alt = label + '工程示意图';
      img.src = image;
      return img;
    });
    model.replaceChildren(...photos);
    showScene(selected);
  }
  scenes.onkeydown = e => {
    if (!['ArrowRight','ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    showScene(selected + (e.key === 'ArrowRight' ? 1 : -1));
    scenes.children[selected].focus();
  };
  const hover = matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)');
  model.onpointermove = e => {
    if (!hover.matches || e.pointerType !== 'mouse') return;
    const rect = model.getBoundingClientRect();
    const offset = (value, size) => Math.round((value / size - .5) * 14);
    model.style.translate = offset(e.clientX - rect.left,rect.width) + 'px ' +
      offset(e.clientY - rect.top,rect.height) + 'px';
  };
  model.onpointerleave = () => { model.style.translate = ''; };
  let down;
  model.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    down = e.clientX;
    model.setPointerCapture(e.pointerId);
  };
  model.onpointercancel = () => { down = null; };
  model.onpointerup = e => {
    if (!e.isPrimary || down == null) return;
    const distance = down - e.clientX;
    if (Math.abs(distance) > 35) showScene(selected + Math.sign(distance));
    down = null;
  };

  const dialog = document.querySelector('dialog');
  $('enlarge').onclick = e => {
    if (!dialog.showModal) return;
    e.preventDefault();
    dialog.showModal();
  };
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right ||
        e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  };
  if (matchMedia('(pointer:coarse)').matches) {
    $('tip').textContent = '微信内长按识别，或点击放大';
    $('hint').textContent = '微信内长按识别，或保存后用微信扫一扫从相册选取';
  }

  const sections = ['home','products','about'].map($);
  function highlight() {
    const end = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1;
    const active = end ? $('about') :
      sections.filter(section => section.getBoundingClientRect().top <= innerHeight * .36).pop() || $('home');
    for (const link of nav.children) {
      if (active && link.hash === '#' + active.id) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  let observer;
  function trackSections() {
    observer?.disconnect();
    const top = Math.round(innerHeight * .36);
    observer = new IntersectionObserver(highlight, {
      rootMargin: '-' + top + 'px 0px -' + (innerHeight - top - 1) + 'px 0px'
    });
    sections.forEach(section => observer.observe(section));
    highlight();
  }
  trackSections();
  const endObserver = new IntersectionObserver(highlight,{threshold:[0,1]});
  endObserver.observe(document.querySelector('footer'));
  window.addEventListener('resize', trackSections);

  function render(c) {
    const {seo,brand,hero,product,about,contact,footer} = c;
    document.title = seo.title;
    for (const key of ['description','keywords','author','theme-color']) {
      document.querySelector('meta[name="'+key+'"]').content = key === 'theme-color' ? seo.themeColor : seo[key];
    }
    const og = {title:seo.ogTitle,description:seo.ogDesc,url:seo.url,image:new URL(seo.ogImage,seo.url).href};
    for (const [key,value] of Object.entries(og)) {
      document.querySelector('meta[property="og:'+key+'"]').content = value;
    }
    document.querySelector('.brand img').src = brand.logo;
    $('brand').textContent = brand.name + ' ' + brand.sub;
    nav.replaceChildren(...c.nav.map(({label,href}) => {
      const a = el('a',label);
      a.href = href;
      return a;
    }));
    for (const id of ['eyebrow','title','lead','intro','primary','secondary']) $(id).textContent = hero[id];
    $('highlight').textContent = hero.titleHighlight;
    $('metrics').replaceChildren(...hero.metrics.map(({num,label}) => {
      const item = el('div');
      const amount = el('b',String(num).replace(/\+$/,''));
      if (String(num).endsWith('+')) amount.append(el('sup','+'));
      item.append(amount,label);
      return item;
    }));
    renderScenes(c.scenes);
    document.querySelector('.product-name img').src = product.icon;
    $('productTitle').textContent = product.title;
    $('position').textContent = product.position;
    $('desc').textContent = product.desc;
    $('features').replaceChildren(...product.features.map((feature,i) => {
      const details = el('details');
      const summary = el('summary');
      const image = new Image(36,36);
      image.src = feature.icon;
      image.alt = '';
      summary.append(image,feature.title,icon('plus'));
      details.append(summary,el('p',feature.text));
      details.open = i === 0;
      return details;
    }));
    const qr = contact.qrCards[0];
    $('code').src = $('thumb').src = $('save').href = $('enlarge').href = qr.img;
    $('qrTitle').textContent = qr.title;
    $('portrait').src = about.portrait;
    $('aboutTitle').textContent = about.title;
    $('bio').textContent = about.bio;
    $('storyText').textContent = about.intro;
    $('quote').textContent = about.quote;
    $('contactLabel').textContent = $('contactTitle').textContent = contact.title;
    $('links').replaceChildren(...contact.contactInfo.map(({label,value,href}) => {
      const link = el('a');
      link.href = href;
      link.setAttribute('aria-label',label+' '+value);
      link.append(icon(href.startsWith('tel:') ? 'phone' : href.startsWith('mailto:') ? 'mail' : 'world'),value);
      return link;
    }));
    $('copyright').textContent = footer.copyright;
    $('disclaimer').textContent = footer.disclaimer;
    highlight();
  }

  // site.js supports direct file previews. HTTP also picks up edits made only in JSON.
  const initial = window.SITE_CONTENT;
  if (initial?.product) render(initial);
  if (location.protocol.startsWith('http')) {
    fetch('content/site.json',{cache:'no-cache'})
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.product && JSON.stringify(data) !== JSON.stringify(initial)) render(data);
      }).catch(() => { /* Keep the bundled content when offline. */ });
  }
  const aliases = {story:'about',practice:'about',capabilities:'products'};
  const target = aliases[location.hash.slice(1)];
  if (target) $(target).scrollIntoView({behavior:'instant'});
})();
