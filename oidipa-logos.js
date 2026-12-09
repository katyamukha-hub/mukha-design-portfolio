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
  let revision = 0;
  const animations = new Set();
  const stop = () => {
    clearTimeout(timer);
    timer = 0;
    revision++;
    animations.forEach(animation => animation.cancel());
    animations.clear();
  };
  const motion = async (logo, keyframes, options) => {
    const animation = logo.animate(keyframes, options);
    animations.add(animation);
    try { await animation.finished; return animation; }
    catch { return null; }
    finally { animations.delete(animation); }
  };
  const advance = async () => {
    const next = (active + 1) % logos.length;
    if (!logos[next].complete || !logos[next].naturalWidth) { schedule(); return; }
    const version = revision;
    const outgoing = await motion(logos[active], [
      { opacity: 1, transform: 'translateY(0) scale(1)' },
      { opacity: 0, transform: 'translateY(-3px) scale(.98, .92)' }
    ], { duration: 110, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' });
    if (!outgoing || version !== revision) return;
    logos[active].classList.remove('is-active');
    logos[active].setAttribute('aria-hidden', 'true');
    outgoing.cancel();
    active = next;
    logos[active].classList.add('is-active');
    logos[active].removeAttribute('aria-hidden');
    const incoming = await motion(logos[active], [
      { opacity: 0, clipPath: 'inset(49% 0 49% 0)', transform: 'translateY(3px) scale(.96, .9)', offset: 0 },
      { opacity: 1, clipPath: 'inset(0% 0 0% 0)', transform: 'translateY(0) scale(1.012)', offset: .78 },
      { opacity: 1, clipPath: 'inset(0% 0 0% 0)', transform: 'translateY(0) scale(1)', offset: 1 }
    ], { duration: 190, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
    if (!incoming || version !== revision) return;
    incoming.cancel();
    schedule();
  };
  const schedule = () => {
    stop();
    if (!visible || suspended || document.hidden || reducedMotion.matches) return;
    timer = setTimeout(advance, 450);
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
