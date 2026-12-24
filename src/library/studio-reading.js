// Shared reading layout for learning cards, revealed recall, and quiz feedback.
const visualById=new Map(visuals.map(v=>[v.id,v]));
const visualChoices=new Map();
const visualsByQuestion=indexByQuestion(visuals);
function diagramAsset(id){
 const data=readStudioData('diagram-data');
 const asset=data[studioLocale][id];
 // Restore only the requested illustration. Index zero is a valid shared tag.
 if(Array.isArray(asset.svg)){
  asset.svg=asset.svg.map(part=>typeof part==='number'?data.tags[part]:part).join('');
 }
 return asset;
}
let diagramInstance=0;
function diagramMarkup(v){
 const asset=diagramAsset(v.id);
 if(asset.panels.length)return `<div class="diagram-story ${asset.kind}">${asset.panels.map((panel,index)=>`<section><span class="story-number" aria-hidden="true">${index+1}</span><h4>${esc(panel.title)}</h4><p>${esc(panel.body)}</p></section>`).join('')}</div>`;
 return asset.svg.replaceAll('__INSTANCE__','diagram-'+(++diagramInstance));
}
function diagramDescription(v){return `<details class="diagram-text"><summary>Read text explanation</summary>${readingParagraphs(diagramAsset(v.id).description)}</details>`;}
function diagramDownload(v){return diagramAsset(v.id).downloads[document.documentElement.dataset.theme==='dark'?'dark':'light'];}
function questionReferences(q){
 if(!q.references?.length)return '<p class="question-sources personal-source">Use evidence from your own projects.</p>';
 const first=q.references[0],link=r=>`<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)} &#8599;</a>`;
 return `<div class="question-sources">${link(first)}<details class="source-more"><summary>${q.references.length>1?'All sources & notes':'Source notes'}</summary><ul>${q.references.map(r=>`<li>${link(r)}<p>${esc(r.note||'Verify the contract for your target release.')}</p></li>`).join('')}</ul><p>Sources explain the contracts; worked examples are original study material.</p></details></div>`;
}
function interviewRubric(q){return q.followups?.length&&q.signals?.length&&q.evidence?`<div class="rubric"><div class="label">Interview follow-up questions</div><ul>${q.followups.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><div class="label">What a strong answer covers</div><ul>${q.signals.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><div class="label">How to verify it</div><p>${esc(q.evidence)}</p></div>`:'';}
// Render the catalogue and answer text before the last block of embedded illustrations.
// Replace just the figures that are still on screen when the parser finishes.
let diagramsReady = document.readyState !== 'loading';
document.addEventListener('DOMContentLoaded', () => {
 if (!$('diagram-data')) return;
 diagramsReady = true;
 for (const placeholder of $('view').querySelectorAll('[data-pending-visual]')) {
  const id = placeholder.dataset.pendingVisual;
  placeholder.outerHTML = diagramPanel(byId.get(id), visualsByQuestion.get(id));
 }
}, {once:true});

function diagramPanel(q,related){
 const visual=related.find(v=>v.id===visualChoices.get(q.id))||related[0];
 if (!diagramsReady) {
  const loading = studioLocale==='ru'?'Загрузка схемы…':'Loading diagram…';
  return `<figure class="diagram-preview" data-pending-visual="${q.id}" aria-busy="true">
   <h3 class="diagram-title">${esc(visual.title)}</h3>
   <div class="diagram-canvas">${loading}</div><figcaption>${esc(visual.caption)}</figcaption>
  </figure>`;
 }
 return `<figure class="diagram-preview">${related.length>1?`<select class="diagram-picker" data-diagram-select data-question="${q.id}" aria-label="Choose a diagram">${related.map(v=>`<option value="${v.id}" ${v.id===visual.id?'selected':''}>${esc(v.title)}</option>`).join('')}</select>`:`<h3 class="diagram-title">${esc(visual.title)}</h3>`}<div class="diagram-canvas">${diagramMarkup(visual)}<button class="diagram-enlarge" data-open-visual="${visual.id}" aria-haspopup="dialog" aria-label="Open readable diagram: ${esc(visual.title)}"><span aria-hidden="true">&#x2922;</span></button></div><figcaption>${esc(visual.caption)}</figcaption>${diagramDescription(visual)}</figure>`;
}
function visualPanel(q,preferCode=false){
 const related=(visualsByQuestion.get(q.id)||[]),examples=(examplesByQuestion.get(q.id)||[]);
 const code=preferCode||selectedStudyView(q)==='developer';
 if(code&&!examples.length||!code&&!related.length)return '';
 return `<div class="visual-panel ${code?'code-panel':'diagram-panel'}" data-visual-panel="${q.id}">${code?codePanel(q,examples):diagramPanel(q,related)}</div>`;
}
function technicalText(text){
 // Emphasize only recognizable technical tokens. Escape all authored and code fragments.
 const token=/(@[A-Za-z]+(?:\.\w+)+|[%$][a-zA-Z_]\w*|\b(?:READ ENTITIES|MODIFY ENTITIES|COMMIT ENTITIES|ROLLBACK ENTITIES|SELECT SINGLE|FOR ALL ENTRIES|IN LOCAL MODE|LEFT OUTER JOIN|INNER JOIN|ORDER BY|GROUP BY|AUTHORITY-CHECK|sy-subrc|sy-tabix)\b)/gi;
 return text.split(token).map((part,i)=>i%2?`<code class="term">${esc(part)}</code>`:esc(part)).join('');
}
function readingParagraphs(text){
 let output='',steps=[];
 const flush=()=>{if(steps.length){output+=`<ol class="explanation-steps">${steps.map(step=>`<li value="${Number(step[1])}"><strong>${esc(step[2])}</strong><p>${esc(step[3])}</p></li>`).join('')}</ol>`;steps=[];}};
 for(const part of text.split(/\n\s*\n/).map(part=>part.trim()).filter(Boolean)){
  const step=part.match(/^(\d+)\. ([A-Z][A-Z0-9_]+) - ([\s\S]+)$/);
  if(step)steps.push(step);else{flush();output+=`<p>${technicalText(part)}</p>`;}
 }
 flush();return output;
}
const guidedPositions=new Map();
function questionSteps(q){return q.detail.split(/\n\s*\n/).map(part=>part.trim()).filter(Boolean).map(part=>part.match(/^(\d+)\. ([A-Z][A-Z0-9_]+) - ([\s\S]+)$/)).filter(Boolean);}
function guidedSteps(q,steps){
 const index=Math.min(guidedPositions.get(q.id)||0,steps.length-1),step=steps[index];
 return `<section class="guided-steps" data-guided-question="${q.id}" aria-label="Step-by-step explanation"><div class="guided-heading"><h3>Explore the steps</h3><span>${index+1} / ${steps.length}</span></div><div class="phase-picker" role="group" aria-label="Process steps">${steps.map((item,i)=>`<button data-phase-index="${i}" aria-pressed="${index===i}">${i+1}. ${esc(item[2])}</button>`).join('')}</div><div class="phase-body" aria-live="polite"><strong>${esc(step[2])}</strong><p>${esc(step[3])}</p></div><div class="phase-footer"><button data-phase-index="${index-1}" ${index===0?'disabled':''}>Previous step</button><button data-phase-index="${index+1}" ${index===steps.length-1?'disabled':''}>Next step</button></div><details class="phase-full"><summary>Read all steps together</summary>${readingParagraphs(steps.map(item=>item[0]).join('\n\n'))}</details></section>`;
}
$('view').addEventListener('click',event=>{const button=event.target.closest('[data-phase-index]');if(!button)return;const region=button.closest('[data-guided-question]'),q=byId.get(region.dataset.guidedQuestion),steps=questionSteps(q),index=Number(button.dataset.phaseIndex);if(index<0||index>=steps.length)return;guidedPositions.set(q.id,index);const holder=document.createElement('div');holder.innerHTML=guidedSteps(q,steps);const replacement=holder.firstElementChild;region.replaceWith(replacement);replacement.querySelector(`.phase-picker [data-phase-index="${index}"]`).focus({preventScroll:true});});
function readingAnswer(q,view='calm'){
 const panel=visualPanel(q,view==='developer'),parts=q.detail.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean),plain=parts.filter(x=>!/^\d+\. [A-Z][A-Z0-9_]+ - /.test(x)),steps=questionSteps(q);
 const rubric=interviewRubric(q),more=plain.slice(1).join('\n\n');
 const detail=more||steps.length||rubric?`<details class="answer-details"><summary>${rubric?'Details and follow-up questions':'More details'}</summary>${readingParagraphs(more)}${steps.length?readingParagraphs(steps.map(x=>x[0]).join('\n\n')):''}${rubric}</details>`:'';
 return `<div class="answer reading-layout reading-flow ${panel?'has-visual':''}"><div class="answer-summary"><div class="label">The short answer</div>${readingParagraphs(q.answer)}</div><section class="answer-example ${panel?'has-example-panel':''}">${panel}<div class="answer-reasoning"><div class="label">A concrete example</div>${readingParagraphs(plain[0]||'')}</div></section><div class="trap"><strong>Keep in mind</strong><p>${esc(q.pitfall)}</p></div>${detail}</div>`;
}
function answer(q){
 const view=selectedStudyView(q);
 return `<section class="study-experience" data-study-question="${q.id}" data-study-view="${view}">${studyViewToolbar(q,view)}${view==='guided'?guidedLesson(q):readingAnswer(q,view)}</section>`;
}
let visualZoom=1,visualOpener=null;
function sizeVisual(){const svg=$('visualCanvas').querySelector('svg'),stage=$('visualStage');if(!svg||!stage.clientWidth)return;const box=svg.viewBox.baseVal,fit=Math.min(stage.clientWidth/box.width,stage.clientHeight/box.height,1);svg.style.width=Math.round(box.width*fit*visualZoom)+'px';svg.style.height=Math.round(box.height*fit*visualZoom)+'px';$('visualZoomLabel').textContent=visualZoom===1?'Fit':Math.round(visualZoom*100)+'% of fit';$('visualZoomOut').disabled=visualZoom===1;$('visualZoomIn').disabled=visualZoom===4;}
function openVisual(id,opener){const v=visualById.get(id);if(!v)return;visualOpener=opener;visualZoom=1;$('visualDialog').dataset.visualId=id;$('visualTitle').textContent=v.title;$('visualCaption').textContent=v.caption;$('visualRecall').textContent=v.recall;$('visualLimit').textContent=v.limit;$('visualOriginal').href=diagramDownload(v);$('visualDownload').href=diagramDownload(v);$('visualCanvas').innerHTML=diagramMarkup(v);$('visualDescription').innerHTML=diagramDescription(v);$('visualStage').classList.toggle('text-story',diagramAsset(id).kind!=='svg');['visualZoomOut','visualZoomLabel','visualZoomIn','visualFit'].forEach(key=>$(key).hidden=diagramAsset(id).kind!=='svg');$('visualDetails').open=false;$('visualDialog').showModal();$('visualStage').scrollTo(0,0);sizeVisual();$('closeVisual').focus();}
$('view').addEventListener('click',event=>{const opener=event.target.closest('[data-open-visual]');if(opener){openVisual(opener.dataset.openVisual,opener);return;}const choice=event.target.closest('[data-visual-choice]');if(choice){const q=byId.get(choice.dataset.question);visualChoices.set(q.id,choice.dataset.visualChoice);const panel=choice.closest('[data-visual-panel]');panel.outerHTML=visualPanel(q);document.querySelector(`[data-visual-panel="${q.id}"] [data-visual-choice="${choice.dataset.visualChoice}"]`)?.focus();}});
$('closeVisual').onclick=()=>$('visualDialog').close();
$('view').addEventListener('change',event=>{const select=event.target.closest('[data-diagram-select]');if(!select)return;const q=byId.get(select.dataset.question);visualChoices.set(q.id,select.value);const panel=select.closest('[data-visual-panel]');panel.outerHTML=visualPanel(q);document.querySelector(`[data-visual-panel="${q.id}"] [data-diagram-select]`)?.focus({preventScroll:true});});
$('visualDialog').addEventListener('close',()=>{if(visualOpener?.isConnected)visualOpener.focus();});
$('visualZoomIn').onclick=()=>{visualZoom=Math.min(4,visualZoom+.5);sizeVisual();};
$('visualZoomOut').onclick=()=>{visualZoom=Math.max(1,visualZoom-.5);sizeVisual();};
$('visualFit').onclick=()=>{visualZoom=1;sizeVisual();$('visualStage').scrollTo(0,0);};
window.addEventListener('resize',()=>{if($('visualDialog').open)sizeVisual();});
