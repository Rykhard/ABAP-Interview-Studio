const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const technicalText = require('../src/shared/technical-text.js');
const {searchTokens} = require('../src/shared/search-terms.js');

function plain(markup) {
  const body = markup.replace(/<\/?(?:code|b)(?: class="(?:term|concept)")?>/gu, '');
  assert.doesNotMatch(body, /[<>]/, 'all content passes through the text encoder');
  return body.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&#39;', "'")
    .replaceAll('&quot;', '"').replaceAll('&amp;', '&');
}

test('technical typography preserves punctuation and never turns text into executable HTML', () => {
  for (const token of ['@Consumption.valueHelpDefinition', 'additionalBinding', '#FILTER', 'IS NULL',
    'ENHANCEMENT-POINT', 'ENHANCEMENT-SECTION', 'CALL CUSTOMER-FUNCTION', 'GET BADI', 'CALL BADI',
    'CL_EXITHANDLER=>GET_INSTANCE', 'READ ENTITIES', '%cid_ref', '$expand', 'requestContexts', 'binding.requestContexts', 'model.read', 'line_exists',
    'save_modified', 'get_global_authorizations', 'RAISE ENTITY EVENT', 'use side effects', 'on modify', 'cl_abap_typedescr=>describe_by_data', 'UPDATE',
    'UI.OperationGroupingType/ChangeSet', 'sap.ui.model.type.Integer', 'CX_BADI_MULTIPLY_IMPLEMENTED']) {
    const input = 'Проверьте «' + token + '».';
    const result = technicalText(input);
    assert.ok(result.includes('<code class="term">' + token.replaceAll('>', '&gt;') + '</code>'), token);
    assert.equal(plain(result), input);
  }
  for (const text of ['<ls_item> & <script>throw 1</script>', '"><img src=x onerror=alert(1)>',
    'X@Y.com 45% of it. A regular word & a quote " \' ', 'fooRAPbar']) {
    assert.equal(plain(technicalText(text)), text);
  }
  assert.equal(technicalText('Please select one item.'), 'Please select one item.');
  assert.equal(technicalText('fooRAPbar'), 'fooRAPbar');
});

test('both complete libraries preserve every character in the reading fields', () => {
  for (const lang of ['en', 'ru']) {
    const dir = 'content/' + lang + '/questions/';
    const questions = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
      .flatMap(file => JSON.parse(fs.readFileSync(dir + file, 'utf8')).questions);
    let highlighted = 0;
    for (const q of questions) {
      for (const value of [q.question, q.answer, q.detail, q.pitfall, ...q.references.map(r => r.note),
        ...(q.followups || []), ...(q.signals || []), ...(q.evidence ? [q.evidence] : [])]) {
        assert.equal(plain(technicalText(value)), value, lang + ' ' + q.id);
      }
      if ([q.question,q.answer].some(x => technicalText(x).includes('class="'))) highlighted++;
    }
    assert.ok(highlighted >= questions.length * .9, lang + ' technical coverage');
  }
});

test('source table restores every link and listing without cross-language mutations', () => {
  const html = fs.readFileSync('public/START_HERE.html', 'utf8');
  const blocks = new Map([...html.matchAll(/<script id="([^"]*)" type="application\/json">([\s\S]*?)<\/script>/g)]
    .map(m => [m[1], {textContent:m[2]}]));
  const context = vm.createContext({document: {getElementById: key => blocks.get(key)}});
  vm.runInContext(fs.readFileSync('src/library/studio-data.js', 'utf8'), context);
  const assets = context.readStudioData('shared-data');
  assert.equal(new Set(assets.urls).size, assets.urls.length);
  assert.ok(assets.urls.every(url => /^https:\/\//.test(url)));
  const ru = context.readStudioData('ru-data');
  for (const [section, key] of [['questions','study-data'],['examples','code-data'],['lessons','lesson-data']]) {
    const records = context.readStudioData(key);
    for (const lang of ['en','ru']) {
      const byId = new Map((lang==='en'?records:ru[key]).map(row => [row.id, row]));
      const dir = 'content/' + lang + '/' + section + '/';
      const source = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
        .flatMap(file => JSON.parse(fs.readFileSync(dir + file,'utf8').replace(/^\uFEFF/,'')));
      assert.equal(source.length, byId.size, lang + ' ' + key);
      for (const row of source) {
        const restored = byId.get(row.id);
        assert.ok(restored, row.id);
        assert.deepEqual(JSON.parse(JSON.stringify(restored)), row, lang + ' ' + row.id);
      }
    }
  }
});

test('transliterated enhancements match without merging technical terms', () => {
  assert.deepEqual(searchTokens('юзер экзитов'), searchTokens('user exit'));
  assert.deepEqual(searchTokens('кастомер эксит'), searchTokens('customer exit'));
  assert.deepEqual(searchTokens('явные и неявные'), ['explicit','и','implicit']);
  assert.deepEqual(searchTokens('эксплисит имплисит'), ['explicit','implicit']);
  assert.notDeepEqual(searchTokens('RAP'), searchTokens('BAdI'));
  assert.notDeepEqual(searchTokens('CMOD'), searchTokens('SMOD'));
});
