import * as React from "react";
import {MathText} from "./math-display";
import {MathEntry,MathKeyboard,type EntryHandle} from "./math-entry";
import {nextEntryTarget,type ReferenceShortcut} from "./keyboard-model";
import {guideLab,labText,prepareLab,RULES,verifyLab,type RuleId,type Verification} from "./laboratory-engine";

type Field="source"|"final"|number;
type Message={kind:"good"|"bad"|"neutral";text:string};
const DEFAULT="(3x^2+1)*e^(2x)";
const DEFAULT_KEYBOARD_RATIO=36,MIN_KEYBOARD_RATIO=26,MAX_KEYBOARD_RATIO=50;
const KEYBOARD_SIZE_KEY="derive-lab-keyboard-ratio";
const clampRatio=(width:number)=>Math.max(MIN_KEYBOARD_RATIO,Math.min(MAX_KEYBOARD_RATIO,width));
function readKeyboardRatio(){
 try{const size=Number(localStorage.getItem(KEYBOARD_SIZE_KEY));return Number.isFinite(size)&&size>0?clampRatio(size):DEFAULT_KEYBOARD_RATIO;}catch{return DEFAULT_KEYBOARD_RATIO;}
}
function randomExample(previous:string){
 const roll=()=>2+Math.floor(Math.random()*5),a=roll(),b=roll(),c=roll();
 const expressions=[`${a}x^${b}-${c}x+1`,`(${a}x+1)(x^2-${b})`,`(x^${a}+1)/(x+${b})`,`sqrt(${a}x^2+${b})`,`e^(${a}x-${b})`,`ln(${a}x+${b})`,`(x^${a}+${b})*e^(${c}x)`,`sin(${a}x+1)`];
 const candidates=expressions.filter(e=>e!==previous);
 return candidates[Math.floor(Math.random()*candidates.length)];
}
const feedbackFor=(answer:Verification):Message=>answer==="correct"?{kind:"good",text:"C’est juste !"}:
 answer==="invalid"?{kind:"bad",text:"Vérifie la syntaxe : parenthèses, exposants et cases incomplètes."}:
 answer==="inconclusive"?{kind:"neutral",text:"Le domaine est trop restreint pour vérifier cette réponse numériquement."}:
 {kind:"bad",text:"Ce calcul ne correspond pas à la dérivée attendue. Tu peux te corriger ou utiliser la démarche guidée."};

function LabIcon({kind}:{kind:"guide"|"direct"|"keyboard"|"edit"|"next"}){
 return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 {kind==="guide"?<><path d="M5 5h14M5 12h14M5 19h14"/><circle cx="8" cy="5" r="2" fill="currentColor"/><circle cx="13" cy="12" r="2" fill="currentColor"/><circle cx="9" cy="19" r="2" fill="currentColor"/></>:kind==="direct"?<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>:kind==="keyboard"?<><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h1m4 0h1m4 0h1M6 13h1m4 0h1m4 0h1M8 16h8"/></>:kind==="edit"?<><path d="m14 5 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14z"/></>:<><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></>}
 </svg>;
}
export function Laboratory({shortcuts}:{shortcuts:ReferenceShortcut[]}){
 const [model,setModel]=React.useState(()=>prepareLab(DEFAULT)),[source,setSource]=React.useState(DEFAULT);
 const [mode,setMode]=React.useState<"guided"|"direct">("guided"),[editing,setEditing]=React.useState(false),[keyboard,setKeyboard]=React.useState(true);
 const [keyboardRatio,setKeyboardRatio]=React.useState(readKeyboardRatio);
 const resizeLayout=React.useRef<HTMLDivElement>(null);
 const resizeStart=React.useRef<{x:number;ratio:number;width:number}|null>(null);
 const updateKeyboardRatio=(ratio:number)=>{const size=clampRatio(ratio);setKeyboardRatio(size);try{localStorage.setItem(KEYBOARD_SIZE_KEY,String(size));}catch{}};
 const [active,setActive]=React.useState<Field>("final"),[cursor,setCursor]=React.useState<[number,number]>([0,0]);
 const [selectedRule,setSelectedRule]=React.useState<RuleId|null>(null),[ruleAccepted,setRuleAccepted]=React.useState(false),[ruleError,setRuleError]=React.useState("");
 const [parts,setParts]=React.useState<string[]>([]),[validated,setValidated]=React.useState<boolean[]>([]),[partMessages,setPartMessages]=React.useState<Record<number,Message>>({});
 const [partHints,setPartHints]=React.useState<Record<number,boolean>>({});
 const [answer,setAnswer]=React.useState(""),[message,setMessage]=React.useState<Message|null>(null),[sourceError,setSourceError]=React.useState("");
 const [correction,setCorrection]=React.useState(false);
 const entries=React.useRef<Record<string,EntryHandle|null>>({});
 const activeEntry={get current(){return entries.current[String(active)]||null;}};
 const guide=selectedRule?guideLab(model.expression,selectedRule):model.guide;
 const allParts=ruleAccepted&&guide.parts.every((_,i)=>validated[i]);
 const showFinal=!editing&&(mode==="direct"||allParts);
 const fieldValue=(field:Field)=>field==="source"?source:field==="final"?answer:parts[field]||"";
 const fieldEnabled=editing?active==="source":mode==="direct"?active==="final":typeof active==="number"?ruleAccepted&&!validated[active]:active==="final"&&showFinal;
 const activeValue=fieldValue(active);
 const next=nextEntryTarget([activeValue],0,...cursor);
 const focus=(field:Field)=>{setActive(field);setCursor(entries.current[String(field)]?.selection()||[0,0]);requestAnimationFrame(()=>entries.current[String(field)]?.focus());};
 function reset(nextSource:string){
  try{
   const nextModel=prepareLab(nextSource);setModel(nextModel);setSource(nextSource);
   setEditing(false);setSelectedRule(null);setRuleAccepted(false);setRuleError("");setParts([]);setValidated([]);setPartMessages({});setPartHints({});
   setAnswer("");setMessage(null);setCorrection(false);setSourceError("");setCursor([0,0]);setActive("final");
   if(mode==="direct")requestAnimationFrame(()=>entries.current.final?.focus());
   return true;
  }catch(error){setSourceError(error instanceof Error?error.message:"Expression invalide.");return false;}
 }
 function switchMode(nextMode:"guided"|"direct"){
  setMode(nextMode);
  if(editing)return;
  if(nextMode==="direct"||allParts)focus("final");
  else if(ruleAccepted){const first=guide.parts.findIndex((_,i)=>!validated[i]);if(first>=0)focus(first);}
 }
 function checkRule(){
  if(!selectedRule)return;
  if(selectedRule!==guide.rule){setRuleError("Observe la dernière opération effectuée dans f(x).");return;}
  setRuleAccepted(true);setRuleError("");
  focus(guide.parts.length?0:"final");
 }
 function checkPart(i:number){
  const part=guide.parts[i],response=parts[i]||"";
  if(!part||!response.trim()||response.includes("□"))return;
  const result=verifyLab(part.expr,part.expected,response);
  setPartMessages(p=>({...p,[i]:feedbackFor(result)}));
  if(result==="correct"){
   const done=guide.parts.map((_,j)=>j===i||!!validated[j]);setValidated(done);
   const other=done.findIndex(v=>!v);focus(other===-1?"final":other);
  }
 }
 function submit(){
  if(editing){if(source.trim()&&!source.includes("□"))reset(source);return;}
  if(typeof active==="number"){checkPart(active);return;}
  if(!showFinal||!answer.trim()||answer.includes("□"))return;
  setMessage(feedbackFor(verifyLab(model.expression,model.derivative,answer)));
 }
 const entry=(id:Field,label:string)=><MathEntry
   ref={e=>{entries.current[String(id)]=e;}}
   value={fieldValue(id)} label={label} active={active===id}
   onActivate={()=>{setActive(id);setCursor(entries.current[String(id)]?.selection()||[0,0]);}}
   onCursorChange={setCursor} onChange={value=>{
    if(id==="source"){setSource(value);setSourceError("");}
    else if(id==="final"){setAnswer(value);setMessage(null);}
    else{setParts(p=>{const values=[...p];values[id]=value;return values;});setValidated(p=>{const values=[...p];values[id]=false;return values;});setPartMessages(p=>{const values={...p};delete values[id];return values;});}
   }} onSubmit={()=>{if(id==="source"){if(source.trim()&&!source.includes("□"))reset(source);}else if(id==="final"){if(answer.trim()&&!answer.includes("□"))setMessage(feedbackFor(verifyLab(model.expression,model.derivative,answer)));}else checkPart(id);}}
 />;

 return <div className="lab" aria-label="Laboratoire de dérivation">
  <div className="lab-topline">
   <div><h1>Laboratoire</h1><p className="subtitle">Dérive tes propres fonctions, à ton rythme.</p></div>
   <div className="lab-tools">
    <button className="softbtn" type="button" onClick={()=>reset(randomExample(source))}><LabIcon kind="next"/> Nouvel exemple</button>
    <button className="softbtn" type="button" aria-expanded={keyboard} onClick={()=>setKeyboard(v=>!v)}><LabIcon kind="keyboard"/> Clavier</button>
   </div>
  </div>
  <div ref={resizeLayout} className={"lab-layout"+(keyboard?"":" keyboard-closed")} style={{"--lab-keyboard-ratio":keyboardRatio+"%"} as React.CSSProperties}>
   <div className="panel lab-board">
    <div className="lab-function">
     <div className="lab-section-label"><span>Fonction à dériver</span><button className="softbtn" onClick={()=>{if(editing){setSource(labText(model.expression));setEditing(false);setSourceError("");if(showFinal||mode==="direct"||allParts)focus("final");else setActive("final");}else{setEditing(true);focus("source");}}} type="button"><LabIcon kind="edit"/>{editing?"Annuler":"Modifier f(x)"}</button></div>
     {editing?<div className="lab-edit">
      <div className="lab-equation"><MathText text="f(x) = "/>{entry("source","Fonction f(x) à dériver")}</div>
      {sourceError&&<p className="feedback" role="alert">{sourceError}</p>}
      <button className="primary" disabled={!source.trim()||source.includes("□")} onClick={()=>reset(source)}>Utiliser cette fonction <span>→</span></button>
     </div>:<div className="lab-expression"><MathText text={"f(x) = "+labText(model.expression)} compact/></div>}
    </div>
    <div className="lab-segment" role="group" aria-label="Méthode de dérivation">
     <button type="button" aria-pressed={mode==="guided"} className={mode==="guided"?"selected":""} onClick={()=>switchMode("guided")}><LabIcon kind="guide"/> Étape par étape</button>
     <button type="button" aria-pressed={mode==="direct"} className={mode==="direct"?"selected":""} onClick={()=>switchMode("direct")}><LabIcon kind="direct"/> Calcul direct</button>
    </div>
    {!editing&&mode==="guided"&&<div className="lab-steps">
     <div className="lab-step-heading"><span className="lab-step-number">1</span><h2>Identifier la règle</h2>{ruleAccepted&&<span className="lab-checked">✓</span>}</div>
     {!ruleAccepted?<><div className="lab-rules" role="group" aria-label="Choisir la règle de dérivation">{RULES.map(rule=><button type="button" key={rule.id} className={selectedRule===rule.id?"selected":""} aria-pressed={selectedRule===rule.id} onClick={()=>{setSelectedRule(rule.id);setRuleError("");}}>{rule.label}</button>)}</div>
       {ruleError&&<div className="feedback" role="status">{ruleError}</div>}
       <button className="primary" disabled={!selectedRule} onClick={checkRule}>Valider la règle <span>→</span></button>
      </>:<div className="lab-rule"><MathText text={guide.formula}/>{guide.constant&&<MathText text={guide.constant}/>}</div>}
     {ruleAccepted&&guide.parts.length>0&&<div className="lab-components">
      <div className="lab-step-heading"><span className="lab-step-number">2</span><h2>Dériver les fonctions intermédiaires</h2>{allParts&&<span className="lab-checked">✓</span>}</div>
      <div className="lab-parts">{guide.parts.map((p,i)=><div className={"lab-part "+(validated[i]?"part-done":"")} key={i}>
       <div className="lab-part-expression"><MathText text={p.name+"(x) = "+labText(p.expr)} compact/>{validated[i]&&<span className="lab-checked" aria-label="Dérivée intermédiaire validée">✓</span>}</div>
       <div className="lab-equation"><MathText text={p.name+"'(x) = "}/>{validated[i]?<MathText text={parts[i]} compact/>:entry(i,"Dérivée de "+p.name)}</div>
       {partMessages[i]&&!validated[i]&&<p className={"feedback "+(partMessages[i].kind==="good"?"good":"")} role="status">{partMessages[i].text}</p>}
       {!validated[i]&&<div className="lab-part-actions"><button className="softbtn" disabled={!parts[i]?.trim()||parts[i].includes("□")} onClick={()=>checkPart(i)}>Vérifier</button><button className="textbtn" aria-expanded={!!partHints[i]} onClick={()=>setPartHints(p=>({...p,[i]:!p[i]}))}>✧ Un indice</button></div>}
       {partHints[i]&&!validated[i]&&<div className="lab-subhint"><MathText text={guideLab(p.expr).formula}/></div>}
      </div>)}</div>
     </div>}
    </div>}
    {showFinal&&<div className="lab-final">
     {mode==="guided"?<div className="lab-step-heading"><span className="lab-step-number">{guide.parts.length?3:2}</span><h2>Conclure</h2></div>:<h2>Ta dérivée</h2>}
     <div className="lab-equation lab-answer"><MathText text="f'(x) = "/>{entry("final","Dérivée finale f'(x)")}</div>
     {message&&<div role="status" className={"feedback "+(message.kind==="good"?"good":message.kind==="neutral"?"lab-neutral":"")}>{message.text}</div>}
     <button className="primary" disabled={!answer.trim()||answer.includes("□")} onClick={()=>{setActive("final");setMessage(feedbackFor(verifyLab(model.expression,model.derivative,answer)));}}>Vérifier la dérivée <span>→</span></button>
    </div>}
    {!editing&&<div className="lab-footer"><button className="textbtn" aria-expanded={correction} onClick={()=>setCorrection(v=>!v)}>{correction?"Masquer la correction":"Voir la correction"}</button><span>Exploration libre · Sans XP</span></div>}
    {!editing&&correction&&<div className="lab-correction" role="status"><span>{labText(model.simplifiedDerivative)!==labText(model.derivative)?"Forme simplifiée":"Dérivée"}</span><div><MathText text={"f'(x) = "+labText(model.simplifiedDerivative)} compact/></div><small>La vérification de l’équivalence est numérique ; elle ne remplace pas une preuve symbolique.</small></div>}
   </div>
   {keyboard&&<div className="lab-resize" role="separator" aria-label="Redimensionner le clavier" aria-orientation="vertical" aria-valuemin={MIN_KEYBOARD_RATIO} aria-valuemax={MAX_KEYBOARD_RATIO} aria-valuenow={Math.round(keyboardRatio)} aria-valuetext={Math.round(keyboardRatio)+" % du plan de travail"} tabIndex={0} title="Glisse à gauche pour agrandir le clavier. Double-clic pour réinitialiser."
    onPointerDown={event=>{const width=resizeLayout.current?.getBoundingClientRect().width||0;if(!width)return;event.preventDefault();resizeStart.current={x:event.clientX,ratio:keyboardRatio,width};event.currentTarget.setPointerCapture?.(event.pointerId);}}
    onPointerMove={event=>{const drag=resizeStart.current;if(drag)updateKeyboardRatio(drag.ratio+(drag.x-event.clientX)*100/drag.width);}}
    onPointerUp={()=>{resizeStart.current=null;}} onPointerCancel={()=>{resizeStart.current=null;}} onLostPointerCapture={()=>{resizeStart.current=null;}}
    onDoubleClick={()=>updateKeyboardRatio(DEFAULT_KEYBOARD_RATIO)} onKeyDown={event=>{const delta=event.key==="ArrowLeft"?4:event.key==="ArrowRight"?-4:0;if(delta){event.preventDefault();updateKeyboardRatio(keyboardRatio+delta);}else if(event.key==="Home"||event.key==="End"||event.key==="Enter"){event.preventDefault();updateKeyboardRatio(event.key==="Home"?MIN_KEYBOARD_RATIO:event.key==="End"?MAX_KEYBOARD_RATIO:DEFAULT_KEYBOARD_RATIO);}}}>
     <span aria-hidden="true">↔</span>
    </div>}
   {keyboard&&<aside className="keyboard-dock lab-keyboard"><MathKeyboard entry={activeEntry} enabled={fieldEnabled} onValidate={submit} canValidate={fieldEnabled&&!!activeValue.trim()&&!activeValue.includes("□")} onSign={()=>activeEntry.current?.toggleSign()} canClear={!!activeValue} canNext={!!next} onNext={()=>next&&activeEntry.current?.focus(next.position)} shortcuts={shortcuts} compact/></aside>}
  </div>
 </div>;
}
