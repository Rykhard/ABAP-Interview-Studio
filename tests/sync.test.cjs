const test = require('node:test');
const assert = require('node:assert/strict');
const sync = require('../src/shared/sync.js');
const catalog = require('../server/accounts/ids.json');
const [a, b, c] = catalog.questions;

test('a guest transfer reads only known keys and rejects malformed or private data before upload', async () => {
  const { accountSchema } = await import('../src/shared/account-data.mjs');
  const schema = accountSchema(catalog);
  const local = {
    [sync.keys.language]: 'en',
    [sync.keys.templates]: JSON.stringify([{ name: 'Role', notes: 'Private' }]),
    [sync.keys.visited]: JSON.stringify([a, b]),
    [sync.keys.collections]: '{bad',
    [sync.keys.ratings]: '{"constructor": 0}',
    [sync.keys.bookmarks]: JSON.stringify([a, 'removed-item']),
    vacancy: 'Internal'
  };
  const skipped = [];
  const clean = sync.fromDevice({ getItem: key => local[key] }, schema, skipped);
  assert.deepEqual(clean, { language: 'en', visited: [a, b] });
  assert.deepEqual(skipped.sort(), ['bookmarks', 'collections', 'ratings', 'templates']);
  for (const [key, value] of Object.entries(clean)) {
    assert.deepEqual(sync.decode(key, sync.encode(key, value)), value);
  }
  const plan = { name: 'Review', role: 'senior', profile: 'cloud', topics: ['rap'], exercise: '' };
  assert.equal(schema.validData({ templates: [{ ...plan, ids: catalog.questions.slice(0, 20) }] }), true);
  assert.equal(schema.validData({ templates: [{ ...plan, ids: catalog.questions.slice(0, 21) }] }), false);
});

test('both devices keep separate additions, removals and edits without restoring deleted records', () => {
  const before = { bookmarks: [a, b], ratings: { [a]: 1 }, visited: [a], language: 'en' };
  const here = { ...before, bookmarks: [b], ratings: { [a]: 1, [b]: 0 }, language: 'ru' };
  const there = { ...before, bookmarks: [a, c], ratings: { [a]: 2 }, visited: [a, c] };
  const result = sync.merge(before, here, there);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.data, { bookmarks: [c], ratings: { [a]: 2, [b]: 0 }, visited: [a, c], language: 'ru' });
  assert.deepEqual(sync.merge(here, { ...here, theme: 'dark' }, result.data).data,
    { ...result.data, theme: 'dark' });
  assert.deepEqual(before.bookmarks, [a, b]);
});

test('divergent edits to the same question resolve its rating and completion flag as a pair', () => {
  const local = { progress: { [a]: true }, ratings: { [a]: 3 }, bookmarks: [b] };
  const other = { progress: {}, ratings: { [a]: 0 }, bookmarks: [c] };
  assert.deepEqual(sync.merge({}, local, other).conflicts, ['ratings']);
  const keep = sync.merge({}, local, other, 'local');
  const replace = sync.merge({}, local, other, 'remote');
  assert.deepEqual(keep.data, { ...local, bookmarks: [b, c] });
  assert.deepEqual(replace.data, { ...other, bookmarks: [b, c] });
  assert.deepEqual(replace.conflicts, []);
});

test('import keeps account settings, current position and matching named lists, adding new ones', () => {
  const plan = { name: 'Core', ids: [a] };
  const another = { name: 'Delivery', ids: [b] };
  const guest = { rapid: [{ name: 'core', ids: [c] }, another], lastQuestion: a, theme: 'light', language: 'ru' };
  const cloud = { rapid: [plan], lastQuestion: b, theme: 'dark' };
  assert.deepEqual(sync.merge({}, guest, cloud, 'remote').data, { ...cloud, rapid: [plan, another], language: 'ru' });
});

test('a deleted collection and an edit to the same collection require a choice', () => {
  const list = fields => ({ collections: { version: 1, collections: fields } });
  const first = { id: 'list-1', title: 'RAP', questionIds: [a] };
  const edited = { ...first, title: 'Core' };
  const versions = [list([first]), list([]), list([edited])];
  assert.deepEqual(sync.merge(...versions).conflicts, ['collections']);
  assert.deepEqual(sync.merge(...versions, 'local').data, list([]));
  assert.deepEqual(sync.merge(...versions, 'remote').data, list([edited]));
});

test('two devices can update independent exercises, quiz attempts and reading settings', () => {
  const reading = { size: '17', layout: 'balanced', focus: false, format: 'calm' };
  const attempt = { tries: 1, correct: 1, lastCorrect: true };
  const quiz = id => ({ mastered: [id], attempts: { [id]: attempt } });
  const local = { quiz: quiz(a), coding: [[a, 'pass']], reading: { ...reading, focus: true } };
  const remote = { quiz: quiz(b), coding: [[b, 'seen']], reading: { ...reading, size: '19' } };
  const merged = sync.merge({ reading }, local, remote);
  assert.deepEqual(merged.conflicts, []);
  assert.deepEqual(merged.data, {
    quiz: { mastered: [a, b], attempts: { [a]: attempt, [b]: attempt } },
    coding: [...local.coding, ...remote.coding], reading: { ...reading, focus: true, size: '19' }
  });
});

test('field reordering after a self save does not signal a remote edit or hide a reordered list', () => {
  const before = { bookmarks: [a, b] };
  const update = { ...before, progress: { [a]: true }, ratings: { [a]: 3 } };
  const stored = sync.merge(before, update, before).data;
  assert.equal(sync.same(update, stored), true);
  assert.equal(sync.same(update, { ...stored, bookmarks: [b, a] }), false);
  assert.equal(sync.same({}, []), false);
  assert.equal(sync.same({ a: true }, { b: true }), false);
});
