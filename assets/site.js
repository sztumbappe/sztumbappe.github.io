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
  reel.src = '/assets/g1-locomotion-home-9s.mp4'
  const caption = $('#caption'), counter = $('#counter')
  const films = [
    [reel.src, reel.poster, caption.href, caption.textContent],
    ['/projects/go2/media/teaser.mp4', '/projects/go2/media/cover.jpg', '/projects/go2/', 'Go2 梅花桩越障 · MuJoCo 仿真'],
    ['/assets/quadruped-100m.mp4', '/assets/quadruped-100m-poster.jpg', '/projects/quadruped/', '仿生足式机器人 · 赛场实机']
  ]
  const fallback = new Image()
  fallback.hidden = true
  reel.after(fallback)
  reel.loop = false
  let index = 0, visible = true
  let resume = !matchMedia('(prefers-reduced-motion: reduce)').matches

  function syncPlayback(){
    if(!visible || document.hidden){
      if(!reel.paused && !reel.ended){
        resume = true
        reel.pause()
      }
    } else if(resume && !reel.hidden){
      resume = false
      reel.play().catch(()=>{})
    }
  }
  function advance(step){
    index = (index + step + films.length) % films.length
    const [src, poster, href, title] = films[index]
    fallback.hidden = true
    reel.hidden = false
    reel.poster = poster
    reel.src = src
    caption.href = href
    caption.textContent = title
    counter.textContent = [index + 1, films.length].map(n=>String(n).padStart(2,'0')).join(' / ')
    resume = true
    syncPlayback()
  }
  function showPoster(){
    fallback.src = reel.poster
    fallback.alt = caption.textContent
    reel.hidden = true
    fallback.hidden = false
  }
  reel.addEventListener('error', showPoster)
  if(reel.error) showPoster()
  reel.addEventListener('ended', ()=>advance(1))
  all('.reel button').forEach((btn,j)=>btn.onclick=()=>advance(j ? 1 : -1))
  document.addEventListener('visibilitychange', syncPlayback)
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      visible = entry.isIntersecting
      syncPlayback()
    }).observe($('.reel'))
  } else syncPlayback()
}
const rlPath='/blog/go2-evaluation/', rlTitle='机器人强化学习入门'
for(const link of all('a[href="/blog/go2-evaluation/"]')){
  const card=link.closest('.article-card')
  if(card){
    link.textContent=rlTitle
    card.querySelector('.article-meta').textContent='运动控制 · 强化学习'
    card.querySelector('p').textContent='Go2 已经过墙，为什么还在往前走？从一次仿真读懂奖励、优势估计和 PPO，再看 G1 的训练与部署。'
  }else if(link.closest('article.prose') && link.textContent.includes('四足强化学习训练技巧')){
    link.textContent=link.textContent.replace('四足强化学习训练技巧',rlTitle)
  }
}
let bookmarks={}
try{bookmarks=JSON.parse(read('saved')||'{}')}catch{}
const path=location.pathname
function add(box,title,url){
if(!/^\/(library|blog|projects)\/[a-z0-9-]+\/$/.test(url))return
const a=document.createElement('a');a.textContent=title;a.href=url;box.append(a)}
if(search){
const fav=$('#favorites')
for(const [url,name] of Object.entries(bookmarks))add(fav,url===rlPath?rlTitle:name,url)
if(!fav.childElementCount)fav.textContent='阅读专题或文章时，点击「收藏」即可在此查看。'
try{const [name,url]=JSON.parse(read('last'));add($('#resume'),'继续阅读　'+(url===rlPath?rlTitle:name)+' →',url)}catch{}
const go2Reading=[
  [
    "看不清出口时，Go2 为什么要慢半步？",
    "/blog/go2-v16/",
    "Go2 V16 工程复盘 看不清出口时，Go2 为什么要慢半步？ 回放第一处分岔时，我发现一个容易被视频掩盖的问题。Go2 走完了全程，也在末平台站稳了。但在决定向右迈步的那一刻，它还没看清出口。 仿真 6.50 秒，左侧 V15，右侧 V16。两版从同一起点出发。 看同步对照 → 先判断哪一排信息会改变决定 在早期测试里，我让前两排支撑面保持不变，只交换第三排两根外桩的高度。只看前两排，两个场景就像同一道题，可是出口已经变了。V15 的配对短路线对照中，前两排方案通过 6/24。加入第三排后，几何方案和学习评分方案都通过 24/24。 这个结果改变了我的排查顺序。我先检查决定落脚时到底收到了哪些测量，再检查评分器怎么选。评分器再复杂，也无法从完全相同的前两排输入里辨别后排哪一侧更低。 第一次缺测，给传感器留出时间 在主片路线 860003，V15 到 6.70 秒便选了右侧。再过 0.20 秒，才有足够准确的所选支点记录。机器人走过去了，却无法用这段记录证明它事先看清了三排。 我在 V16 里增加了一个判断。按当前速度继续走，接下来 200 ms 内，三排信息能补齐吗？预测只提供预警，参考时序还要结合入口距离、最近的收包记录和摆脚目标是否锁定来决定。 从 6.10 秒开始，V16 把原本 60 个周期的运动参考平滑延展到 80 个周期。传感器继续按原来的频率工作，机器人多出了 0.40 秒。 6.50 到 6.90 秒，平均前向速度从同一时段 V15 的 1.006 m/s 降到 0.541 m/s。到 7.10 秒，系统收到了触发后新采集的 7 帧深度和 45 帧雷达。确认出口后选择左侧，约 126 ms 后开始摆脚，7.405 秒第一次有效承重。 这段改动用到了监督学习。远区预测、近区几何对照和加入收包历史的近区模型合计做了 500 次参数更新。底层 PPO 和三排评分器保持冻结。20 个近区历史观测中，多看 400 ms 的收包记录只多识别出 1 个持续缺测样本，误报仍有 6 个。单凭网络分数还不足以决定下一步。 第二次缺测，传感器其实已经看到了 在另一条路线 859003，两个孤立的低回波让过滤器连同 220 个主簇点一起丢掉了出口中桩。继续等新帧也可能重复同一个错误。 我改用已有 8 帧深度里的主簇重拟合顶面，再核对左右外桩、多帧一致性和两条路线的可达性。6.70 秒做出了向左的决定，无需延长步时。不过全排几何达到 3 cm 一致性是在 6.90 秒，晚于 6.83 秒的摆脚，早于 7.005 秒的首次承重。 所以我把“决定方向”“全排几何核对完成”和“首次承重”分开记录。36 处分岔都在摆脚前决定方向，其中 34 处也在摆脚前完成了全排几何核对。 给仿真时钟之外的计算也计时 在主片中，7.10 秒那次决策实际花了 90.84 ms 主机时间。126 ms 的摆脚余量按仿真时钟计算。由于回放没有把主机耗时注入执行，拿两个时间直接相减无法得到真机的安全余量。 我分别统计了常规控制和重规划周期。在 2,170 个周期里，120 次超过 20 ms，其中 109 次发生在重规划。我的下一个问题是，远处一块支撑面有轻微变化时，哪些计算可以延后，又有哪些必须赶在下一次触地前完成？ 把远端小更新合并后，主片场景的 P95 降到了 18.39 ms，但独立新路线从 3/4 降到 2/4。一次新增失败先出现右前小腿关节超限，随后才发生非足接触和摔倒。我保留了默认控制版本，把这些失败留作下一轮回归用例。 回到交互回放 → 论文与验证记录 ↗"
  ],
  [
    "Go2 · 七篇论文与工程实践",
    "/projects/go2/",
    "Go2 V16 七篇论文与工程实践  从论文到工程实践 我把论文里的方法拆成能测试的问题，再记录用到了哪一部分、对照结果如何。下面七项都只覆盖原工作的部分内容。 01 Robot Parkour Learning 困难地形探索与课程训练 思路借鉴 我逐步提高障碍高度，检查全身碰撞和后足通过情况。四道 25 cm 栏杆有一次连续通过录像，末栏后由规则接管停稳。没有复现软动力学探索和视觉蒸馏流程。 阅读原文 ↗ 02 Extreme Parkour 感知驱动的复杂地形运动 地形设计 参考变距缺口、错位踏石和横栏的生成方式构造 MuJoCo 路线。早期 V10 在同一条六地形路线上复测 3/3。这里验证的是地形与控制组合，未复现论文的端到端视觉策略。 阅读原文 ↗ 03 JEPLO 教师与学生策略、历史观测编码 模型复用 我用预训练学生策略接收本体历史和模拟激光雷达，做了回放与短程续训。六障碍录像的第三栏起跳和末端停稳仍有外部辅助。没有证据表明短训改善了独立越障能力。 阅读原文 ↗ 04 Residual Reinforcement Learning for Robot Control 在模型控制器上学习残差修正 局部实现 保留模型反馈与安全检查，使用 PPO 做有限修正。V16 沿用冻结的底层策略，主片轨迹记录到非零的修正量。本轮没有新增 PPO 训练，也没有单独测出残差带来的净收益。 阅读原文 ↗ 05 QuadPiPS 离散支撑面与多步落脚规划 局部实现 逐桩保留支撑面，核验三排内两路的连续可达性。V15 配对短图上，两排方案通过 6/24，三排几何与三排学习方案都通过 24/24。现有对照支持增加一排观测，无法单独证明学习评分更优。 阅读原文 ↗ 06 REAL 时序感知与量测可靠性 方法借鉴 用 440 ms 的模拟雷达历史核验前视深度。在 V15 双排深度故障测试里，启用筛选后通过数从 0/12 变为 12/12，同时误拒了 5.80% 的正常区域点。未复现完整网络与滤波系统。 阅读原文 ↗ 07 Learning Feasible Transitions for Efficient Contact Planning 落脚可行性与路径代价 局部实现 用左右两路的仿真结果训练局部评分器。V15 开发验证中判对 23/27 个转移，但把 8 个不安全转移中的 2 个判为安全。因此仍需物理复核，当前没有实现完整的蒙特卡洛树搜索。 阅读原文 ↗"
  ]
]
let data
async function find(){
const box=$('#results'),q=search.value.toLowerCase().trim()
$('#browse').hidden=!!q;box.replaceChildren();if(!q)return
try{
if (!data) {
  const records=await fetch('/library/search.json?v=rl-intro-1').then(r=>r.json())
  data=[...go2Reading, ...records]
}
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

;(() => {
  const honors = document.querySelector('#main > #honors');
  const timeline = document.querySelector('#main > #timeline');
  const articles = document.querySelector('#main > #articles');
  if (honors && timeline && articles) {
    timeline.before(honors);
    timeline.after(articles);
    honors.querySelector('.eyebrow').textContent = '02 / honors';
    articles.querySelector('.eyebrow').textContent = '04 / field notes';
    timeline.querySelector('a[href="#honors"]').textContent = '个人荣誉 ↑';
  }
  const grid = document.querySelector('#articles .article-grid, .library #browse .article-grid');
  if (!grid) return;
  if (!grid.querySelector('a[href="/blog/go2-v16/"]')) {
    grid.insertAdjacentHTML('afterbegin', `<article class="article-card"><div class="article-meta">四足 · 工程复盘</div><h3><a href="/blog/go2-v16/">看不清出口时，Go2 为什么要慢半步？</a></h3><p>从两次分岔缺测入手，结合 V15 与 V16 的同步回放，复盘减速补测、支撑面重建和控制时延。</p></article>`);
  }
  const papers = document.querySelector('.library #papers + .papers');
  if (papers && !papers.querySelector('a[href="/projects/go2/#research"]')) {
    papers.insertAdjacentHTML('afterbegin','<a href="/projects/go2/#research">Go2 · 七篇论文与工程实践</a>');
  }
  const original = document.querySelector('#projects a.project-media[href="/projects/go2/"]')?.closest('article');
  if (!original || original.classList.contains('go2-v16')) return;
  const styles = document.createElement('style');
  styles.textContent = `.go2-v16 .project-media{position:relative;display:block}
.go2-v16 video{display:block;object-fit:cover;width:100%;height:clamp(220px,23vw,315px);background:var(--panel-raised)}
.go2-v16 small{display:block;color:var(--muted);font-size:.8rem;margin-top:.2rem}
.go2-v16 button{cursor:pointer;font:inherit;color:var(--muted);background:transparent;border:1px solid var(--line);border-radius:6px;padding:6px 10px}
.go2-v16 button:hover{color:var(--green);border-color:var(--green-dim)}
@media(max-width:760px){.go2-v16 video{height:auto;aspect-ratio:16/9}}
`;
  document.head.append(styles);
  original.outerHTML = `<article class="project-card go2-v16">
        <a class="project-media" href="/projects/go2/" aria-label="打开 Go2 四足机器人自主越障与运动控制项目详情"><video muted playsinline loop preload="none" aria-label="Go2 梅花桩分岔，8 秒仿真预览" poster="/projects/go2/media/cover.jpg" data-src="/projects/go2/media/teaser.mp4"></video></a>
        <div class="project-body"><div class="project-meta">MUJOCO · ISAAC LAB · PPO</div><h3>Go2 四足机器人自主越障与运动控制</h3><small>Terrain-Aware Quadrupedal Locomotion</small><p>我在 Isaac Lab 中训练四足越障策略，在 MuJoCo 中用多传感器融合重建支撑面，结合多步落脚规划与模型反馈控制完成连续越障。Go2 能在连续地形中局部选路，分岔出口看不清时，先减速补测再迈步。</p><div class="project-foot"><a href="/projects/go2/">项目详情 →</a><button type="button">播放预览</button></div></div>
      </article>`;
  const skills = [...document.querySelectorAll('#stack .skill-list')].find(list =>
    [...list.querySelectorAll('.tag')].some(tag=>tag.textContent==='MuJoCo'));
  if (skills) {
    const existing = new Set([...skills.querySelectorAll('.tag')].map(tag=>tag.textContent));
    for (const item of ['C++','PPO','地形感知','运动规划','多步落脚规划','Sim-to-Sim']) {
      if (existing.has(item)) continue;
      const tag=document.createElement('span');
      tag.className='tag';
      tag.textContent=item;
      skills.append(tag);
    }
  }
  const playback = document.createElement('script');
  playback.src='/projects/go2/playback.js';
  document.head.append(playback);
})();
