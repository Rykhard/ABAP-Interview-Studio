// Embedded data is parsed once. Locale selection changes references, not DOM text.
const studioDataCache = new Map();

// Resolve only freshly parsed blocks. Objects already in the cache are ready to read.
function restoreStudyAssets(id, data) {
 const restore = list => {
  if (!list?.length) return;
  const {urls} = readStudioData('shared-data');
  for (const ref of list) ref.url = urls[ref.url];
 };
 if (id === 'ru-data') {
  for (const key of ['study-data','code-data','lesson-data']) restoreStudyAssets(key, data[key]);
 } else if (id === 'study-data') {
  for (const section of data) {
   restore(section.sources);
   for (const q of section.questions || []) restore(q.references);
  }
 } else if (id === 'code-data' || id === 'lesson-data') {
  for (const item of data) {
   restore(item.references);
   if (id === 'code-data') item.code = readStudioData('shared-data').code[item.id];
  }
 }
 return data;
}

function readStudioData(id) {
 if (!studioDataCache.has(id)) {
  const node = document.getElementById(id);
  if (!node) throw new Error('Missing studio data: ' + id);
  studioDataCache.set(id, restoreStudyAssets(id, JSON.parse(node.textContent)));
 }
 return studioDataCache.get(id);
}

function selectStudioData(payloads) {
 for (const [id, data] of Object.entries(payloads)) studioDataCache.set(id, data);
}

function indexByQuestion(items) {
 const index = new Map();
 for (const item of items) {
  for (const id of item.questions) {
   if (!index.has(id)) index.set(id, []);
   index.get(id).push(item);
  }
 }
 return index;
}
