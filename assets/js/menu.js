/* Accessible mobile menu drawer (<= 960px): aria-expanded, Escape + backdrop close, focus trap, body scroll lock. */
(function(){
  const btn=document.getElementById('menuBtn'), menu=document.getElementById('mobileMenu');
  if(!btn||!menu) return;
  const panel=menu.querySelector('.mmenu-panel');
  let lastFocus=null, scrollY0=0;
  const focusables=()=>[...panel.querySelectorAll('a[href],button:not([disabled])')].filter(el=>el.offsetParent!==null);
  function lock(){
    scrollY0=window.scrollY;
    document.documentElement.classList.add('menu-open');
    document.body.classList.add('menu-open');
    if(window.__lenis) window.__lenis.stop();
  }
  function unlock(){
    document.documentElement.classList.remove('menu-open');
    document.body.classList.remove('menu-open');
    if(window.__lenis) window.__lenis.start();
  }
  function open(){
    if(!menu.hidden && menu.classList.contains('open')) return;
    lastFocus=document.activeElement;
    menu.hidden=false;
    // force reflow so the transition runs
    void menu.offsetWidth;
    menu.classList.add('open');
    btn.setAttribute('aria-expanded','true');
    btn.setAttribute('aria-label','Close menu');
    lock();
    const f=focusables(); (f[0]||panel).focus({preventScroll:true});
  }
  function close(restore){
    if(menu.hidden) return;
    menu.classList.remove('open');
    btn.setAttribute('aria-expanded','false');
    btn.setAttribute('aria-label','Open menu');
    unlock();
    const done=()=>{ menu.hidden=true; };
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) done(); else setTimeout(done,260);
    if(restore!==false) (lastFocus||btn).focus({preventScroll:true});
  }
  btn.addEventListener('click',()=>{ (btn.getAttribute('aria-expanded')==='true') ? close() : open(); });
  menu.addEventListener('click',e=>{
    const c=e.target.closest('[data-menu-close]');
    if(c){ close(); return; }
    const a=e.target.closest('a[href]');
    if(a){ close(false); }
  });
  document.addEventListener('keydown',e=>{
    if(menu.hidden) return;
    if(e.key==='Escape'){ e.preventDefault(); close(); return; }
    if(e.key==='Tab'){
      const f=focusables(); if(!f.length) return;
      const first=f[0], last=f[f.length-1];
      if(e.shiftKey && (document.activeElement===first || !panel.contains(document.activeElement))){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
    }
  });
  const mq=matchMedia('(min-width: 961px)');
  const onWide=e=>{ if(e.matches) close(false); };
  mq.addEventListener ? mq.addEventListener('change',onWide) : mq.addListener(onWide);
})();
