import {chunkSource,lexicalRank,cosine,planSteps,checkRecall,validatePlan,renderTextMarkdown} from './core.mjs';
const $=id=>document.getElementById(id); let chunks=[],plan=[],active=0,trace=[],extractor=null,modelLoading=false,currentMode='Keyword retrieval',savedGoal='';
const sample=`A browser asks a server for a resource using HTTP. A request includes a method, a path and headers. GET asks to read a resource. POST usually sends data for processing. The request body can carry data such as a form or JSON.\n\nDNS translates a domain name into an IP address so the browser can locate a server. A domain is a human-friendly name, while an IP address identifies a destination on the network. DNS is a lookup step; it does not contain the web page itself.\n\nHTTPS protects HTTP traffic using TLS. Encryption helps keep the request and response private while they travel between the browser and the server. A certificate helps the browser check the server identity. HTTPS does not prove that every claim on a web page is true.\n\nA server processes a request and sends an HTTP response. The response has a status code, headers and often a body. A 200 status indicates success. A 404 means the requested resource was not found. A 500 indicates an internal server error. A status code describes the response, not a complete diagnosis of every underlying problem.\n\nCaching stores a reusable copy of a response. The browser may use a fresh cached copy instead of downloading the same resource again. Cache-Control headers guide how long a response may be reused. Caching can improve speed, but stale data needs revalidation or a new request.\n\nThe browser parses HTML to build a document structure, applies CSS for presentation and runs JavaScript for behaviour. Rendering is the process of turning document structure and styles into pixels. A successful network response is one stage of showing a page, not the whole rendering process.`;
function say(text,error=false){$('message').textContent=text;$('message').classList.toggle('error',error);}
function addTrace(title,detail){trace.push({title,detail});renderTrace();}
function renderTrace(){ $('trace').replaceChildren(...trace.map(t=>{const li=document.createElement('li'),strong=document.createElement('strong');strong.textContent=t.title+': ';li.append(strong,document.createTextNode(t.detail));return li;}));}
function element(tag,text,className){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;return e;}
function busy(on){$('build').disabled=on;$('export').disabled=on||!plan.length;}
async function buildPath(){
 busy(true);trace=[];plan=[];$('plan-area').hidden=true;$('empty').hidden=false;
 try{
  chunks=chunkSource($('notes').value);savedGoal=$('goal').value.trim()||'Understand the key ideas in these notes';
  addTrace('Source tool',chunks.length+' passages indexed with stable S1–S'+chunks.length+' citations.');
  let ranked;
  if(extractor){
   say('Matching the meaning of your goal to the notes on this device…');
   const output=await extractor([savedGoal,...chunks.map(c=>c.text)],{pooling:'mean',normalize:true}); const vectors=output.tolist();
   ranked=chunks.map((c,i)=>({...c,score:cosine(vectors[0],vectors[i+1])})).sort((a,b)=>b.score-a.score||a.position-b.position);
   currentMode='MiniLM semantic AI';addTrace('Retriever agent','MiniLM embeddings ranked passages by cosine similarity. Highest match: '+ranked[0].id+' ('+ranked[0].score.toFixed(3)+').');
  }else{ranked=lexicalRank(chunks,savedGoal);currentMode='Keyword retrieval';addTrace('Retriever tool','No AI model loaded. Transparent keyword overlap ranking; tied matches keep source order.');}
  const minutes=Number($('minutes').value);plan=planSteps(ranked,minutes,currentMode);active=0;
  addTrace('Planner agent',plan.length+' steps selected for a '+minutes+'-minute session. Each step has a source excerpt and recall terms.');
  if(!validatePlan(plan,chunks))throw new Error('Source verification failed. Please rebuild the path.');
  addTrace('Verifier tool','Every excerpt exactly matches its cited source passage. This checks provenance, not whether the original notes are factually correct.');
  renderPlan();say('Your path is ready. Start with one step.');
 }catch(error){plan=[];say(error.message||'The path could not be created. Please try again.',true);}
 finally{busy(false);}
}
function renderPlan(){
 $('empty').hidden=!!plan.length;$('plan-area').hidden=!plan.length;if(!plan.length)return;
 $('mode-label').textContent=currentMode;$('plan-count').textContent=plan.length+' steps · about '+plan.reduce((sum,s)=>sum+s.minutes,0)+' minutes';
 $('progress').textContent=plan.filter(s=>s.status==='complete').length+' / '+plan.length+' complete';
 $('step-list').replaceChildren(...plan.map((s,i)=>{const li=element('li'),b=element('button',(s.status==='complete'?'✓ ':'')+'Step '+(i+1)+' · '+s.sourceId);b.type='button';b.setAttribute('aria-current',i===active?'step':'false');b.addEventListener('click',()=>{active=i;renderPlan();});li.append(b);return li;}));
 const step=plan[active],detail=$('step-detail');detail.replaceChildren();
 const meta=element('div',undefined,'step-meta');meta.append(element('span','STEP '+step.number+' OF '+plan.length),element('span','About '+step.minutes+' minutes'));detail.append(meta,element('h3',step.title));
 const excerpt=element('blockquote',undefined,'source-evidence');excerpt.append(element('p',step.evidence));detail.append(excerpt);
 const cite=element('details',undefined,'source-details'),summary=element('summary','View source '+step.sourceId);cite.append(summary,element('p',chunks.find(c=>c.id===step.sourceId)?.text||step.evidence));detail.append(cite);
 const speech=element('button','Read this step aloud','text-button');speech.type='button';speech.addEventListener('click',()=>{if(!('speechSynthesis' in window)){say('Read-aloud is not available in this browser.',true);return;}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(step.evidence);u.rate=.88;speechSynthesis.speak(u);});detail.append(speech);
 const recall=element('div',undefined,'recall'),label=element('label','Explain the idea in your own words');label.htmlFor='recall-answer';
 const answer=element('textarea');answer.id='recall-answer';answer.rows=3;answer.placeholder='What do you remember? You can look back at the source when you need to.';
 const help=element('p','This check looks for source keywords. It does not grade factual correctness.','fine');help.id='recall-help';answer.setAttribute('aria-describedby','recall-help');
 const buttons=element('div',undefined,'recall-buttons'),check=element('button','Check my recall','secondary'),review=element('button','Revisit this idea','secondary');check.type=review.type='button';
 const feedback=element('div',undefined,'feedback');feedback.hidden=true;feedback.setAttribute('role','status');
 check.addEventListener('click',()=>{if(answer.value.trim().length<8){feedback.hidden=false;feedback.textContent='Write a short explanation first. A sentence is enough to start.';return;}
  const result=checkRecall(answer.value,step.terms);feedback.hidden=false;feedback.textContent=result.missing.length?'Source terms to revisit: '+result.missing.join(', ')+'. Matched '+result.matched.length+' of '+step.terms.length+' terms. You decide when you understand the idea.':'You covered all the source terms. Compare your meaning with the excerpt before marking this step complete.';
  step.status=result.missing.length?'review':'practised';addTrace('Coach tool',step.sourceId+': matched '+result.matched.length+'/'+step.terms.length+' source terms; '+(result.missing.length?'suggested another look.':'invited a source comparison.'));
 });
 review.addEventListener('click',()=>{step.status='review';plan.push({...step,number:plan.length+1,status:'unread',title:'Revisit · '+step.title});addTrace('Replanner agent','Added a later review of '+step.sourceId+' after the learner requested another look.');renderPlan();say('A review step was added. You can continue at your own pace.');});
 buttons.append(check,review);recall.append(label,answer,help,buttons,feedback);detail.append(recall);
 const controls=element('div',undefined,'step-controls'),done=element('button',active<plan.length-1?'Mark complete & continue':'Mark step complete','primary');done.type='button';done.addEventListener('click',()=>{step.status='complete';addTrace('Learner decision',step.sourceId+' marked complete by the learner.');if(active<plan.length-1)active++;renderPlan();say('Progress updated.');});done.style.width='auto';done.style.margin='0';controls.append(done);detail.append(controls);
 $('export').disabled=false;
}
$('sample').addEventListener('click',()=>{$('notes').value=sample;$('goal').value='Understand how a browser request becomes a response and how HTTPS protects it';say('Original sample notes loaded. Build your path when ready.');});
$('build').addEventListener('click',buildPath);
$('enable-ai').addEventListener('click',async()=>{
 if(modelLoading||extractor)return;modelLoading=true;$('enable-ai').disabled=true;$('model-status').textContent='Downloading the on-device model… This may take a minute on first use.';
 try{const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2');env.allowLocalModels=false;env.backends.onnx.wasm.numThreads=1;
  extractor=await pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',{quantized:true,progress_callback:p=>{if(p.status==='progress'&&p.file?.endsWith('.onnx'))$('model-status').textContent='Downloading model: '+Math.round(p.progress||0)+'%';}});
  $('model-status').textContent='MiniLM ready. Semantic AI runs locally in this browser.';$('enable-ai').textContent='On-device AI enabled';if($('notes').value.trim())await buildPath();
 }catch(error){extractor=null;$('model-status').textContent='Model download or initialization failed. Keyword mode still works. You can retry.';$('enable-ai').disabled=false;}
 finally{modelLoading=false;}
});
$('text-file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;if(f.size>100000){say('Choose a plain-text file under 100 KB.',true);return;}const text=await f.text();if(text.length>18000){say('This file exceeds 18,000 characters. Split it into a smaller session.',true);return;}$('notes').value=text;say('Text loaded on your device.');});
function preference(){document.body.classList.toggle('focus',$('focus-mode').checked);document.body.classList.toggle('high-contrast',$('contrast').checked);document.body.classList.toggle('wide-spacing',$('spacing').checked);document.documentElement.style.setProperty('--scale',$('text-size').value);}
for(const id of ['focus-mode','contrast','spacing','text-size'])$(id).addEventListener('change',preference);
$('reset-preferences').addEventListener('click',()=>{['focus-mode','contrast','spacing'].forEach(id=>$(id).checked=false);$('text-size').value='1';preference();});
$('export').addEventListener('click',()=>{const blob=new Blob([renderTextMarkdown(plan,savedGoal)],{type:'text/markdown'}),url=URL.createObjectURL(blob),a=element('a');a.href=url;a.download='lumensteps-plan.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Learning plan exported.');});
$('save').addEventListener('click',()=>{try{localStorage.setItem('lumensteps-session',JSON.stringify({notes:$('notes').value,goal:$('goal').value,minutes:$('minutes').value,chunks,plan,active,trace,currentMode,savedGoal}));say('Session saved in this browser on this device.');}catch{say('Browser storage is unavailable or full.',true);}});
$('restore').addEventListener('click',()=>{try{const raw=localStorage.getItem('lumensteps-session');if(!raw){say('No saved session on this device.');return;}const s=JSON.parse(raw);if(!s||typeof s.notes!=='string'||!Array.isArray(s.chunks)||!Array.isArray(s.plan)||!validatePlan(s.plan,s.chunks))throw new Error();$('notes').value=s.notes;$('goal').value=s.goal||'';$('minutes').value=s.minutes||'15';chunks=s.chunks;plan=s.plan;active=Math.max(0,Math.min(s.active||0,plan.length-1));trace=Array.isArray(s.trace)?s.trace:[];currentMode=s.currentMode||'Keyword retrieval';savedGoal=s.savedGoal||'';renderTrace();renderPlan();say('Saved session restored. The model must be enabled again for new AI retrieval.');}catch{say('This saved session could not be restored.',true);}});
$('clear').addEventListener('click',()=>{try{localStorage.removeItem('lumensteps-session');}catch{}chunks=[];plan=[];trace=[];active=0;$('notes').value='';$('goal').value='';$('plan-area').hidden=true;$('empty').hidden=false;$('export').disabled=true;$('trace').replaceChildren(element('li','No session yet.'));if('speechSynthesis'in window)speechSynthesis.cancel();say('Session and saved notes cleared.');});
