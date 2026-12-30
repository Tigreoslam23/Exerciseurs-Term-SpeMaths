/** Calcul formel limité aux fonctions du lycée. Aucune exécution de la saisie. */
type Op="+"|"-"|"*"|"/"|"^";
type Fn="sqrt"|"exp"|"ln"|"sin"|"cos";
export type Expr =
 | {kind:"number";value:number}
 | {kind:"constant";name:"e"|"pi"}
 | {kind:"x"}
 | {kind:"negative";arg:Expr}
 | {kind:"call";name:Fn;arg:Expr}
 | {kind:"binary";op:Op;left:Expr;right:Expr};

const number=(value:number):Expr=>({kind:"number",value});
const x:Expr={kind:"x"};
const fn=(name:Fn,arg:Expr):Expr=>({kind:"call",name,arg});
const isNum=(e:Expr,n:number)=>e.kind==="number"&&e.value===n;
const isConstant=(e:Expr):boolean=>e.kind==="number"||e.kind==="constant"||(e.kind==="negative"||e.kind==="call"?isConstant(e.arg):e.kind==="binary"?isConstant(e.left)&&isConstant(e.right):false);
const negative=(arg:Expr):Expr=>arg.kind==="number"?number(-arg.value):arg.kind==="negative"?arg.arg:{kind:"negative",arg};
function binary(op:Op,left:Expr,right:Expr):Expr {
 if(op==="+"&&isNum(left,0))return right;
 if((op==="+"||op==="-")&&isNum(right,0))return left;
 if(op==="-"&&isNum(left,0))return negative(right);
 if(op==="*"&&(isNum(left,0)||isNum(right,0)))return number(0);
 if(op==="*"&&isNum(left,1))return right;
 if((op==="*"||op==="/")&&isNum(right,1))return left;
 if(op==="*"&&isNum(left,-1))return negative(right);
 if(op==="*"&&isNum(right,-1))return negative(left);
 if(op==="^"&&isNum(right,1))return left;
 if(op==="^"&&isNum(right,0))return number(1);
 if(op==="/"&&isNum(left,0)&&!isNum(right,0))return number(0);
 if(left.kind==="number"&&right.kind==="number"){
  const a=left.value,b=right.value,v=op==="+"?a+b:op==="-"?a-b:op==="*"?a*b:op==="/"?a/b:a**b;
  if(Number.isSafeInteger(v)&&Math.abs(v)<1e9)return number(v);
 }
 return {kind:"binary",op,left,right};
}
const add=(a:Expr,b:Expr)=>binary("+",a,b);
const sub=(a:Expr,b:Expr)=>binary("-",a,b);
const mul=(a:Expr,b:Expr)=>binary("*",a,b);
const div=(a:Expr,b:Expr)=>binary("/",a,b);
const pow=(a:Expr,b:Expr)=>binary("^",a,b);

function normalize(raw:string) {
 const superscripts:Record<string,string>={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁻":"-","⁺":"+"};
 return raw.toLowerCase().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g,s=>"^("+[...s].map(c=>superscripts[c]).join("")+")")
 .replace(/×|·/g,"*").replace(/−/g,"-").replace(/÷/g,"/").replace(/π/g,"pi").replace(/√/g,"sqrt").replace(/,/g,".").replace(/\s/g,"");
}

/** Même priorité des opérations que le clavier : puissance, signe, produit, somme. */
export function parseLab(raw:string):Expr {
 const s=normalize(raw);
 if(!s||s.length>240)throw Error("Saisis une expression de 240 caractères au maximum.");
 const tokens=s.match(/(?:\d+(?:\.\d*)?|\.\d+)|sqrt|exp|ln|sin|cos|pi|x|e|[()+\-*/^]/g)||[];
 if(tokens.join("")!==s||tokens.length>130)throw Error("Expression non reconnue ou trop longue. Utilise x, les nombres et les fonctions du clavier.");
 let pos=0,depth=0;
 const read=()=>tokens[pos++];
 const peek=()=>tokens[pos];
 const functions=["sqrt","exp","ln","sin","cos"];
 const starts=(t:string)=>!!t&&(t==="("||t==="x"||t==="e"||t==="pi"||functions.includes(t)||/^[\d.]/.test(t));
 function nested():Expr {
  if(++depth>24)throw Error("Expression trop imbriquée.");
  const a=sum();depth--;
  if(read()!==")")throw Error("Une parenthèse est manquante.");
  return a;
 }
 function atom():Expr{
  const t=read();
  if(t==="(")return nested();
  if(t==="x")return x;
  if(t==="e"||t==="pi")return {kind:"constant",name:t};
  if(functions.includes(t)){
   if(read()!=="(")throw Error("Place l’argument de "+t+" entre parenthèses.");
   return fn(t as Fn,nested());
  }
  if(t&&/^[\d.]/.test(t)&&Number.isFinite(Number(t)))return number(Number(t));
  throw Error("Il manque un terme dans l’expression.");
 }
 function power():Expr{
  const a=atom();
  return peek()==="^"?(read(),{kind:"binary",op:"^",left:a,right:unary()}):a;
 }
 function unary():Expr{
  if(peek()==="+"){read();return unary();}
  if(peek()==="-"){read();return {kind:"negative",arg:unary()};}
  return power();
 }
 function product():Expr{
  let a=unary();
  while(pos<tokens.length){const t=peek();if(t==="*"||t==="/"){read();a={kind:"binary",op:t,left:a,right:unary()};}
   else if(starts(t)){a={kind:"binary",op:"*",left:a,right:unary()};}else break;}
  return a;
 }
 function sum():Expr{
  let a=product();while(peek()==="+"||peek()==="-"){const t=read() as Op;a={kind:"binary",op:t,left:a,right:product()};}return a;
 }
 const result=sum();
 if(pos!==tokens.length)throw Error("Vérifie les parenthèses et les opérations.");
 return result;
}

export function evaluateLab(e:Expr,value:number):number{
 switch(e.kind){
  case "number":return e.value;
  case "constant":return e.name==="e"?Math.E:Math.PI;
  case "x":return value;
  case "negative":return -evaluateLab(e.arg,value);
  case "call":{const a=evaluateLab(e.arg,value);return {sqrt:Math.sqrt,exp:Math.exp,ln:Math.log,sin:Math.sin,cos:Math.cos}[e.name](a);}
  case "binary":{const a=evaluateLab(e.left,value),b=evaluateLab(e.right,value);
   if(!Number.isFinite(a)||!Number.isFinite(b))return NaN;
   if(e.op==="^"&&a===0&&b<=0)return NaN;
   return e.op==="+"?a+b:e.op==="-"?a-b:e.op==="*"?a*b:e.op==="/"?a/b:a**b;
  }
 }
}
function numberText(value:number){
 // Évite le format scientifique JavaScript (le e est un vrai nombre mathématique).
 const s=String(value);if(!s.includes("e"))return s;
 const [mantissa,exponent]=s.split("e"),neg=mantissa.startsWith("-"),parts=mantissa.replace("-","").split("."),digits=parts.join(""),p=parts[0].length+Number(exponent);
 return (neg?"-":"")+(p<=0?"0."+"0".repeat(-p)+digits:p>=digits.length?digits+"0".repeat(p-digits.length):digits.slice(0,p)+"."+digits.slice(p));
}
const precedence=(e:Expr)=>e.kind==="binary"?(e.op==="+"||e.op==="-"?1:e.op==="*"||e.op==="/"?2:4):e.kind==="negative"||(e.kind==="number"&&e.value<0)?3:5;
export function labText(e:Expr):string{
 const par=(n:Expr,min:number)=>precedence(n)<min?"("+labText(n)+")":labText(n);
 switch(e.kind){
  case "number":return numberText(e.value);
  case "constant":return e.name==="pi"?"π":"e";
  case "x":return "x";
  case "negative":return "-"+par(e.arg,2);
  case "call":return e.name==="exp"?"e^("+labText(e.arg)+")":e.name+"("+labText(e.arg)+")";
  case "binary":{
   const a=e.left,b=e.right;
   if(e.op==="/")return "("+labText(a)+")/("+labText(b)+")";
   if(e.op==="^")return par(a,5)+"^("+labText(b)+")";
   // Un facteur fractionnaire est parenthésé pour éviter toute ambiguïté.
   const factor=(n:Expr)=>n.kind==="binary"&&n.op==="/"?"("+labText(n)+")":par(n,2);
   if(e.op==="*")return factor(a)+"*"+factor(b);
   if(b.kind==="negative")return par(a,1)+(e.op==="+"?"-":"+")+par(b.arg,e.op==="+"?2:1);
   return par(a,1)+e.op+par(b,e.op==="-"?2:1);
  }
 }
}
function exponentValue(e:Expr){
 if(!isConstant(e))return null;
 const n=evaluateLab(e,0);return Number.isFinite(n)?n:null;
}
export function derivativeLab(e:Expr):Expr {
 if(isConstant(e))return number(0);
 if(e.kind==="x")return number(1);
 if(e.kind==="negative")return negative(derivativeLab(e.arg));
 if(e.kind==="call"){
  const u=e.arg,du=derivativeLab(u);
  const outer=e.name==="sqrt"?div(number(1),mul(number(2),fn("sqrt",u))):e.name==="ln"?div(number(1),u):e.name==="exp"?fn("exp",u):e.name==="sin"?fn("cos",u):negative(fn("sin",u));
  return mul(du,outer);
 }
 if(e.kind==="binary"){
  const u=e.left,v=e.right,du=derivativeLab(u),dv=derivativeLab(v);
  switch(e.op){
   case "+":return add(du,dv);
   case "-":return sub(du,dv);
   case "*":return add(mul(du,v),mul(u,dv));
   case "/":return div(sub(mul(du,v),mul(u,dv)),pow(v,number(2)));
   case "^":{
    const n=exponentValue(v);
    if(n!==null){
     if(!Number.isInteger(n)||Math.abs(n)>100)throw Error("Pour les puissances, utilise un exposant entier entre −100 et 100 ; pour une racine, utilise √.");
     return n===0?number(0):mul(mul(number(n),du),pow(u,number(n-1)));
    }
    const a=exponentValue(u);
    if(a!==null&&a>0)return mul(mul(dv,u.kind==="constant"&&u.name==="e"?number(1):fn("ln",u)),pow(u,v));
    throw Error("Les puissances à base et exposant tous deux variables ne sont pas prises en charge au lycée.");
   }
  }
 }
 return number(0);
}
/** Normalisation d'affichage : calcul exact des polynômes à coefficients
 * entiers, réduction des coefficients et mise en facteur commune. On garde
 * les puissances composées et les dénominateurs factorisés, ainsi que l'AST
 * original pour la vérification (pas de changement de domaine). */
type Poly=Map<number,number>;
const polyLimit=80;
function polyMerge(a:Poly,b:Poly,sign=1):Poly|null {
 const r=new Map(a);
 for(const [k,v] of b){
  const n=(r.get(k)||0)+sign*v;if(!Number.isSafeInteger(n)||Math.abs(n)>1e12)return null;
  if(n)r.set(k,n);else r.delete(k);
 }
 return r.size<=polyLimit?r:null;
}
function polyProduct(a:Poly,b:Poly):Poly|null {
 const r:Poly=new Map();
 if(a.size*b.size>2000)return null;
 for(const [i,u] of a)for(const [j,v] of b){
  const k=i+j,n=(r.get(k)||0)+u*v;
  if(k>200||!Number.isSafeInteger(u*v)||!Number.isSafeInteger(n)||Math.abs(n)>1e12)return null;
  if(n)r.set(k,n);else r.delete(k);
 }
 return r.size<=polyLimit?r:null;
}
function polynomial(e:Expr):Poly|null{
 if(e.kind==="number")return Number.isSafeInteger(e.value)&&Math.abs(e.value)<=1e12?new Map(e.value?[[0,e.value]]:[]):null;
 if(e.kind==="x")return new Map([[1,1]]);
 if(e.kind==="negative"){const a=polynomial(e.arg);return a&&polyMerge(new Map(),a,-1);}
 if(e.kind!=="binary")return null;
 const a=polynomial(e.left),b=polynomial(e.right);if(!a||!b)return null;
 if(e.op==="+")return polyMerge(a,b);
 if(e.op==="-")return polyMerge(a,b,-1);
 if(e.op==="*")return polyProduct(a,b);
 if(e.op==="/"&&b.size===1&&b.has(0)){
  const d=b.get(0)!;if([...a.values()].every(v=>v%d===0))return new Map([...a].map(([k,v])=>[k,v/d]));
 }
 // Keep (ax+b)^n and other composite powers factored.
 if(e.op==="^"&&e.left.kind==="x"&&e.right.kind==="number"&&Number.isInteger(e.right.value)&&e.right.value>=0&&e.right.value<=200)return new Map([[e.right.value,1]]);
 if(e.op==="^"&&a.size===1&&a.has(0)&&b.size<=1){
  const n=a.get(0)!**(b.get(0)||0);
  if(Number.isSafeInteger(n)&&Math.abs(n)<=1e12)return new Map(n?[[0,n]]:[]);
 }
 return null;
}
function polyExpression(p:Poly):Expr{
 let result:Expr=number(0);
 for(const [degree,coefficient] of [...p].sort((a,b)=>b[0]-a[0])){
  const factor=degree===0?number(1):pow(x,number(degree));
  const term=mul(number(Math.abs(coefficient)),factor);
  result=coefficient<0?sub(result,term):add(result,term);
 }
 return result;
}
const productOf=(factors:Expr[])=>factors.reduce(mul,number(1));
function coalesce(factors:Expr[]):Expr[]{
 const counts=new Map<string,{expr:Expr;n:number}>();
 for(const expr of factors){const key=labText(expr),value=counts.get(key);if(value)value.n++;else counts.set(key,{expr,n:1});}
 return [...counts.values()].map(({expr,n})=>n===1?expr:pow(expr,number(n)));
}
function gcd(a:number,b:number){a=Math.abs(a);b=Math.abs(b);while(b){const r=a%b;a=b;b=r;}return a||1;}
// Extract scalar factors from products and quotients. Only numeric nonzero
// factors are cancelled; no variable or domain restriction is cancelled.
function normalizeProduct(e:Expr):Expr{
 const numerator:Expr[]=[],denominator:Expr[]=[];let sign=1;
 let n=1,d=1,overflow=false;
 function put(a:Expr,below=false){
  if(a.kind==="negative"){sign=-sign;put(a.arg,below);return;}
  if(a.kind==="binary"&&(a.op==="*"||a.op==="/")){
   put(a.left,below);put(a.right,a.op==="/"? !below:below);return;
  }
  if(a.kind==="binary"&&a.op==="^"&&a.right.kind==="number"&&a.right.value<0&&Number.isInteger(a.right.value)){
   put(pow(a.left,number(-a.right.value)),!below);return;
  }
  if(a.kind==="number"&&Number.isSafeInteger(a.value)&&a.value!==0){
   if(a.value<0)sign=-sign;
   if(below)d*=Math.abs(a.value);else n*=Math.abs(a.value);
   if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||n>1e12||d>1e12)overflow=true;
   return;
  }
  (below?denominator:numerator).push(a);
 }
 put(e);if(overflow)return e;
 const g=gcd(n,d);n/=g;d/=g;
 // Combine polynomial factors, including the scalar, on the numerator.
 let p:Poly=new Map([[0,n]]);const other:Expr[]=[];
 for(const a of numerator){const q=polynomial(a),next=q&&polyProduct(p,q);if(next)p=next;else other.push(a);}
 let top=productOf([polyExpression(p),...coalesce(other)]);
 if(d!==1)denominator.unshift(number(d));
 // Put simple powers of x ahead of roots and other factors, without
 // expanding the denominator's composed powers.
 const bottom=productOf(coalesce(denominator).sort((a,b)=>Number(!!polynomial(b))-Number(!!polynomial(a))));
 if(!isNum(bottom,1))top=div(top,bottom);
 return sign<0?negative(top):top;
}
function sumTerms(e:Expr,sign=1):{expr:Expr;sign:number}[]{
 if(e.kind==="negative")return sumTerms(e.arg,-sign);
 if(e.kind==="binary"&&(e.op==="+"||e.op==="-"))return [...sumTerms(e.left,sign),...sumTerms(e.right,e.op==="-"?-sign:sign)];
 return [{expr:e,sign}];
}
function productFactors(e:Expr):Expr[]{
 return e.kind==="binary"&&e.op==="*"?[...productFactors(e.left),...productFactors(e.right)]:[e];
}
function normalizedSum(e:Expr):Expr{
 const p=polynomial(e);if(p)return polyExpression(p);
 const terms=sumTerms(e);if(terms.length<2||terms.length>polyLimit)return e;
 const lists=terms.map(t=>productFactors(t.expr));
 // Preserve a common exponential, root, composed power or trigonometric
 // factor; polynomial terms are reduced in the remaining sum.
 const keys=lists[0].filter(f=>!polynomial(f)).map(f=>labText(f));
 const common:Expr[]=[];
 for(const key of keys){
  const indexes=lists.map(list=>list.findIndex(f=>labText(f)===key));
  if(indexes.every(i=>i>=0)){
   common.push(lists[0][indexes[0]]);lists.forEach((list,j)=>list.splice(indexes[j],1));
  }
 }
 if(!common.length)return e;
 const remainder=terms.reduce((acc,t,i)=>t.sign>0?add(acc,productOf(lists[i])):sub(acc,productOf(lists[i])),number(0));
 const reduced=polynomial(remainder);
 return normalizeProduct(productOf([reduced?polyExpression(reduced):remainder,...common]));
}
export function simplifyLab(e:Expr):Expr{
 if(e.kind==="number"||e.kind==="x"||e.kind==="constant")return e;
 if(e.kind==="negative")return normalizeProduct(negative(simplifyLab(e.arg)));
 if(e.kind==="call")return fn(e.name,simplifyLab(e.arg));
 const a=simplifyLab(e.left),b=simplifyLab(e.right);
 if(e.op==="^"){
  if(a.kind==="call"&&a.name==="sqrt"&&isNum(b,2))return a.arg;
  const power=pow(a,b);return b.kind==="number"&&b.value<0?normalizeProduct(power):power;
 }
 if(e.op==="*"||e.op==="/")return normalizeProduct(binary(e.op,a,b));
 return normalizedSum(binary(e.op,a,b));
}

export type RuleId="reference"|"sum"|"difference"|"coefficient"|"product"|"quotient"|"power"|"composition";
export const RULES:{id:RuleId;label:string}[]=[
 {id:"reference",label:"Fonction de référence"},{id:"sum",label:"Somme"},{id:"difference",label:"Différence"},
 {id:"coefficient",label:"Coefficient constant"},{id:"product",label:"Produit"},{id:"quotient",label:"Quotient"},
 {id:"power",label:"Puissance"},{id:"composition",label:"Fonction composée"}
];
export type Guide={rule:RuleId;formula:string;parts:{name:string;expr:Expr;expected:Expr}[];constant?:string};
const component=(name:string,expr:Expr)=>({name,expr,expected:derivativeLab(expr)});
export function guideLab(e:Expr,preferred?:RuleId):Guide {
 const ref=(formula:string):Guide=>({rule:"reference",formula,parts:[]});
 const inner=(rule:RuleId,formula:string,u:Expr,constant?:string):Guide=>({rule,formula,parts:u.kind==="x"&&rule==="reference"?[]:[component("u",u)],constant});
 const pair=(rule:RuleId,formula:string,u:Expr,v:Expr):Guide=>({rule,formula,parts:[component("u",u),component("v",v)]});
 if(isConstant(e))return ref("(k)' = 0");
 if(e.kind==="x")return ref("(x)' = 1");
 if(e.kind==="negative")return inner("coefficient","(ku)' = ku'",e.arg,"k = -1");
 if(e.kind==="call"){
  const u=e.arg;
  const formula=e.name==="sqrt"?"(sqrt(u))' = (u')/(2sqrt(u))":e.name==="ln"?"(ln(u))' = (u')/u":e.name==="exp"?"(e^u)' = u'*e^u":e.name==="sin"?"(sin(u))' = u'*cos(u)":"(cos(u))' = -u'*sin(u)";
  if(u.kind==="x"&&preferred!=="composition")return ref(formula.replace(/u'/g,"1").replace(/u/g,"x"));
  return inner("composition",formula,u);
 }
 if(e.kind==="binary"){
  const u=e.left,v=e.right;
  if(e.op==="+")return pair("sum","(u+v)' = u'+v'",u,v);
  if(e.op==="-")return pair("difference","(u-v)' = u'-v'",u,v);
  if(e.op==="*"){
   if(isConstant(u)&&preferred!=="product")return inner("coefficient","(ku)' = ku'",v,"k = "+labText(u));
   if(isConstant(v)&&preferred!=="product")return inner("coefficient","(ku)' = ku'",u,"k = "+labText(v));
   return pair("product","(uv)' = u'v+uv'",u,v);
  }
  if(e.op==="/")return pair("quotient","(u/v)' = (u'v-uv')/(v^2)",u,v);
  const n=exponentValue(v);
  if(n!==null){
   if(u.kind==="x"&&preferred!=="power")return ref("(x^n)' = n*x^(n-1)");
   return inner("power","(u^n)' = n*u'*u^(n-1)",u,"n = "+labText(v));
  }
  const base=labText(u),formula=u.kind==="constant"&&u.name==="e"?"(e^u)' = u'*e^u":"(a^u)' = u'*ln(a)*a^u";
  if(v.kind==="x"&&base==="e"&&preferred!=="composition")return ref("(e^x)' = e^x");
  return inner("composition",formula,v,base==="e"?undefined:"a = "+base);
 }
 return ref("");
}
export const LAB_SAMPLES=Array.from(new Set([
 ...Array.from({length:161},(_,i)=>(i-80)*.1273),-1000,-100,-50,-30,-20,-12.43,-.001,.001,12.43,20,30,50,100,1000,1e-5,-1e-5
]));
export type Verification="correct"|"incorrect"|"inconclusive"|"invalid";
export function verifyLab(source:Expr,expected:Expr,input:string):Verification {
 let candidate:Expr;
 try{candidate=parseLab(input);}catch{return "invalid";}
 let tested=0;
 for(const p of LAB_SAMPLES){
  const original=evaluateLab(source,p),target=evaluateLab(expected,p);
  if(!Number.isFinite(original)||!Number.isFinite(target))continue;
  const actual=evaluateLab(candidate,p);
  if(!Number.isFinite(actual)||Math.abs(actual-target)>1e-8*Math.max(1,Math.abs(actual),Math.abs(target)))return "incorrect";
  tested++;
 }
 return tested>=5?"correct":"inconclusive";
}
export function prepareLab(input:string) {
 const expression=parseLab(input),derivative=derivativeLab(expression);
 if(labText(derivative).length>3500)throw Error("Cette expression est trop complexe pour le Laboratoire.");
 const count=LAB_SAMPLES.filter(p=>Number.isFinite(evaluateLab(expression,p))&&Number.isFinite(evaluateLab(derivative,p))).length;
 if(count<5)throw Error("Le domaine de dérivabilité est trop restreint pour effectuer une vérification numérique fiable.");
 const reduced=simplifyLab(derivative);
 // A conservative fallback also catches formatting ambiguities and numerical
 // instability in unusually large expressions.
 const simplifiedDerivative=verifyLab(expression,derivative,labText(reduced))==="correct"?reduced:derivative;
 return {expression,derivative,simplifiedDerivative,guide:guideLab(expression)};
}
