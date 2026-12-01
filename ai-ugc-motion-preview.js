/* AI UGC moving cover previews. Original artwork and Frame.io links stay intact. */
(() => {
  'use strict';
  const section=document.getElementById('ai-ugc-ads');
  const carousel=section?.querySelector('[data-carousel="ai-ugc-ads"]');
  if(!carousel||section.dataset.ugcMotionInitialized==='true')return;
  section.dataset.ugcMotionInitialized='true';
  section.classList.add('nw-ugc-enhanced');
  const slides=[...carousel.querySelectorAll('.slide')];
  if(!slides.length)return;
  slides.forEach(slide=>{
    const screen=slide.querySelector('.screen');
    const img=screen?.querySelector('img.thumbnail');
    if(!screen||!img)return;
    const backdrop=img.cloneNode(false);
    backdrop.className='nw-ugc-backdrop';
    backdrop.alt='';
    backdrop.setAttribute('aria-hidden','true');
    backdrop.setAttribute('loading','lazy');
    backdrop.removeAttribute('onerror');
    backdrop.style.cssText='';
    screen.insertBefore(backdrop,img);
    for(const name of ['nw-ugc-light-sweep','nw-ugc-motion-progress']){
      const el=document.createElement('span');
      el.className=name;el.setAttribute('aria-hidden','true');screen.append(el);
    }
  });
  const button=document.createElement('button');
  button.className='nw-ugc-motion-toggle';
  button.type='button';
  const dots=section.querySelector('[data-dots="ai-ugc-ads"]');
  (dots||carousel).after(button);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const dialog=document.getElementById('portfolio-video-dialog');
  let visible=false,paused=false,manualMotion=false;
  function refresh(){
    const active=carousel.querySelector('.slide.show');
    const allow=!paused&&visible&&!document.hidden&&!dialog?.open&&(!reduced.matches||manualMotion);
    slides.forEach(slide=>{
      const should=allow&&slide===active;
      if(slide.classList.contains('nw-ugc-playing')!==should)slide.classList.toggle('nw-ugc-playing',should);
    });
    const label=paused||(reduced.matches&&!manualMotion)?'Play moving preview':'Pause moving preview';
    button.textContent=label;
    button.setAttribute('aria-label',label+' for AI UGC ads');
    button.setAttribute('aria-pressed',String(paused));
    section.classList.toggle('nw-ugc-manual-motion',manualMotion);
  }
  button.addEventListener('click',()=>{
    if(paused){paused=false;manualMotion=true;}
    else if(reduced.matches&&!manualMotion){manualMotion=true;}
    else paused=true;
    refresh();
  });
  const observer=new MutationObserver(refresh);
  slides.forEach(slide=>observer.observe(slide,{attributes:true,attributeFilter:['class']}));
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>{
      const e=entries[0];visible=e.isIntersecting&&e.intersectionRatio>=.18;refresh();
    },{threshold:[0,.18,.45]}).observe(carousel);
  }else{visible=true;}
  reduced.addEventListener?.('change',()=>{manualMotion=false;refresh();});
  document.addEventListener('visibilitychange',refresh);
  dialog?.addEventListener('close',refresh);
  dialog?.addEventListener('toggle',refresh);
  refresh();
})();