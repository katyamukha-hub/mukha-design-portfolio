(() => {
  const hero = document.querySelector('.hero');
  const source = hero?.querySelector('.hero__intro .hero__top-links');
  const dock = document.querySelector('.hero__top-links--floating');
  const email = hero?.querySelector('.hero__email--bottom');
  const menu = hero?.querySelector('.hero__nav');
  if (!source || !dock || !email || !menu) return;
  const events = new AbortController();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let suspended = false;
  let frame = 0;
  const clamp = value => Math.max(0, Math.min(1, value));

  const update = () => {
    frame = 0;
    if (suspended || !hero.isConnected) return;
    const sourceBounds = source.getBoundingClientRect();
    const menuTop = menu.getBoundingClientRect().top +
      (parseFloat(getComputedStyle(menu).lineHeight) - sourceBounds.height) / 2;
    const padding = parseFloat(getComputedStyle(hero).paddingRight) || 32;
    const styles = getComputedStyle(source);
    const ready = document.body.classList.contains('is-fly-complete');
    const active = ready && sourceBounds.top <= menuTop;
    const progress = reducedMotion.matches ? Number(active) : clamp((menuTop - sourceBounds.top) / 220);
    const eased = progress * progress * (3 - 2 * progress);
    const targetX = innerWidth - padding - sourceBounds.width;
    const x = sourceBounds.left + (targetX - sourceBounds.left) * eased;
    Object.assign(dock.style, {
      left: `${x}px`, right: 'auto', top: `${menuTop}px`,
      width: `${sourceBounds.width}px`, height: `${sourceBounds.height}px`,
      gap: styles.columnGap, fontFamily: styles.fontFamily,
      fontSize: styles.fontSize, fontWeight: styles.fontWeight,
      letterSpacing: styles.letterSpacing
    });
    document.body.classList.toggle('is-hero-links-handoff', active);
    source.inert = active;
    dock.inert = !active;

    // The leading arrow reaches the email before the email starts moving.
    const emailWidth = email.offsetWidth;
    const restingEmailLeft = innerWidth - padding - emailWidth;
    const contact = active ? clamp((x + sourceBounds.width - restingEmailLeft) / Math.max(1, emailWidth)) : 0;
    const push = contact * (emailWidth + padding + 16);
    email.style.translate = `${push}px 0`;
    email.style.visibility = contact >= 1 ? 'hidden' : '';
    email.inert = contact >= 1;
  };
  const schedule = () => {
    if (!frame && !suspended) frame = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', schedule, { passive: true, signal: events.signal });
  window.addEventListener('resize', schedule, { passive: true, signal: events.signal });
  window.addEventListener('hero:intro-complete', schedule, { signal: events.signal });
  reducedMotion.addEventListener('change', schedule, { signal: events.signal });
  window.addEventListener('avalike:leaving-home', event => {
    suspended = true;
    cancelAnimationFrame(frame);
    frame = 0;
    if (!event.detail?.reversible) events.abort();
  }, { signal: events.signal });
  window.addEventListener('avalike:returned-home', () => {
    suspended = false;
    // Restore the exact header state before the returned home screen is painted.
    update();
    schedule();
  }, { signal: events.signal });
  document.fonts.ready.then(schedule);
  update();
})();
