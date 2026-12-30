const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{build}=require("esbuild"),{JSDOM}=require("jsdom");
const root=path.resolve(__dirname,".."),out=fs.mkdtempSync(path.join(os.tmpdir(),"derive-challenges-"));
const tick=()=>new Promise(r=>setTimeout(r,30));
(async()=>{
 await build({stdin:{contents:'export * from "./challenges-engine";export {prepareLab,labText} from "./laboratory-engine";',resolveDir:root,loader:"ts"},outfile:path.join(out,"engine.cjs"),bundle:true,format:"cjs",platform:"node"});
 const {challengeEnd,betterRecord,challengeStats,clockText,prepareLab,labText}=require(path.join(out,"engine.cjs"));
 const correct={kind:"correct",answer:"1"},wrong={kind:"wrong",answer:"0"},pass={kind:"passed",answer:""};
 assert.equal(challengeEnd("sprint",[],299999),null);assert.equal(challengeEnd("sprint",[],300000),"time");assert.equal(challengeEnd("sprint",Array(10).fill(wrong),1000),"complete");
 assert.equal(challengeEnd("perfect",[wrong],900000),"lives");assert.equal(challengeEnd("perfect",Array(10).fill(correct),1000),"complete");
 assert.equal(challengeEnd("endurance",[wrong,pass],500000),null);assert.equal(challengeEnd("endurance",[wrong,pass,wrong],500000),"lives");
 assert.equal(challengeEnd("endurance",Array(15).fill(correct),900000),"complete");assert.deepEqual(challengeStats([wrong,pass,correct]),{correct:1,errors:2,attempted:3});
 assert.equal(clockText(299999),"5:00");assert.equal(clockText(-1),"0:00");assert(betterRecord("sprint",{correct:5,completed:true,elapsed:100},{correct:5,completed:true,elapsed:200}));assert(!betterRecord("perfect",{correct:5,completed:true,elapsed:100},{correct:5,completed:true,elapsed:200}));
 function open(saved){const dom=new JSDOM('<div id="root"></div>',{url:"https://test.example",runScripts:"outside-only",pretendToBeVisual:true});const w=dom.window;w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};w.confirm=()=>true;if(saved)w.localStorage.setItem("derive-lab-challenges-v1",saved);w.eval(fs.readFileSync(path.join(root,"app.js"),"utf8"));return dom;}
 const dom=open(),w=dom.window,d=w.document;await tick();
 const q=s=>d.querySelector(s),t=()=>q(".challenges"),btn=(label,scope=t())=>[...scope.querySelectorAll("button")].find(b=>b.textContent.trim()===label);
 async function click(e){assert.ok(e);assert.ok(!e.disabled);e.click();await tick();}
 async function paste(value){let el=t().querySelector('input[aria-label="Dérivée du défi"]');assert.ok(el);el.focus();await tick();const ev=new w.Event("paste",{bubbles:true,cancelable:true});Object.defineProperty(ev,"clipboardData",{value:{getData:()=>value}});el.dispatchEvent(ev);await tick();}
 const xp=q(".xp").textContent;
 await click(btn("Défis",d));assert.equal(t().parentElement.hidden,false);
 await click(t().querySelectorAll(".challenge-card")[1]);await click(t().querySelector(".training-start .primary"));
 for(let i=0;i<10;i++){
  const exp=t().querySelector(".lab-expression .math").getAttribute("aria-label").replace(/^f\(x\)\s*=\s*/,"");
  const derived=labText(prepareLab(exp).simplifiedDerivative);
  await paste(derived);await click(t().querySelector(".training-actions .primary"));
  if(i<9)assert.match(t().querySelector(".challenge-hud").textContent,new RegExp("Question "+(i+2)+" / 10"));
 }
 assert.match(t().querySelector(".training-summary").textContent,/Défi réussi/);assert.equal(t().querySelectorAll(".training-review-item").length,10);
 assert.equal(JSON.parse(w.localStorage.getItem("derive-lab-challenges-v1"))["perfect:1"].correct,10);
 await click(btn("Rejouer"));await click(btn("Passer"));assert.match(t().querySelector(".training-summary").textContent,/Plus de vie/);assert.equal(JSON.parse(w.localStorage.getItem("derive-lab-challenges-v1"))["perfect:1"].correct,10);
 await click(btn("Choisir un autre défi"));await click(t().querySelectorAll(".challenge-card")[2]);await click(t().querySelector(".training-start .primary"));
 await click(btn("Passer"));await click(btn("Passer"));await click(btn("Passer"));assert.equal(t().querySelectorAll(".training-review-item").length,3);assert.equal(JSON.parse(w.localStorage.getItem("derive-lab-challenges-v1"))["endurance:1"].correct,0);
 await click(btn("Choisir un autre défi"));await click(t().querySelectorAll(".challenge-card")[0]);
 let now=w.Date.now();w.Date.now=()=>now;await click(t().querySelector(".training-start .primary"));assert.match(t().querySelector(".challenge-time").textContent,/5:00/);
 await click(btn("Laboratoire",d));now+=300001;await new Promise(r=>setTimeout(r,250));await click(btn("Défis",d));assert.match(t().querySelector(".training-summary").textContent,/Temps écoulé/);
 assert.equal(q(".xp").textContent,xp);
 const saved=w.localStorage.getItem("derive-lab-challenges-v1");dom.window.close();
 const reopened=open(saved);await tick();[...reopened.window.document.querySelectorAll("nav button")].find(b=>b.textContent.trim()==="Défis").click();await tick();assert.match(reopened.window.document.querySelectorAll(".challenge-card")[1].textContent,/Record : 10 \/ 10/);reopened.window.close();
 console.log("Défis : 3 règles de fin, 10 réponses correctes, erreur/passage, chrono hors onglet, records persistants, XP préservés.");
})().catch(err=>{console.error(err);process.exit(1)});
