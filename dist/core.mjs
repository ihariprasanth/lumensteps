export const STOP = new Set('a an the is are was were be been being and or to of in on at for from by with as it its this that these those you your we our they their can could will would should may might into through then than not only also when what how why which each more most some any help helps using usually often include includes indicate indicates means such every same again itself between while does do both across about after before other another have has had without within them themselves'.split(' '));
export function words(text) { return (String(text).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>w.length>2&&!STOP.has(w)); }
export function keywords(text, limit=5) {
  const counts=new Map(); for(const w of words(text)) counts.set(w,(counts.get(w)||0)+1);
  const acronyms=(String(text).match(/\b[A-Z][A-Z0-9]{1,8}\b/g)||[]).map(w=>w.toLowerCase());
  return [...new Set([...acronyms,...[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(x=>x[0])])].slice(0,limit);
}
export function chunkSource(text) {
  text=String(text).trim(); if(text.length<80) throw new Error('Add at least 80 characters of notes so each step has useful evidence.');
  if(text.length>18000) throw new Error('Keep this session under 18,000 characters. Split a longer document into sessions.');
  const paragraphs=text.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean), chunks=[];
  for(const paragraph of paragraphs) {
    const sentences=paragraph.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[paragraph]; let current='';
    for(const sentence of sentences) {
      if(current.length+sentence.length>520&&current) {chunks.push(current.trim());current='';}
      if(sentence.length>650) {
        if(current.trim()){chunks.push(current.trim());current='';}
        let rest=sentence.trim(); while(rest.length>500){let end=rest.lastIndexOf(' ',500);if(end<250)end=500;chunks.push(rest.slice(0,end).trim());rest=rest.slice(end).trim();}if(rest)chunks.push(rest);
      } else current+=(current?' ':'')+sentence.trim();
    }
    if(current.trim()) chunks.push(current.trim());
  }
  if(chunks.length>40)throw new Error('These notes contain more than 40 passages. Combine short paragraphs or split this into smaller sessions.');
  return chunks.map((text,i)=>({id:'S'+(i+1),text,position:i,terms:keywords(text,4)}));
}
export function cosine(a,b) {
  if(a.length!==b.length) throw new Error('Embedding dimensions differ.');
  let dot=0,aa=0,bb=0; for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];}
  return aa&&bb?dot/Math.sqrt(aa*bb):0;
}
export function lexicalRank(chunks,goal) {
  const query=new Set(words(goal)); return chunks.map(c=>({...c,score:words(c.text).filter(w=>query.has(w)).length/Math.sqrt(words(c.text).length||1)})).sort((a,b)=>b.score-a.score||a.position-b.position);
}
export function planSteps(ranked,minutes,mode) {
  const count=Math.min(ranked.length,Math.max(1,Math.floor(minutes/3)),5);
  return ranked.slice(0,count).map((c,i)=>({sourceId:c.id,evidence:c.text,terms:c.terms,title:c.text.split(/[.!?]/)[0].slice(0,88),minutes:Math.max(1,Math.floor(minutes/count)),mode,number:i+1,status:'unread'}));
}
export function checkRecall(answer,terms) {
  const response=new Set(words(answer)), matched=terms.filter(t=>response.has(t)), missing=terms.filter(t=>!response.has(t));
  return {matched,missing,coverage:terms.length?matched.length/terms.length:0};
}
export function validatePlan(plan,chunks) {
  return plan.every(s=>chunks.some(c=>c.id===s.sourceId&&c.text===s.evidence));
}
export function renderTextMarkdown(plan,goal) {
  return '# LumenSteps learning plan\n\nGoal: '+goal+'\n\n'+plan.map(s=>'## '+s.number+'. '+s.title+' ['+s.sourceId+']\n\n'+s.evidence+'\n\nRecall terms: '+s.terms.join(', ')+'\nStatus: '+s.status+'\n').join('\n')+'\nGenerated from supplied notes. Recall checks measure keyword coverage, not factual correctness.\n';
}
