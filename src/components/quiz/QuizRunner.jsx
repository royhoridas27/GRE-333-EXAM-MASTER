import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,Clock3,Lightbulb,RotateCcw,Send,Target,Timer} from 'lucide-react';
import {MODES,generateQuiz} from '../../services/quizGenerator';
import ExplanationModal from './ExplanationModal';
import {useVocab} from '../../context/VocabContext';

function readSession(){try{const value=JSON.parse(localStorage.getItem('vm-session')||'null');return value?.version===4?value:null;}catch{return null;}}
const savedSession=()=>readSession();
const formatTime=seconds=>`${String(Math.floor(Math.max(0,seconds)/60)).padStart(2,'0')}:${String(Math.max(0,seconds)%60).padStart(2,'0')}`;

export default function QuizRunner(){
 const {words,ready,autoLoadStatus,saveAnswer,saveQuiz,toggleBookmark,bookmarks}=useVocab();
 const [session,setSession]=useState(()=>savedSession());
 const [setup,setSetup]=useState(()=>{const s=savedSession();const mode=s?.settings?.mode||localStorage.getItem('vm-mode')||'mixed';return{mode:mode==='mixed'||MODES.some(([id])=>id===mode)?mode:'mixed',count:s?.settings?.count||10,timeLimitMinutes:s?.settings?.timeLimitMinutes??0};});
 const [paused,setPaused]=useState(false),[submitting,setSubmitting]=useState(false),[startError,setStartError]=useState(''),[explainId,setExplainId]=useState(null);
 const submitLock=useRef(false);
 const selections=session?.selections||{};
 const explainQuestion=session?.questions?.find(q=>q.id===explainId);
 const explainWord=words.find(w=>w.id===explainQuestion?.recordId);
 useEffect(()=>{if(session)localStorage.setItem('vm-session',JSON.stringify(session));else localStorage.removeItem('vm-session');},[session]);
 useEffect(()=>{
  if(!session||session.submitted||paused||session.settings.timeLimitMinutes===0||session.timeExpired)return;
  const id=setInterval(()=>setSession(s=>{if(!s||s.submitted)return s;const remaining=Math.max(0,(s.remainingSeconds??s.settings.timeLimitMinutes*60)-1);return{...s,remainingSeconds:remaining,timeExpired:remaining===0};}),1000);
  return()=>clearInterval(id);
 },[session?.id,session?.submitted,session?.settings?.timeLimitMinutes,session?.timeExpired,paused]);
 useEffect(()=>{if(session?.timeExpired&&!session.submitted)submitExam(true);},[session?.timeExpired,session?.submitted]);
 const start=()=>{
  setStartError('');let prior=[];try{prior=JSON.parse(localStorage.getItem('vm-last-quiz')||'[]');}catch{}
  let generated=generateQuiz(words,{...setup,excludeRecordIds:prior});
  if(generated.questions.length<setup.count){const fresh=generateQuiz(words,setup);if(fresh.questions.length>generated.questions.length)generated=fresh;}
  if(!generated.questions.length){setStartError('Not enough eligible words with three distinct distractors. Add more English synonyms or antonyms in your spreadsheet.');return;}
  const settings={...setup,count:generated.questions.length};
  setSession({version:4,id:crypto.randomUUID(),questions:generated.questions,settings,selections:{},submitted:false,results:null,remainingSeconds:settings.timeLimitMinutes?settings.timeLimitMinutes*60:null,timeExpired:false,startedAt:Date.now(),skipped:generated.skipped});
  setPaused(false);setExplainId(null);submitLock.current=false;
 };
 const choose=(questionId,option)=>{if(session?.submitted)return;setSession(s=>({...s,selections:{...s.selections,[questionId]:option}}));};
 async function submitExam(auto=false){
  if(!session||session.submitted||submitLock.current)return;
  submitLock.current=true;setSubmitting(true);
  try{
   const results=session.questions.map(q=>{const selected=session.selections?.[q.id]||'';return{questionId:q.id,recordId:q.recordId,selected,answer:q.answer,correct:selected===q.answer,unanswered:!selected};});
   for(const r of results){const question=session.questions.find(q=>q.id===r.questionId);await saveAnswer(question,r.selected,r.correct);}
   const correct=results.filter(r=>r.correct).length,total=results.length,accuracy=total?Math.round(correct/total*100):0;
   await saveQuiz({total,correct,accuracy,mode:session.settings.mode,timeLimitMinutes:session.settings.timeLimitMinutes,autoSubmitted:auto});
   const finished={...session,submitted:true,results,score:correct,accuracy,remainingSeconds:session.remainingSeconds??null,timeExpired:auto||session.timeExpired,submittedAt:Date.now()};
   localStorage.setItem('vm-session',JSON.stringify(finished));setSession(finished);
   localStorage.setItem('vm-last-quiz',JSON.stringify(session.questions.map(q=>q.recordId)));
  }catch(error){console.error(error);setStartError(`Could not save this exam: ${error.message}`);}
  finally{setSubmitting(false);submitLock.current=false;}
 }
 const exit=()=>{if(window.confirm('Save this quiz and return to setup? You can resume it later.'))setPaused(true);};
 const createAnother=()=>{setSession(null);setPaused(false);setExplainId(null);setStartError('');submitLock.current=false;};
 const currentSession=session&&!paused;
 const currentQuestionCount=session?.questions?.length||0;
 const timeLeft=session?.remainingSeconds;

 if(!session||paused)return <div className="view"><div className="page-heading"><div><div className="eyebrow">BUILD A FULL-LENGTH PRACTICE SESSION</div><h1>Create a quiz</h1><p>Answer the full quiz on one scrolling page, then submit once to see your score and explanations.</p></div><div className="heading-art">✦</div></div><div className="setup-layout"><div className="card setup-card"><h2>Quiz options</h2><p className="muted">Choose question style, length, and an optional time limit.</p><label className="field-label">QUESTION TYPE</label><select className="large-select" value={setup.mode} onChange={e=>{setSetup({...setup,mode:e.target.value});localStorage.setItem('vm-mode',e.target.value)}}><option value="mixed">Mixed — words, synonyms, and antonyms</option>{MODES.map(([id,label])=><option value={id} key={id}>{label}</option>)}</select><label className="field-label">NUMBER OF QUESTIONS</label><div className="count-options">{[5,10,20].map(n=><button key={n} className={setup.count===n?'chosen':''} onClick={()=>setSetup({...setup,count:n})}>{n}<small> questions</small></button>)}</div><label className="field-label">TIME LIMIT</label><div className="count-options time-options">{[0,5,10,15,20].map(n=><button key={n} className={setup.timeLimitMinutes===n?'chosen':''} onClick={()=>setSetup({...setup,timeLimitMinutes:n})}>{n===0?'No limit':`${n} min`}</button>)}</div><button className="button primary start-button" onClick={start} disabled={!ready||words.length===0}><Target size={17}/> Create quiz <ArrowRight size={16}/></button>{session&&paused&&<button className="button secondary resume-button" onClick={()=>setPaused(false)}><RotateCcw size={15}/> Resume saved quiz</button>}{startError&&<div className="inline-note error">{startError}</div>}{autoLoadStatus&&<div className="auto-load-note">{autoLoadStatus}</div>}<div className="setup-foot"><span><Lightbulb size={15}/> Uses word, synonym, and antonym fields only</span><span><Timer size={15}/> One page, submit once</span></div></div><div className="quiz-aside"><div className="card mini-stat"><div className="title-icon purple"><Target size={17}/></div><span>Your word bank</span><b>{ready?words.length:'…'} <small>words</small></b><p>{!ready?'Loading your saved vocabulary…':words.length<4?'Import more eligible rows for multiple-choice questions.':'Ready to build a quiz from your vocabulary.'}</p></div><div className="quote-card"><span>“</span><p>Work through each question, then review your results all at once.</p><small>YOUR DAILY PRACTICE</small></div></div></div></div>;

 if(!currentSession)return null;
 const resultsById=new Map((session.results||[]).map(r=>[r.questionId,r]));
 const answeredCount=Object.keys(selections).length;
 return <div className="view quiz-view all-quiz-view">
  <div className="quiz-topline"><button className="text-button" onClick={exit}><ArrowLeft size={16}/> Save & exit</button><div className="quiz-counter"><b>{currentQuestionCount}</b> questions · <span>{answeredCount} answered</span></div>{session.settings.timeLimitMinutes>0&&<div className={`timer-chip ${timeLeft<=60?'timer-warning':''}`}><Clock3 size={15}/>{formatTime(timeLeft)}</div>}</div>
  <div className="page-heading quiz-page-heading"><div><div className="eyebrow">{session.submitted?'EXAM RESULTS':'COMPLETE ALL QUESTIONS, THEN SUBMIT'}</div><h1>{session.submitted?'Your quiz results':'Quiz in progress'}</h1><p>{session.submitted?'Correct answers and explanations are shown under each question.':'Scroll through the questions, select one answer for each, and submit the exam at the bottom.'}</p></div></div>
  {session.submitted&&<div className="card exam-score-card"><div className="score-ring">{session.accuracy}%</div><div className="score-copy"><span className="eyebrow">TOTAL SCORE</span><h2>{session.score} correct out of {currentQuestionCount}</h2><p>{session.timeExpired?'Time expired — your answers were submitted automatically.':'Your exam has been submitted.'}</p></div><button className="button primary" onClick={createAnother}><RotateCcw size={15}/> Create another quiz</button></div>}
  <div className="all-question-list">{session.questions.map((q,index)=>{const result=resultsById.get(q.id),selected=selections[q.id]||'',correct=result?.correct;return <article className={`card exam-question-card ${session.submitted?(correct?'exam-correct':'exam-incorrect'):''}`} key={q.id} id={`question-${index+1}`}><div className="exam-question-head"><span className="question-number">{String(index+1).padStart(2,'0')}</span><span className="mode-chip">{MODES.find(m=>m[0]===q.mode)?.[1]}</span>{session.submitted&&<span className={`result-chip ${correct?'result-good':'result-bad'}`}>{correct?'Correct':result?.unanswered?'Unanswered':'Incorrect'}</span>}</div><h2 className="exam-prompt">{q.prompt}</h2><div className="options-grid exam-options">{q.options.map((option,i)=><button key={`${q.id}-${i}`} className={`answer-option ${session.submitted&&option===q.answer?'correct':session.submitted&&option===selected&&!correct?'incorrect':selected===option&&!session.submitted?'selected-option':''}`} onClick={()=>choose(q.id,option)} disabled={session.submitted}><span className="option-letter">{String.fromCharCode(65+i)}</span><span>{option}</span>{session.submitted&&option===q.answer&&<Check size={18}/>}</button>)}</div>{session.submitted&&<div className="exam-review-row"><div className={`feedback ${correct?'good':'bad'}`}>{correct?'You selected the correct answer.':result?.unanswered?<>No answer selected. Correct answer: <b>{q.answer}</b></>:<>Your answer: <b>{selected}</b> · Correct answer: <b>{q.answer}</b></>}</div><button className="button secondary" onClick={()=>setExplainId(q.id)}><Lightbulb size={15}/> Explanation</button></div>}</article>;})}</div>
  {!session.submitted&&<div className="exam-submit-panel card"><div><b>{answeredCount} of {currentQuestionCount} answered</b><span>{session.settings.timeLimitMinutes>0?`Time remaining: ${formatTime(timeLeft)}`:'Review your choices before submitting.'}</span></div><button className="button primary submit-exam-button" onClick={()=>submitExam(false)} disabled={submitting}>{submitting?'Submitting…':<><Send size={15}/> Submit exam</>}</button></div>}
  {explainId&&explainWord&&<ExplanationModal word={explainWord} onClose={()=>setExplainId(null)} onBookmark={toggleBookmark} bookmarked={bookmarks.some(b=>b.wordId===explainWord.id)}/>}
 </div>;
}
