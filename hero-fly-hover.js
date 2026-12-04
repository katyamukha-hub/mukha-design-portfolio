(() => {
  const fly = document.querySelector('.hero__mukha');
  if (!fly) return;
  const events = new AbortController();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let suspended = false;
  let spin = null;

  const stop = () => {
    spin?.cancel();
    spin = null;
  };
  fly.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch' || spin || suspended || reducedMotion.matches ||
        !document.body.classList.contains('is-fly-complete')) return;
    const animation = fly.animate([
      { rotate: '0deg', offset: 0, easing: 'cubic-bezier(.45,0,.7,1)' },
      { rotate: '-10deg', offset: .14, easing: 'cubic-bezier(.35,0,.2,1)' },
      { rotate: '368deg', offset: .84, easing: 'cubic-bezier(.22,1,.36,1)' },
      { rotate: '360deg', offset: 1 }
    ], { duration: 1100, iterations: 1 });
    spin = animation;
    animation.finished.then(() => {
      if (spin === animation) spin = null;
    }, () => {
      if (spin === animation) spin = null;
    });
  }, { signal: events.signal });
  window.addEventListener('avalike:leaving-home', event => {
    suspended = true;
    stop();
    if (!event.detail?.reversible) events.abort();
  }, { signal: events.signal });
  window.addEventListener('avalike:returned-home', () => { suspended = false; }, { signal: events.signal });
  window.addEventListener('blur', stop, { signal: events.signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }, { signal: events.signal });
  reducedMotion.addEventListener('change', stop, { signal: events.signal });
})();
