// Start only visible clips. Do not undo an explicit pause or a scrub to a frame.
const go2Playback = (() => {
  const entries = new Map();
  function load(v, file = v.dataset.src) {
    if (file && file !== v.getAttribute('src')) {
      v.src = file;
      v.load();
    }
  }
  function pauseForScroll(v) {
    const state = entries.get(v);
    if (!v.paused && !v.ended) {
      state.pausing = true;
      v.pause();
    }
  }
  function play(v) {
    const state = entries.get(v);
    if (state) state.manual = false;
    v.muted = true;
    const result = v.play();
    if (result) result.catch(error => {
      if (error.name !== 'AbortError') {
        if (!v.closest('.go2-v16')) v.controls = true;
        state?.blocked?.();
      }
    });
  }
  function update(v, state) {
    if (!state.visible || document.hidden) {
      pauseForScroll(v);
    } else if (!state.manual && v.paused && !v.ended) {
      load(v);
      play(v);
    }
  }
  const observer = 'IntersectionObserver' in window && new IntersectionObserver(changes => {
    for (const e of changes) {
      const state = entries.get(e.target);
      state.visible = e.isIntersecting && e.intersectionRatio >= 0.45;
      update(e.target, state);
    }
  }, {threshold:[0, .45]});
  function watch(v, blocked) {
    const state = {manual:false, pausing:false, visible:!observer, blocked};
    entries.set(v, state);
    v.muted = v.defaultMuted = v.playsInline = true;
    v.addEventListener('play', () => {
      state.manual = false;
      if (document.hidden) pauseForScroll(v);
    });
    v.addEventListener('pause', () => {
      if (state.pausing) state.pausing = false;
      else if (!v.ended && v.paused) state.manual = true;
    });
    v.addEventListener('pointerdown', () => load(v), {once:true});
    if (observer) observer.observe(v); else update(v,state);
  }
  document.addEventListener('visibilitychange', () => entries.forEach((state,v) => update(v,state)));
  function hold(v) { entries.get(v).manual = true; v.pause(); }
  return {watch, load, play, hold};
})();
const go2Card = document.querySelector('.go2-v16');
if (go2Card) {
  const video = go2Card.querySelector('video');
  const toggle = go2Card.querySelector('button');
  const updateButton = () => {
    toggle.textContent = video.paused ? '播放预览' : '暂停预览';
    toggle.setAttribute('aria-label', toggle.textContent+' · Go2');
  };
  video.addEventListener('play',updateButton);
  video.addEventListener('pause',updateButton);
  toggle.addEventListener('click', () => {
    if (video.paused) {
      go2Playback.load(video);
      go2Playback.play(video);
    } else go2Playback.hold(video);
  });
  go2Playback.watch(video,updateButton);
}
