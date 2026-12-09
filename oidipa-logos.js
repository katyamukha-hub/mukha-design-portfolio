(() => {
  const card = document.querySelector('[data-logo-slideshow]');
  const logos = [...(card?.querySelectorAll('img') || [])];
  if (logos.length < 2) return;
  const events = new AbortController();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let suspended = false;
  let timer = 0;
  let active = 0;
  const stop = () => { clearTimeout(timer); timer = 0; };
  const schedule = () => {
    stop();
    if (!visible || suspended || document.hidden || reducedMotion.matches) return;
    timer = setTimeout(() => {
      const next = (active + 1) % logos.length;
      if (logos[next].complete && logos[next].naturalWidth > 0) {
        logos[active].classList.remove('is-active');
        logos[active].setAttribute('aria-hidden', 'true');
        active = next;
        logos[active].classList.add('is-active');
        logos[active].removeAttribute('aria-hidden');
      }
      schedule();
    }, 750);
  };
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    schedule();
  });
  observer.observe(card);
  document.addEventListener('visibilitychange', schedule, { signal: events.signal });
  reducedMotion.addEventListener('change', schedule, { signal: events.signal });
  window.addEventListener('avalike:leaving-home', event => {
    suspended = true;
    stop();
    if (!event.detail?.reversible) events.abort();
  }, { signal: events.signal });
  window.addEventListener('avalike:returned-home', () => {
    suspended = false;
    schedule();
  }, { signal: events.signal });
  events.signal.addEventListener('abort', () => { stop(); observer.disconnect(); }, { once: true });
})();
