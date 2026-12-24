// A shared native dialog keeps the reading, coding and interview pages in place.
const AccountPanel = (() => {
  const account = StudioAccount;
  const $ = id => document.getElementById(id);
  const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const t = (en, ru) => document.documentElement.lang === 'ru' ? ru : en;
  const language = () => document.documentElement.lang;
  const b = (id, label, style = '') => `<button type="button" class="${style}" id="${id}">${label}</button>`;
  const icon = path => `<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  const chevron = icon('m9 6 6 6-6 6');
  const envelope = icon('M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm-1 2 9 6 9-6');
  const eye = icon('M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z');
  const eyeOff = icon('m3 3 18 18M10 5q7-1 12 7l-2 3M6 6Q3 8 2 12q6 10 15 6m-8-8q-1 5 4 5');
  const row = (id, label, detail = '') => `<button type="button" class="account-row" id="${id}"><span>${label}${detail ? `<small>${detail}</small>` : ''}</span>${chevron}</button>`;
  const person = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 21v-1a7.5 6 0 0 1 15 0v1"/></svg>';
  const accountName = () => t('Account', 'Аккаунт');
  const privacyName = () => t('Privacy and cookies', 'Данные и cookies');
  const closeName = () => t('Close', 'Закрыть');
  const shareName = () => t('Shared links', 'Ссылки на подборки');
  const providerName = key => key === 'firebase' ? t('Email and password','Почта и пароль') :
    key === 'github' ? 'GitHub' : 'Google';
  let dialog, generation = 0, library, opened = false;
  const close = () => dialog?.close();
  function message(text) {
    const box = $('accountMessage');
    if (!box) return;
    box.textContent = text;
    if (text && dialog.open) box.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  function errorText(error) {
    switch (error?.message || error) {
      case 'credentials': return t('Check your email and password, or use your original sign-in.', 'Проверьте почту и пароль или войдите прежним способом.');
      case 'unverified': return t('Verify your email before signing in.', 'Перед входом подтвердите почту.');
      case 'verified': return t('Sign in to manage your verified account.', 'Войдите, чтобы управлять подтверждённым аккаунтом.');
      case 'password': return t('Choose a password with 15–128 characters.', 'Придумайте пароль длиной от 15 до 128 символов.');
      case 'password_short': return t('Enter at least 15 characters. If your password is shorter, reset it.',
        'Введите не менее 15 символов. Если пароль короче, задайте новый через «Забыли пароль?».');
      case 'changed': return t('Changed on another device. Reload before saving.', 'Данные изменились на другом устройстве. Обновите страницу перед сохранением.');
      case 'slow_down': return t('Too many requests. Try again in a few minutes.', 'Слишком много запросов. Повторите через несколько минут.');
      case 'import_limit': return t('These lists would exceed the account limits. Reduce the number of saved lists and try again.', 'Списки не помещаются в аккаунт. Сократите число подборок или шаблонов и повторите.');
      case 'large': return t('Too much data. Reduce the size and retry.', 'Слишком много данных. Уменьшите объём и повторите.');
      case 'link_limit': return t('Revoke an old link before creating a new one.', 'Отзовите старую ссылку, чтобы создать новую.');
      case 'invalid': return t('Check the saved items and names. Some data could not be accepted.', 'Проверьте названия и выбранные элементы. Часть данных сохранить не удалось.');
      default: return t('Could not connect. Check your connection and try again.', 'Нет связи с сервером. Проверьте подключение и повторите.');
    }
  }

  function bind(id, handler) {
    const button = $(id);
    if (!button) return;
    button.onclick = async () => {
      const current = generation;
      button.disabled = true;
      message('');
      try { await handler(button); }
      catch (error) {
        if (generation !== current || !dialog.open) return;
        if (error.message === 'reauthenticate') await loginControls(true);
        else message(errorText(error));
      } finally { button.disabled = false; }
    };
  }

  function show(title, html, back = home, wide = false) {
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'accountPanel';
      dialog.setAttribute('aria-labelledby', 'accountTitle');
      dialog.onclose = () => { if (!dialog.open) { dialog.replaceChildren(); generation++; } };
      document.body.append(dialog);
    }
    const current = ++generation;
    dialog.classList.toggle('account-wide', wide);
    dialog.innerHTML = `<div class="account-heading">${back ? `<button type="button" aria-label="${t('Back','Назад')}" id="accountBack">${icon('M20 12H4m7-7-7 7 7 7')}</button>` : ''}
      <h2 tabindex="-1" id="accountTitle">${esc(title)}</h2>
      <button type="button" aria-label="${closeName()}" id="accountClose">${icon('M6 6l12 12M18 6 6 18')}</button></div>
      <div class="account-body">${html}<p id="accountMessage" role="status"></p></div>`;
    dialog.classList.toggle('account-entry', !!dialog.querySelector('#loginProviders, #emailForm'));
    $('accountClose').onclick = close;
    if (back) $('accountBack').onclick = back;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $('accountTitle').focus({ preventScroll: true });
    return current;
  }

  function syncText() {
    if (account.locked) return t('Account offline', 'Аккаунт недоступен');
    if (account.status === 'conflict') return t('Choose which version to keep', 'Выберите версию для сохранения');
    if (account.status === 'failed') return t('Not saved', 'Не сохранено');
    if (account.status === 'pending') return t('Saving…', 'Сохраняем…');
    if (account.remoteChanges) return t('Updates available', 'Доступны изменения');
    if (account.user) return t('Saved to account', 'Сохранено в аккаунте');
    return t('Guest', 'Гость');
  }
  function paint() {
    const trigger = $('accountMenu');
    const name = account.user?.name || '';
    const action = [accountName(), syncText()].join(' · ');
    const warning = ['failed', 'conflict', 'offline'].includes(account.status);
    if (trigger) {
      trigger.setAttribute('aria-label', action);
      trigger.title = action;
      trigger.dataset.state = warning ? 'warning' : account.status === 'pending' ? 'pending' :
        account.remoteChanges ? 'updates' : account.status;
      if (!trigger.hasChildNodes()) {
        const initials = name.trim().split(/\s+/).slice(0, 2).map(part => [...part][0]).join('').toUpperCase();
        trigger.innerHTML = initials ? `<span class="account-avatar">${esc(initials)}</span>` :
          person + `<span class="account-label">${accountName()}</span>`;
      }
    }
    if ($('syncLabel')) $('syncLabel').textContent = account.user || warning || account.remoteChanges ? syncText() : '';
    if (!$('syncActions')) return;
    $('syncActions').innerHTML = warning ?
      (account.locked ? b('accountReload', t('Retry', 'Повторить')) :
        account.status === 'failed' ? `<p>${errorText(account.lastFault)}</p>${b('syncRetry', t('Save again', 'Повторить сохранение'))}` :
          `<p>${t('The same item changed on two devices. Keep all other changes and choose a version for the conflict.',
            'Один элемент изменён на двух устройствах. Выберите его версию. Остальные изменения сохранятся.')}</p>
          <div class="account-actions">${b('syncLocal', t('This tab', 'Эта вкладка'))}${b('syncRemote', t('Other device', 'Другое устройство'))}</div>`) :
      account.remoteChanges ? b('accountReload', t('Load updates', 'Загрузить изменения')) : '';
    bind('syncRetry', () => account.flush());
    bind('syncLocal', () => account.flush('local'));
    bind('syncRemote', async () => { if (await account.flush('remote')) location.reload(); });
    bind('accountReload', async () => { if (await account.flush()) location.reload(); });
  }

  function home(remember = false) {
    const user = account.user;
    const signIn = !user && account.hosted && !account.locked;
    if (signIn) {
      show(t('Sign in', 'Вход'), `<p class="account-intro">${t('Continue studying on any device.', 'Продолжайте подготовку на любом устройстве.')}</p>
        <div id="loginProviders" aria-live="polite"></div>
        <div class="account-footer">${b('accountPrivacy', privacyName(), 'account-text')}</div>`, null);
      bind('accountPrivacy', privacy);
      loginControls(false, remember === true);
      return;
    }
    const cloud = user ? `${row('accountTransfer', t('Import from this browser', 'Перенести из браузера'))}
      ${row('accountShares', shareName())}
      ${row('accountSecurity', t('Sign-in and security', 'Вход и безопасность'))}` : '';
    show(accountName(), `<div class="account-summary"><div class="account-symbol">${person}</div>
      <div><strong>${esc(user?.name || (user ? user.email : t('Guest mode','Гостевой режим')))}</strong>
      ${user?.name ? `<small>${esc(user.email)}</small>` : ''}
      <small id="syncLabel"></small></div></div><div id="syncActions"></div>
      ${account.locked ? `<p>${t('Your account could not be loaded. You can read now. Changes on this page are temporary.',
        'Не удалось загрузить аккаунт. Можно продолжать чтение. Изменения на этой странице временные.')}</p>` : ''}
      <div class="account-list">${cloud}${row('accountPrivacy', privacyName())}</div>
      ${user ? b('accountLogout', t('Sign out', 'Выйти')) : ''}`, null);
    bind('accountPrivacy', privacy);
    bind('accountTransfer', transfer);
    bind('accountSecurity', security);
    bind('accountShares', links);
    bind('accountLogout', signOut);
    paint();
  }

  async function signOut() {
    // A conflicting edit should never prevent an explicit sign-out on a shared device.
    if (await account.flush()) return account.leave();
    show(t('Sign out without saving?', 'Выйти без сохранения?'),
      `<p>${t('Your latest changes are still in this tab. Try saving again, or discard them and end this session.',
        'Последние изменения остались в этой вкладке. Попробуйте сохранить их ещё раз или выйдите без сохранения.')}</p>
      <div class="account-actions">${b('staySignedIn', t('Go back', 'Вернуться'))}
      ${b('discardAndLogout', t('Sign out without saving', 'Выйти без сохранения'), 'account-danger')}</div>`, home);
    bind('staySignedIn', home);
    bind('discardAndLogout', () => account.leave({ discard: true }));
  }
  function providerButton(provider, link = false) {
    const label = link ? t('Connect ', 'Подключить ') : t('Continue with ', 'Войти через ');
    const mark = `<span aria-hidden="true" class="provider-mark provider-${provider}"></span>`;
    return b((link ? 'connect-' : 'login-') + provider, mark + label + providerName(provider), 'account-provider');
  }

  async function loginControls(renew, remember = false) {
    if (renew) show(t('Verify it’s you', 'Подтвердите вход'), `<p>${t('Sign in again with a connected provider, then repeat this action.', 'Войдите повторно через уже подключённый сервис и повторите действие.')}</p><div id="loginProviders"></div>`);
    const current = generation;
    const target = $('loginProviders');
    target.innerHTML = `<div class="account-pending">${t('Checking sign-in options…', 'Проверяем способы входа…')}</div>`;
    let methods;
    try { methods = await account.configured(); }
    catch {
      target.innerHTML = b('checkLogin', t('Retry sign-in options', 'Проверить способы входа ещё раз'));
      if (current === generation) bind('checkLogin', () => loginControls(renew, remember));
      return;
    }
    if (current !== generation || !dialog.open) return;
    if (!methods.length) {
      target.textContent = t('Sign-in is not enabled on this site yet. Your saved items stay on this device.',
        'Вход на этом сайте пока не включён. Сохранённые материалы останутся на этом устройстве.');
      return;
    }
    const social = ['google', 'github'].filter(key => methods.includes(key));
    const email = methods.includes('firebase');
    target.innerHTML = `${social.length ? `<div class="provider-buttons">${social.map(key => providerButton(key)).join('')}</div>` : ''}
      ${email && social.length ? `<div class="account-or">${t('or', 'или')}</div>` : ''}
      ${email ? b('login-email', envelope + t('Continue with email', 'Войти по почте'), 'account-primary') : ''}
      <label class="account-check"><input id="rememberAccount" type="checkbox" ${remember ? 'checked' : ''}>${t('Keep me signed in for 7 days', 'Запомнить вход на 7 дней')}</label>
      ${email && !renew ? `<div class="account-signup">${t('New here?', 'Нет аккаунта?')}
        ${b('register-email', t('Create an account', 'Зарегистрироваться'), 'account-text')}</div>` : ''}`;
    bind('login-email', () => emailForm('sign-in', account.user?.email || '', $('rememberAccount').checked));
    bind('register-email', () => emailForm('register', '', $('rememberAccount').checked, '', true));
    for (const key of social) bind('login-' + key, () => account.authorize(key, $('rememberAccount').checked));
  }

  function emailForm(mode = 'sign-in', address = '', remember = false, hint = '', fromChooser = false) {
    const { api, flush } = account;
    const signIn = mode === 'sign-in', register = mode === 'register', reset = mode === 'reset', cancel = mode === 'cancel';
    const title = signIn ? t('Sign in by email','Вход по почте') : register ? t('Create an account','Создать аккаунт') :
      reset ? t('Reset your password','Восстановить пароль') : cancel ? t('Cancel registration','Отменить регистрацию') :
      t('Resend verification','Повторить отправку');
    const label = signIn ? t('Sign in','Войти') : register ? t('Create account','Зарегистрироваться') :
      reset ? t('Send reset link','Получить ссылку') : cancel ? t('Delete unverified account','Удалить неподтверждённый аккаунт') :
      t('Send verification email','Отправить письмо');
    const tip = register ? t('Use 15–128 characters. Verify your email before signing in.',
      'От 15 до 128 символов. Для входа подтвердите почту по ссылке из письма на английском.') :
      reset ? t('Follow the link in your email to set a new password with at least 15 characters.',
        'В письме на английском откройте ссылку и задайте пароль длиной не менее 15 символов.') :
      cancel ? t('Only a pending registration can be removed here. This cannot be undone.',
        'Здесь можно удалить только неподтверждённую регистрацию. Это действие нельзя отменить.') : '';
    const back = () => {
      const keep = $('emailRemember')?.checked ?? remember;
      if (signIn || fromChooser) return home(keep);
      emailForm('sign-in', $('accountEmail').value.trim(), keep);
    };
    const current = show(title, `<form id="emailForm" method="post">
      <label for="accountEmail">${t('Email','Электронная почта')}</label>
      <input id="accountEmail" type="email" inputmode="email" autocomplete="username" maxlength="254"
        autocapitalize="none" spellcheck="false" required value="${esc(address)}">
      ${reset ? '' : `<label for="accountPassword">${t('Password','Пароль')}</label>
        <div class="password-input"><input id="accountPassword" type="password" maxlength="256" ${register ? 'minlength="15"' : ''}
         autocomplete="${register ? 'new-password' : 'current-password'}" required>
        <button id="passwordVisibility" type="button" aria-controls="accountPassword${register ? ' repeatPassword' : ''}"
          aria-label="${t('Show password', 'Показать пароль')}">${eye}</button></div>`}
      ${tip ? `<small>${tip}</small>` : ''}
      ${register ? `<label for="repeatPassword">${t('Confirm password','Повторите пароль')}</label>
        <input id="repeatPassword" type="password" autocomplete="new-password" maxlength="256" required>` : ''}
      ${signIn ? `<label class="account-check"><input id="emailRemember" type="checkbox" ${remember ? 'checked' : ''}>
        ${t('Keep me signed in for 7 days', 'Запомнить вход на 7 дней')}</label>` : ''}
      <button id="submitEmail" class="${cancel ? 'account-danger' : 'account-primary'}" type="submit">${label}</button>
      </form>
      ${signIn ? `<div class="account-recovery">${b('goReset', t('Forgot password?','Забыли пароль?'), 'account-text')}
         ${b('goRegister', t('Create an account','Создать аккаунт'), 'account-text')}</div>` : ''}
      ${reset ? '' : `<small>${t('Firebase checks your password. Studio never stores it.',
        'Пароль проверяет Firebase. Studio его не хранит.')}</small>`}
      ${signIn ? `<details><summary>${t('Waiting for verification?','Не получили письмо?')}</summary>
        <div class="account-actions">${b('goResend',t('Resend','Отправить повторно'))}
        ${b('goCancel',t('Cancel registration','Отменить регистрацию'))}</div></details>` : ''}`, back);
    const form = $('emailForm');
    // Keep verification instructions and validation errors beside the form on short screens.
    form.before($('accountMessage'));
    const visibility = $('passwordVisibility');
    function showPassword(reveal) {
      if (!visibility) return;
      for (const input of [$('accountPassword'), $('repeatPassword')]) {
        if (input) input.type = reveal ? 'text' : 'password';
      }
      visibility.innerHTML = reveal ? eyeOff : eye;
      visibility.setAttribute('aria-label', reveal ? t('Hide password', 'Скрыть пароль') : t('Show password', 'Показать пароль'));
    }
    if (visibility) visibility.onclick = () => showPassword($('accountPassword').type === 'password');
    const next = action => () => emailForm(action, $('accountEmail').value, $('emailRemember')?.checked);
    bind('goRegister', next('register'));
    bind('goReset', next('reset'));
    bind('goResend', next('resend'));
    bind('goCancel', next('cancel'));
    message(hint);
    form.onsubmit = async event => {
      event.preventDefault();
      const submit = $('submitEmail');
      if (submit.disabled) return;
      showPassword(false);
      const email = $('accountEmail').value.trim(), password = $('accountPassword')?.value;
      if (signIn && [...password].length < 15) return message(errorText('password_short'));
      if (register && ([...password].length < 15 || [...password].length > 128)) return message(errorText('password'));
      if (register && password !== $('repeatPassword').value) return message(t('Passwords do not match.', 'Пароли не совпадают.'));
      submit.disabled = true;
      const body = { mode, lang: language(), email };
      if (!reset) body.password = password;
      if (signIn) body.remember = $('emailRemember').checked;
      message('');
      submit.textContent = t('Please wait…', 'Подождите…');
      try {
        if (!await flush()) throw Error('failed');
        const result = await api('email', body);
        if (result.signed) {
          account.signedInByEmail();
          return;
        }
        if (current !== generation || !dialog.open) return;
        const success = reset ? t('If you sign in with a password, check your inbox and spam. Use the link to set a password with at least 15 characters.',
            'Если вы входите по паролю, проверьте почту и «Спам». По ссылке из письма на английском задайте пароль длиной не менее 15 символов.') :
          cancel ? t('Pending registration removed.', 'Регистрация отменена.') :
          t('Check your inbox and spam for a message from ABAP Interview Studio. Verify your email, then sign in. Already registered? Use your usual sign-in.',
            'Проверьте почту и «Спам». Для нового аккаунта откройте письмо на английском от ABAP Interview Studio и подтвердите адрес. Уже есть аккаунт? Войдите как обычно.');
        emailForm('sign-in', email, remember, success);
      } catch (error) {
        if (current !== generation || !dialog.open) return;
        if ($('accountPassword')) $('accountPassword').value = '';
        if ($('repeatPassword')) $('repeatPassword').value = '';
        message(errorText(error));
        if (error.message === 'unverified') form.parentElement.querySelector('details').open = true;
      } finally { submit.disabled = false; submit.textContent = label; }
    };
  }

  function privacy() {
    show(privacyName(), `<h3>${t('On this device', 'На этом устройстве')}</h3>
      <p>${t('Guest bookmarks, collections, settings and practice results stay in this browser. Sign-in never imports them automatically.',
        'Закладки, подборки, настройки и результаты гостя хранятся в браузере. Вход не переносит их автоматически.')}</p>
      ${account.local ? '' : `<label class="account-check"><input type="checkbox" id="keepHistory" ${account.historyEnabled ? 'checked' : ''}>
        ${t('Remember my guest reading history on this device', 'Хранить историю чтения гостя на этом устройстве')}</label>
      <small>${t('Turn off to remove saved guest history. Your bookmarks stay.', 'Отключите, чтобы удалить локальную историю гостя. Закладки сохранятся.')}</small>`}
      ${b('clearGuest', t('Clear guest data…', 'Очистить данные гостя…'))}
      <h3>${t('Sign-in cookies', 'Cookies для входа')}</h3>
      <p>${t('The site uses cookies to verify the sign-in request and keep your session active. By default they last for this browser session. With “Keep me signed in”, the session renews for up to 7 days at a time. Sign out on shared devices.',
        'Cookies помогают проверить запрос входа и поддерживать сессию. По умолчанию вход действует в рамках сеанса браузера. Если выбрать «Запомнить вход», сессия продлевается на срок до 7 дней. На общем компьютере выходите из аккаунта.')}</p>
      <p>${t('No advertising or analytics cookies. The library works without sign-in.', 'Нет рекламных и аналитических cookies. Библиотека работает без регистрации.')}</p>
      <h3>${t('In your account', 'В аккаунте')}</h3>
      <p>${t('Cloudflare D1 stores your profile, study choices, progress, saved collections, interview templates and drafts you save explicitly. Keep personal information and work code out of titles and drafts.',
        'В Cloudflare D1 хранятся профиль, настройки, прогресс, подборки, шаблоны интервью и явно сохранённые черновики. Не добавляйте персональные данные и рабочий код в названия и черновики.')}</p>
      <a href="privacy.html#${language()}" target="_blank" rel="noopener">${t('Read the privacy notice', 'Как обрабатываются данные')} ↗</a>`);
    if ($('keepHistory')) $('keepHistory').onchange = event => {
      try { account.setHistory(event.target.checked); message(t('Updated.', 'Изменения сохранены.')); }
      catch { event.target.checked = false; message(t('Storage unavailable.', 'Хранилище недоступно.')); }
    };
    bind('clearGuest', () => {
      show(t('Clear guest data?', 'Очистить данные гостя?'),
        `<p>${t('Remove guest progress, bookmarks, saved lists and settings from this browser. Your account is unaffected.',
          'Удалить прогресс гостя, закладки, списки и настройки из этого браузера. Данные в аккаунте сохранятся.')}</p>
        <div class="account-actions">${b('keepGuest', t('Cancel','Отмена'))}${b('removeGuest', t('Clear guest data', 'Очистить данные гостя'), 'account-danger')}</div>`, privacy);
      bind('keepGuest', privacy);
      bind('removeGuest', async () => {
        if (!await account.flush()) throw Error('failed');
        account.setHistory(false);
        for (const key of [...Object.values(StudioSync.keys), 'abap-studio-subtopics-v1']) window.localStorage.removeItem(key);
        history.replaceState(null, '', location.pathname + '?lang=' + language());
        location.reload();
      });
    });
  }

  function transfer() {
    const skipped = [];
    const data = account.guestData(skipped);
    const counts = [
      [t('Bookmarks', 'Закладки'), data.bookmarks?.length],
      [t('Collections', 'Подборки'), data.collections?.collections?.length],
      [t('Reviewed', 'Оценено'), Object.keys(data.ratings || {}).length],
      [t('Visited', 'Прочитано'), data.visited?.length],
      [t('Quiz questions', 'Вопросы квиза'), Object.keys(data.quiz?.attempts || {}).length],
      ['Live coding', data.coding?.length],
      [t('Interview templates', 'Шаблоны интервью'), data.templates?.length],
      [t('Rapid rounds', 'Блицы'), data.rapid?.length]
    ];
    const available = Object.keys(data).length;
    show(t('Import guest data', 'Перенести данные гостя'), available ? `
      <p>${t('Only import your own data. This includes guest settings, titles and progress. Existing account choices take priority. The browser copy stays here.',
        'Переносите только свои записи. Добавим настройки, названия и прогресс гостя. При совпадении сохраним версию аккаунта. Копия в браузере останется.')}</p>
      <dl class="account-counts">${counts.filter(([, count]) => Number.isInteger(count) && count).map(([name, count]) =>
        `<div><dt>${name}</dt><dd>${count}</dd></div>`).join('')}</dl>
      ${b('confirmImport', t('Copy to my account', 'Скопировать в аккаунт'), 'account-primary')}` :
      `<p>${t('No guest data to import.', 'Нет данных гостя для переноса.')}</p>`);
    if (skipped.length) message(t('Some outdated or damaged records will stay on this device only.', 'Устаревшие или повреждённые записи останутся только на устройстве.'));
    bind('confirmImport', account.importDevice);
  }

  async function security() {
    const current = show(t('Sign-in and security', 'Вход и безопасность'), `<p>${t('Checking sessions…','Проверяем сессии…')}</p>`);
    const [info, providers] = await Promise.all([account.api('security'), account.configured()]);
    if (generation !== current || !dialog.open) return;
    const available = ['google', 'github'].filter(p => providers.includes(p) && !info.connected.includes(p));
    show(t('Sign-in and security', 'Вход и безопасность'), `<h3>${t('Connected','Подключено')}</h3>
      <p>${info.connected.map(providerName).join(' · ')}</p>
      ${available.length ? `<p>${t('Add another way to sign in with the same verified email.', 'Добавьте способ входа с той же подтверждённой почтой.')}</p>
      <div class="provider-buttons">${available.map(key => providerButton(key, true)).join('')}</div>` : ''}
      <h3>${t('Active sessions', 'Активные сессии')} · ${info.sessions}</h3>
      ${info.sessions > 1 ? b('closeOthers', t('Sign out on other devices','Выйти на других устройствах')) : ''}
      <h3>${t('Your data', 'Ваши данные')}</h3>
      <p>${t('For sensitive actions you may need to sign in again.', 'Для важных действий может потребоваться повторный вход.')}</p>
      <div class="account-actions">${b('exportAccount',t('Download my data', 'Скачать данные'))}
      ${b('deleteAccount',t('Delete account…', 'Удалить аккаунт…'), 'account-danger')}</div>`);
    for (const key of available) bind('connect-' + key, () => account.authorize(key, false, true));
    bind('closeOthers', async () => { await account.api('logout-others'); await security(); });
    bind('exportAccount', async () => {
      if (!await account.flush()) throw Error('failed');
      const report = await account.api('export');
      const file = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url; a.download = 'studio-account-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    });
    bind('deleteAccount', () => confirmDeletion(info.connected.includes('firebase')));
  }

  function confirmDeletion(hasPassword) {
    show(t('Delete this account?', 'Удалить этот аккаунт?'), `<p><strong>${esc(account.user.email)}</strong></p>
      <p>${t('This permanently deletes your synced data, saved drafts and links, and signs you out on all devices. Guest data stays on this device.',
        'Все данные аккаунта, сохранённый код и ссылки будут удалены без возможности отмены. Все сеансы завершатся. Локальные данные гостя сохранятся.')}</p>
      ${hasPassword ? `<label for="erasePassword">${t('Current password','Текущий пароль')}</label>
        <input id="erasePassword" type="password" maxlength="256" autocomplete="current-password">` : ''}
      <label for="deleteConfirmation">${t('Type DELETE to confirm','Для подтверждения введите DELETE')}</label>
      <input id="deleteConfirmation" type="text" autocomplete="off" spellcheck="false" maxlength="6">
      <div class="account-actions">${b('keepAccount', t('Cancel','Отмена'))}
      ${b('eraseAccount', t('Delete permanently','Удалить навсегда'), 'account-danger')}</div>`, home);
    $('eraseAccount').disabled = true;
    const validate = () => { $('eraseAccount').disabled = $('deleteConfirmation').value !== 'DELETE' ||
      hasPassword && !$('erasePassword').value; };
    $('deleteConfirmation').oninput = validate;
    if (hasPassword) $('erasePassword').oninput = validate;
    bind('keepAccount', home);
    bind('eraseAccount', () => {
      if ($('deleteConfirmation').value === 'DELETE') return account.leave({ remove: true, password: $('erasePassword')?.value });
    });
  }

  const date = seconds => new Date(seconds * 1000).toLocaleDateString(language());
  async function links() {
    const current = show(shareName(), `<p>${t('Loading…','Загружаем…')}</p>`);
    const { links } = await account.api('shares');
    if (generation !== current || !dialog.open) return;
    show(shareName(), links.length ? links.map((record, i) => `<div class="account-link">
      <strong>${esc(record.questionIds.slice(0, 3).join(' · '))}${record.questionIds.length > 3 ? ' …' : ''}</strong>
      <small>${t('Expires', 'До')} ${date(record.expires)} · ${record.questionIds.length} ${t('items', 'вопр.')}</small>
      ${b('revoke-' + i, t('Revoke link','Отозвать ссылку'))}</div>`).join('') :
      `<p>${t('No active links. Create a link from My collections.', 'Нет активных ссылок. Ссылку можно создать в «Моих подборках».')}</p>`);
    links.forEach((record, i) => bind('revoke-' + i, async () => {
      await account.api('revoke', { id: record.id });
      await AccountPanel.links();
    }));
  }

  function share(item) {
    show(t('Share questions', 'Поделиться вопросами'), `<strong>${esc(item.title)}</strong>
      <p>${t('Anyone with the link can read and copy this set for 7 days. Only the current questions are shared. Your title, name and progress remain private.',
        'В течение 7 дней любой, у кого есть ссылка, сможет прочитать и скопировать эти вопросы. Название, имя и прогресс останутся скрыты.')}</p>
      ${b('makeShare', t('Create read-only link','Создать ссылку для чтения'), 'account-primary')}`, null);
    bind('makeShare', async () => {
      if (!await account.flush()) throw Error('failed');
      const current = generation;
      const result = await account.api('share', { collection: item.id });
      if (current !== generation || !dialog.open) return;
      const link = location.origin + '/#share=' + result.token;
      show(t('Your link', 'Ваша ссылка'), `<label for="sharedLink">${t('Valid until', 'Действует до')} ${date(result.expires)}</label>
        <input id="sharedLink" type="text" readonly value="${esc(link)}">
        <small>${t('Copy it now. You can revoke it later in Account → Shared links.',
          'Скопируйте сейчас. Отозвать ссылку можно в разделе «Аккаунт → Ссылки на подборки».')}</small>
        <div class="account-actions">${b('copyShare',t('Copy link','Скопировать ссылку'),'account-primary')}
        ${b('revokeShare', t('Revoke link','Отозвать ссылку'))}</div>`, null);
      bind('copyShare', async () => {
        try {
          await navigator.clipboard.writeText(link);
          message(t('Copied.', 'Скопировано.'));
        } catch {
          $('sharedLink').select();
          message(t('Copy the selected link.', 'Скопируйте выделенную ссылку.'));
        }
      });
      bind('revokeShare', async () => { await account.api('revoke', { id: result.id }); close(); });
    });
  }

  async function receive(token) {
    const title = t('Shared questions', 'Вопросы по ссылке');
    const current = show(title, `<p>${t('Loading…','Загружаем…')}</p>`, null);
    let response;
    try { response = await account.api('open', { token }); }
    catch (error) {
      if (generation === current && dialog.open) show(title, `<p>${error.message === 'missing' ?
        t('This link expired or was revoked.', 'Срок ссылки истёк или её отозвали.') : errorText(error)}</p>`, null);
      return;
    }
    if (generation !== current || !dialog.open) return;
    const items = response.questionIds.map(id => library.byId.get(id)).filter(Boolean);
    show(title, `<p>${t('Read-only list until','Список для чтения до')} ${date(response.expires)}</p>
      <label for="copyTitle">${t('Name your copy','Название вашей копии')}</label>
      <input id="copyTitle" type="text" maxlength="80" value="${title}">
      ${b('copyList',t('Save a copy','Сохранить копию'),'account-primary')}
      <div class="account-list">${items.map(item => row('shared-' + item.id, esc(item.question), esc(item.id))).join('')}</div>`, null, true);
    for (const item of items) bind('shared-' + item.id, () => { close(); library.open(item.id); });
    bind('copyList', () => {
      const result = library.save($('copyTitle').value, items.map(item => item.id));
      if (!result.ok) return message(result.error);
      close();
      library.collections();
    });
  }

  function mount(parent, content) {
    if (account.presenting) return;
    library = content;
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.id = 'accountMenu';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.onclick = () => { trigger.focus({ preventScroll: true }); home(); };
    parent.append(trigger);
    window.addEventListener('studio-account', paint);
    paint();
    if (opened) return;
    opened = true;
    if (library && account.hosted) addEventListener('hashchange', event => {
      const token = account.takeShare();
      if (!token) return;
      event.stopImmediatePropagation();
      receive(token);
    }, true);
    if (account.sharedToken && library) receive(account.sharedToken);
    else if (account.login && account.hosted) {
      home();
      if (account.login === 'ok' && account.user) {
        if (Object.keys(account.guestData()).length) message(t('Signed in. Guest data remains separate unless you import it.',
          'Вход выполнен. Данные гостя хранятся отдельно, пока вы не решите их перенести.'));
      } else if (account.login === 'unlinked') {
        message(t('Use your original sign-in, then connect a second provider in Security.',
          'Войдите прежним способом и подключите второй сервис в разделе «Вход и безопасность».'));
      } else message(account.login === 'expired' ? t('Your session expired.', 'Сессия истекла.') :
        t('Sign-in was cancelled or failed. Try again with a verified email.',
          'Вход отменён или не удался. Повторите с подтверждённой почтой.'));
    }
  }
  return { mount, show, close, home, links, message, share, bind, privacy, errorText, row, b };
})();
