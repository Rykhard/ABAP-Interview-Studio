// Each tool reads only its own records and shared preferences through the active storage adapter.
const Tool = (() => {
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  function read(key, fallback) {
    try { return localStorage.getItem('abap-studio-'+key+'-v1') ?? fallback; }
    catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem('abap-studio-'+key+'-v1',value); return true; }
    catch { return false; }
  }
  const url = new URL(location.href);
  if (url.protocol === 'https:' || url.protocol === 'http:') document.documentElement.dataset.webFonts = '';
  let locale = (url.searchParams.get('lang') || read('language','en')) === 'ru' ? 'ru' : 'en';
  const t = (en,ru) => locale === 'ru' ? ru : en;
  const data = JSON.parse($('toolData').textContent);
  const paths = {
    up:'m6 15 6-6 6 6', down:'m6 9 6 6 6-6', pause:'M8 5v14M16 5v14',
    library:'M4 5h4c2 0 4 1 4 3v12c0-2-2-3-4-3H4ZM20 5h-4c-2 0-4 1-4 3v12c0-2 2-3 4-3h4Z',
    coding:'m7 6-6 6 6 6m10-12 6 6-6 6M14 4l-4 16',
    interview:'M4 4h16v13H9l-5 4ZM8 9h8m-8 4h5',
    left:'m14 6-6 6 6 6', right:'m10 6 6 6-6 6', back:'M20 12H4m6-6-6 6 6 6',
    close:'M6 6l12 12M6 18 18 6', search:'M18 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 5 6',
    check:'m4 12 5 5L20 6', reset:'M4 4v6h6M5 10a8 8 0 1 1 2 8',
    list:'M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1',
    clock:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z',
    play:'M6 4v16l13-8Z', expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
    shrink:'M9 4v5H4m11-5v5h5M9 20v-5H4m11 5v-5h5',
    sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1',
    moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z', plus:'M4 12h16M12 4v16',
    info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.5',
    copy:'M8 8h12v13H8ZM4 16H3V3h12v1',
    eye:'M2 12q10-16 20 0-10 16-20 0Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    swap:'M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4', download:'M4 16v4h16v-4M12 4v11m-5-5 5 5 5-5'
  };
  const icon = key => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
  const label = (id,name,key,attrs = '') => `<button type="button" class="icon-button" id="${id}" title="${esc(name)}" aria-label="${esc(name)}" ${attrs}>${icon(key)}</button>`;
  const link = (page,hash = '') => {
    const file = location.protocol === 'file:';
    const name = page === 'library' ? (file ? 'START_HERE.html' : './') : page + (file ? '.html' : '');
    return name+'?lang='+locale+(hash ? '#'+hash : '');
  };
  function theme(choice) {
    const root = document.documentElement;
    const dark = choice === 'dark' || choice === 'system' && matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--surface').trim();
    const button = $('toolTheme');
    if (!button) return;
    button.innerHTML = icon(dark ? 'sun' : 'moon');
    button.title = dark ? t('Light theme','Светлая тема') : t('Dark theme','Тёмная тема');
    button.setAttribute('aria-label', button.title);
  }
  const pageName = name => ({coding:'Live coding', interview:t('Interviewer','Интервьюер'), library:t('Topics','Темы')})[name];
  function header(onLanguage) {
    document.documentElement.lang = locale;
    document.title = pageName(data.page) + ' · ABAP Interview Studio';
    $('siteHeader').innerHTML = `<div class="topbar">
      <a class="brand" href="${link('library')}"><i class="brand-mark" aria-hidden="true"></i>ABAP Interview Studio</a>
      <nav aria-label="${t('Sections','Разделы')}">${['library','coding','interview'].map(name =>
        data.page === name
          ? `<span aria-current="page">${icon(name)}${pageName(name)}</span>`
          : `<a href="${link(name)}">${icon(name)}${pageName(name)}</a>`).join('')}</nav>
      <div class="top-settings">${label('toolTheme','','moon')}
        <div class="languages" role="group" aria-label="${t('Language','Язык')}">${['en','ru'].map(lang =>
          `<button data-lang="${lang}" aria-pressed="${locale === lang}">${lang.toUpperCase()}</button>`).join('')}</div>
      </div></div>`;
    AccountPanel.mount(document.querySelector('.top-settings'));
    theme(document.documentElement.dataset.theme || read('theme','system'));
    $('toolTheme').onclick = () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      save('theme', next); theme(next);
    };
    document.querySelectorAll('[data-lang]').forEach(button => button.onclick = () => {
      if (button.dataset.lang === locale) return;
      locale = button.dataset.lang;
      save('language',locale);
      const here = new URL(location.href);
      here.searchParams.set('lang',locale);
      try { history.replaceState(null,'',here); } catch { /* Local URLs can be immutable. */ }
      header(onLanguage); onLanguage();
      document.querySelector('[data-lang="'+locale+'"]')?.focus({preventScroll:true});
    });
  }
  // Some engines leave focus on the document when a button is clicked.
  // Focus the trigger before showModal so native dismissal returns to it.
  function bindDialog(button,open) {
    button.setAttribute('aria-haspopup','dialog');
    button.onclick = () => {
      button.focus({preventScroll:true});
      open();
    };
  }
  function dialog(id,title,content) {
    const el = $(id);
    el.setAttribute('aria-labelledby',id+'Title');
    el.innerHTML = `<div class="dialog-head"><h2 id="${id}Title">${esc(title)}</h2>${label(id+'Close',t('Close','Закрыть'),'close')}</div>${content}`;
    $(id+'Close').onclick = () => el.close();
    el.showModal();
    return el;
  }
  function confirmAction(title,message,action,accept,trigger) {
    trigger?.focus({preventScroll:true});
    const el = dialog('confirm',title,`<div class="dialog-copy"><p>${esc(message)}</p>
      <div class="actions"><button id="cancelAction" autofocus>${t('Cancel','Отмена')}</button><button class="primary" id="acceptAction">${esc(action)}</button></div></div>`);
    $('cancelAction').onclick = () => el.close();
    $('acceptAction').onclick = () => { el.close(); accept(); };
  }
  const level = name => ({core:t('Core','Основы'),applied:t('Applied','Применение'),advanced:t('Advanced','Сложные')})[name];
  return {data, $, esc, read, save, t, icon, label, link, header, bindDialog, dialog, confirmAction, level, get lang(){ return locale; }};
})();
