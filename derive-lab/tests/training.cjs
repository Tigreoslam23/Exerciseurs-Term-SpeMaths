const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{build}=require("esbuild"),{JSDOM}=require("jsdom");
const root=path.resolve(__dirname,".."),out=fs.mkdtempSync(path.join(os.tmpdir(),"derive-training-"));
const tick=()=>new Promise(r=>setTimeout(r,25));
(async()=>{
 const source=fs.readFileSync(path.join(root,"app.tsx"),"utf8").split('const rootElement=document.getElementById("root");')[0];
 await build({stdin:{contents:source+'\nexport {SKILLS,makeTask};export {buildTraining,summarizeTraining} from "./training-engine";export {verifyLab} from "./laboratory-engine";',resolveDir:root,loader:"tsx"},outfile:path.join(out,"training.cjs"),bundle:true,format:"cjs",platform:"node"});
 const {SKILLS,makeTask,buildTraining,verifyLab}=require(path.join(out,"training.cjs"));
 for(const skill of SKILLS)for(let i=0;i<4;i++){const questions=buildTraining([skill],5,makeTask);assert.equal(questions.length,5);for(const q of questions){assert.equal(q.id,skill.id);assert.equal(verifyLab(q.model.expression,q.model.derivative,q.correction),"correct",q.expression);}}
 const mixed=buildTraining(SKILLS,20,makeTask);assert.equal(new Set(mixed.map(q=>q.id)).size,20);
 console.log("480 questions : 24 compétences testées, résultats équivalents, tirage équilibré.");
 const dom=new JSDOM('<div id="root"></div>',{url:"https://test.example",runScripts:"outside-only",pretendToBeVisual:true}),w=dom.window,d=w.document;
 w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
 w.eval(fs.readFileSync(path.join(root,"app.js"),"utf8"));await tick();
 const q=s=>d.querySelector(s),t=()=>q(".training"),btn=(label,scope=t())=>[...scope.querySelectorAll("button")].find(b=>b.textContent.trim()===label);
 async function click(e){assert.ok(e);assert.ok(!e.disabled);e.click();await tick();}
 async function paste(value){let el=q('input[aria-label="Dérivée à saisir"]');assert.ok(el);el.focus();await tick();const ev=new w.Event("paste",{bubbles:true,cancelable:true});Object.defineProperty(ev,"clipboardData",{value:{getData:()=>value}});el.dispatchEvent(ev);await tick();}
 await click(btn("Entraînement",d));assert.equal(t().parentElement.hidden,false);
 await click(btn("5"));await click(btn("Tout désélectionner"));assert.equal(t().querySelector(".training-start .primary").disabled,true);
 const skill=[...t().querySelectorAll(".training-skill")].find(e=>e.textContent.includes("Constantes et identité"));await click(skill.querySelector("input"));await click(t().querySelector(".training-start .primary"));
 const xp=q(".xp").textContent;
 for(let i=0;i<5;i++){
  const exp=t().querySelector(".lab-expression .math").getAttribute("aria-label");const correct=/=\s*x\s*$/.test(exp)?"1":"0";
  assert.equal(t().querySelector(".training-correction"),null);
  if(i===1){await click(btn("Indice"));assert.ok(t().querySelector(".training-hint"));}
  if(i===2){await click(btn("Voir la correction"));}
  else{if(i===3){await paste("99");await click(t().querySelector(".training-actions .primary"));assert.match(t().querySelector(".feedback").textContent,/Pas encore/);const input=q('input[aria-label="Dérivée à saisir"]');await click(t().querySelector(".lab-keyboard button[aria-label='Vider la case']"));}
   await paste(correct);await click(t().querySelector(".training-actions .primary"));assert.ok(t().querySelector(".training-correction"),exp+" -> "+correct);}
  if(i===0){await click(btn("Laboratoire",d));await click(btn("Entraînement",d));assert.ok(t().querySelector(".training-correction"));}
  await click(t().querySelector(".training-correction .primary"));
 }
 assert.match(t().querySelector(".training-summary").textContent,/Bilan de ta série/);
 assert.equal(t().querySelectorAll(".training-review-item").length,5);
 assert.deepEqual([...t().querySelectorAll(".training-metrics strong")].map(x=>x.textContent),["2 / 5","2 / 5","1 / 5"]);
 assert.equal(q(".xp").textContent,xp);
 await click(btn("Revoir mes difficultés"));assert.match(t().querySelector(".training-progress").textContent,/Exercice 1 \/ 5/);
 dom.window.close();
 console.log("Interface : sélection, série, correction, aide, nouvel essai, bilan, reprise des difficultés et conservation des XP vérifiés.");
})().catch(err=>{console.error(err);process.exit(1)});
