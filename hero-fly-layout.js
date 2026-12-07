(() => {
  const hero = document.querySelector('.hero');
  const fly = hero?.querySelector('.hero__mukha');
  const intro = hero?.querySelector('.hero__intro');
  if (!fly || !intro) return;
  const events = new AbortController();
  let suspended = false;
  let frame = 0;
  const fit = () => {
    frame = 0;
    if (suspended || !hero.isConnected) return;
    const mobile = innerWidth <= 700;
    if (mobile) {
      for (const property of ['left', 'margin', 'translate']) fly.style.removeProperty(property);
      intro.style.removeProperty('left');
    } else {
      const menuLinks = hero.querySelectorAll('.hero__nav a');
      const anchor = menuLinks[innerWidth < 1000 ? 1 : 2];
      if (innerWidth >= 1600) {
        intro.style.left = getComputedStyle(hero).paddingLeft;
      } else if (anchor) {
        intro.style.left = `${anchor.getBoundingClientRect().left - hero.getBoundingClientRect().left}px`;
      }
      fly.style.margin = '0';
      fly.style.translate = 'none';
    }
    // Use layout coordinates so entrance and scroll transforms do not affect placement.
    const copyStyle = getComputedStyle(intro);
    const flyStyle = getComputedStyle(fly);
    const top = parseFloat(copyStyle.top) + (parseFloat(copyStyle.marginTop) || 0);
    const left = parseFloat(copyStyle.left) + (parseFloat(copyStyle.marginLeft) || 0);
    fly.style.top = `${top - (mobile ? 20 : 0) - parseFloat(flyStyle.height)}px`;
    if (!mobile) fly.style.left = `${left - 20 - parseFloat(flyStyle.width)}px`;
  };
  const schedule = () => { if (!frame && !suspended) frame = requestAnimationFrame(fit); };
  window.addEventListener('resize', schedule, { passive: true, signal: events.signal });
  window.addEventListener('avalike:leaving-home', event => {
    suspended = true;
    cancelAnimationFrame(frame);
    frame = 0;
    if (!event.detail?.reversible) events.abort();
  }, { signal: events.signal });
  window.addEventListener('avalike:returned-home', () => { suspended = false; fit(); }, { signal: events.signal });
  const observer = new ResizeObserver(schedule);
  observer.observe(intro);
  observer.observe(fly);
  events.signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  document.fonts.ready.then(schedule);
  fit();
})();
