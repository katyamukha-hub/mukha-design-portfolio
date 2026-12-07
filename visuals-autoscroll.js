(() => {
  const viewport = document.querySelector('.visuals-card__scroll');
  const artwork = viewport?.querySelector('img');
  if (!artwork) return;

  const events = new AbortController();
  const track = viewport.closest('.visuals-screen__grid');
  track?.addEventListener('wheel', event => {
    if (event.ctrlKey || suspended || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1;
    const delta = event.deltaY * multiplier;
    const remaining = track.scrollWidth - track.clientWidth;
    // Let page scrolling resume naturally at either end of the strip.
    if ((delta > 0 && track.scrollLeft < remaining - 1) ||
        (delta < 0 && track.scrollLeft > 1)) {
      event.preventDefault();
      track.scrollLeft += delta;
    }
  }, { passive: false, signal: events.signal });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [...track.querySelectorAll('.visuals-card')];
  const pagination = document.createElement('nav');
  pagination.className = 'visuals-pagination';
  pagination.setAttribute('aria-label', 'Выбор визуальной работы');
  const dots = cards.map((card, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'visuals-pagination__dot';
    const title = card.getAttribute('aria-label') || card.querySelector('img')?.alt;
    dot.setAttribute('aria-label', `${index + 1} из ${cards.length}: ${title}`);
    dot.addEventListener('click', () => {
      const bounds = card.getBoundingClientRect();
      const trackBounds = track.getBoundingClientRect();
      track.scrollTo({
        left: track.scrollLeft + bounds.left + bounds.width / 2 - trackBounds.left - track.clientWidth / 2,
        behavior: reducedMotion.matches ? 'instant' : 'smooth'
      });
    }, { signal: events.signal });
    pagination.appendChild(dot);
    return dot;
  });
  track.after(pagination);
  let dotsFrame = 0;
  const updateDots = () => {
    dotsFrame = 0;
    const bounds = track.getBoundingClientRect();
    const center = bounds.left + track.clientWidth / 2;
    let active = 0;
    let nearest = Infinity;
    cards.forEach((card, index) => {
      const rect = card.getBoundingClientRect();
      const distance = Math.abs(rect.left + rect.width / 2 - center);
      if (distance < nearest) { nearest = distance; active = index; }
    });
    dots.forEach((dot, index) => {
      if (index === active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  };
  const scheduleDots = () => {
    if (!dotsFrame) dotsFrame = requestAnimationFrame(updateDots);
  };
  track.addEventListener('scroll', scheduleDots, { passive: true, signal: events.signal });
  const dotsResize = new ResizeObserver(scheduleDots);
  dotsResize.observe(track);
  cards.forEach(card => dotsResize.observe(card));
  events.signal.addEventListener('abort', () => {
    cancelAnimationFrame(dotsFrame);
    dotsResize.disconnect();
    pagination.remove();
  }, { once: true });
  updateDots();
  let visible = false;
  let suspended = false;
  let frame = 0;
  let previousTime = 0;
  let elapsed = 0;
  let distance = 0;
  const pause = 700;

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
  };

  const tick = time => {
    frame = 0;
    if (previousTime) elapsed += Math.min(time - previousTime, 64);
    previousTime = time;
    const duration = Math.max(2400, distance / 200 * 1000);
    const leg = duration + pause;
    const phase = elapsed % (2 * leg);
    const returning = phase >= leg;
    const progress = Math.max(0, Math.min(1, ((phase % leg) - pause) / duration));
    // A quick glide through the middle with a soft landing at either end.
    const eased = progress < 0.5
      ? 4 * progress * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 3) / 2;
    viewport.scrollTop = distance * (returning ? 1 - eased : eased);
    frame = requestAnimationFrame(tick);
  };

  const update = () => {
    stop();
    const automatic = !reducedMotion.matches;
    viewport.classList.toggle('is-autoscrolling', automatic);
    if (visible && !suspended && !document.hidden && automatic && distance > 0) {
      frame = requestAnimationFrame(tick);
    }
  };

  const measure = () => {
    distance = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
    update();
  };
  const resize = new ResizeObserver(measure);
  resize.observe(viewport);
  resize.observe(artwork);
  const intersection = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    update();
  });
  intersection.observe(viewport);

  artwork.addEventListener('load', measure, { signal: events.signal });
  reducedMotion.addEventListener('change', update, { signal: events.signal });
  document.addEventListener('visibilitychange', update, { signal: events.signal });
  window.addEventListener('avalike:leaving-home', event => {
    suspended = true;
    update();
    if (!event.detail?.reversible) events.abort();
  }, { signal: events.signal });
  window.addEventListener('avalike:returned-home', () => {
    suspended = false;
    measure();
  }, { signal: events.signal });
  events.signal.addEventListener('abort', () => {
    stop();
    resize.disconnect();
    intersection.disconnect();
  }, { once: true });
  measure();
})();
