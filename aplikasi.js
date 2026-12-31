'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const screens=all('.screen');
  const pinDots=$('pin'), music=$('song'), sound=$('sound'), bag=window.KEJUTAN;
  const settings=matchMedia('(prefers-reduced-motion: reduce)');
  const newYear=Date.parse('2027-01-01T00:00:00+07:00');
  const heart='<svg aria-hidden="true"><use href="#heart"/></svg>';
  const ready=Boolean(bag && window.Kado && window.crypto?.subtle);
  let pin='', busy=false, error=false, pos=0, tries=0, secret=null, photoIndex=0, since=0;
  let toastTimer, autoMusic=true, pendingMusic=false, shownYear=Date.now()>=newYear;
  let lastChange=0;

  const toast=msg=>{
    clearTimeout(toastTimer);
    $('toast').textContent=msg;
    $('toast').hidden=false;
    toastTimer=setTimeout(()=>{$('toast').hidden=true;},3300);
  };
  const decorate=()=>{
    // Jarak tetap di sekitar kartu, dengan gerakan hanya pada hiasan.
    const pieces=['heart','bow','spark','heart','sun','spark','sun','heart'];
    for(let k=0;k<62;k++) {
      const kind=pieces[k%pieces.length];
      const el=kind==='heart'?document.createElementNS('http://www.w3.org/2000/svg','svg'):document.createElement('i');
      if(kind==='heart') el.innerHTML='<use href="#heart"/>';
      el.setAttribute('class','piece '+kind);
      const x=(k*43.135+3)%99,y=(k*61.8+3)%100;
      const size={bow:72,heart:18,spark:13,sun:37}[kind]*(1+((7*k)%5)/5);
      el.style.cssText='--x:'+x+'%;--y:'+y+'%;--size:'+size+'px;--r:'+((k*23)%69-35)+'deg;--d:'+(4+k%5)+'s;--t:-'+k%7+'s;--o:'+({bow:.23,heart:.44,spark:.77,sun:.72}[kind]);
      $('sky').append(el);
    }
  };
  // Partikel ringan, kanvas berhenti saat semua partikel selesai.
  const cv=$('skyFx'), ctx=cv.getContext('2d');
  let sparks=[],frame=0,previousTime=0;
  function resize(){
    if(!ctx) return;
    const r=Math.min(2,window.devicePixelRatio||1);
    cv.width=Math.floor(innerWidth*r);cv.height=Math.floor(innerHeight*r);
    ctx.setTransform(r,0,0,r,0,0);
  }
  function tick(t){
    const dt=Math.min(2.6,(t-previousTime)/16.67||1);previousTime=t;
    ctx.clearRect(0,0,innerWidth,innerHeight);
    if(settings.matches) sparks=[];
    for(const p of sparks){
      p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.074*dt;
      const damp=Math.pow(.979,dt);p.vx*=damp;p.vy*=damp;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle+p.life*.032);
      ctx.globalAlpha=Math.max(0,Math.min(1,p.life/24));ctx.fillStyle=p.fill;
      if(p.heart){
        ctx.scale(p.r,p.r);ctx.beginPath();ctx.moveTo(0,.85);
        ctx.bezierCurveTo(-1.8,-.25,-.64,-1.18,0,-.52);ctx.bezierCurveTo(.64,-1.18,1.8,-.25,0,.85);ctx.fill();
      }else ctx.fillRect(-p.r/2,-p.r,p.r,2*p.r);
      ctx.restore();
    }
    sparks=sparks.filter(p=>p.life>0);
    frame=sparks.length?requestAnimationFrame(tick):0;
  }
  function burst(x,y,n=5){
    if(!ctx||settings.matches||document.hidden)return;
    const colors=['#f9b420','#ec774d','#ffd333','#e88189','#ed9240','#fff1a0'];
    const big=n>12;
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2, speed=(big?5:1.9)*(.6+Math.random());
      sparks.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-(big?1.4:2),life:(big?62:26)+Math.random()*21,
        angle:a,heart:big?i%8===0:true,r:big?2.5+Math.random()*4:4+Math.random()*4,fill:colors[i%colors.length]});
    }
    if(sparks.length>370) sparks.splice(0,sparks.length-370);
    if(!frame){previousTime=performance.now();frame=requestAnimationFrame(tick)}
  }
  function celebrate(){
    const here=pos;
    [[.18,.32],[.8,.21],[.51,.29],[.78,.54],[.18,.49]].forEach(([x,y],i)=>{
      setTimeout(()=>{if(pos===here)burst(innerWidth*x,innerHeight*y,54)},i*295);
    });
  }
  resize();window.addEventListener('resize',resize);
  document.addEventListener('pointerdown',e=>{
    if(e.isPrimary && e.button===0 && e.target.closest('button,a')) burst(e.clientX,e.clientY);
  });
  function syncMusic(){
    const playing=!music.paused && !music.ended;
    sound.setAttribute('aria-pressed',String(playing));
    sound.title=playing?'Jeda musik':'Putar musik';
    sound.setAttribute('aria-label',sound.title);
  }
  async function playSong(manual=false){
    if(pendingMusic) return;
    pendingMusic=true;
    try{await music.play()}catch(e){
      if(e.name!=='AbortError' && (manual || e.name!=='NotAllowedError'))
        toast('Musik belum bisa diputar. Coba ketuk ikon nada.');
    }finally{pendingMusic=false;syncMusic()}
  }
  function startMusic(event){
    if(autoMusic && music.paused && !sound.contains(event.target)) playSong();
  }
  music.volume=1;
  ['play','pause','error','ended'].forEach(e=>music.addEventListener(e,syncMusic));
  sound.onclick=()=>{autoMusic=false;if(music.paused)playSong(true);else music.pause()};
  music.addEventListener('playing',()=>{autoMusic=false},{once:true});
  ['pointerup','click','keydown'].forEach(type=>document.addEventListener(type,startMusic,true));
  syncMusic();
  playSong();

  function defaultHint(){
    $('hint').textContent='Clue: '+(bag?.petunjuk||'Enam angka spesialmu');
    $('hint').insertAdjacentHTML('beforeend',heart);$('hint').classList.remove('bad');
  }
  function failure(message){
    $('hint').textContent=message;$('hint').classList.add('bad');
  }
  function drawPin(){
    [...pinDots.children].forEach((e,i)=>e.classList.toggle('on',i<pin.length));
    pinDots.setAttribute('aria-label',pin.length+' dari 6 angka diisi');
    $('clear').disabled=busy||!pin.length;
    $('erase').disabled=busy||!pin.length;
    pinDots.classList.toggle('error',error);
    $('keys').setAttribute('aria-busy',String(busy));
  }
  function resetPin(){
    pin='';error=false;defaultHint();drawPin();
  }
  async function press(value){
    if(busy||pos!==0||!ready)return;
    if(error)resetPin();
    if(value==='clear') return resetPin();
    if(value==='erase') pin=pin.slice(0,-1);
    else if(/^\d$/.test(value))pin+=value;
    else return;
    if(pin.length<6){drawPin();return}
    busy=true;drawPin();$('hint').textContent='Membuka surat…';
    try {
      const content=await Kado.open(pin,bag);
      setContent(content);
      resetPin();go(1);
    } catch(ex) {
      error=true;
      failure(ex.name==='OperationError'?'Ups, PIN-nya belum pas. Coba lagi, ya!':'Surat belum terbuka. Periksa file data.js.');
    } finally {
      busy=false;pin='';drawPin();
    }
  }
  pinDots.innerHTML=heart.repeat(6);
  all('.nama').forEach(e=>e.textContent=bag?.nama||'sayangkuu');
  $('keys').addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(b)press(b.id||b.textContent.trim());
  });
  resetPin();
  if(!ready) {
    all('#keys button').forEach(b=>b.disabled=true);
    failure(!bag||!window.Kado?'File web belum lengkap. Ekstrak seluruh ZIP dulu.':'Buka di Chrome atau Safari melalui HTTPS atau localhost.');
  }

  const pad=n=>String(n).padStart(2,'0');
  const units=['hari','jam','menit','detik'];
  function clock(el,seconds){
    if(!el.children.length)units.forEach(u=>{
      const part=document.createElement('span');
      part.append(document.createElement('b'),document.createTextNode(u));el.append(part);
    });
    const v=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
    v.forEach((x,i)=>{
      const number=el.children[i].firstChild, s=pad(x);
      if(number.textContent!==s)number.textContent=s;
    });
  }
  function updateTime(){
    const now=Date.now();
    if(now>=newYear&&!shownYear){
      shownYear=true;
      if(secret){celebrate();toast('Selamat Tahun Baru 2027! ♡')}
    }
    if(pos===3){
      $('countdown').hidden=now>=newYear;
      if(now<newYear)clock($('newClock'),Math.ceil((newYear-now)/1000));
    }
    if(pos===6 && secret)clock($('loveClock'),Math.floor(Math.max(0,now-since)/1000));
  }
  window.setInterval(updateTime,500);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateTime()});
  function setContent(data){
    secret=data;
    since=Date.parse(data.tanggal+'T00:00:00+07:00');
    const date=new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'long',year:'numeric'});
    $('together').textContent='Bersama sejak '+date.format(since);
    $('signed').textContent=data.pengirim;
    $('letter').replaceChildren();
    $('letter').setAttribute('aria-label','Surat dari '+data.pengirim);
    for(const text of data.surat.trim().replace(/\r/g,'').split(/\n\s*\n/)){
      const p=document.createElement('p');p.textContent=text;$('letter').append(p);
    }
    const sign=document.createElement('footer');
    sign.textContent='I love you forever\n'+data.pengirim+' ♡';
    const pic=new Image();pic.src='assets/ilustrasi/nailong-5.webp';pic.alt='';sign.append(pic);
    $('letter').append(sign);
    $('reply').href='https://wa.me/'+data.nomor+'?text='+encodeURIComponent(data.balasan||'Aku udah baca suratnya ♡');
    $('reply').setAttribute('aria-label','Balas ke '+data.pengirim+' lewat WhatsApp');
    $('letter').scrollTop=0;
    tries=0;$('tease').textContent='';photoIndex=0;
  }
  function progress(){
    if(pos!==5)return;
    const letter=$('letter'),h=letter.scrollHeight,seen=letter.scrollTop+letter.clientHeight;
    $('progress').style.width=Math.min(100,(seen/Math.max(h,1))*100)+'%';
    $('readHint').textContent=seen>=h-3?'Sudah sampai akhir ♡':'Gulir untuk baca selengkapnya ↓';
  }
  $('letter').addEventListener('scroll',progress,{passive:true});
  window.addEventListener('resize',progress);
  if(window.ResizeObserver)new ResizeObserver(progress).observe($('letter'));
  $('wait').onclick=()=>{
    const messages=['Hihi, aku tunggu sambil siapin kadonya, ya.','Nailong udah penasaran sama jawaban kamu.','Kalau ditemenin es kopi, mikirnya lebih enak nggak?','Santai aja, aku masih di sini kok. ♡'];
    $('tease').textContent=messages[tries++%messages.length];
  };

  function photoChange(step=0){
    if(!secret||pos!==6)return;
    photoIndex=(photoIndex+step+secret.foto.length)%secret.foto.length;
    const i=photoIndex+1, photo=secret.foto[photoIndex], src=photo.gambar||'assets/foto/foto-'+i+'.jpg';
    $('photo').src=src;$('photo').alt='Foto '+i+' · '+photo.teks;
    $('zoomPhoto').src=src;$('zoomPhoto').alt=$('photo').alt;
    $('caption').textContent=photo.teks;$('zoomLabel').textContent=photo.teks;
    $('dots').textContent=pad(i)+' / '+pad(secret.foto.length);
    $('picture').setAttribute('aria-label','Perbesar foto '+i+'. '+photo.teks);
  }
  all('[data-slide]').forEach(btn=>btn.onclick=()=>photoChange(Number(btn.dataset.slide)));
  const zoom=$('zoom');
  let lastSwipe=-Infinity;
  $('picture').onclick=()=>{
    if(performance.now()-lastSwipe<330)return;
    if(zoom.showModal)zoom.showModal();else zoom.setAttribute('open','');
  };
  function closeZoom(){
    if(zoom.open){if(zoom.close)zoom.close();else zoom.removeAttribute('open')}
  }
  $('hideZoom').onclick=closeZoom;
  zoom.addEventListener('click',e=>{if(e.target===zoom)closeZoom()});
  for(const element of [$('picture'),$('zoomPhoto')]){
    let touch=null;
    element.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
    element.addEventListener('touchcancel',()=>touch=null);
    element.addEventListener('touchend',e=>{
      if(!touch||e.touches.length)return;
      const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
      touch=null;if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.3){
        lastSwipe=performance.now();photoChange(dx<0?1:-1);
      }
    },{passive:true});
  }
  for(const el of [$('photo'),$('zoomPhoto')]){
    el.addEventListener('error',()=>{
      if(secret && !el.src.endsWith('nailong-5.webp'))el.src='assets/ilustrasi/nailong-5.webp';
    });
  }
  function lock(){
    closeZoom();secret=null;since=0;photoIndex=0;
    $('letter').replaceChildren();$('letter').removeAttribute('aria-label');
    $('reply').removeAttribute('href');$('reply').removeAttribute('aria-label');
    ['photo','zoomPhoto'].forEach(id=>{$(id).removeAttribute('src');$(id).alt=''});
    $('picture').setAttribute('aria-label','Perbesar foto');
    ['caption','zoomLabel','together','signed','loveClock','tease'].forEach(id=>$(id).textContent='');
    resetPin();
  }
  $('steps').innerHTML='<b></b>'.repeat(screens.length-1);
  function go(next){
    if(next===pos||next<0||next>=screens.length||(next>0&&!secret)||zoom.open)return;
    const previous=pos;
    lastChange=performance.now();pos=next;
    sparks=[]; if(ctx)ctx.clearRect(0,0,innerWidth,innerHeight);
    screens.forEach((s,i)=>s.hidden=i!==pos);
    $('prev').hidden=pos===0;
    $('card').classList.toggle('opened',pos>0);
    $('steps').hidden=pos===0;
    [...$('steps').children].forEach((b,i)=>b.classList.toggle('now',i===pos-1));
    if(!pos)lock();
    if(pos===5){if(previous===4)$('letter').scrollTop=0;requestAnimationFrame(progress)}
    if(pos===6)photoChange();
    if((pos===4||pos===7)&&previous<pos)celebrate();
    updateTime();
    if(!settings.matches && screens[pos].animate){
      screens[pos].animate([{opacity:.2},{opacity:1}],{duration:260,easing:'ease-out'});
    }
    window.scrollTo(0,0);
    screens[pos].querySelector('h1').focus({preventScroll:true});
  }
  // Cegah ketukan ganda melewati dua layar.
  const move=delta=>{if(performance.now()-lastChange>260)go(pos+delta)};
  all('[data-next]').forEach(b=>b.addEventListener('click',()=>move(1)));
  $('prev').onclick=()=>move(-1);
  $('replay').onclick=()=>{go(0);if(music.readyState>0)music.currentTime=0};
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
    if(pos===0){
      const value=/^\d$/.test(e.key)?e.key:({Backspace:'erase',Delete:'clear',Escape:'clear'})[e.key];
      if(value){e.preventDefault();if(!e.repeat)press(value)}
    }else if(pos===6 && ['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();photoChange(e.key==='ArrowRight'?1:-1);
    }else if(e.key==='Escape'&&!zoom.open&&!e.repeat)move(-1);
  });
  decorate();
})();
