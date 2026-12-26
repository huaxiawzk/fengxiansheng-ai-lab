(()=>{
  'use strict';
  const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const data=window.SITE_CONTENT;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const svg=name=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>';
  const choose=(buttons,n)=>buttons.forEach((button,i)=>button.setAttribute('aria-pressed',n===i));
  const animate=el=>{if(!reduced.matches)el.animate([{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'})};
  const menu=$('#menu'),nav=$('nav');
  function openMenu(open){
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',open);
    menu.innerHTML=svg(open?'x':'menu-2');
  }
  menu.onclick=()=>openMenu(!nav.classList.contains('open'));
  document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!e.composedPath().includes(menu))openMenu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){openMenu(false);menu.focus()}});
  const links=all('nav a[href^="#"]');
  function progress(){
    document.querySelector('header').classList.toggle('solid',scrollY>40);
    const frac=window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight);
    $('.scrollLine').style.transform='scaleX('+Math.max(0,Math.min(1,frac))+')';
    let current=links[0];
    for(const a of links)if($(a.hash).getBoundingClientRect().top<innerHeight*.34)current=a;
    if(frac>.985)current=links.at(-1);
    links.forEach(a=>a===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  }
  addEventListener('scroll',progress,{passive:true});
  addEventListener('resize',progress);
  // The same local WeChat code is used by every entry point.
  const box=$('#lightbox'),qr=$('#qr'),save=$('#save');
  qr.src=data.contact.qrCards[0].img;
  $('#portrait').src=data.about.portrait;
  $('#bio').textContent=data.about.bio;
  $('#intro').textContent=data.about.intro;
  $('.lead').replaceChildren(...data.hero.lead.split('\n').flatMap((part,i)=>i?[document.createElement('br'),part]:[part]));
  const title=$('h1'),accent=document.createElement('em');
  accent.textContent=data.hero.titleHighlight;
  title.replaceChildren(data.hero.title,document.createElement('br'),accent);
  $('.brand img').src=data.brand.logo;
  $('.kicker img').src=data.product.icon;
  document.title=data.seo.title;
  const address=data.contact.contactInfo;
  for(const [i,link] of all('#contact a').entries()){
    const protocol=i===0?'mailto:':'tel:';
    const entry=address.find(a=>a.href?.startsWith(protocol));
    if(!entry){link.hidden=true;continue}
    link.href=entry.href;
    link.lastChild.textContent=' '+entry.value;
  }
  all('#model img').forEach((el,i)=>{if(data.scenes[i]?.image)el.src=data.scenes[i].image});

  function show(src,title,note,download=false){
    $('#preview').src=src;
    $('#preview').alt=$('#caption').textContent=title;
    $('#note').textContent=note;
    save.hidden=!download;
    if(download)save.href=src;
    box.showModal();
  }
  for(const b of all('[data-scan]'))b.onclick=()=>show(qr.src,data.product.title,'微信扫一扫，或长按保存后在微信中识别。官网演示为 8.1 版，体验内容以微信内当前版本为准。',true);
  $('#wechat').onclick=()=>show('assets/contact-wechat.png','联系冯先生','微信扫一扫，添加好友交流现场问题。');
  $('#close').onclick=()=>box.close();
  box.onclick=e=>{if(e.target===box&&e.target.closest('dialog')){
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
  }};
  const sceneButtons=all('.switch button'),gallery=$('.gallery');
  sceneButtons.forEach((b,slot)=>b.onclick=()=>{
    const i=Number(b.dataset.scene);
    if(gallery.dataset.scene===String(i))return;
    choose(sceneButtons,slot);
    all('#model img').forEach((im,n)=>im.classList.toggle('active',i===n));
    gallery.dataset.scene=i;
    gallery.dispatchEvent(new CustomEvent('scenechange',{detail:i}));
    animate($('#model'));
  });
  // Day three is the last verified day. Only future productivity changes.
  let delay=0;
  const waiting=all('.wait button'), rate=$('#rate');
  const x=d=>38+50*d, y=n=>154-n*.136;
  $('#grid').innerHTML=[0,500,1000].map(n=>'<path d="M38 '+y(n)+'h500"/><text x="31" y="'+(y(n)+4)+'" text-anchor="end">'+n+'</text>').join('')+
    [1,3,5,7,10].map(d=>'<text text-anchor="middle" x="'+x(d)+'" y="177">'+d+' 天</text>').join('');
  // The short question and the detailed chart use the same seven remaining days.
  const remainingOutput=(wait,speed)=>90*wait+(7-wait)*speed;
  function simulate(){
    const speed=Number(rate.value),days=7-delay;
    const capacity=270+remainingOutput(delay,speed);
    const gap=1000-capacity,need=(730-delay*90)/days;
    $('#speed').textContent=speed;
    rate.setAttribute('aria-valuetext',speed+' 平方米每天');
    $('#output').textContent=Math.min(capacity,1000).toLocaleString('en-US');
    $('#result').textContent=gap>0?'还差 '+gap+' ㎡':'可按期完成';
    $('#result').classList.toggle('late',gap>0);
    const pts=Array.from({length:11},(_,day)=>{
      const initial=Math.min(day,3+delay);
      return [x(day),y(Math.min(1000,initial*90+(day-initial)*speed))];
    });
    const path='M'+pts.map(p=>p.join(' ')).join(' L');
    $('#line').setAttribute('d',path);
    $('#fill').setAttribute('d',path+' V154 H38 Z');
    $('#dots').innerHTML=pts.map(([px,py],i)=>'<circle cx="'+px+'" cy="'+py+'" r="'+(i===10||i===3+delay?5:3)+'"/>').join('');
    const tip=gap>0?'到期还差 '+gap+' ㎡，剩下 '+days+' 天的日均产量至少要达到 '+(Math.ceil(need*10)/10)+' ㎡。':
      '到期可完成全部计划'+(gap<0?'，理论产能还有 '+(-gap)+' ㎡ 余量。':'，刚好达标。');
    $('#insight').textContent=(delay?'按原速度再做 '+delay+' 天，':'下一班起提到每天 '+speed+' ㎡，')+tip;
  }
  function setWait(n){delay=n;choose(waiting,n);simulate();animate($('#chart'))}
  waiting.forEach((b,i)=>b.onclick=()=>setWait(i));
  rate.oninput=simulate;
  $('#resetCalc').onclick=()=>{rate.value=105;setWait(0)};
  simulate();


  const experiments=all('.experiments button'),dates=all('.date button');
  const notes=[
    ['无日期冲突','东、西两个立面都计划在交接日之后开工。先确认交接范围，再核对人机进场。'],
    ['1 处同日','东立面计划在交接当天开工，需核对班次、联验时间和可交接范围。'],
    ['1 处更早 · 1 处同日','东立面计划早一天进场，先协调分段交接或调序。西立面同日开工，需核对班次。']
  ];
  function trial(n){
    choose(dates,n);
    $('#impact').textContent=notes[n][0];
    $('#impact').classList.toggle('late',n!==0);
    $('#advice').textContent=notes[n][1];
    $('.schedule').style.setProperty('--day',n);
    all('.track').forEach((row,i)=>row.classList.toggle('conflict',i>0&&i<=n));
  }
  dates.forEach((b,n)=>b.onclick=()=>trial(n));
  trial(1);
  const hint=$('.afterSim span').textContent;
  experiments.forEach((b,n)=>b.onclick=()=>{
    choose(experiments,n);
    $('#handoff').hidden=n===0;$('#production').hidden=n===1;
    $('#question').textContent=n?'交面晚一天，谁要改计划？':'再等一天，还来得及吗？';
    $('#insHelp').href='manual.html#'+(n?'trial':'capacity');
    $('.afterSim span').textContent=n?'示例只比较日期。实际项目还可沿登记的工序关系查看间接后续。':hint;
    animate(n?$('#handoff'):$('#production'));
  });
  const stories=all('#storyTabs button'), device=$('.device img');
  const shots=[['管理首页','today'],['工作面核对','trial'],['工程部长履职简报','queue']];
  let current=0;
  function slide(i){
    current=(i+shots.length)%shots.length;
    choose(stories,current);
    device.src='assets/preview-'+(current+1)+'.jpg';
    device.alt='8.1 '+shots[current][0];
    $('#step').textContent='0'+(current+1);
    $('#storyLink').href='manual.html#'+shots[current][1];
    animate(device);
  }
  stories.forEach((b,i)=>b.onclick=()=>slide(i));
  $('#next').onclick=()=>slide(current+1);
  $('#prev').onclick=()=>slide(current-1);
  let start;
  device.addEventListener('touchstart',e=>{start=e.touches[0].clientX},{passive:true});
  device.addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-start;
    if(Math.abs(dx)>50)slide(current+(dx<0?1:-1));
  });
  $('.device').onclick=()=>show(device.src,device.alt,'界面使用模拟项目数据，实际内容随项目与岗位而变化。');
  const features=$('#features'),filters=$('.filters'),product=data.product;
  function selectGroup(index){
    choose(all('.filters button'),index);
    const rows=product.features.filter(f=>f.group===index);
    features.replaceChildren(...rows.map((f,i)=>{
      const a=document.createElement('a');
      a.href='manual.html#'+encodeURIComponent(f.topic);
      a.style.animationDelay=i*32+'ms';
      a.innerHTML='<img alt=""><div><b></b><p></p></div>'+svg('arrow-up-right');
      a.firstChild.src=f.icon;
      a.querySelector('b').textContent=f.title;
      a.querySelector('p').textContent=f.text;
      return a;
    }));
    progress();
  }
  product.groups.forEach((name,index)=>{
    const b=document.createElement('button');
    b.textContent=name;
    const count=document.createElement('small');
    count.textContent=product.features.filter(f=>f.group===index).length;
    b.append(count);
    b.onclick=()=>{selectGroup(index);history.replaceState({group:index},'')};
    filters.append(b);
  });
  selectGroup(product.groups[history.state?.group]?history.state.group:0);
  if(location.hash==='#products')requestAnimationFrame(()=>$('#products').scrollIntoView({behavior:'instant'}));
  function openSheet(id){
    const sheet=$(id);
    sheet.showModal();sheet.scrollTop=0;
  }
  $('[data-demo]').onclick=()=>openSheet('#demo');
  $('[data-catalog]').onclick=()=>openSheet('#catalogBox');
  for(const sheet of all('dialog.sheet')){
    sheet.querySelector('[data-dismiss]').onclick=()=>sheet.close();
    sheet.addEventListener('click',e=>{
      if(e.target!==sheet)return;
      const r=sheet.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
    });
  }
  const quick=$('#quick'), answers=[...quick.querySelectorAll('.picks button')];
  let choice=-1;
  function compare(n){
    choice=n;
    answers.forEach((button,i)=>button.setAttribute('aria-pressed',i===choice));
    const waited=n<0?7:n, total=remainingOutput(waited,105);
    const surplus=total-730;
    $('#quickResult').textContent=n<0?'按现在的进度':surplus<0?'明天提产，赶不上':'今天提产，能按期完成';
    $('#quickGap').textContent=(surplus<0?'差 ':'余 ')+Math.abs(surplus)+' ㎡';
    $('.prediction').classList.toggle('ok',surplus>=0);
    $('#measure i').style.width=total/750*100+'%';
    $('#formula').textContent=['90 ㎡ × 7 天','105 ㎡ × 7 天','90 ㎡ + 105 ㎡ × 6 天'][n+1]+' = '+total+' ㎡';
  }
  $('#playcase').onclick=()=>{compare(-1);quick.showModal()};
  answers.forEach((b,i)=>b.onclick=()=>compare(i));
  $('#closeQuick').onclick=()=>quick.close();
  quick.onclick=e=>{
    if(e.target!==quick)return;
    const r=quick.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)quick.close();
  };
  $('#adjust').onclick=()=>{
    quick.close();
    experiments[0].click();
    rate.value=choice===-1?90:105;
    setWait(Math.max(0,choice));
    openSheet('#demo');
  };

  function oldLinks(){
    if(location.hash==='#simulation')openSheet('#demo');
    if(location.hash==='#features'||location.hash==='#catalog')openSheet('#catalogBox');
  }
  oldLinks();
  addEventListener('hashchange',oldLinks);
  addEventListener('load',progress);
})();
