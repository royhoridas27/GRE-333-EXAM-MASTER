import {splitTerms} from './excelLoader';
export const MODES=[['word-synonym','Word → Synonym','synonym'],['word-antonym','Word → Antonym','antonym'],['synonym-word','Synonym → Word','word'],['antonym-word','Antonym → Word','word']];
const norm=s=>String(s||'').trim().toLowerCase();
const hasBangla=s=>/[\u0980-\u09FF]/.test(String(s||''));
const englishTerms=value=>splitTerms(value).filter(x=>!hasBangla(x));
function termsFor(record,mode){return mode.includes('synonym')?englishTerms(record.synonym):englishTerms(record.antonym);}
function getPrompt(record,mode,term){return mode.startsWith('word-')?record.word:term;}
function getAnswer(record,mode,term){return mode.endsWith('-word')?record.word:term;}
function shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function makeQuestion(target,mode,allRecords){const ownTerms=termsFor(target,mode);if(!ownTerms.length)return null;const term=ownTerms[Math.floor(Math.random()*ownTerms.length)],prompt=getPrompt(target,mode,term),answer=getAnswer(target,mode,term);if(!prompt||!answer||hasBangla(prompt)||hasBangla(answer))return null;
 // Reverse prompts must identify exactly one source word; do not guess when a synonym/antonym is shared.
 if(mode.endsWith('-word')){const matches=allRecords.filter(r=>termsFor(r,mode).some(t=>norm(t)===norm(prompt)));if(new Set(matches.map(r=>norm(r.word))).size>1)return null;}
 // Every distractor is taken from a different database row. Word questions use that row's
 // synonym/antonym cells; reverse questions use that row's word.
 const candidates=[];for(const other of allRecords){if(other.id===target.id||!other.word||hasBangla(other.word))continue;if(mode.endsWith('-word')){candidates.push(other.word);continue;}for(const candidate of termsFor(other,mode)){if(candidate)candidates.push(candidate);}}
 const unique=[...new Map(candidates.filter(v=>!hasBangla(v)&&norm(v)!==norm(answer)).map(v=>[norm(v),v])).values()];if(unique.length<3)return null;
 return {id:crypto.randomUUID(),recordId:target.id,originalRow:target.originalRow,mode,prompt,answer,options:shuffle([answer,...shuffle(unique).slice(0,3)])};
}
export function generateQuiz(records,{mode='mixed',count=10,excludeRecordIds=[]}={}){
 const excluded=new Set(excludeRecordIds),eligible=records.filter(r=>r.word&&!hasBangla(r.word)),targetPool=shuffle(eligible.filter(r=>!excluded.has(r.id))),modes=mode==='mixed'?shuffle(MODES.map(x=>x[0])):[mode],questions=[],usedWords=new Set();
 if(mode==='mixed'){
  const queues=modes.map(type=>shuffle(targetPool.map(r=>makeQuestion(r,type,eligible)).filter(Boolean)));let madeProgress=true;
  while(questions.length<count&&madeProgress){madeProgress=false;for(const queue of queues){if(questions.length>=count)break;while(queue.length){const candidate=queue.shift(),record=eligible.find(r=>r.id===candidate.recordId),key=norm(record?.word);if(!key||usedWords.has(key))continue;usedWords.add(key);questions.push(candidate);madeProgress=true;break;}}}
 }else{
  for(const target of targetPool){if(questions.length>=count)break;const question=makeQuestion(target,mode,eligible);if(!question)continue;const key=norm(target.word);if(usedWords.has(key))continue;usedWords.add(key);questions.push(question);}
 }
 return {questions,skipped:Math.max(0,targetPool.length-questions.length)};
}
