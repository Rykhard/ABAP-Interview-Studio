// Compare the state this tab last acknowledged with edits here and on the server.
// A newer revision never authorizes a blind overwrite of another device's changes.
const StudioSync = (() => {
  const keys = {
    language: 'abap-studio-language-v1', theme: 'abap-studio-theme-v1',
    answerView: 'abap-studio-answer-view-v2', reading: 'abap-studio-reading-v1',
    learning: 'abap-studio-learning-v1', lastQuestion: 'abap-studio-last-question-v1',
    bookmarks: 'abap-studio-bookmarks-v1', visited: 'abap-studio-visited-v1',
    ratings: 'abap-study-ratings-v2', progress: 'abap-study-progress-v1',
    views: 'abap-studio-study-views-v1', quiz: 'abap-study-quiz-v1',
    coding: 'abap-studio-code-progress-v1', collections: 'studio.jobCollections.v1',
    rapid: 'abap-studio-rapid-sets-v1', templates: 'abap-studio-templates-v1',
    plan: 'abap-studio-plan-v1', order: 'abap-studio-topic-order-v1'
  };
  const names = new Map(Object.entries(keys).map(([field, key]) => [key, field]));
  const plain = new Set(['language', 'theme', 'answerView', 'lastQuestion', 'order']);
  const encode = (field, value) => plain.has(field) ? value : JSON.stringify(value);
  const decode = (field, value) => plain.has(field) ? value : JSON.parse(value);
  // Field order can change during a merge. Only arrays (e.g. plans) carry an order.
  function same(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a)) {
      return Array.isArray(b) && a.length === b.length && a.every((value, i) => same(value, b[i]));
    }
    if (Array.isArray(b)) return false;
    const fields = Object.keys(a);
    return fields.length === Object.keys(b).length &&
      fields.every(field => Object.hasOwn(b, field) && same(a[field], b[field]));
  }
  function fromDevice(store, schema, skipped = []) {
    const data = {};
    for (const [name, key] of Object.entries(keys)) {
      try {
        const value = store.getItem(key);
        if (!value) continue;
        const entry = decode(name, value);
        if (schema.validData({ [name]: entry })) data[name] = entry;
        else skipped.push(name);
      } catch { skipped.push(name); }
    }
    return data;
  }

  function merge(before, here, remote, prefer = '') {
    const conflicts = new Set();
    function pick(name, base, current, other) {
      if (same(base, current)) return other;
      if (same(base, other) || same(current, other)) return current;
      if (name === 'lastQuestion') return prefer === 'remote' ? other : current;
      if (!prefer) conflicts.add(name);
      return prefer === 'local' ? current : other;
    }
    function rows(name, base, current, other, key) {
      const [a, b, c] = [base, current, other].map(items => new Map((items || []).map(item => [key(item), item])));
      const values = [];
      for (const id of new Set([...b.keys(), ...c.keys(), ...a.keys()])) {
        const item = pick(name, a.get(id), b.get(id), c.get(id));
        if (item !== undefined) values.push(item);
      }
      return values;
    }
    const identity = item => item;
    function fields(name, base, current, other) {
      return Object.fromEntries(rows(name, ...[base, current, other].map(value => Object.entries(value || {})), pair => pair[0]));
    }
    const data = {};
    // The done flag and recall rating describe a single assessment. Resolve them together.
    const assessment = state => Object.fromEntries([...new Set([
      ...Object.keys(state.progress || {}), ...Object.keys(state.ratings || {})
    ])].map(id => [id, [state.progress?.[id], state.ratings?.[id]]]));
    const marks = fields('ratings', ...[before, here, remote].map(assessment));
    for (const [index, name] of ['progress', 'ratings'].entries()) {
      if (![before, here, remote].some(state => state[name])) continue;
      data[name] = Object.fromEntries(Object.entries(marks).filter(([, pair]) => pair[index] !== undefined)
        .map(([id, pair]) => [id, pair[index]]));
    }
    for (const field of Object.keys(keys)) {
      if (field === 'progress' || field === 'ratings') continue;
      const a = before[field], b = here[field], c = remote[field];
      let value;
      if (same(a, b) || same(a, c) || same(b, c)) value = pick(field, a, b, c);
      else if (['views', 'reading', 'learning'].includes(field)) value = fields(field, a, b, c);
      else if (field === 'collections') {
        value = { version: 1, collections: rows(field, a?.collections, b?.collections, c?.collections, item => item.id) };
      } else if (field === 'quiz') {
        value = {
          attempts: fields(field, a?.attempts, b?.attempts, c?.attempts),
          mastered: rows(field, a?.mastered, b?.mastered, c?.mastered, identity)
        };
      } else if (['templates', 'rapid'].includes(field)) value = rows(field, a, b, c, item => item.name.toLowerCase());
      else if (field === 'coding') value = rows(field, a, b, c, pair => pair[0]);
      else if (['visited', 'bookmarks'].includes(field)) value = rows(field, a, b, c, identity);
      else value = pick(field, a, b, c);
      if (value !== undefined) data[field] = value;
    }
    return { data, conflicts: [...conflicts] };
  }
  return { keys, names, fromDevice, encode, decode, merge, same };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = StudioSync;
