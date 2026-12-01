/* Nathaniel Works — scroll-aware moving gallery covers.
   Actual muted video for hosted MP4s, YouTube embeds for YouTube,
   animated cover motion for projects only linked on third-party sites. */
(() => {
  'use strict';
  const lists=[...document.querySelectorAll('.carousel[data-carousel]')].filter(c=>c.querySelector('.slide .screen img.thumbnail'));
  if(!lists.length)return;
  const dialog=document.getElementById('portfolio-video-dialog');
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData=Boolean(navigator.connection?.saveData);
  const states=lists.map(carousel=>({carousel,slide:null,video:null,iframe:null}));
  let active=null,activeSlide=null,scheduled=false;
  const enabled=()=>!document.hidden&&!reduce.matches&&!saveData&&!dialog?.open;
  const youtubeId=slide=>{
    try{
      const url=new URL(slide.href,document.baseURI);
      if(!['www.youtube.com','youtube.com','m.youtube.com','youtu.be'].includes(url.hostname))return '';
      const id=url.hostname==='youtu.be'?url.pathname.slice(1):url.pathname.startsWith('/shorts/')?url.pathname.split('/')[2]:url.searchParams.get('v');
      return /^[a-zA-Z0-9_-]{11}$/.test(id||'')?id:'';
    }catch(_){return ''}
  };
  function accents(slide){
    const screen=slide.querySelector('.screen');
    if(!screen||screen.querySelector('.nw-preview-scan'))return;
    for(const kind of ['scan','progress']){
      const el=document.createElement('span');
      el.className='nw-preview-'+kind;
      el.setAttribute('aria-hidden','true');
      screen.append(el);
    }
  }
  function stop(state){
    if(!state?.slide)return;
    state.slide.classList.remove('nw-motion-ready','nw-live-video-playing');
    if(state.video){state.video.pause();state.video.hidden=true;}
    if(state.iframe){state.iframe.remove();state.iframe=null;}
    state.slide=null;
    state.video=null;
  }
  function nativeVideo(state,slide,path){
    let video=slide.querySelector('video.nw-card-preview');
    if(!video){
      video=document.createElement('video');
      video.className='nw-card-preview';
      video.muted=true;video.defaultMuted=true;video.playsInline=true;
      video.preload='none';video.loop=false;video.tabIndex=-1;
      video.setAttribute('muted','');video.setAttribute('playsinline','');
      video.setAttribute('aria-hidden','true');
      (slide.querySelector('.screen .play')||slide.querySelector('.screen').lastChild).before(video);
      video.addEventListener('loadedmetadata',()=>{
        if(Number.isFinite(video.duration)&&video.duration>3)video.currentTime=.7;
      });
      video.addEventListener('timeupdate',()=>{
        if(video.duration>3&&video.currentTime>=Math.min(9.7,video.duration-.1))video.currentTime=.7;
      });
      video.addEventListener('playing',()=>{
        if(state.slide===slide&&enabled()){slide.classList.add('nw-live-video-playing');video.hidden=false;}
        else video.pause();
      });
      video.addEventListener('error',()=>{slide.classList.remove('nw-live-video-playing');video.hidden=true;});
    }
    state.video=video;
    if(!video.getAttribute('src')){video.src=path;video.load();}
    video.hidden=false;
    video.play().catch(()=>{slide.classList.remove('nw-live-video-playing');video.hidden=true;});
  }
  function youtubeVideo(state,slide,id){
    const screen=slide.querySelector('.screen');
    const iframe=document.createElement('iframe');
    iframe.className='nw-youtube-preview';
    iframe.title='Muted YouTube video preview';
    iframe.tabIndex=-1;iframe.loading='eager';
    iframe.allow='autoplay; encrypted-media; picture-in-picture';
    iframe.referrerPolicy='strict-origin-when-cross-origin';
    iframe.setAttribute('aria-hidden','true');
    iframe.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&mute=1&controls=0&playsinline=1&loop=1&playlist='+id+'&rel=0&iv_load_policy=3';
    iframe.addEventListener('load',()=>{
      if(state.slide===slide&&enabled())slide.classList.add('nw-live-video-playing');
    });
    const icon=screen.querySelector('.play');
    if(icon)icon.before(iframe);else screen.append(iframe);
    state.iframe=iframe;
  }
  function start(state,slide){
    state.slide=slide;
    slide.classList.add('nw-motion-ready');
    accents(slide);
    const source=slide.dataset.video;
    if(source&&/\.(mp4|m4v|webm)(?:$|[?#])/i.test(source)){nativeVideo(state,slide,source);return;}
    const id=youtubeId(slide);
    if(id)youtubeVideo(state,slide,id);
    // External-only Frame.io, Facebook and TikTok slides use an animated
    // existing thumbnail, never a fabricated video clip.
  }
  function choose(){
    if(!enabled())return null;
    let selection=null,score=-Infinity;
    for(const state of states){
      const r=state.carousel.getBoundingClientRect();
      const visible=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
      if(visible<Math.min(r.height*.24,130))continue;
      const slide=state.carousel.querySelector('.slide.show');
      if(!slide||!slide.querySelector('.screen .thumbnail'))continue;
      const center=(r.top+r.bottom)/2;
      const n=visible/Math.max(r.height,1)-Math.abs(center-innerHeight*.5)/Math.max(innerHeight,1)*.18;
      if(n>score){score=n;selection={state,slide};}
    }
    return selection;
  }
  function sync(){
    scheduled=false;
    const pick=choose();
    if(pick?.state===active&&pick?.slide===activeSlide)return;
    if(active)stop(active);
    active=pick?.state||null;
    activeSlide=pick?.slide||null;
    if(pick)start(pick.state,pick.slide);
  }
  function schedule(){
    if(!scheduled){scheduled=true;requestAnimationFrame(sync);}
  }
  for(const state of states){
    state.carousel.classList.add('nw-moving-carousel');
    const observer=new MutationObserver(schedule);
    state.carousel.querySelectorAll('.slide').forEach(s=>observer.observe(s,{attributes:true,attributeFilter:['class']}));
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  document.addEventListener('visibilitychange',schedule);
  dialog?.addEventListener('close',schedule);
  dialog?.addEventListener('toggle',schedule);
  reduce.addEventListener?.('change',schedule);
  schedule();
})();