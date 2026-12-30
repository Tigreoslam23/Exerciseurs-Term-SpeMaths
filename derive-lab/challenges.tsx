import * as React from "react";
import {MathText} from "./math-display";
import {MathEntry,MathKeyboard,type EntryHandle} from "./math-entry";
import {nextEntryTarget,type ReferenceShortcut} from "./keyboard-model";
import {type Skill} from "./curriculum";
import {verifyLab} from "./laboratory-engine";
import {buildTraining,type TrainingQuestion} from "./training-engine";
import {CHALLENGES,challengeConfig,challengeStats,challengeEnd,betterRecord,clockText,type ChallengeId,type ChallengeResult,type ChallengeRecord} from "./challenges-engine";
type Props={skills:Skill[];shortcuts:ReferenceShortcut[];legacy:(id:string)=>{expression:string;domain:string;final:string}};
const RECORDS_KEY="derive-lab-challenges-v1";
function loadRecords():Record<string,ChallengeRecord>{
 try{const data=JSON.parse(localStorage.getItem(RECORDS_KEY)||"{}");return Object.fromEntries(Object.entries(data).filter(([_,v]:[string,any])=>v&&Number.isInteger(v.correct)&&v.correct>=0&&v.correct<=15&&typeof v.completed==="boolean"&&Number.isFinite(v.elapsed)&&v.elapsed>=0)) as Record<string,ChallengeRecord>;}catch{return {};}
}
export function Challenges({skills,shortcuts,legacy}:Props){
 const [id,setId]=React.useState<ChallengeId>("sprint"),[level,setLevel]=React.useState(1),[phase,setPhase]=React.useState<"setup"|"playing"|"summary">("setup");
 const [questions,setQuestions]=React.useState<TrainingQuestion[]>([]),[results,setResults]=React.useState<ChallengeResult[]>([]),[records,setRecords]=React.useState(loadRecords);
 const [answer,setAnswer]=React.useState(""),[feedback,setFeedback]=React.useState(""),[last,setLast]=React.useState(""),[elapsed,setElapsed]=React.useState(0),[reason,setReason]=React.useState(""),[record,setRecord]=React.useState(false),[storageOk,setStorageOk]=React.useState(true);
 const [keyboard,setKeyboard]=React.useState(true),[cursor,setCursor]=React.useState<[number,number]>([0,0]);
 const [ratio,setRatio]=React.useState(()=>{try{const n=Number(localStorage.getItem("derive-lab-keyboard-ratio"));return n?Math.max(26,Math.min(50,n)):36;}catch{return 36;}});
 const layout=React.useRef<HTMLDivElement>(null),drag=React.useRef<{x:number;ratio:number;width:number}|null>(null),entry=React.useRef<EntryHandle>(null),started=React.useRef(0),live=React.useRef(false),history=React.useRef<ChallengeResult[]>([]);
 const config=challengeConfig(id),stats=challengeStats(results),question=questions[results.length],key=id+":"+level,nextCase=nextEntryTarget([answer],0,...cursor);
 const ready=!!answer.trim()&&!answer.includes("□"),remaining=Math.max(0,config.seconds*1000-elapsed);
 function saveRatio(n:number){const v=Math.max(26,Math.min(50,n));setRatio(v);try{localStorage.setItem("derive-lab-keyboard-ratio",String(v));}catch{}}
 function start(){
  try{const qs=buildTraining(skills.filter(s=>level===0||s.level===level),config.count,legacy);setQuestions(qs);history.current=[];setResults([]);setAnswer("");setCursor([0,0]);setLast("");setFeedback("");setElapsed(0);setReason("");setRecord(false);started.current=Date.now();live.current=true;setPhase("playing");}catch(e){setFeedback(e instanceof Error?e.message:"Génération impossible.");}
 }
 function finish(why:string,items:ChallengeResult[],ms:number){
  if(!live.current)return;live.current=false;
  const time=config.seconds?Math.min(ms,config.seconds*1000):ms;setElapsed(time);setReason(why);setPhase("summary");
  const s=challengeStats(items),next={correct:s.correct,completed:s.attempted===config.count,elapsed:time};
  if(betterRecord(id,next,records[key])){const updated={...records,[key]:next};setRecords(updated);setRecord(true);try{localStorage.setItem(RECORDS_KEY,JSON.stringify(updated));setStorageOk(true);}catch{setStorageOk(false);}}
 }
 React.useEffect(()=>{
  if(phase!=="playing"||!config.seconds)return;
  const tick=()=>{if(!live.current)return;const ms=Math.max(0,Date.now()-started.current);setElapsed(ms);if(ms>=config.seconds*1000)finish("time",history.current,ms);};
  const timer=window.setInterval(tick,200);return ()=>window.clearInterval(timer);
 },[phase,id,level]);
 function submit(pass=false){
  if(!live.current||!question||(!ready&&!pass)||history.current.length!==results.length)return;
  const ms=Math.max(0,Date.now()-started.current);
  if(config.seconds&&ms>=config.seconds*1000){finish("time",history.current,ms);return;}
  const verdict=pass?"wrong":verifyLab(question.model.expression,question.model.derivative,answer);
  if(!pass&&verdict==="invalid"){setFeedback("Vérifie la syntaxe : cette saisie ne compte pas comme une erreur.");return;}
  if(!pass&&verdict==="inconclusive"){setFeedback("Impossible de vérifier cette forme. Essaie une expression équivalente.");return;}
  const kind=pass?"passed":verdict==="correct"?"correct":"wrong";
  const updated:ChallengeResult[]=[...history.current,{kind,answer:pass?"":answer}];history.current=updated;setResults(updated);setElapsed(ms);
  setLast(kind==="correct"?"✓ Bonne réponse":kind==="passed"?"Question passée":"Réponse incorrecte");setAnswer("");setFeedback("");setCursor([0,0]);
  const end=challengeEnd(id,updated,ms);if(end)finish(end,updated,ms);
 }
 function quit(){if(window.confirm("Abandonner ce défi ? Le résultat ne sera pas enregistré.")){live.current=false;setPhase("setup");setFeedback("");}}
 return <section className="training challenges" aria-label="Défis de dérivation">
  <div className="lab-topline"><div><h1>Défis</h1><p className="subtitle">Mets tes réflexes de dérivation à l’épreuve.</p></div>{phase==="playing"&&<div className="lab-tools"><button className="softbtn" aria-expanded={keyboard} onClick={()=>setKeyboard(v=>!v)}>Clavier</button><button className="softbtn" onClick={quit}>Abandonner</button></div>}</div>
  {phase==="setup"&&<div className="panel training-config challenge-config">
   <h2>Choisis ton défi</h2><div className="challenge-cards" role="group" aria-label="Type de défi">{CHALLENGES.map(c=><button type="button" className={"challenge-card "+(id===c.id?"selected":"")} aria-pressed={id===c.id} key={c.id} onClick={()=>{setId(c.id);setFeedback("");}}><span className="challenge-icon" aria-hidden="true">{c.icon}</span><strong>{c.title}</strong><span>{c.description}</span><small>{records[c.id+":"+level]?"Record : "+records[c.id+":"+level].correct+" / "+c.count:"Aucun record"}</small></button>)}</div>
   <div className="training-config-row"><div><h3>Niveau</h3><div className="training-choice" role="group" aria-label="Niveau du défi">{[[1,"Première"],[2,"Terminale"],[0,"Tous niveaux"]].map(([n,label])=><button type="button" className={level===n?"selected":""} aria-pressed={level===n} key={n} onClick={()=>setLevel(Number(n))}>{label}</button>)}</div></div></div>
   <div className="challenge-rules"><strong>{config.objective}</strong><span>Compétences du niveau mélangées · Une seule réponse par question · Corrections au bilan. {id==="sprint"?"Le chrono continue si tu changes d’onglet.":"Pas de limite de temps."}</span></div>
   {feedback&&<p className="feedback" role="alert">{feedback}</p>}
   <div className="training-start"><span>Records personnels sur cet appareil · Sans XP</span><button className="primary" onClick={start}>Lancer le défi <span>→</span></button></div>
  </div>}
  {phase==="playing"&&question&&<>
   <div className="challenge-hud"><div><span>{config.title}</span><strong>Question {results.length+1} / {config.count}</strong></div><div><span>Bonnes réponses</span><strong>{stats.correct}</strong></div>{config.seconds>0?<div className={remaining<=30000?"challenge-time urgent":"challenge-time"}><span>Temps restant</span><strong aria-label="Temps restant">{clockText(remaining)}</strong></div>:<div><span>{id==="perfect"?"Droit à l’erreur":"Vies restantes"}</span><strong aria-label={String(config.errors-stats.errors)+" vie(s) restante(s)"}>{Array.from({length:config.errors},(_,i)=><span key={i} className={i<config.errors-stats.errors?"challenge-heart":"challenge-heart lost"}>♥</span>)}</strong></div>}</div>
   <div className="training-dots challenge-dots" aria-label="Progression du défi">{questions.map((_,i)=><i key={i} className={results[i]?.kind==="correct"?"first":results[i]?"wrong":i===results.length?"current":""}/>)}</div>
   <div ref={layout} className={"lab-layout"+(keyboard?"":" keyboard-closed")} style={{"--lab-keyboard-ratio":ratio+"%"} as React.CSSProperties}>
    <div className="panel lab-board"><div className="lab-function"><div className="lab-section-label"><span>Déterminer la dérivée de f</span></div><div className="lab-expression"><MathText text={"f(x) = "+question.expression} compact/></div><p className="training-domain">Fonction dérivable <MathText text={question.domain}/></p></div>
     <div className="lab-final training-answer"><h2>Ta dérivée</h2><div className="lab-equation lab-answer"><MathText text="f'(x) = "/><MathEntry key={results.length} ref={entry} value={answer} label="Dérivée du défi" active onActivate={()=>{}} onCursorChange={setCursor} onChange={v=>{setAnswer(v);setFeedback("");}} onSubmit={()=>submit()}/></div>
      <div className="training-actions"><button className="primary" disabled={!ready} onClick={()=>submit()}>Valider <span>→</span></button><button className="softbtn" onClick={()=>submit(true)}>Passer</button>{last&&<span className={"challenge-feedback "+(last.startsWith("✓")?"good":"bad")} role="status">{last}</span>}</div>
      {feedback&&<p className="feedback" role="alert">{feedback}</p>}
     </div>
    </div>
    {keyboard&&<div className="lab-resize" role="separator" aria-label="Redimensionner le clavier" aria-orientation="vertical" aria-valuemin={26} aria-valuemax={50} aria-valuenow={Math.round(ratio)} tabIndex={0} title="Glisse à gauche pour agrandir le clavier" onPointerDown={e=>{const width=layout.current?.getBoundingClientRect().width||0;if(width){e.preventDefault();drag.current={x:e.clientX,ratio,width};e.currentTarget.setPointerCapture?.(e.pointerId);}}} onPointerMove={e=>{if(drag.current)saveRatio(drag.current.ratio+(drag.current.x-e.clientX)*100/drag.current.width);}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onLostPointerCapture={()=>drag.current=null} onDoubleClick={()=>saveRatio(36)} onKeyDown={e=>{if(["ArrowLeft","ArrowRight","Home","End","Enter"].includes(e.key)){e.preventDefault();saveRatio(e.key==="ArrowLeft"?ratio+4:e.key==="ArrowRight"?ratio-4:e.key==="Home"?26:e.key==="End"?50:36);}}}><span aria-hidden="true">↔</span></div>}
    {keyboard&&<aside className="keyboard-dock lab-keyboard"><MathKeyboard entry={entry} enabled onValidate={()=>submit()} canValidate={ready} onSign={()=>entry.current?.toggleSign()} canClear={!!answer} canNext={!!nextCase} onNext={()=>nextCase&&entry.current?.focus(nextCase.position)} shortcuts={shortcuts} compact/></aside>}
   </div>
  </>}
  {phase==="summary"&&<div className="panel training-summary"><div className="challenge-summary-head"><div><h2>{stats.correct===config.count?"Défi réussi !":"Défi terminé"}</h2><p>{reason==="time"?"Temps écoulé":reason==="lives"?"Plus de vie restante":"Série terminée"} · {config.title}</p></div>{record&&<span className="challenge-record">★ Nouveau record</span>}</div>
   <div className="training-metrics">{[[stats.correct+" / "+config.count,"Bonnes réponses"],[stats.errors,"Erreurs et passages"],[config.seconds?clockText(elapsed):stats.attempted+" / "+config.count,config.seconds?"Temps utilisé":"Questions traitées"]].map(([n,t],i)=><div key={i}><strong>{n}</strong><span>{t}</span></div>)}</div>
   <h3>Corrections des questions traitées</h3>{!results.length&&<p>Aucune réponse validée avant la fin du défi.</p>}
   <div className="training-review">{results.map((r,i)=><div key={i} className="training-review-item"><span className={"training-status "+(r.kind==="correct"?"first":"wrong")}>{r.kind==="correct"?"✓":r.kind==="passed"?"—":"×"}</span><div><strong>{questions[i].title}</strong><div><MathText text={"f(x) = "+questions[i].expression} compact/></div>{r.kind==="wrong"&&<div className="challenge-your-answer">Ta réponse : <MathText text={r.answer} compact/></div>}<div className="training-review-derivative"><MathText text={"f'(x) = "+questions[i].correction} compact/></div></div></div>)}</div>
   <p className="training-domain">Les réponses équivalentes sont acceptées ; le contrôle est numérique. {!storageOk?"Le record n’a pas pu être sauvegardé.":""}</p>
   <div className="training-actions"><button className="primary" onClick={start}>Rejouer</button><button className="softbtn" onClick={()=>{setPhase("setup");setFeedback("");}}>Choisir un autre défi</button></div>
  </div>}
 </section>;
}
