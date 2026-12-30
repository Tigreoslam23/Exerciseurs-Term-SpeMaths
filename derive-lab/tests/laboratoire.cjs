const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {build}=require("esbuild"),{JSDOM}=require("jsdom");
const root=path.resolve(__dirname,".."),out=fs.mkdtempSync(path.join(os.tmpdir(),"derive-lab-free-"));
const tick=()=>new Promise(r=>setTimeout(r,25));
(async()=>{
 await build({entryPoints:[path.join(root,"laboratory-engine.ts")],outfile:path.join(out,"engine.cjs"),bundle:true,format:"cjs",platform:"node"});
 const {prepareLab,parseLab,evaluateLab,verifyLab,labText}=require(path.join(out,"engine.cjs"));
 const cases=[
 ["(3x^2+1)*e^(2x)","6x*e^(2x)+2*(3x^2+1)*e^(2x)","product"],
 ["x^2+3x-5","2x+3","difference"],
 ["(x^5+1)/(x+3)","(4x^5+15x^4-1)/(x+3)^2","quotient"],
 ["(-3x+2)^4","-12*(-3x+2)^3","power"],
 ["(x^2+1)/(x-2)","(x^2-4x-1)/(x-2)^2","quotient"],
 ["sqrt(3x^2+1)","3x/sqrt(3x^2+1)","composition"],
 ["ln(2x-1)","2/(2x-1)","composition"],
 ["cos(2x-1)","-2sin(2x-1)","composition"],
 ["sin(x)","cos(x)","reference"],
 ["e^x","e^x","reference"],
 ["e^(x^2+x+2)","(2x+1)e^(x^2+x+2)","composition"],
 ["-5x^3","-15x^2","coefficient"],
 ["-x^2","-2x","coefficient"],
 ["x^-3","-3/x^4","reference"],
 ["2^x","ln(2)*2^x","composition"],
 ["x^0","0","reference"],
 ["3+2","0","reference"],
 ["(x+2)(x-2)","2x","product"],
 ["sqrt(x)","1/(2sqrt(x))","reference"],
 ["(1)/(sqrt(x))","-1/(2*x*sqrt(x))","quotient"],
 ["x^2*x^3","5x^4","product"],
 ["sin(x^2)*cos(x^2)","2x*cos(x^2)^2-2x*sin(x^2)^2","product"],
 ["x/2","1/2","quotient"],
 ["x³","3x²","reference"],
 ["π*x","π","coefficient"]
 ];
 for(const [input,expected,rule] of cases){
  const lab=prepareLab(input);
  assert.equal(lab.guide.rule,rule,input);
  assert.equal(verifyLab(lab.expression,lab.derivative,expected),"correct",input+" "+labText(lab.derivative));
  assert.equal(verifyLab(lab.expression,lab.derivative,labText(lab.derivative)),"correct","Sérialisation "+input);
  assert.equal(verifyLab(lab.expression,lab.derivative,labText(lab.simplifiedDerivative)),"correct","Simplification "+input);
  for(const x of [.3,.7,1.3,2.7,4.2,-.8,-1.7]){
   const h=1e-6,f1=evaluateLab(lab.expression,x+h),f0=evaluateLab(lab.expression,x-h),d=evaluateLab(lab.derivative,x);
   if([f1,f0,d].every(Number.isFinite))assert.ok(Math.abs((f1-f0)/(2*h)-d)<1e-4*Math.max(1,Math.abs(d)),input+" différence finie");
  }
 }
 assert.equal(labText(prepareLab("(x^5+1)/(x+3)").simplifiedDerivative),"(4*x^(5)+15*x^(4)-1)/((x+3)^(2))");
 assert.equal(labText(prepareLab("(3x^2+1)*e^(2x)").simplifiedDerivative),"(6*x^(2)+6*x+2)*e^(2*x)");
 assert.equal(labText(prepareLab("sqrt(3x^2+1)").simplifiedDerivative),"(3*x)/(sqrt(3*x^(2)+1))");
 assert.equal(labText(prepareLab("ln(2x-1)").simplifiedDerivative),"(2)/(2*x-1)");
 assert.throws(()=>prepareLab("x^x"),/variables/);
 assert.throws(()=>prepareLab("sqrt(-x^2)"),/domaine/);
 assert.throws(()=>prepareLab("alert(1)"),/non reconnue/);
 assert.throws(()=>prepareLab("2/(x+1"),/parenthèse/);
 assert.throws(()=>prepareLab("ln(-1)"),/domaine/);
 const lab=prepareLab("sqrt(x)");
 assert.equal(verifyLab(lab.expression,lab.derivative,"0"),"incorrect");
 assert.equal(verifyLab(lab.expression,lab.derivative,"2x+□"),"invalid");
 console.log(cases.length+" expressions libres vérifiées : règles, dérivées, format, domaines et réponses équivalentes.");

 const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:"https://example.test",runScripts:"outside-only",pretendToBeVisual:true}),w=dom.window,d=w.document;
 w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
 const q=s=>d.querySelector(s),button=(label,scope=d)=>Array.from(scope.querySelectorAll("button")).find(b=>b.textContent.trim()===label);
 async function click(el){assert.ok(el,"Bouton présent");assert.ok(!el.disabled,"Bouton actif : "+el.textContent);el.click();await tick();}
 async function paste(el,value){assert.ok(el,"Champ présent");el.focus();await tick();const ev=new w.Event("paste",{bubbles:true,cancelable:true});Object.defineProperty(ev,"clipboardData",{value:{getData:()=>value}});el.dispatchEvent(ev);await tick();}
 const input=label=>q('input[aria-label="'+label+'"]');
 w.eval(fs.readFileSync(path.join(root,"app.js"),"utf8"));await tick();
 for(let i=0;i<20&&!w.localStorage.getItem("derive-lab-progression-v1");i++)await tick();
 assert.ok(w.localStorage.getItem("derive-lab-progression-v1"));
 const oldXP=q(".xp").textContent,oldStorage=Object.assign({},w.localStorage);
 await click(button("Laboratoire"));
 assert.ok(q(".lab-function"));assert.equal(q(".lab-final"),null);
 await click(button("Calcul direct"));await paste(input("Dérivée finale f'(x)"),"6x");
 await click(button("Vérifier la dérivée →"));assert.match(q(".lab-final .feedback").textContent,/ne correspond pas/);
 await click(button("Étape par étape"));assert.equal(q(".lab-final"),null);
 await click(button("Somme"));await click(button("Valider la règle →"));assert.match(q(".lab-steps .feedback").textContent,/dernière opération/);
 await click(button("Produit"));await click(button("Valider la règle →"));
 await paste(input("Dérivée de u"),"6x");await click(button("Vérifier",q(".lab-parts>.lab-part:first-child")));
 assert.ok(q(".lab-part.part-done"));
 await click(button("Calcul direct"));assert.equal(input("Dérivée finale f'(x)").value,"6x");
 await click(button("Étape par étape"));assert.ok(q(".lab-part.part-done"));
 await paste(input("Dérivée de v"),"2e^(2x)");await click(button("Vérifier",q(".lab-parts>.lab-part:nth-child(2)")));
 assert.equal(d.querySelectorAll(".part-done").length,2);
 assert.equal(input("Dérivée finale f'(x)").value,"6x");
 const final=input("Dérivée finale f'(x)");await click(q(".lab-keyboard button[aria-label='Vider la case']"));await paste(final,"(6x^2+6x+2)*e^(2x)");
 await click(button("Vérifier la dérivée →"));assert.match(q(".lab-final .feedback").textContent,/juste/);
 await click(button("Voir la correction"));assert.ok(q(".lab-correction"));
 assert.match(q(".lab-correction").textContent,/Forme simplifiée/);

 await click(button("Modifier f(x)"));const source=input("Fonction f(x) à dériver");await click(q(".lab-keyboard button[aria-label='Vider la case']"));await paste(source,"x^x");
 await click(button("Utiliser cette fonction →"));assert.match(q(".lab-edit .feedback").textContent,/variables/);
 await click(q(".lab-keyboard button[aria-label='Vider la case']"));await paste(source,"ln(2x+1)");
 await click(button("Utiliser cette fonction →"));assert.match(q(".lab-expression").textContent,/ln/);assert.equal(q(".lab-final"),null);assert.equal(q(".lab-correction"),null);
 await click(button("Calcul direct"));await paste(input("Dérivée finale f'(x)"),"2/(2x+1)");
 await click(button("Vérifier la dérivée →"));assert.match(q(".lab-final .feedback").textContent,/juste/);
 await click(button("Clavier"));assert.equal(q(".lab-keyboard"),null);
 await click(button("Clavier"));assert.ok(q(".lab-keyboard"));
 assert.equal(q(".xp").textContent,oldXP);assert.deepEqual(Object.assign({},w.localStorage),oldStorage);
 const separator=q('[role="separator"]');assert.equal(separator.getAttribute("aria-valuenow"),"36");
 separator.dispatchEvent(new w.KeyboardEvent("keydown",{key:"ArrowLeft",bubbles:true}));await tick();
 assert.equal(separator.getAttribute("aria-valuenow"),"40");assert.equal(w.localStorage.getItem("derive-lab-keyboard-ratio"),"40");
 await click(button("Clavier"));assert.equal(q('[role="separator"]'),null);
 await click(button("Clavier"));assert.equal(q('[role="separator"]').getAttribute("aria-valuenow"),"40");

 await click(button("L’atelier"));assert.ok(q(".learning-board"));assert.equal(q(".lab"),null);
 dom.window.close();
 console.log("Laboratoire : édition, mode hybride, conservation des réponses, formule, clavier et absence d’impact sur les XP validés.");
})().catch(err=>{console.error(err);process.exit(1)});
