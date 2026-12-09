(() => {
  const link = document.querySelector('[data-mendi-link]');
  const cover = link?.querySelector('img, video');
  if (!cover) return;
  // Use the supplied poster for the shared-image transition when the home cover is a video.
  const image = cover instanceof HTMLVideoElement ? new Image(cover.width, cover.height) : cover;
  if (cover instanceof HTMLVideoElement) {
    image.src = cover.poster;
    image.alt = cover.getAttribute('aria-label') || 'Обложка кейса Mendi';
  }
  if (location.hostname === 'mukha.design') link.href = '/mendi';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let opening = false;

  const prepareStyles = async (source, styles) => {
    const pending = [];
    for (const original of source.head.querySelectorAll('style, link[rel="stylesheet"]')) {
      const style = document.importNode(original, true);
      const media = style.media;
      style.media = 'not all';
      styles.push({ style, media });
      if (style instanceof HTMLLinkElement) {
        pending.push(new Promise((resolve, reject) => {
          style.addEventListener('load', resolve, { once: true });
          style.addEventListener('error', reject, { once: true });
        }));
      }
      document.head.append(style);
    }
    let timer;
    try {
      await Promise.race([
        Promise.all(pending),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Case styles timed out')), 5000);
        })
      ]);
    } finally { clearTimeout(timer); }
  };

  const initCase = async source => {
    const init = document.createElement('script');
    init.textContent = '(() => {\n' + source.textContent + '\n})();';
    document.body.append(init);
    await Promise.all(['case-shared.js', 'case-chrome.js?v=matching-arrows'].map(src => new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.body.append(script);
    })));
  };

  link.addEventListener('click', async event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || reducedMotion.matches) return;
    event.preventDefault();
    if (opening) return;
    opening = true;
    const destination = link.href;
    const homeURL = location.href;
    const homeStyles = [...document.head.querySelectorAll('style, link[rel="stylesheet"]')];
    const styles = [];
    let mounted = false;
    try {
      const response = await fetch(destination, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error('Mendi unavailable');
      const source = new DOMParser().parseFromString(await response.text(), 'text/html');
      const main = source.querySelector('main.page');
      const placeholder = main?.querySelector('[data-mendi-destination] img');
      const init = source.querySelector('[data-mendi-init]');
      if (!placeholder || !init) throw new Error('Mendi layout unavailable');
      await prepareStyles(source, styles);
      await image.decode();
      if (location.href !== homeURL || !link.isConnected) {
        styles.forEach(({ style }) => style.remove());
        opening = false;
        return;
      }
      const start = cover.getBoundingClientRect();
      const startRadius = getComputedStyle(cover).borderRadius;
      const homeContent = [...document.body.children].filter(node => !node.matches('script, .email-toast'));
      const frame = (rect, borderRadius) => ({
        left: `${rect.left}px`, top: `${rect.top}px`,
        width: `${rect.width}px`, height: `${rect.height}px`, borderRadius
      });
      // Move the existing decoded image, rather than loading or crossfading another cover.
      document.body.append(image);
      homeContent.forEach(node => node.remove());
      history.pushState(null, '', destination);
      mounted = true;
      window.addEventListener('popstate', () => location.reload(), { once: true });
      window.dispatchEvent(new Event('avalike:leaving-home'));
      homeStyles.forEach(style => style.remove());
      styles.forEach(({ style, media }) => { style.media = media; });
      document.body.className = source.body.className;
      document.title = source.title;
      document.body.append(main);
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      const endClass = placeholder.className;
      placeholder.width = image.naturalWidth;
      placeholder.height = image.naturalHeight;
      placeholder.style.visibility = 'hidden';
      const target = placeholder.getBoundingClientRect();
      const endRadius = getComputedStyle(placeholder).borderRadius;
      image.className = 'mendi-transition-cover';
      image.style.visibility = 'visible';
      Object.assign(image.style, frame(start, startRadius));
      document.documentElement.classList.add('is-mendi-arriving');
      const animation = image.animate([
        { ...frame(start, startRadius), offset: 0 },
        { ...frame(start, startRadius), offset: 0.1, easing: 'cubic-bezier(.4,0,.25,1)' },
        { ...frame(target, endRadius), offset: 1 }
      ], { duration: 1000, fill: 'both' });
      const events = new AbortController();
      window.addEventListener('resize', () => animation.cancel(), { signal: events.signal });
      const finish = () => {
        events.abort();
        image.className = endClass;
        image.removeAttribute('style');
        placeholder.replaceWith(image);
        animation.cancel();
        document.documentElement.classList.remove('is-mendi-arriving');
      };
      animation.finished.then(finish, finish);
      const heading = main.querySelector('h1');
      heading?.setAttribute('tabindex', '-1');
      heading?.focus({ preventScroll: true });
      await initCase(init);
    } catch (error) {
      console.warn('Mendi cover transition unavailable', error);
      if (mounted) location.reload();
      else {
        styles.forEach(({ style }) => style.remove());
        location.assign(destination);
      }
    }
  });
})();
