const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('data cache reuses parsed records and selects locale without rewriting the page', () => {
  let reads = 0;
  const context = vm.createContext({document: {getElementById: () => {
    reads++;
    return {textContent: '[{"id":"A-01","question":"English"}]'};
  }}});
  vm.runInContext(fs.readFileSync('src/library/studio-data.js', 'utf8'), context);
  assert.equal(vm.runInContext("readStudioData('study-data')===readStudioData('study-data')", context), true);
  assert.equal(reads, 1);
  vm.runInContext("selectStudioData({'study-data':[{id:'A-01',question:'Russian'}]})", context);
  assert.equal(vm.runInContext("readStudioData('study-data')[0].question", context), 'Russian');
  assert.equal(reads, 1);
});

test('search stays lazy, ranks related answers first and respects acronym boundaries', () => {
  const question = (id, title, answer, detail = '') => ({id, question: title, answer, detail, pitfall: '', moduleTitle: '', references: []});
  const context = vm.createContext({
    all: [question('RAP-05', 'RAP save sequence', 'Finish and persist'),
      question('A-02', 'AIF mapping', 'A sequence of checks', 'Save a remote message'),
      question('A-03', 'Wrap a BAPI', 'Legacy call'), question('A-04', 'Choose an API', 'Released interface')],
    topicFamilies: [], curriculum: {questions: {}},
    studioLocale: 'en', englishStudyModules: [], otherLocalePayloads: {'study-data': []},
    lessonsByQuestion: new Map(), visualsByQuestion: new Map(),
  });
  vm.runInContext(fs.readFileSync('src/shared/search-terms.js', 'utf8'), context);
  vm.runInContext(fs.readFileSync('src/library/studio-search.js', 'utf8').split('function searchExcerpt')[0], context);
  assert.equal(vm.runInContext('searchIndex', context), undefined);
  assert.equal(vm.runInContext("globalMatches('save sequence')[0].q.id", context), 'RAP-05');
  assert.equal(vm.runInContext("globalMatches('save sequence').find(x=>x.q.id==='A-02').tier", context), 2);
  assert.equal(vm.runInContext("globalMatches('API').some(x=>x.q.id==='A-03')", context), false);
  assert.equal(vm.runInContext("globalMatches('rap05').length", context), 1);
});

test('the offline reader reconstructs every illustration with independent per-language caching',()=>{
  const page=fs.readFileSync('public/START_HERE.html','utf8');
  const data=JSON.parse(page.match(/<script id="diagram-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  const context=vm.createContext({readStudioData:()=>data,studioLocale:'en'});
  const src=fs.readFileSync('src/library/studio-reading.js','utf8');
  vm.runInContext(src.slice(src.indexOf('function diagramAsset('),src.indexOf('let diagramInstance')),context);
  assert.ok(data.tags.length>0);
  for(const lang of ['en','ru']){
    context.studioLocale=lang;
    for(const [id,asset] of Object.entries(data[lang])){
      assert.ok(Array.isArray(asset.svg));
      const svg=context.diagramAsset(id).svg;
      assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>'),id);
      assert.ok(svg.includes('lang="'+lang+'"'),id);
      assert.equal(context.diagramAsset(id).svg,svg,id);
    }
  }
});

test('portable payload stays within explicit uncompressed and gzip budgets', () => {
  const {gzipSync} = require('node:zlib');
  const html = fs.readFileSync('public/START_HERE.html');
  // Keep the entire bilingual library within its original size budget.
  assert.ok(html.length < 5_400_000, `HTML: ${html.length} bytes`);
  assert.ok(gzipSync(html).length < 1_080_000, 'Compressed HTML exceeds 1.08 MB');
});
