'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)], root=document.documentElement;
const light=()=>root.dataset.theme==='light';
function applyTheme(){
  $('#theme').textContent=light()?'☾':'☼';
  for(const el of all('.system')) el.src='media/architecture'+(light()?'-light':'')+'.svg';
}
applyTheme();
$('#theme').onclick=()=>{
  root.dataset.theme=light()?'dark':'light';
  try{localStorage.setItem('kai-theme',root.dataset.theme)}catch{}
  applyTheme();window.dispatchEvent(new Event('resize'));
};
function menu(state){$('#menu').classList.toggle('open',state);$('#hamb').setAttribute('aria-expanded',state)}
$('#hamb').onclick=()=>menu(!$('#menu').classList.contains('open'));
$('#menu').onclick=()=>menu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const source = go2Playback.load, playVideo = go2Playback.play;
for(const v of all('video')){
  v.addEventListener('error',()=>{
    if(!v.src||v.nextElementSibling?.classList.contains('mp4fallback'))return;
    const a=document.createElement('a');a.className='mp4fallback';a.href=v.getAttribute('src');a.textContent='打开原始 MP4 ↗';
    v.insertAdjacentElement('afterend',a);
  });
  v.addEventListener('loadeddata',()=>{if(v.nextElementSibling?.classList.contains('mp4fallback'))v.nextElementSibling.remove()});
}
if($('#mainfilm'))init();
function init(){
  const main=$('#mainfilm'),tele=$('#tele'),d=replay,events=all('.events button');
  let mode='compare',pending=null,time=4.62,callback=0,active=-1;
  const jumpTo=id=>$(id).scrollIntoView({block:'start',behavior:'instant'});
  // PTS 0 is the pose at the end of the first 20 ms control period.
  // The side-by-side clip starts at frame 230 of each source.
  const startFrame=()=>mode==='compare'?230:0;
  const simTime=()=>Math.min(2117,startFrame()+Math.floor(tele.currentTime*50+1e-5)+1)/50;
  const limit=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function mainPlay(t){
    source(main);main.currentTime=t;main.controls=true;$('#start').hidden=true;playVideo(main);
    markTerrain(t);jumpTo('#cinema');
  }
  $('#start').onclick=()=>mainPlay(0);
  for(const el of all('[data-time]'))el.onclick=()=>mainPlay(+el.dataset.time);
  function markTerrain(t){
    const i=d.events.findLastIndex(x=>x[1]<=t+.001);
    if(i===active)return;active=i;
    all('.terrain').forEach((el,k)=>el.classList.toggle('active',i===k));
    $('#where').textContent=i===6?'末平台 · 检查停稳':'正在回放  /  '+all('.terrain')[i]?.querySelector('strong')?.textContent;
  }
  main.ontimeupdate=()=>markTerrain(main.currentTime);
  main.addEventListener('play',()=>{ main.controls = true; $('#start').hidden = true });
  tele.addEventListener('play',()=>{ tele.controls = true; $('.labstart').hidden = true });
  for (const v of all('video')) go2Playback.watch(v);
  for(const n of all('[data-detail]'))n.onclick=()=>{document.getElementById(n.dataset.detail).open=true};
  let zoom=1;
  const art=$('#art');
  function scale(f){
    zoom=limit(f,1,5);$('.pan img').style.width=(100*zoom)+'%';$('#reset').textContent=Math.round(zoom*100)+'%';
    $('#minus').disabled=zoom===1;$('#plus').disabled=zoom===5;
  }
  $('#openArt').onclick=()=>{art.showModal();scale(innerWidth<760?2.5:1);$('.pan').scrollTo(0,0)};
  $('#close').onclick=()=>art.close();
  $('#minus').onclick=()=>scale(zoom-.5);$('#plus').onclick=()=>scale(zoom+.5);$('#reset').onclick=()=>scale(1);
  art.onclick=e=>{if(e.target===art)art.close()};
  function perf(scene){
    const a=d.perf[scene],labels=['V15 原版','V16 保持版','低时延试验版'];
    $('#timing').innerHTML=a.map((x,j)=>'<div class="timing"><span>'+labels[j]+'</span><div class="track"><i style="width:'+x.ms_p95/1.2+'%"></i></div><b>'+x.ms_p95.toFixed(2)+'</b></div>').join('');
    $('#late').textContent='场景 '+scene+'　·　保持版有 '+a[1].over20ms+'/'+a[1].n+' 个周期超过 20 ms，其中 '+a[1].replan_late+' 个处于重规划。低时延试验版仍有 '+a[2].over20ms+'/'+a[2].n+' 个周期超时。';
    $('#worst').textContent='最长耗时分别为 '+a.map((x,i)=>labels[i]+' '+x.ms_max.toFixed(2)+' ms').join('、')+'，三个版本都没有达到全周期 20 ms 内完成控制的要求。';
    all('[data-test]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.test===scene));
  }
  all('[data-test]').forEach(el=>el.onclick=()=>perf(el.dataset.test));perf('860003');
  const forceNames=['左前','右前','左后','右后'];
  $('#loads').innerHTML=forceNames.map(n=>'<div class="force"><span>'+n+'</span><div class="track"><i></i></div><b></b></div>').join('');
  const force=all('.force'),clock=$('#clock'),speed=$('#speed'),count=$('#count'),receive=$('#receive'),moment=$('#moment'),scrub=$('#scrub');
  const c=(el)=>{
    const w=el.clientWidth,h=el.clientHeight,r=Math.min(devicePixelRatio||1,2);
    if(el.width!==Math.round(w*r)||el.height!==Math.round(h*r)){el.width=Math.round(w*r);el.height=Math.round(h*r)}
    let g=el.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);return {g,w,h}
  };
  let colors;
  function palette(){
    let css=getComputedStyle(root);
    colors=Object.fromEntries(['green','muted','text','ochre','blue','raised','line','panel','bg'].map(k=>[k,css.getPropertyValue('--'+k)]));
  }
  function map(i,observationTick){
    const {g,w,h}=c($('#map')),q=d.trajectory[i],s=Math.min(w/2.80,h/1.28);
    const X=x=>w*.29+(x-q[0])*s,Y=y=>h*.5-y*s;
    g.fillStyle=colors.bg;g.fillRect(0,0,w,h);
    const boxes=d.map.findLast(b=>b[0]<=observationTick)[1];
    for(let [x,y,z,a,b] of boxes){
      const left=X(x-a/2),top=Y(y+b/2);if(left>w||left+a*s<0)continue;
      g.fillStyle=colors.blue;g.globalAlpha=z<-.04?.16:.30;g.fillRect(left,top,a*s,b*s);g.globalAlpha=.88;g.strokeStyle=colors.blue;g.lineWidth=1;g.strokeRect(left,top,a*s,b*s);
    }
    g.globalAlpha=1;g.strokeStyle=colors.text;g.lineWidth=2;
    g.beginPath();g.moveTo(X(q[0]-.19),Y(q[1]));g.lineTo(X(q[0]+.19),Y(q[1]));g.lineTo(X(q[0]+.125),Y(q[1]+.04));g.stroke();
    for(const [j,[x,y]] of d.foot[i].entries()){
      g.beginPath();g.arc(X(x),Y(y),4.5,0,Math.PI*2);g.fillStyle=colors.bg;g.fill();g.lineWidth=2;g.strokeStyle=d.load[i][j]>1?colors.ochre:colors.text;g.stroke();
      if(d.load[i][j]>1){g.fillStyle=colors.ochre;g.fill()}
    }
  }
  function graph(t){
    const {g,w,h}=c($('#chart')),X=x=>38+(x-5)*(w-58)/4,Y=y=>h-27-y*(h-48)/1.5;
    g.fillStyle=colors.green;g.globalAlpha=.075;g.fillRect(X(6.1),15,X(7.1)-X(6.1),h-42);g.globalAlpha=1;
    g.font='11px monospace';g.textAlign='right';
    for(let v=0;v<1.51;v+=.5){
      g.fillStyle=colors.muted;g.fillText(v.toFixed(1),28,Y(v)+4);g.fillStyle=colors.line;g.fillRect(X(5),Y(v),X(9)-X(5),1)
    }
    g.textAlign='center';g.fillStyle=colors.muted;
    for(let x=5;x<=9;x+=w<580?1:.5)g.fillText(x.toFixed(1)+'s',X(x),h-5);
    for(let [data,color,dash] of [[d.before,colors.blue,[6,4]],[d.after,colors.green,[]]]){
      g.setLineDash(dash);g.beginPath();g.strokeStyle=color;g.lineWidth=2.2;
      for(let j=249;j<450;j++)g.lineTo(X(.02*(j+1)),Y(data[j]));g.stroke()
    }
    if(t>=5&&t<=9){
      g.fillStyle=colors.text;g.fillRect(X(t)-.75,10,1.5,h-36);
      for(let [a,color] of [[d.before,colors.blue],[d.after,colors.green]]){
        const p=t*50-1,i=Math.floor(p+1e-6),v=a[i]+(a[i+1]-a[i])*(p-i);
        g.beginPath();g.arc(X(t),Y(v),4,0,Math.PI*2);g.fillStyle=color;g.fill();g.strokeStyle=colors.panel;g.lineWidth=1.5;g.stroke()
      }
    }
  }
  function draw(t){
    time=t;
    const tick=Math.round(t*50),i=limit(tick-1,0,d.rows.length-1);
    clock.textContent=t.toFixed(2)+' s';speed.textContent=d.after[i].toFixed(2)+' m/s';count.textContent=d.rows[i]+' / 60';
    force.forEach((el,k)=>{let f=d.load[i][k];el.querySelector('b').textContent=f.toFixed(1);el.querySelector('i').style.width=Math.min(100,f/2)+'%'});
    const n=k=>d.frames[k].filter(x=>x<=tick).length;
    moment.textContent=t<5.5?'连续缺口':t<6.1?'接近首处分岔':t<6.5?'第三排缺测，开始减速':t<7.1?'减速等待新测量':t<7.2255?'三排确认，选择左侧':t<7.405?'开始向左侧摆脚':t<8?'左侧支点首次有效承重':t>=40.175?'抵达末平台，检查停稳':d.events.findLast(a=>a[1]<=t)[0]+' · 继续前进';
    receive.textContent=t>=6.1&&t<8?'补测窗口已接收深度 '+n('depth')+' 帧、雷达 '+n('lidar')+' 帧':'仿真轨迹 · 50 Hz 采样';
    events.forEach((b,j)=>b.classList.toggle('current',t>=+b.dataset.at-.001&&t<(j===3?7.41:+events[j+1].dataset.at-.001)));
    scrub.value=limit(t,5,9);
    map(i,tick);graph(t);
  }
  function seek(t,pair,play=false){
    mode=pair?'compare':'route';
    const path='media/'+mode+'.mp4';
    go2Playback.hold(tele);
    tele.dataset.src=path;
    tele.setAttribute('aria-label',pair?'V15 与 V16 双屏运动回放':'V16 全程运动回放');
    tele.controls=true;$('.labstart').hidden=true;
    $('.compareLabels').hidden=!pair;$('#pair').setAttribute('aria-pressed',pair);$('#full').setAttribute('aria-pressed',!pair);
    tele.poster=pair?'media/dual.jpg':'media/single.jpg';
    const frame=limit(Math.ceil(t*50-1e-5)-1-startFrame(),0,pair?469:2116);
    const pos=frame/50,stamp=(startFrame()+frame+1)/50;
    draw(stamp);
    pending={pos,play,stamp};
    source(tele,path);if(tele.readyState>=1)applySeek();
  }
  function applySeek(){
    if(!pending)return;
    let {pos,play,stamp}=pending;pending=null;tele.currentTime=pos;
    draw(stamp);if(play)playVideo(tele)
  }
  const isPair=()=>mode==='compare';
  tele.onloadedmetadata=applySeek;
  tele.onseeked=()=>{if(!pending)draw(simTime())};
  tele.ontimeupdate=()=>{if(!tele.seeking&&!pending&&tele.paused)draw(simTime())};
  function sync(){
    if(tele.paused||tele.ended)return;
    if(!pending&&!tele.seeking&&time!==simTime())draw(simTime());
    callback=requestAnimationFrame(sync)
  }
  tele.onpause=()=>{if(!pending&&!tele.seeking&&tele.readyState>=2)draw(simTime())};
  tele.onplay=()=>{$('.labstart').hidden=true;cancelAnimationFrame(callback);sync()};
  $('.labstart').onclick=()=>seek(4.62,true,true);
  tele.onclick=()=>{if(!tele.hasAttribute('src'))seek(4.62,true,true)};
  $('#full').onclick=()=>seek(0,false,true);$('#pair').onclick=()=>seek(4.60,true,true);
  $('#compare').onclick=()=>{jumpTo('#analysis');seek(4.60,true,true)};
  $('#jump').onclick=()=>{jumpTo('#analysis');seek(5.45,true,true)};
  scrub.oninput=()=>seek(+scrub.value,isPair());
  scrub.onclick=()=>{if(!tele.hasAttribute('src')||!tele.paused)seek(+scrub.value,isPair())};
  events.forEach(b=>b.onclick=()=>seek(+b.dataset.at,isPair()));
  window.onresize=()=>{palette();draw(time)};
  palette();draw(time);
  function focusBlock(){
    const el = document.getElementById(location.hash.slice(1));
    if (el?.tagName === 'DETAILS') el.open = true;
  }
  focusBlock();
  window.addEventListener('hashchange',focusBlock);
}
