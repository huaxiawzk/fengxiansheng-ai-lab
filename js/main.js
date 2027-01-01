(()=>{
  'use strict';
  const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const data=window.SITE_CONTENT;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const svg=name=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>';
  const choose=(buttons,n)=>buttons.forEach((button,i)=>button.setAttribute('aria-pressed',n===i));
  const animate=el=>{if(!reduced.matches)el.animate([{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'})};
  const menu=$('#menu'),nav=$('#nav'),works=$('.works'),trigger=$('#worksButton'),panel=$('#worksPanel');
  const mobile=matchMedia('(max-width:800px)');
  let hoverTimer,openedByHover=false;
  function openWorks(open,hover=false){
    clearTimeout(hoverTimer);
    openedByHover=hover;
    panel.hidden=!open;
    trigger.setAttribute('aria-expanded',open);
  }
  function openMenu(open){
    openWorks(false);
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',open);
    menu.innerHTML=svg(open?'x':'menu-2');
    if(open)nav.scrollTop=0;
  }
  menu.onclick=e=>{
    const open=!nav.classList.contains('open');
    openMenu(open);
    if(open&&!e.detail)nav.querySelector('a').focus();
  };
  trigger.onclick=()=>openWorks(panel.hidden||openedByHover);
  works.addEventListener('pointerenter',e=>{
    if(mobile.matches||e.pointerType!=='mouse')return;
    clearTimeout(hoverTimer);
    if(panel.hidden)hoverTimer=setTimeout(()=>openWorks(true,true),130);
  });
  works.addEventListener('pointerleave',e=>{
    if(mobile.matches||e.pointerType!=='mouse')return;
    clearTimeout(hoverTimer);
    if(!panel.hidden)hoverTimer=setTimeout(()=>{
      if(!panel.contains(document.activeElement))openWorks(false);
    },230);
  });
  trigger.addEventListener('keydown',e=>{
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
    e.preventDefault();
    openWorks(true);
    all('#worksPanel a').at(e.key==='ArrowDown'?0:-1).focus();
  });
  document.addEventListener('click',e=>{
    if(e.composedPath().includes(menu))return;
    if(!works.contains(e.target)||e.target.closest('a'))openWorks(false);
    if(nav.classList.contains('open')&&(!nav.contains(e.target)||e.target.closest('a')))openMenu(false);
  });
  document.addEventListener('focusin',e=>{
    if(!works.contains(e.target))openWorks(false);
    if(nav.classList.contains('open')&&!nav.contains(e.target)&&!menu.contains(e.target))openMenu(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    if(!panel.hidden){openWorks(false);trigger.focus()}
    else if(nav.classList.contains('open')){openMenu(false);menu.focus()}
  });
  mobile.addEventListener('change',()=>openMenu(false));
  const links=all('nav a[href^="#"]');
  function progress(){
    document.querySelector('header').classList.toggle('solid',scrollY>40);
    const frac=window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight);
    $('.scrollLine').style.transform='scaleX('+Math.max(0,Math.min(1,frac))+')';
    let current=links[0];
    for(const a of links)if($(a.hash).getBoundingClientRect().top<innerHeight*.34)current=a;
    if(frac>.985)current=links.at(-1);
    links.forEach(a=>a===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
    trigger.toggleAttribute('data-current',current.hash==='#products');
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
  const profile=data.profile;
  if(profile){
    $('#engineer').textContent=$('#profileName').textContent=profile.name;
    $('#position').textContent=profile.role;
    $('#playcase').firstChild.nodeValue=data.hero.primary+' ';
    $('#home .actions a').firstChild.nodeValue=data.hero.secondary+' ';
    $('#profileRole').textContent=[profile.role,profile.background].filter(Boolean).join(' · ');
    $('#practice').textContent=profile.practice;
    $('#skills').replaceChildren(...profile.skills.map(skill=>{
      const li=document.createElement('li');li.textContent=skill;return li;
    }));
  }
  const edition=data.product.position.split(' ')[0];
  all('[data-edition]').forEach(node=>node.textContent=edition);
  $('#edition').textContent=data.product.position;
  $('#productTitle').textContent=data.product.title;
  $('#purpose').textContent=data.product.desc;
  $('#builtBy').textContent=data.product.contribution;
  $('#stack').textContent=data.product.tech;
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
  for(const b of all('[data-scan]'))b.onclick=()=>show(qr.src,data.product.title,'微信扫一扫，或长按保存后在微信中识别。官网演示为 '+edition+' 版，体验内容以微信内当前版本为准。',true);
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
  const shots=[["home", "今日重点", "今天先抓哪件事？", "项目工作台把工期、材料和交面放在一起。点开 8 号楼，就能看到剩余工程量和最晚协调时间。", "前道待交接", "1 处", "材料待核", "2 处", "抹灰剩余", "730 ㎡"], ["board82", "现场问询", "到了现场，应该先找谁？", "按协调时间查看责任人和核量依据。发现报量与实测不一致，先核日志、计量范围和原始记录，再定对外口径。", "现场上报", "92 ㎡", "复测确认", "90 ㎡", "需核差额", "2 ㎡"], ["detail82", "工期推演", "再等一天，还来得及吗？", "抹灰只剩 7 个施工日。若明天仍做 90 ㎡，之后即使每天做到 105 ㎡，节点当天也会差 10 ㎡。", "现有日均", "90 ㎡", "增援日产", "105 ㎡", "晚一天差", "10 ㎡"], ["request82", "一页请示", "向项目经理请示，怎样说清取舍？", "把增援和调序放进同一份请示，写明已核事实、资源前提及最晚答复时间。点开下方样张看完整讨论稿。", "备选措施", "2 套", "最晚答复", "16 时", "复测时间", "明日收工"], ["item82", "会商跟进", "会开完了，谁来跟进？", "请示内容可带入会商，核对工作面、责任人和期限后再登记。责任人上报结果，另一位管理员核实后结案或退回。", "关联部位", "8 号楼", "前次承诺", "100 ㎡", "核实完成", "90 ㎡"], ["weekly82", "周例会", "周例会，哪些数字可以直接用？", "按工作面列出近七天已核数量，缺报另列。不同单位不相加，实绩和预测分开写，形成可复核的周例会简报。", "已核天数", "3 天", "抹灰实绩", "270 ㎡", "当前研判", "3 项"]];
  let current=0;
  function slide(i){
    current=(i+shots.length)%shots.length;
    choose(stories,current);
    const row=shots[current];
    device.src='assets/helper82/'+row[0]+'.jpg';
    device.alt=' 模拟场景 · '+row[1];
    $('#step').textContent=String(current+1).padStart(2,'0');
    $('#case82 h3').textContent=row[2];
    $('#case82 p').textContent=row[3];
    $('.fig82').replaceChildren(...[4,6,8].map(k=>{
      const el=document.createElement('span'),b=document.createElement('b');
      b.textContent=row[k+1];el.append(row[k],b);return el;
    }));
    $('.deviceStage').style.setProperty('--scene-angle',current*60+'deg');
    animate(device);
  }
  slide(0);
  stories.forEach((b,i)=>{
    b.onclick=()=>slide(i);
    b.onkeydown=e=>{
      const n={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:shots.length-1}[e.key];
      if(n===undefined)return;
      e.preventDefault();
      slide(n);
      stories[current].focus({preventScroll:true});
    };
  });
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
  $('#playcase').onclick=()=>{location.hash='network83-demo';$('#network83-demo').scrollIntoView({block:'start'})};
  $('#oldcase83').onclick=()=>{compare(-1);quick.showModal()};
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
