import * as React from "react";
import {MathText} from "./math-display";
import {MathEntry,MathKeyboard,type EntryHandle} from "./math-entry";
import {nextEntryTarget,type ReferenceShortcut} from "./keyboard-model";
import {type Skill} from "./curriculum";
import {RULES,verifyLab,labText,simplifyLab} from "./laboratory-engine";
import {buildTraining,summarizeTraining,type TrainingQuestion,type TrainingResult} from "./training-engine";

type Props={skills:Skill[];shortcuts:ReferenceShortcut[];legacy:(id:string)=>{expression:string;domain:string;final:string}};
export function Training({skills,shortcuts,legacy}:Props){
 const [level,setLevel]=React.useState(1),[selected,setSelected]=React.useState<string[]>(()=>skills.filter(s=>s.level===1).map(s=>s.id)),[count,setCount]=React.useState(10);
 const [phase,setPhase]=React.useState<"setup"|"playing"|"summary">("setup"),[questions,setQuestions]=React.useState<TrainingQuestion[]>([]),[index,setIndex]=React.useState(0),[results,setResults]=React.useState<TrainingResult[]>([]);
 const [answer,setAnswer]=React.useState(""),[attempts,setAttempts]=React.useState(0),[hint,setHint]=React.useState(false),[locked,setLocked]=React.useState(false),[feedback,setFeedback]=React.useState(""),[error,setError]=React.useState("");
 const [keyboard,setKeyboard]=React.useState(true),[cursor,setCursor]=React.useState<[number,number]>([0,0]);
 const [ratio,setRatio]=React.useState(()=>{try{const n=Number(localStorage.getItem("derive-lab-keyboard-ratio"));return n?Math.max(26,Math.min(50,n)):36;}catch{return 36;}});
 const layout=React.useRef<HTMLDivElement>(null),drag=React.useRef<{x:number;ratio:number;width:number}|null>(null),entry=React.useRef<EntryHandle>(null);
 const saveRatio=(n:number)=>{const v=Math.max(26,Math.min(50,n));setRatio(v);try{localStorage.setItem("derive-lab-keyboard-ratio",String(v));}catch{}};
 const visible=skills.filter(s=>level===0||s.level===level);
 const question=questions[index],summary=summarizeTraining(results),nextCase=nextEntryTarget([answer],0,...cursor);
 const complete=locked?results[index]:undefined;
 const rule=question?RULES.find(r=>r.id===question.model.guide.rule)?.label:"";
 const ready=!!answer.trim()&&!answer.includes("□")&&!locked;
 function chooseLevel(n:number){setLevel(n);setSelected(skills.filter(s=>n===0||s.level===n).map(s=>s.id));setError("");}
 function resetQuestion(){setAnswer("");setAttempts(0);setHint(false);setLocked(false);setFeedback("");setCursor([0,0]);}
 function start(ids=selected){
  try{const items=buildTraining(skills.filter(s=>ids.includes(s.id)),count,legacy);setQuestions(items);setResults([]);setIndex(0);resetQuestion();setPhase("playing");setError("");}
  catch(e){setError(e instanceof Error?e.message:"La génération a échoué.");}
 }
 function resolve(kind:TrainingResult["kind"],n=attempts){
  if(locked)return;
  setResults(old=>old.length===index?[...old,{question,answer,attempts:n,hint,kind}]:old);setLocked(true);setFeedback("");
 }
 function submit(){
  if(!ready||!question)return;
  const verdict=verifyLab(question.model.expression,question.model.derivative,answer);
  if(verdict==="invalid"){setFeedback("Vérifie la syntaxe de ton expression.");return;}
  if(verdict==="inconclusive"){setFeedback("Cette réponse ne peut pas être vérifiée numériquement. Essaie une forme équivalente.");return;}
  const n=attempts+1;setAttempts(n);
  if(verdict==="correct")resolve(n===1&&!hint?"first":"retry",n);
  else setFeedback("Pas encore. Vérifie ton calcul, puis réessaie.");
 }
 function next(){if(!locked)return;if(index+1===questions.length){setPhase("summary");return;}setIndex(i=>i+1);resetQuestion();}
 function newSetup(){setPhase("setup");setError("");}
 return <section className="training" aria-label="Entraînement à la dérivation">
  <div className="lab-topline"><div><h1>Entraînement</h1><p className="subtitle">À toi de choisir la bonne méthode de dérivation.</p></div>{phase==="playing"&&<div className="lab-tools"><button className="softbtn" type="button" aria-expanded={keyboard} onClick={()=>setKeyboard(v=>!v)}>Clavier</button><button className="softbtn" type="button" onClick={()=>{if(window.confirm("Quitter cette série ? Le résultat de la série en cours sera perdu."))newSetup();}}>Quitter</button></div>}</div>
  {phase==="setup"&&<div className="panel training-config">
   <h2>Prépare ta série</h2>
   <div className="training-config-row"><div><h3>Niveau</h3><div className="training-choice" role="group" aria-label="Niveau">{[[1,"Première"],[2,"Terminale"],[0,"Tous niveaux"]].map(([n,label])=><button type="button" className={level===n?"selected":""} aria-pressed={level===n} key={n} onClick={()=>chooseLevel(Number(n))}>{label}</button>)}</div></div>
   <div><h3>Nombre d’exercices</h3><div className="training-choice" role="group" aria-label="Nombre d’exercices">{[5,10,20].map(n=><button type="button" key={n} aria-pressed={n===count} className={n===count?"selected":""} onClick={()=>setCount(n)}>{n}</button>)}</div></div></div>
   <div className="training-select-head"><h3>Compétences <span>{selected.length} sélectionnées</span></h3><button className="textbtn" type="button" onClick={()=>setSelected(selected.length===visible.length?[]:visible.map(s=>s.id))}>{selected.length===visible.length?"Tout désélectionner":"Tout sélectionner"}</button></div>
   <div className="training-skill-grid">{visible.map(s=><label key={s.id} className={"training-skill"+(selected.includes(s.id)?" picked":"")}><input type="checkbox" checked={selected.includes(s.id)} onChange={()=>setSelected(old=>old.includes(s.id)?old.filter(id=>id!==s.id):[...old,s.id])}/><span>{s.title}{level===0&&<small>{s.level===1?"Première":"Terminale"}</small>}</span></label>)}</div>
   {error&&<p className="feedback" role="alert">{error}</p>}
   <div className="training-start"><span>Exercices mélangés · Pas de chronomètre · Sans XP</span><button className="primary" disabled={!selected.length} onClick={()=>start()}>Commencer la série <span>→</span></button></div>
  </div>}
  {phase==="playing"&&question&&<>
   <div className="training-progress"><div><strong>Exercice {index+1} / {questions.length}</strong><span>{summary.first} réussi{summary.first===1?"":"s"} du premier coup</span></div><div className="training-dots" aria-label="Progression de la série">{questions.map((q,i)=><i key={i} className={results[i]?.kind|| (i===index?"current":"")} />)}</div></div>
   <div ref={layout} className={"lab-layout"+(keyboard?"":" keyboard-closed")} style={{"--lab-keyboard-ratio":ratio+"%"} as React.CSSProperties}>
    <div className="panel lab-board">
     <div className="lab-function"><div className="lab-section-label"><span>Déterminer la dérivée de f</span></div><div className="lab-expression"><MathText text={"f(x) = "+question.expression} compact/></div><p className="training-domain">Fonction dérivable <MathText text={question.domain}/></p></div>
     <div className="lab-final training-answer"><h2>Ta réponse</h2><div className="lab-equation lab-answer"><MathText text="f'(x) = "/>{locked?<div className="training-response"><MathText text={answer||"—"} compact/></div>:<MathEntry key={index} ref={entry} value={answer} label="Dérivée à saisir" active onActivate={()=>{}} onCursorChange={setCursor} onChange={v=>{setAnswer(v);setFeedback("");}} onSubmit={submit}/>}</div>
      {!locked&&<><div className="training-actions"><button className="primary" disabled={!ready} onClick={submit}>Valider <span>→</span></button><button className="softbtn" type="button" aria-expanded={hint} onClick={()=>setHint(true)}>Indice</button><button className="softbtn" onClick={()=>resolve("revealed")}>Voir la correction</button></div>{hint&&<p className="training-hint">Règle à mobiliser : <strong>{rule}</strong></p>}{feedback&&<p className="feedback" role="status">{feedback}</p>}</>}
     </div>
     {locked&&<div className="lab-correction training-correction" role="status"><div className={"training-result-label "+(complete?.kind==="revealed"?"revealed":"")}>{complete?.kind==="first"?"✓ Correct du premier coup !":complete?.kind==="retry"?"✓ Correct, après aide ou nouvel essai.":"Correction de l’exercice"}</div><p>{question.title} · {rule}</p><div><MathText text={question.model.guide.formula}/></div>{question.model.guide.parts.length>0&&<div className="training-parts">{question.model.guide.parts.map(p=><div key={p.name}><MathText text={p.name+"(x) = "+labText(p.expr)} compact/><MathText text={p.name+"'(x) = "+labText(simplifyLab(p.expected))} compact/></div>)}</div>}<div className="training-final"><MathText text={"f'(x) = "+question.correction} compact/></div><small>Les réponses équivalentes sont acceptées ; le contrôle est numérique.</small><button className="primary" onClick={next}>{index+1===questions.length?"Voir le bilan":"Exercice suivant"} <span>→</span></button></div>}
    </div>
    {keyboard&&<div className="lab-resize" role="separator" aria-label="Redimensionner le clavier" aria-orientation="vertical" aria-valuemin={26} aria-valuemax={50} aria-valuenow={Math.round(ratio)} tabIndex={0} title="Glisse à gauche pour agrandir le clavier" onPointerDown={e=>{const width=layout.current?.getBoundingClientRect().width||0;if(width){e.preventDefault();drag.current={x:e.clientX,ratio,width};e.currentTarget.setPointerCapture?.(e.pointerId);}}} onPointerMove={e=>{if(drag.current)saveRatio(drag.current.ratio+(drag.current.x-e.clientX)*100/drag.current.width);}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onLostPointerCapture={()=>drag.current=null} onDoubleClick={()=>saveRatio(36)} onKeyDown={e=>{if(["ArrowLeft","ArrowRight","Home","End","Enter"].includes(e.key)){e.preventDefault();saveRatio(e.key==="ArrowLeft"?ratio+4:e.key==="ArrowRight"?ratio-4:e.key==="Home"?26:e.key==="End"?50:36);}}}><span aria-hidden="true">↔</span></div>}
    {keyboard&&<aside className="keyboard-dock lab-keyboard"><MathKeyboard entry={entry} enabled={!locked} onValidate={submit} canValidate={ready} onSign={()=>entry.current?.toggleSign()} canClear={!!answer} canNext={!!nextCase} onNext={()=>nextCase&&entry.current?.focus(nextCase.position)} shortcuts={shortcuts} compact/></aside>}
   </div>
  </>}
  {phase==="summary"&&<div className="panel training-summary"><h2>Bilan de ta série</h2><div className="training-metrics">{[[summary.first,"Du premier coup"],[summary.retry,"Après aide ou essai"],[summary.revealed,"Correction consultée"]].map(([n,t],i)=><div key={i}><strong>{n} / {summary.total}</strong><span>{t}</span></div>)}</div><div className="training-review">{results.map((r,i)=><div key={i} className="training-review-item"><span className={"training-status "+r.kind}>{r.kind==="first"?"✓":r.kind==="retry"?"↻":"·"}</span><div><strong>{r.question.title}</strong><div><MathText text={"f(x) = "+r.question.expression} compact/></div><div className="training-review-derivative"><MathText text={"f'(x) = "+r.question.correction} compact/></div></div></div>)}</div><div className="training-actions"><button className="primary" onClick={newSetup}>Nouvelle série</button>{results.some(r=>r.kind!=="first")&&<button className="softbtn" onClick={()=>{const ids=[...new Set(results.filter(r=>r.kind!=="first").map(r=>r.question.id))];setSelected(ids);start(ids);}}>Revoir mes difficultés</button>}</div>{error&&<p className="feedback" role="alert">{error}</p>}</div>}
 </section>;
}
