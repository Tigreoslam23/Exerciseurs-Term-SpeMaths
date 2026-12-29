const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{JSDOM}=require("jsdom");
const tick=()=>new Promise(r=>setTimeout(r,25));
(async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:"https://studio.example.test",runScripts:"outside-only",pretendToBeVisual:true});
 const w=dom.window,d=w.document,q=s=>d.querySelector(s),btn=t=>[...d.querySelectorAll("button")].find(b=>b.textContent.trim()===t);
 w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
 async function click(el){assert.ok(el);assert.ok(!el.disabled);el.click();await tick();}
 w.eval(fs.readFileSync(path.join(__dirname,"../app.js"),"utf8"));await tick();
 for(let i=0;i<20&&!w.localStorage.getItem("derive-lab-progression-v1");i++)await tick();
 const progress=w.localStorage.getItem("derive-lab-progression-v1");assert.ok(progress);
 const skills=btn("Compétences"),keyboard=btn("Clavier");
 assert.equal(skills.getAttribute("aria-expanded"),"true");
 const board=q(".learning-board");
 await click(keyboard);assert.ok(q(".studio.keyboard-collapsed"));assert.equal(keyboard.getAttribute("aria-pressed"),"false");
 await click(keyboard);assert.equal(q(".studio.keyboard-collapsed"),null);assert.equal(q(".learning-board"),board);
 await click(skills);assert.ok(q(".sidebar-collapsed"));assert.equal(skills.getAttribute("aria-expanded"),"false");await click(skills);
 w.innerWidth=900;w.dispatchEvent(new w.Event("resize"));await tick();assert.equal(skills.getAttribute("aria-expanded"),"false");
 await click(skills);assert.equal(q(".sidebar").getAttribute("role"),"dialog");assert.equal(q(".sidebar").getAttribute("aria-modal"),"true");assert.equal(d.activeElement,q(".drawer-close"));
 d.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Escape",bubbles:true}));await tick();assert.equal(q(".drawer-backdrop"),null);assert.equal(d.activeElement,skills);
 await click(skills);await click(btn("Terminale"));await click(q(".skill-item>button:first-child"));
 assert.equal(q(".drawer-backdrop"),null);
 if(btn("Explorer cet atelier librement"))await click(btn("Explorer cet atelier librement"));
 assert.ok(q(".legacy-workshop"));
 await click(btn("Clavier"));assert.ok(q(".legacy-workshop.keyboard-collapsed"));await click(btn("Clavier"));assert.equal(q(".keyboard-collapsed"),null);
 await click(btn("Laboratoire"));assert.ok(q(".lab"));assert.equal(q(".drawer-backdrop"),null);
 assert.equal(w.localStorage.getItem("derive-lab-progression-v1"),progress);
 dom.window.close();
 console.log("Studio : commandes repliables, navigation mobile, focus, Terminale et progression préservée.");
})().catch(err=>{console.error(err);process.exit(1)});
