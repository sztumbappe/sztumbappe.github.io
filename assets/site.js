(() => {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".nav-links");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.dataset.open !== "true";
      nav.dataset.open = String(open);
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        nav.dataset.open = "false";
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  const images = document.querySelectorAll("[data-lightbox]");
  if (images.length) {
    const dialog = document.createElement("dialog");
    dialog.className = "lightbox";
    dialog.setAttribute("aria-label", "图片预览");
    dialog.innerHTML = '<div class="lightbox-close"><button type="button" aria-label="关闭图片预览">关闭 ×</button></div><img alt="">';
    document.body.append(dialog);
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    images.forEach((button) => button.addEventListener("click", () => {
      const image = button.querySelector("img");
      const preview = dialog.querySelector("img");
      preview.src = image.dataset.full || image.currentSrc || image.src;
      preview.alt = image.alt;
      dialog.showModal();
    }));
  }

  const videos = [...document.querySelectorAll("video[data-autoplay-visible]")];
  if (videos.length && "IntersectionObserver" in window) {
    const playback = new WeakMap();
    const stateFor = (video) => {
      let state = playback.get(video);
      if (!state) {
        state = { visible: false, autoPaused: false, pauseRequested: false, userPaused: false };
        playback.set(video, state);
        video.muted = true;
        video.addEventListener("pause", () => {
          if (state.pauseRequested) {
            state.pauseRequested = false;
          } else if (!video.ended) {
            state.userPaused = true;
          }
        });
        video.addEventListener("play", () => {
          state.userPaused = false;
          state.autoPaused = false;
        });
      }
      return state;
    };
    const pauseAutomatically = (video, state) => {
      if (video.paused || video.ended) return;
      state.autoPaused = true;
      state.pauseRequested = true;
      video.pause();
    };
    const playWhenAllowed = (video, state) => {
      if (!state.visible || document.hidden || state.userPaused || video.ended) return;
      const result = video.play();
      if (result && typeof result.catch === "function") result.catch(() => {});
    };
    videos.forEach((video) => stateFor(video));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video = entry.target;
        const state = stateFor(video);
        state.visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
        if (state.visible) {
          if (state.autoPaused) state.autoPaused = false;
          playWhenAllowed(video, state);
        } else {
          pauseAutomatically(video, state);
        }
      });
    }, { threshold: 0.5 });
    videos.forEach((video) => observer.observe(video));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        videos.forEach((video) => pauseAutomatically(video, stateFor(video)));
      } else {
        videos.forEach((video) => playWhenAllowed(video, stateFor(video)));
      }
    });
  }

})();
;(()=>{
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const save=(k,v)=>{try{localStorage.setItem('kai-'+k,v)}catch{}}
const read=k=>{try{return localStorage.getItem('kai-'+k)}catch{return null}}
const theme=$('#theme'),root=document.documentElement
function update(){theme.textContent=root.dataset.theme==='light'?'☾':'☼'}
theme.onclick=()=>{root.dataset.theme=root.dataset.theme==='light'?'dark':'light';save('theme',root.dataset.theme);update()};update()
const search=$('#search')
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(search)search.focus();else location.assign('/library/#search')}})
const reel=$('.reel video')
if(reel){
const films=[
['g1-locomotion-outdoor','g1-locomotion-cover.jpg','g1-locomotion','G1 真机上楼 · 现场随行保护'],
['go2-stairs-15cm','go2-stairs-15cm.png','go2','Go2 台阶越障 · Isaac Lab 仿真'],
['quadruped-100m','quadruped-100m-poster.jpg','quadruped','仿生足式机器人 · 赛场实机']]
const fallback=new Image()
fallback.hidden=true;reel.after(fallback)
function showPoster(){fallback.src=reel.poster;fallback.alt=$('#caption').textContent;reel.hidden=true;fallback.hidden=false}
reel.addEventListener('error',showPoster)
if(reel.error)showPoster()
const firstFilm=reel.src;let i=0
all('.reel button').forEach((btn,j)=>btn.onclick=()=>{
i=(i+(j?1:2))%3
const [film,poster,project,title]=films[i]
reel.hidden=false;fallback.hidden=true;reel.poster='/assets/'+poster;reel.src=i===0?firstFilm:'/assets/'+film+'.mp4'
$('#caption').href='/projects/'+project+'/';$('#caption').textContent=title
$('#counter').textContent='0'+(i+1)+' / 03';reel.play().catch(()=>{})
})
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)reel.play().catch(()=>{})
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)reel.pause()}).observe(reel)
}
let bookmarks={}
try{bookmarks=JSON.parse(read('saved')||'{}')}catch{}
const path=location.pathname
function add(box,title,url){
if(!/^\/(library|blog|projects)\/[a-z0-9-]+\/$/.test(url))return
const a=document.createElement('a');a.textContent=title;a.href=url;box.append(a)}
if(search){
const fav=$('#favorites')
for(const [url,name] of Object.entries(bookmarks))add(fav,name,url)
if(!fav.childElementCount)fav.textContent='阅读专题或文章时，点击「收藏」即可在此查看。'
try{const [name,url]=JSON.parse(read('last'));add($('#resume'),'继续阅读　'+name+' →',url)}catch{}
let data
async function find(){
const box=$('#results'),q=search.value.toLowerCase().trim()
$('#browse').hidden=!!q;box.replaceChildren();if(!q)return
try{
data??=await fetch('/library/search.json').then(r=>r.json())
if(search.value.toLowerCase().trim()!==q)return
box.replaceChildren()
for(const [t,u,s] of data){const k=s.toLowerCase().indexOf(q);if(k>=0)add(box,t+'　·　'+s.slice(Math.max(0,k-15),k+32)+'…',u)}
if(!box.childElementCount)box.textContent='没有找到相关内容，请换个关键词。'
}catch{box.textContent='索引加载失败，请刷新重试。'}}
search.oninput=find
if(location.hash==='#search')search.focus()
}
all('table').forEach(t=>{const w=document.createElement('div');w.className='tablewrap';t.before(w);w.append(t)})
const article=$('article.prose')
if(!article||!/^\/(blog|library)\//.test(path))return
const heading=$('h1').textContent, toc=$('.article-toc')||$('.detail-aside')
let pos=Number(read(path))||0
save('last',JSON.stringify([heading,path]))
const panel=document.createElement('div');panel.className='reading';article.prepend(panel)
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;panel.append(b);return b}
const fav=button(bookmarks[path]?'已收藏':'收藏',()=>{if(bookmarks[path])delete bookmarks[path];else bookmarks[path]=heading;save('saved',JSON.stringify(bookmarks));fav.textContent=bookmarks[path]?'已收藏':'收藏'})
const focus=button('专注阅读',()=>{focus.textContent=document.body.classList.toggle('focus')?'退出专注':'专注阅读'})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('focus'))focus.click()})
if(pos>150&&!location.hash){const resume=button('回到上次位置',()=>{window.scrollTo(0,pos);resume.remove()})}
if(matchMedia('(max-width:980px)').matches&&$('.shelf'))$('.shelf').open=false
if(toc&&matchMedia('(max-width:760px)').matches){
 const d=document.createElement('details');d.className='article-toc';d.innerHTML='<summary>本文目录</summary>';toc.replaceWith(d);d.append(...toc.children)
 d.addEventListener('click',e=>{if(e.target.closest('a'))d.open=false})
}
const progress=document.createElement('div');progress.id='progress';document.body.append(progress)
const links=all('.article-toc nav a,.detail-aside a').filter(a=>a.hash&&document.getElementById(a.hash.slice(1)))
function track(){
progress.style.width=Math.min(100,100*scrollY/Math.max(1,root.scrollHeight-innerHeight))+'%'
let here=links.filter(a=>document.getElementById(a.hash.slice(1)).getBoundingClientRect().top<=145).pop()
links.forEach(a=>a.classList.toggle('current',a===here))
}
window.addEventListener('scroll',track,{passive:true});track()
let timer;window.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(()=>save(path,String(scrollY)),180)},{passive:true})
all('pre').forEach(pre=>{const btn=document.createElement('button');btn.className='copy';btn.textContent='复制代码';btn.onclick=async()=>{try{await navigator.clipboard.writeText(pre.innerText);btn.textContent='已复制'}catch{btn.textContent='请手动复制'}};pre.before(btn)})
})()
