// One vocabulary powers the main catalog, interview question and exercise pickers.
const StudyTerms = (() => {
  // Normalize both languages with the same vocabulary. Keep short symbols such as API
  // separate from BAPI. Treat common spellings of a product as one token.
  const searchAliases=new Map(Object.entries({
   'абап':'abap','рап':'rap','сдс':'cds','цдс':'cds','емл':'eml','эмл':'eml',
   'одата':'odata','одатa':'odata','оdata':'odata','рфс':'rfc','рфц':'rfc','эрэфси':'rfc',
   'ии':'ai','мсп':'mcp','эмсипи':'mcp','бопф':'bopf','планвиз':'planviz','адоб':'adobe','адобе':'adobe','атс':'atc','иам':'iam',
   'iflows':'iflow','айфлоу':'iflow','груви':'groovy','агенты':'агент','agents':'agent',
   'бапи':'bapi','бади':'badi','апи':'api','айдиок':'idoc','идок':'idoc','идоки':'idoc',
   'фиори':'fiori','фьори':'fiori','файори':'fiori','sapui5':'ui5','уи5':'ui5','юай5':'ui5',
   'сап':'sap','оо':'oo','ооп':'oop','скл':'sql','бтп':'btp','хaна':'hana','хана':'hana',
   'apis':'api','bapis':'bapi','badis':'badi','idocs':'idoc','rfcs':'rfc','etags':'etag',
   'drafts':'draft','черновик':'draft','драфт':'draft','locks':'lock','блокировка':'lock',
   'архитектор':'architect','архитектура':'architecture','индексы':'индекс',
   'синглтон':'singleton','синглетон':'singleton','одиночка':'singleton','сейв':'save',
   'patterns':'pattern','паттерн':'pattern','паттерны':'pattern','паттернов':'pattern',
   'транзакции':'транзакция','tests':'test','шлюз':'gateway',
   'тестирование':'testing','тестирования':'testing','tracing':'trace','traces':'trace',
   'tuning':'optimization','optimisation':'optimization','queries':'query'
  }));
  const searchWord=word=>{
   const known=searchAliases.get(word);
   if(known)return known;
   if(/^[а-я]+$/.test(word)){
    // Inflections of frequent interview terms, without conflating unrelated short words.
    if(/^внутренн(яя|юю|ей|их|им|ими|ие|его|ему|ий|ее|ем)$/.test(word))return 'внутренний';
    if(/^таблиц(а|ы|у|е|ей|ами|ам|ах)?$/.test(word))return 'таблица';
    if(/^(черновик|драфт)(а|у|ом|е|и|ов|ам|ами|ах)$/.test(word))return 'draft';
    if(/^блокиров(к[ауие]|ок|кой|ках|ками|кам)$/.test(word))return 'lock';
    if(/^архитектор(а|у|ом|е|ы|ов|ами|ам|ах)$/.test(word))return 'architect';
    if(/^архитектур(ы|у|е|ой|ные|ный|ных)$/.test(word))return 'architecture';
    if(/^облак(о|а|е|у|ом)$/.test(word))return 'cloud';
    if(/^оптимизаци(я|ю|и|ей)$/.test(word))return 'optimization';
    if(/^производительност(ь|и|ью)$/.test(word))return 'performance';
    if(/^трассиров(к[ауие]|ок|кой|ках|ками|кам)$/.test(word))return 'trace';
    if(/^запрос(ы|а|ам|ов|ах|ами|е|ом|у)?$/.test(word))return 'запрос';
    if(/^поиск(а|е|ом|у)?$/.test(word))return 'поиск';
   }
   return word;
  };
  const searchTokens=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/ё/g,'е')
   .replace(/\bs\s*\/?\s*4\s*hana\b/g,'s4hana').replace(/\b(?:sap\s*)?ui\s*5\b/g,'ui5')
   .replace(/(?<!\p{L})(?:сап\s*)?(?:уи|юай)\s*5(?![\p{L}\d])/gu,'ui5')
   .replace(/(?<!\p{L})о[\s-]+дата(?!\p{L})/gu,'odata')
   .replace(/(?<!\p{L})(?:фь?и?ори|fiori)\s+(?:элементы|элементс)(?!\p{L})/gu,'fiori elements')
   .replace(/(?<!\p{L})(?:чи[сc]т(?:ое|ого|ом|ому)\s+ядр[оаеу]|клин\s+кор)(?!\p{L})/gu,'clean core')
   .replace(/\bo[\s-]+data\b/g,'odata').replace(/\bfae\b/g,'for all entries')
   .match(/[\p{L}\p{N}]+/gu)?.map(searchWord)||[];
  const searchFillers=new Set('разница различие отличия отличие сравнение сравнить отличается отличаются чем в во между от с и или как что такое по про для на вопрос вопросы vs versus difference differences between and or compare with what is the question questions'.split(' '));
  // One insertion, deletion, substitution or adjacent transposition. Only suggest
  // known longer words if no exact spelling or prefix exists in the catalogue.
  function searchNear(a,b){
   if(Math.abs(a.length-b.length)>1)return false;
   let i=0;
   while(i<a.length&&a[i]===b[i])i++;
   if(a.length!==b.length)return a.slice(i+Number(a.length>b.length))===b.slice(i+Number(b.length>a.length));
   return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
  }
  function searchVariants(word,vocabulary){
   const prefix=word.length>=4&&!/^(?:rest|bapi|badi|abap|html|json|http|soap|core|oo|data|view|read|save|test|loop|type|form|open)$/.test(word)?[...vocabulary.keys()].filter(key=>key!==word&&key.startsWith(word)):[];
   if(vocabulary.has(word)||prefix.length||word.length<5||word.length>32||/\d/.test(word))return {word,keys:[word,...prefix]};
   // A typo can be one edit from a localized alias even when only its English
   // canonical spelling occurs in the normalized index.
   const candidates=[...vocabulary.keys()].filter(key=>key.length>=4&&searchNear(key,word));
   if (/^[а-я]+$/.test(word)) {
    for (const [alias,canonical] of searchAliases) {
     if (alias.length>=4&&vocabulary.has(canonical)&&searchNear(alias,word)) candidates.push(canonical);
    }
   }
   const guess=candidates.sort((a,b)=>vocabulary.get(b)-vocabulary.get(a)||a.localeCompare(b,'en'))[0];
   return guess?{word:guess,keys:[guess],corrected:true}:{word,keys:[word]};
  }

  function identifier(key) {
    const id=key.match(/^(?:(?:вопрос|question|номер|id)\s+)?([a-zа-я]+)\s*0*(\d{1,3})$/);
    if (!id) return;
    return searchWord(id[1]).toUpperCase()+'-'+id[2].padStart(2,'0');
  }
  function terms(words) {
    const main=words.filter(word=>!searchFillers.has(word));
    return [...new Set(main.length?main:words)];
  }

  // The tool pickers do not need explanation snippets. Keep a compact index
  // with separate labels and content so a title always outranks a body hit.
  const indexes=new WeakMap();
  const conceptKey=words=>terms(words).join(' ');
  const concepts=labels=>(labels||[]).map(label=>conceptKey(searchTokens(label)));
  function search(list,query) {
    const words=searchTokens(String(query || '').slice(0,160));
    if (!words.length) return list.slice();
    const id=identifier(words.join(' '));
    if (id && list.some(item=>item.id.split('-')[0]===id.split('-')[0])) return list.filter(item=>item.id===id);
    let index=indexes.get(list);
    if (!index) {
      const vocabulary=new Map();
      const rows=list.map(item=>{
        const q=item.en.question;
        const title=searchTokens([item.id,q || item.en.title,q ? item.ru.question : item.ru.title,
          typeof item.en==='string' ? item.en+' '+item.ru : ''].join(' '));
        const labels=concepts(item.keywords);
        const full=new Set([...title,...searchTokens([labels.join(' '),item.en.task,item.ru.task,item.solution,
          item.en.answer,item.ru.answer,item.group,item.topic,item.section].join(' '))]);
        for (const token of full) vocabulary.set(token,(vocabulary.get(token)||0)+1);
        return {item,full,labels,title:new Set(title),phrase:' '+title.join(' ')+' '};
      });
      index={rows,vocabulary};indexes.set(list,index);
    }
    const variants=terms(words).map(term=>searchVariants(term,index.vocabulary));
    const phrase=' '+variants.map(item=>item.word).join(' ')+' ';
    const hits=[];
    for (const {item,full,labels,title,phrase:label} of index.rows) {
      if (!variants.every(v=>v.keys.some(key=>full.has(key)))) continue;
      let rank=labels.includes(phrase.trim())?400:label.includes(phrase)?100:0;
      for (const v of variants) rank+=title.has(v.word)?20:v.keys.some(key=>title.has(key))?12:full.has(v.word)?3:0;
      hits.push({item,rank});
    }
    return hits.sort((a,b)=>b.rank-a.rank).map(hit=>hit.item);
  }
  return {searchTokens,searchVariants,terms,concepts,identifier,search};
})();
if (typeof module!=='undefined' && module.exports) module.exports=StudyTerms;
