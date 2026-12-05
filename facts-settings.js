(() => {
  const key = 'mukha-facts-settings-v1';
  const frame = document.getElementById('preview');
  const stage = document.getElementById('stage');
  const shell = document.getElementById('preview-shell');
  const controls = document.getElementById('controls');
  const scope = document.getElementById('scope');
  const status = document.getElementById('status');
  const names = ['one', 'two', 'three'];
  const fonts = [
    ['CoFo Drifter VF Trial', 'CoFo Drifter VF'],
    ['CoFo Drifter Static Trial', 'CoFo Drifter Regular · OTF'],
    ['CoFo Sans Trial', 'CoFo Sans'],
    ['CoFo Sans Pro', 'CoFo Sans Italic']
  ];
  const defaults = {
    width: 1440, height: 900,
    common: {
      headingFont: 0, headingSize: 28, headingWeight: 400, headingLine: 38, headingSpacing: -4,
      labelFont: 2, labelSize: 14, labelWeight: 400, labelLine: 18, labelSpacing: 0,
      bodyFont: 2, bodySize: 18, bodyWeight: 300, bodyLine: 24, bodySpacing: 0,
      labelGap: 4, bodyGap: 20, paragraphGap: 20
    },
    individual: { one: {}, two: {}, three: {} },
    layout: { portraitWidth: 129.6, portraitTop: 129.896, portraitX: 42.0833, notesWidth: 248, notesGap: 20,
      galleryGap: 76, photoWidth: 84, photoRowGap: 132, numberGap: 20,
      numberFont: 2, numberSize: 9, numberWeight: 400, numberLine: 6, numberSpacing: 6,
      sectionPadding: 52, sectionBottom: 100, titleHeight: 30.896,
      mobileFactGap: 32, mobilePortraitBefore: 72, mobilePortraitAfter: 32 },
    positions: { one: {}, two: {}, three: {} }
  };
  const clone = value => JSON.parse(JSON.stringify(value));
  let state = clone(defaults);
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved) state = { ...state, ...saved, common: { ...state.common, ...saved.common }, layout: { ...state.layout, ...saved.layout }, individual: { ...state.individual, ...saved.individual }, positions: { ...state.positions, ...saved.positions } };
  } catch { /* Start with page defaults if storage is unavailable or invalid. */ }
  let doc, style, layoutObserver, paint, geometryFrame, lastCSS = '';
  let currentJump = 'one';
  const typography = [
    ['Заголовки', 'heading', 28], ['Подписи «факт»', 'label', 14], ['Основной текст', 'body', 18]
  ];
  const positionDefaults = { one: { top: 430, x: 2.222222, width: 520, textWidth: 430 }, two: { top: 576, x: 50.694444, width: 520, textWidth: 430 }, three: { top: 1050, x: 2.222222, width: 900, textWidth: 900 } };
  const save = () => {
    try { localStorage.setItem(key, JSON.stringify(state)); status.textContent = 'Настройки сохранены в этом браузере.'; }
    catch { status.textContent = 'Сохранение в браузере недоступно. Можно скачать настройки.'; }
  };
  const value = property => scope.value === 'all' ? state.common[property] : state.individual[scope.value][property] ?? state.common[property];
  const fontCSS = index => `"${fonts[index][0]}", Arial, sans-serif`;
  const rule = (selector, declarations) => `${selector}{${declarations}}`;
  const typeCSS = (base, values) => {
    let result = '';
    for (const [, prefix] of typography) {
      const selector = prefix === 'heading' ? `${base} h2` : prefix === 'label' ? `${base} > span` : `${base} p`;
      result += rule(selector, `font-family:${fontCSS(values[`${prefix}Font`])}!important;font-size:${values[`${prefix}Size`]}px!important;font-weight:${values[`${prefix}Weight`]}!important;font-variation-settings:normal!important;line-height:${values[`${prefix}Line`]}px!important;letter-spacing:${values[`${prefix}Spacing`] / 100}em!important;font-synthesis:none!important;`);
    }
    result += rule(`${base} h2`, `margin-top:${values.labelGap}px!important;margin-bottom:0!important;`);
    result += rule(`${base} h2 + p`, `margin-top:${values.bodyGap}px!important;`);
    result += rule(`${base} p + p`, `margin-top:${values.paragraphGap}px!important;`);
    return result;
  };
  const makeCSS = () => {
    let css = '@font-face{font-family:"CoFo Drifter Static Trial";src:url("assets/fonts/CoFoDrifter-Regular-Trial.otf");font-weight:400;font-display:swap;}';
    for (const [file, weight] of [['cofosanspro-thin-trial.woff', 100], ['cofosanspro-medium-trial.woff', 500], ['cofosanspro-bold-trial.woff', 700], ['cofosanspro-black-trial.woff', 900]]) {
      css += `@font-face{font-family:"CoFo Sans Trial";src:url("assets/fonts/${file}");font-weight:${weight};font-display:swap;}`;
    }
    css += typeCSS('#facts .facts-screen__fact', state.common);
    for (const name of names) css += typeCSS(`#facts .facts-screen__fact--${name}`, { ...state.common, ...state.individual[name] });
    const l = state.layout, ratio = Math.min(state.width, 1600) / 1440;
    css += rule('#facts .facts-screen__title', `height:${l.titleHeight}px!important;width:auto!important;`);
    css += rule('#facts .facts-screen__portrait', `width:${l.portraitWidth}px!important;`);
    css += rule('#facts .facts-screen__baumanka', `width:${l.notesWidth}px!important;height:auto!important;margin-top:${l.notesGap}px!important;`);
    css += rule('#facts .facts-screen__gallery', `--photo-width:${l.photoWidth * ratio}px!important;row-gap:${l.photoRowGap * ratio}px!important;`);
    css += rule('#facts .facts-screen__photo figcaption', `font-family:${fontCSS(l.numberFont)}!important;font-size:${l.numberSize}px!important;font-weight:${l.numberWeight}!important;line-height:${l.numberLine}px!important;letter-spacing:${l.numberSpacing / 100}em!important;top:calc(100% + ${l.numberGap}px)!important;`);
    css += '@media(min-width:1000px){';
    css += rule('#facts', `padding-top:${l.sectionPadding}px!important;min-height:var(--facts-tuned-height)!important;`);
    css += rule('#facts .facts-screen__portrait', `top:${l.portraitTop}px!important;left:${l.portraitX}%!important;`);
    css += rule('#facts .facts-screen__gallery', 'top:var(--facts-tuned-gallery-top)!important;');
    for (const name of names) {
      const position = state.positions[name];
      let declarations = '';
      if (position.top !== undefined) declarations += `top:${position.top}px!important;`;
      if (position.x !== undefined) declarations += `left:${position.x}%!important;`;
      if (position.width !== undefined) declarations += `max-width:${position.width}px!important;width:${position.width}px!important;`;
      if (declarations) css += rule(`#facts .facts-screen__fact--${name}`, declarations);
      if (position.textWidth !== undefined) css += rule(`#facts .facts-screen__fact--${name} p`, `max-width:${position.textWidth}px!important;`);
    }
    css += '}@media(max-width:999px){';
    css += rule('#facts .facts-screen__gallery', `margin-top:${l.galleryGap}px!important;`);
    css += rule('#facts .facts-screen__fact:not(.facts-screen__fact--three)', `margin-bottom:${l.mobileFactGap}px!important;`);
    css += rule('#facts .facts-screen__portrait', `margin-top:${l.mobilePortraitBefore}px!important;margin-bottom:${l.mobilePortraitAfter}px!important;`);
    css += '}';
    return css;
  };
  const updateGeometry = () => {
    if (!doc) return;
    const section = doc.getElementById('facts');
    const fact = section.querySelector('.facts-screen__fact--three');
    const gallery = section.querySelector('.facts-screen__gallery');
    if (state.width >= 1000) {
      const top = fact.offsetTop + fact.offsetHeight + state.layout.galleryGap;
      section.style.setProperty('--facts-tuned-gallery-top', `${top}px`);
      const lowestFact = Math.max(...names.map(name => { const node = section.querySelector(`.facts-screen__fact--${name}`); return node.offsetTop + node.offsetHeight; }));
      section.style.setProperty('--facts-tuned-height', `${Math.max(top + gallery.offsetHeight + state.layout.numberGap + state.layout.numberLine, lowestFact) + state.layout.sectionBottom}px`);
    }
  };
  const apply = () => {
    if (!doc) return;
    lastCSS = makeCSS();
    style.textContent = lastCSS;
    updateGeometry();
    cancelAnimationFrame(geometryFrame);
    geometryFrame = requestAnimationFrame(updateGeometry);
    doc.fonts.ready.then(updateGeometry);
  };
  const schedule = () => {
    save(); cancelAnimationFrame(paint); paint = requestAnimationFrame(apply);
  };
  const group = (title, open = false, note = '') => {
    const details = document.createElement('details'); details.open = open;
    const summary = document.createElement('summary'); summary.textContent = title; details.append(summary);
    if (note) { const p = document.createElement('p'); p.className = 'group-note'; p.textContent = note; details.append(p); }
    controls.append(details); return details;
  };
  const slider = (parent, title, initial, min, max, step, unit, set, options) => {
    const container = document.createElement('div'); container.className = 'control';
    const id = `control-${controls.querySelectorAll('input[type=range]').length}`;
    const label = document.createElement('label'); label.htmlFor = id; label.textContent = title;
    const numeric = document.createElement('input'); numeric.type = 'number'; numeric.min = min; numeric.max = max; numeric.step = step; numeric.value = initial; numeric.setAttribute('aria-label', `${title}, точное значение`);
    const range = document.createElement('input'); Object.assign(range, { type: 'range', id, min, max, step, value: initial });
    const output = document.createElement('output'); output.htmlFor = id;
    const display = next => { output.textContent = options ? options[next] : `${Number(next).toFixed(step < 1 ? 1 : 0)} ${unit}`; range.setAttribute('aria-valuetext', output.textContent); };
    display(initial);
    const change = input => { if (input.value === '') return; const next = Math.max(min, Math.min(max, Number(input.value))); if (!Number.isFinite(next)) return; range.value = next; numeric.value = next; display(next); set(next); schedule(); };
    range.addEventListener('input', () => change(range)); numeric.addEventListener('input', () => change(numeric));
    container.append(label, numeric, range, output); parent.append(container);
  };
  const setType = (property, next) => {
    if (scope.value === 'all') {
      state.common[property] = next;
      names.forEach(name => delete state.individual[name][property]);
    } else state.individual[scope.value][property] = next;
  };
  const render = () => {
    controls.replaceChildren();
    for (const [title, prefix] of typography) {
      const parent = group(title, prefix === 'heading');
      slider(parent, 'Шрифт', value(`${prefix}Font`), 0, fonts.length - 1, 1, '', next => setType(`${prefix}Font`, next), fonts.map(font => font[1]));
      slider(parent, 'Размер', value(`${prefix}Size`), 6, 72, .5, 'px', next => setType(`${prefix}Size`, next));
      slider(parent, 'Жирность', value(`${prefix}Weight`), 100, 900, 1, '', next => setType(`${prefix}Weight`, next));
      slider(parent, 'Интерлиньяж', value(`${prefix}Line`), 6, 100, .5, 'px', next => setType(`${prefix}Line`, next));
      slider(parent, 'Letter spacing', value(`${prefix}Spacing`), -15, 20, .1, '%', next => setType(`${prefix}Spacing`, next));
      if (prefix === 'heading') { const note = document.createElement('p'); note.className = 'group-note'; note.textContent = 'Regular = 400. У Drifter VF жирность плавная; у статического Regular — фиксированная.'; parent.append(note); }
    }
    const spacing = group('Отступы текста');
    for (const [title, property] of [['От «факт» до заголовка', 'labelGap'], ['От заголовка до текста', 'bodyGap'], ['Между абзацами', 'paragraphGap']]) slider(spacing, title, value(property), 0, 100, 1, 'px', next => setType(property, next));
    const position = group('Положение и ширина фактов', false, scope.value === 'all' ? 'Выбери один факт сверху, чтобы двигать его и менять ширину.' : 'Положение меняется на десктопах. На мобильных сохраняется вертикальная вёрстка.');
    if (scope.value !== 'all') {
      const name = scope.value;
      for (const [title, property, min, max, step, unit] of [['От верха раздела', 'top', 150, 2000, 1, 'px'], ['От левого края', 'x', 0, 85, .1, '%'], ['Ширина блока', 'width', 180, 1300, 1, 'px'], ['Ширина текста', 'textWidth', 180, 1300, 1, 'px']]) slider(position, title, state.positions[name][property] ?? positionDefaults[name][property], min, max, step, unit, next => { state.positions[name][property] = next; });
    }
    const layoutSlider = (parent, title, property, min, max, step = 1, unit = 'px') => slider(parent, title, state.layout[property], min, max, step, unit, next => { state.layout[property] = next; });
    const portrait = group('Портрет и фотография конспекта');
    layoutSlider(portrait, 'Ширина портрета', 'portraitWidth', 80, 450);
    layoutSlider(portrait, 'Портрет: от верха', 'portraitTop', 0, 600, .1);
    layoutSlider(portrait, 'Портрет: слева', 'portraitX', 0, 85, .1, '%');
    layoutSlider(portrait, 'Ширина конспекта', 'notesWidth', 100, 600);
    layoutSlider(portrait, 'От текста до конспекта', 'notesGap', 0, 100);
    const gallery = group('Почтовые фотографии', false, 'Ширина фото и расстояние между рядами указаны для экрана 1440 px; на других ширинах масштабируются.');
    layoutSlider(gallery, 'От текста до плитки', 'galleryGap', 0, 250);
    layoutSlider(gallery, 'Ширина фотографии', 'photoWidth', 36, 180);
    layoutSlider(gallery, 'Между рядами фотографий', 'photoRowGap', 30, 250);
    layoutSlider(gallery, 'От фото до номера', 'numberGap', 0, 80);
    slider(gallery, 'Шрифт номера', state.layout.numberFont, 0, fonts.length - 1, 1, '', next => { state.layout.numberFont = next; }, fonts.map(font => font[1]));
    layoutSlider(gallery, 'Размер номера', 'numberSize', 6, 24, .5);
    layoutSlider(gallery, 'Жирность номера', 'numberWeight', 100, 900);
    layoutSlider(gallery, 'Интерлиньяж номера', 'numberLine', 4, 36, .5);
    layoutSlider(gallery, 'Letter spacing номера', 'numberSpacing', -10, 30, .1, '%');
    const section = group('Раздел');
    layoutSlider(section, 'Высота надписи «Пара фактов»', 'titleHeight', 16, 80, .5);
    layoutSlider(section, 'Верхнее поле раздела', 'sectionPadding', 0, 180);
    layoutSlider(section, 'Поле после фотографий', 'sectionBottom', 20, 250);
    layoutSlider(section, 'Мобильный: между фактами', 'mobileFactGap', 0, 160);
    layoutSlider(section, 'Мобильный: перед портретом', 'mobilePortraitBefore', 0, 180);
    layoutSlider(section, 'Мобильный: после портрета', 'mobilePortraitAfter', 0, 160);
  };
  const fit = () => {
    const padding = stage.clientWidth < 500 ? 24 : 48;
    const scale = Math.min((stage.clientWidth - padding) / state.width, (stage.clientHeight - padding) / state.height, 1);
    const zoom = Math.max(.05, scale);
    frame.style.width = `${state.width}px`; frame.style.height = `${state.height}px`;
    frame.style.transform = `scale(${zoom})`;
    shell.style.width = `${state.width * zoom}px`; shell.style.height = `${state.height * zoom}px`;
    document.getElementById('viewport-label').textContent = `${state.width} × ${state.height}`;
    document.getElementById('zoom-label').textContent = `${Math.round(zoom * 100)}%`;
  };
  const jump = target => {
    if (!doc) return;
    currentJump = target;
    const section = doc.getElementById('facts');
    const node = target === 'gallery' ? section.querySelector('.facts-screen__gallery') : section.querySelector(`.facts-screen__fact--${target}`);
    const padding = target === 'one' ? 250 : 100;
    frame.contentWindow.scrollTo({ top: frame.contentWindow.scrollY + node.getBoundingClientRect().top - padding, behavior: 'instant' });
  };
  scope.addEventListener('change', () => { render(); if (scope.value !== 'all') jump(scope.value); });
  document.querySelectorAll('[data-jump]').forEach(button => button.addEventListener('click', () => jump(button.dataset.jump)));
  for (const axis of ['width', 'height']) {
    const input = document.getElementById(`viewport-${axis}`); input.value = state[axis];
    document.getElementById(`${axis}-value`).textContent = `${state[axis]} px`;
    input.addEventListener('input', () => { state[axis] = Number(input.value); document.getElementById(`${axis}-value`).textContent = `${state[axis]} px`; fit(); apply(); save(); requestAnimationFrame(() => jump(currentJump)); });
  }
  document.getElementById('reset').addEventListener('click', () => {
    state = clone(defaults); render(); save();
    for (const axis of ['width', 'height']) { document.getElementById(`viewport-${axis}`).value = state[axis]; document.getElementById(`${axis}-value`).textContent = `${state[axis]} px`; }
    fit(); apply(); jump('one');
  });
  document.getElementById('export').addEventListener('click', () => {
    updateGeometry();
    const section = doc?.getElementById('facts');
    const geometryCSS = section && state.width >= 1000 ? rule('#facts', `--facts-tuned-gallery-top:${section.style.getPropertyValue('--facts-tuned-gallery-top')};--facts-tuned-height:${section.style.getPropertyValue('--facts-tuned-height')};`) : '';
    const file = new Blob([JSON.stringify({ version: 1, settings: state, css: makeCSS() + geometryCSS }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(file), link = document.createElement('a'); link.href = url; link.download = 'facts-settings.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = 'Скачан файл с параметрами и CSS. Его можно передать для применения на главной.';
  });
  frame.addEventListener('load', () => {
    try {
      doc = frame.contentDocument;
      if (!doc?.getElementById('facts')) { status.textContent = 'Открой главную в предпросмотре, чтобы продолжить настройку.'; doc = null; return; }
      style = doc.createElement('style'); style.id = 'facts-settings-preview'; doc.head.append(style);
      layoutObserver?.disconnect();
      layoutObserver = new ResizeObserver(updateGeometry);
      layoutObserver.observe(doc.querySelector('.facts-screen__fact--three'));
      layoutObserver.observe(doc.querySelector('.facts-screen__gallery'));
      apply(); fit();
      doc.fonts.ready.then(() => { updateGeometry(); jump(currentJump); });
      status.textContent = 'Предпросмотр готов. Все изменения сохраняются автоматически.';
    } catch { status.textContent = 'Открой эту страницу через локальный сервер, чтобы настройки работали.'; }
  });
  new ResizeObserver(fit).observe(stage);
  render(); fit();
})();
