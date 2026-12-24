// The first script selected studioLocale before the directory became visible.
const russianPlurals=new Intl.PluralRules('ru');
function localeCount(count,kind){
 const forms={question:['вопрос','вопроса','вопросов'],topic:['тема','темы','тем'],step:['шаг','шага','шагов'],lesson:['урок','урока','уроков']}[kind];
 const category=russianPlurals.select(count),index=category==='one'?0:category==='few'?1:2;
 return count+' '+forms[index];
}
// Labels are reviewed UI text. User input and question text are never translated here.
function uiLabel(english) {
 if (studioLocale !== 'ru') return english;
 const labels = readStudioData('ui-ru-data');
 return Object.hasOwn(labels,english) ? labels[english] : english;
}
function questionCount(n) {
 return studioLocale === 'ru' ? localeCount(n,'question') : n + (n===1?' question':' questions');
}
// The other language is only needed for cross-language search.
function alternateSearchData(){
 if(studioLocale==='en')return readStudioData('ru-data');
 return Object.fromEntries(['study-data','topic-data'].map(key=>[key,restoreStudyAssets(key,JSON.parse(document.getElementById(key).textContent))]));
}
function initializeLocale(){
 if(studioLocale!=='ru')return;
 selectStudioData(readStudioData('ru-data'));
 const dictionary=readStudioData('ui-ru-data');
 const decoder=document.createElement('textarea');
 for(const [key,value] of Object.entries(dictionary)){
  if(key.includes('&')){decoder.innerHTML=key;dictionary[decoder.value]=value;}
 }
 const keys=Object.keys(dictionary).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 const pattern=new RegExp('(?<![\\w.\\-/])(?:'+keys.join('|')+')(?![\\w.\\-/])','g');
 const translate=text=>text.replace(pattern,match=>dictionary[match]).replace(/\b(\d+) questions\b/g,(_,count)=>localeCount(Number(count),'question'));
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:node=>node.parentElement.closest('script,style,code')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 nodes.forEach(node=>{node.textContent=translate(node.textContent);});
 for(const element of document.body.querySelectorAll('[aria-label],[placeholder],[title]'))for(const name of ['aria-label','placeholder','title'])if(element.hasAttribute(name))element.setAttribute(name,translate(element.getAttribute(name)));
 for(const option of document.querySelectorAll('#scope option'))if(option.value!=='all')option.textContent=({Core:'Core · Основы',Applied:'Applied · Применение',Advanced:'Advanced · Сложные сценарии'})[option.value];
}
