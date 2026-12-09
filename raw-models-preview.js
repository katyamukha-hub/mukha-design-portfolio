(() => {
  const svg = document.querySelector('.stage > svg');
  const stage = svg.parentElement;
  const play = document.getElementById('play');
  const timeline = document.getElementById('timeline');
  const time = document.getElementById('time');
  const resize = new ResizeObserver(() => {
    const scale = stage.clientWidth / 430;
    svg.style.transform = `scale(${scale})`;
    stage.style.height = `${430 * scale}px`;
  });
  resize.observe(stage);
  const sync = () => {
    const current = svg.getCurrentTime() % 6;
    timeline.value = current;
    time.textContent = `${current.toFixed(1)} с`;
    play.textContent = svg.animationsPaused() ? 'Играть' : 'Пауза';
  };
  const seek = value => {
    svg.pauseAnimations();
    svg.setCurrentTime(Number(value));
    sync();
  };
  play.addEventListener('click', () => {
    if (svg.animationsPaused()) svg.unpauseAnimations();
    else svg.pauseAnimations();
    sync();
  });
  timeline.addEventListener('input', () => seek(timeline.value));
  document.querySelectorAll('[data-time]').forEach(button => {
    button.addEventListener('click', () => seek(button.dataset.time));
  });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const preference = () => { if (reducedMotion.matches) seek(4); };
  reducedMotion.addEventListener('change', preference);
  preference();
  const tick = () => { sync(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
})();
