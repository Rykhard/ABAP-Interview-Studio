// Account data lives in this page's memory. Guest storage is never used as a cloud cache.
const StudioAccount = (() => {
  const local = location.protocol === 'file:';
  const page = document.body.dataset.tool || 'library';
  const query = new URLSearchParams(location.search);
  const presenting = page === 'coding' && query.get('mode') === 'interview';
  const hosted = !local && !presenting && ['http:', 'https:'].includes(location.protocol);
  const device = window;
  const { names, keys, encode, decode, merge, same } = StudioSync;
  const memory = new Map();
  const recent = new Set([keys.lastQuestion, keys.visited]);
  const historyKey = 'abap-studio-history-v1';
  const returnKey = 'abap-studio-return-v1';
  const signedHint = () => {
    try { return /(?:^|;\s*)studio_signed=[17](?:;|$)/.test(document.cookie); }
    catch { return false; }
  };
  let historyEnabled = local;
  try { historyEnabled ||= device.localStorage.getItem(historyKey) === 'yes'; } catch { /* Optional. */ }
  let user = null, providers, revision = 0, remote = {}, model = {}, accepted = {};
  let status = '', dirty = false, inFlight = null, timer, remoteChanges = false, locked = false;
  let channel, updated = Date.now(), changeVersion = 0, lastFault = '', sharedToken = '';
  let login = query.get('login');
  function takeShare() {
    const share = page === 'library' && location.hash.match(/^#share=([a-f0-9]{64})$/);
    if (!share) return '';
    history.replaceState(null, '', location.pathname + location.search);
    return share[1];
  }
  const notify = () => window.dispatchEvent(new Event('studio-account'));
  const signal = kind => channel?.postMessage({ kind, owner: user?.id, revision });
  const signOutPage = () => {
    locked = true;
    clearTimeout(timer);
    history.replaceState(null, '', location.pathname);
    location.reload();
  };
  function resetIdentity() {
    locked = true;
    clearTimeout(timer);
    document.body.hidden = true;
    history.replaceState(null, '', location.pathname);
    location.reload();
  }
  async function api(action, body = {}, keepalive = false) {
    if (!hosted || locked) throw Error('unavailable');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), action === 'session' ? 6000 : 15000);
    try {
      const response = await fetch('/api/account/' + action, {
        method: 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
        signal: controller.signal, keepalive, body: JSON.stringify(body),
        headers: { 'Content-Type': 'application/json', 'X-Studio-Request': '1',
          ...(user ? { 'X-Studio-Account': user.id } : {}) }
      });
      // Static mirrors and Pages previews provide the same guest features without an account API.
      if (action === 'providers' && response.status === 404) return { providers: [] };
      const result = await response.json();
      if (!response.ok) {
        if (user && (result.error === 'identity_changed' || result.error === 'signed_out')) {
          resetIdentity();
        }
        throw Error(result.error || 'unavailable');
      }
      return result;
    } finally { clearTimeout(timeout); }
  }
  const store = {
    getItem(key) {
      if (user || locked || presenting) {
        const name = names.get(key);
        if (user && Object.hasOwn(model, name)) return encode(name, model[name]);
        if (presenting && ['language', 'theme'].includes(name)) return device.localStorage.getItem(key);
        return memory.get(key) ?? null;
      }
      if (recent.has(key) && !historyEnabled) return memory.get(key) ?? null;
      return device.localStorage.getItem(key);
    },
    setItem(key, value) {
      if (locked || presenting || recent.has(key) && !user && !historyEnabled) {
        memory.set(key, value);
        return;
      }
      if (!user) return device.localStorage.setItem(key, value);
      const field = names.get(key);
      if (!field) { memory.set(key, value); return; }
      const next = decode(field, value);
      if (same(model[field], next)) return;
      model[field] = next;
      changeVersion++;
      dirty = true;
      if (status !== 'conflict') {
        status = 'pending';
        clearTimeout(timer);
        timer = setTimeout(() => flush(), 480);
      }
      notify();
    }
  };

  function setHistory(enabled) {
    device.localStorage.setItem(historyKey, enabled ? 'yes' : 'no');
    historyEnabled = enabled;
    for (const key of recent) {
      if (!enabled) {
        device.localStorage.removeItem(key);
        memory.delete(key);
      } else if (memory.has(key)) device.localStorage.setItem(key, memory.get(key));
    }
  }

  async function refresh() {
    const latest = await api('session');
    if (latest.user.id !== user?.id) { resetIdentity(); throw Error('identity_changed'); }
    updated = Date.now();
    if (latest.revision > revision) {
      remote = latest.data;
      revision = latest.revision;
      remoteChanges = true;
      notify();
    }
  }

  async function transmit(prefer, leaving) {
    const localVersion = changeVersion, snapshot = structuredClone(model);
    for (let attempt = 0; attempt < 3; attempt++) {
      const proposed = merge(accepted, snapshot, remote, prefer);
      if (proposed.conflicts.length) {
        status = 'conflict';
        notify();
        return false;
      }
      const payload = { data: proposed.data, revision };
      try {
        const small = leaving && new Blob([JSON.stringify(payload)]).size < 60000;
        const result = await api('sync', payload, small);
        revision = result.revision;
        remote = proposed.data;
        accepted = snapshot;
        updated = Date.now();
        remoteChanges = !same(remote, accepted);
        dirty = localVersion !== changeVersion;
        status = dirty ? 'pending' : 'saved';
        lastFault = '';
        signal('updated');
        notify();
        return true;
      } catch (error) {
        if (error.message !== 'changed' || leaving) throw error;
        await refresh();
        prefer = '';
      }
    }
    throw Error('changed');
  }

  async function flush(prefer = '', leaving = false) {
    clearTimeout(timer);
    if (!dirty || !user) return true;
    if (locked || status === 'conflict' && !prefer) return false;
    if (inFlight) return await inFlight && (!dirty || flush(prefer, leaving));
    inFlight = transmit(prefer, leaving).catch(error => {
      lastFault = error.message;
      status = 'failed';
      notify();
      return false;
    }).finally(() => { inFlight = null; });
    const ok = await inFlight;
    return ok && (!dirty || flush('', leaving));
  }

  function listen() {
    try {
      channel = new BroadcastChannel('abap-studio-account-v1');
      channel.onmessage = ({ data }) => {
        if (data.kind === 'logout' && data.owner === user?.id ||
            data.kind === 'login' && user && data.owner !== user.id) resetIdentity();
        else if (data.kind === 'updated' && data.owner === user?.id && data.revision > revision ||
                 data.kind === 'login' && !user) {
          remoteChanges = true;
          notify();
        }
      };
    } catch { /* The server also checks the active owner on every write. */ }
    if (!user) return;
    addEventListener('online', () => flush());
    addEventListener('pagehide', event => {
      if (event.persisted) document.body.hidden = true;
      flush('', true);
    });
    addEventListener('pageshow', async event => {
      if (!event.persisted) return;
      if (!signedHint()) return resetIdentity();
      // The session could have changed while this page was in the back-forward cache.
      try { await refresh(); }
      catch { if (!locked) resetIdentity(); }
      if (!locked) document.body.hidden = false;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) flush('', true);
      else if (!signedHint()) resetIdentity();
      else if (!dirty && !inFlight && Date.now() - updated > 60000) refresh().catch(() => {});
    });
    addEventListener('beforeunload', event => {
      if (dirty && !locked) {
        event.preventDefault();
        event.returnValue = true;
      }
    });
    document.addEventListener('click', async event => {
      const link = event.target.closest('a[href]');
      if (!dirty || !link || event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey ||
          event.metaKey || event.altKey || link.target || link.hasAttribute('download')) return;
      const to = new URL(link.href);
      if (to.origin !== location.origin || to.pathname === location.pathname) return;
      event.preventDefault();
      if (await flush()) location.assign(to.href);
    }, true);
  }

  function guestData(skipped) {
    try {
      const guest = StudioSync.fromDevice(device.localStorage, guestSchema(), skipped);
      if (!historyEnabled) { delete guest.visited; delete guest.lastQuestion; }
      return guest;
    } catch { return {}; }
  }
  async function importDevice() {
    if (!user || !await flush()) throw Error('failed');
    const guest = guestData();
    // Import missing items only. An existing account choice wins a direct conflict.
    const combined = merge({}, guest, remote, 'remote').data;
    if (!guestSchema().validData(combined)) throw Error('import_limit');
    const result = await api('sync', { revision, data: combined });
    revision = result.revision;
    signal('updated');
    location.reload();
  }
  async function authorize(provider, remember, link = false) {
    if (!await flush()) throw Error('failed');
    const target = await api(link ? 'link' : 'login', link ? { provider } : { provider, remember });
    const destination = new URL(target.url);
    if (!['https://github.com', 'https://accounts.google.com'].includes(destination.origin)) throw Error('invalid');
    try {
      sessionStorage.setItem(returnKey, JSON.stringify({
        page, lang: document.documentElement.lang, hash: location.hash.slice(0, 512), expires: Date.now() + 600000
      }));
    } catch { /* The library is a safe fallback destination. */ }
    location.assign(destination.href);
  }

  function afterLogin() {
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(returnKey));
      sessionStorage.removeItem(returnKey);
    } catch { /* No persistent redirect is required for login. */ }
    const url = new URL(location.href);
    url.searchParams.delete('login');
    if (login === 'ok' && saved?.expires > Date.now() && typeof saved.hash === 'string') {
      if (['coding', 'interview'].includes(saved.page) && saved.page !== page) {
        const dest = new URL('/' + saved.page, location.origin);
        dest.searchParams.set('login', 'ok');
        if (['ru', 'en'].includes(saved.lang)) dest.searchParams.set('lang', saved.lang);
        dest.hash = saved.hash;
        location.replace(dest.href);
        return true;
      }
      if (['ru', 'en'].includes(saved.lang)) url.searchParams.set('lang', saved.lang);
      url.hash = saved.hash;
    }
    history.replaceState(null, '', url.href);
    return false;
  }

  function start(boot) {
    if (!hosted) { boot(store); return; }
    sharedToken = takeShare();
    if (login && afterLogin()) return;
    if (!signedHint() && login !== 'ok') { listen(); boot(store); return; }
    const loading = document.createElement('p');
    loading.className = 'account-loading';
    loading.setAttribute('role', 'status');
    loading.textContent = document.documentElement.lang === 'ru' ? 'Загружаем ваш прогресс…' : 'Loading your progress…';
    document.body.prepend(loading);
    api('session').then(result => {
      user = result.user;
      providers = result.providers;
      revision = result.revision;
      remote = result.data;
      accepted = structuredClone(remote);
      model = structuredClone(remote);
      status = 'saved';
    }).catch(error => {
      if (error.message === 'signed_out') login = 'expired';
      else { locked = true; status = 'offline'; }
    }).finally(() => {
      loading.remove();
      listen();
      if (login === 'ok' && user) signal('login');
      boot(store);
    });
  }

  function signedInByEmail() {
    try { sessionStorage.removeItem(returnKey); } catch { /* Optional. */ }
    const url = new URL(location.href);
    url.searchParams.set('login', 'ok');
    history.replaceState(null, '', url.href);
    location.reload();
  }
  async function leave({ remove = false, password, discard = false } = {}) {
    if (!remove && !discard && !await flush()) throw Error('failed');
    if (remove) await api('delete', { confirmation: 'DELETE', password });
    else await api('logout');
    signal('logout');
    signOutPage();
  }
  async function configured() {
    if (!hosted) return [];
    if (!providers) providers = (await api('providers')).providers;
    return providers;
  }
  return {
    api, start, store, flush, leave, authorize, guestData, importDevice, configured, setHistory,
    page, hosted, presenting, local, takeShare, signedInByEmail,
    get user() { return user; }, get login() { return login; }, get locked() { return locked; },
    get sharedToken() { return sharedToken; }, get historyEnabled() { return historyEnabled; },
    get data() { return user ? model : guestData(); }, get status() { return status; },
    get lastFault() { return lastFault; }, get remoteChanges() { return remoteChanges; }
  };
})();
