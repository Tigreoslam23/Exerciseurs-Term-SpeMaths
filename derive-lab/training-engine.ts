import {makeLearningPlan,type Skill} from "./curriculum";
import {prepareLab,verifyLab,labText} from "./laboratory-engine";
export type TrainingQuestion={id:string;title:string;expression:string;domain:string;model:ReturnType<typeof prepareLab>;correction:string};
export type TrainingResult={question:TrainingQuestion;answer:string;attempts:number;hint:boolean;kind:"first"|"retry"|"revealed"};
type SourceTask={expression:string;domain:string;final:string};
const shuffle=<T,>(entries:T[])=>{const a=[...entries];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export function buildTraining(skills:Skill[],count:number,legacy:(id:string)=>SourceTask):TrainingQuestion[]{
 if(!skills.length||count<1||count>20)throw Error("Sélectionne au moins une compétence.");
 const questions:TrainingQuestion[]=[],seen=new Set<string>();let bag:Skill[]=[];
 for(let i=0;i<count;i++){
  if(!bag.length)bag=shuffle(skills);
  const skill=bag.pop()!;let chosen:TrainingQuestion|undefined;
  for(let trial=0;trial<40;trial++){
   const round=(Math.floor(Math.random()*9)+i+trial)%12;
   const task=skill.level===1?makeLearningPlan(skill.id,round):legacy(skill.id);
   try{
    const model=prepareLab(task.expression);
    if(verifyLab(model.expression,model.derivative,task.final)!=="correct")continue;
    chosen={id:skill.id,title:skill.title,expression:task.expression,domain:task.domain,model,correction:labText(model.simplifiedDerivative)};
    if(!seen.has(task.expression))break;
   }catch{}
  }
  if(!chosen)throw Error("Impossible de générer un exercice pour "+skill.title+". Réessaie.");
  questions.push(chosen);seen.add(chosen.expression);
 }
 return questions;
}
export function summarizeTraining(results:TrainingResult[]){
 return {total:results.length,first:results.filter(r=>r.kind==="first").length,retry:results.filter(r=>r.kind==="retry").length,revealed:results.filter(r=>r.kind==="revealed").length};
}
