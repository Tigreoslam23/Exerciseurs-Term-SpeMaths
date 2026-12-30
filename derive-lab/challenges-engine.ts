export const CHALLENGES = [
 {id:"sprint",title:"Sprint",icon:"⚡",count:10,seconds:300,errors:10,description:"10 dérivées en 5 minutes. Chaque bonne réponse compte.",objective:"Réussir le plus de dérivées avant la fin du temps."},
 {id:"perfect",title:"Sans faute",icon:"◎",count:10,seconds:0,errors:1,description:"10 dérivées, une seule erreur met fin au défi.",objective:"Enchaîner 10 bonnes réponses, sans chronomètre."},
 {id:"endurance",title:"Endurance",icon:"◆",count:15,seconds:0,errors:3,description:"15 dérivées à ton rythme, avec 3 vies.",objective:"Aller le plus loin possible avant de perdre tes 3 vies."}
] as const;
export type ChallengeId=typeof CHALLENGES[number]["id"];
export type ChallengeResult={answer:string;kind:"correct"|"wrong"|"passed"};
export type ChallengeRecord={correct:number;completed:boolean;elapsed:number};
export function challengeConfig(id:ChallengeId){return CHALLENGES.find(c=>c.id===id)!;}
export function challengeStats(results:ChallengeResult[]){return {correct:results.filter(r=>r.kind==="correct").length,errors:results.filter(r=>r.kind!=="correct").length,attempted:results.length};}
export function challengeEnd(id:ChallengeId,results:ChallengeResult[],elapsed:number){
 const c=challengeConfig(id),s=challengeStats(results);
 if(c.seconds&&elapsed>=c.seconds*1000)return "time";
 if(s.attempted>=c.count)return "complete";
 if(id!=="sprint"&&s.errors>=c.errors)return "lives";
 return null;
}
export function betterRecord(id:ChallengeId,next:ChallengeRecord,old?:ChallengeRecord){
 if(!old)return true;
 if(next.correct!==old.correct)return next.correct>old.correct;
 if(next.completed!==old.completed)return next.completed;
 return id==="sprint"&&next.elapsed<old.elapsed;
}
export function clockText(ms:number){const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}
