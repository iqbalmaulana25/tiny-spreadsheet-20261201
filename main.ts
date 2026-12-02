import fs from'node:fs';
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
const TOK=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
const at=s=>{s=s.replaceAll('$','');return[s.charCodeAt(0)-64,+s.slice(1)]};
const V='#VALUE!',D='#DIV/0!',U='#NUM!',A='#N/A',R='#REF!';
const isE=v=>v&&typeof v==='object'&&v.e;
function parse(src){
 const ts=[];let m;TOK.lastIndex=0;
 while(m=TOK.exec(src))ts.push(m);
 let i=0;
 const op=v=>ts[i]?.[5]===v;
 const bin=(nx,ops)=>()=>{let a=nx();while(ts[i]?.[5]&&ops.includes(ts[i][5]))a=['b',ts[i++][5],a,nx()];return a};
 const prim=()=>{
  let s=1;while(op('-')||op('+'))s*=ts[i++][5]==='-'?-1:1;
  const t=ts[i++];let a;
  if(t[1])a=['l',+t[1]];
  else if(t[2])a=['l',t[2].slice(1,-1).replaceAll('""','"')];
  else if(t[3]){const x=t[3].split(':').map(at).flat();a=x.length<3?['r',x[0],x[1]]:['g',Math.min(x[0],x[2]),Math.min(x[1],x[3]),Math.max(x[0],x[2]),Math.max(x[1],x[3])]}
  else if(t[4]){const w=t[4].toUpperCase();if(op('(')){i++;const A=[];if(!op(')'))do{A.push(cmp())}while(op(',')&&i++);i++;a=['f',w,A]}else a=w==='TRUE'?['l',true]:w==='FALSE'?['l',false]:['m',w]}
  else{a=cmp();i++}
  while(op('%')){i++;a=['p',a]}
  return s<0?['n','-',a]:a;
 };
 let cmp=prim;for(const o of['^','*/','+-','&','=<><><=>=>'])cmp=bin(cmp,o);
 return cmp();
}
function workbook(text){
 const M=new Map(),L=[];
 for(const line of text.split('\n')){
  if(!line)continue;
  const p=line.split('\t'),a=at(p[0]),x={c:a[0],r:a[1],f:p[0]},s=p[1];
  if(s[0]==='='){x.ast=parse(s.slice(1));L.push(x)}
  else x.v=s[0]==="'"?s.slice(1):s==='TRUE'?true:s==='FALSE'?false:/^-?\d+(\.\d+)?$/.test(s)?+s:s;
  M.set(a[1]*32+a[0],x);
 }
 const F=[...M.values()].filter(x=>x.ast);
 const deps=new Map();
 const nm=n=>n[0]==='r'?[M.get(n[2]*32+n[1])].filter(g=>g&&g.ast):n[0]==='g'?F.filter(g=>g.c>=n[1]&&g.c<=n[3]&&g.r>=n[2]&&g.r<=n[4]):n[0]==='b'?nm(n[2]).concat(nm(n[3])):n[0]==='f'?n[2].flatMap(nm):n[0]==='n'?nm(n[2]):n[0]==='p'?nm(n[1]):[];
 for(const f of F)deps.set(f,nm(f.ast));
 const circ=new Set();
 const reach=(v,t,s)=>{for(const w of deps.get(v)){if(w===t)return 1;if(!s.has(w)){s.add(w);if(reach(w,t,s))return 1}}return 0};
 for(const f of F)if(reach(f,f,new Set([f])))circ.add(f);
 const get=(c,r)=>{const x=M.get(r*32+c);if(!x)return null;if(!x.ast)return x.v;if(circ.has(x))return {e:'#CIRC!'};if(x.v===undefined&&(x.v=ev(x.ast))===null)x.v=0;return x.v};
 const toN=v=>typeof v==='number'?v:v===null?0:isE(v)?v:typeof v==='boolean'?(v?1:0):(s=>/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?%?$/.test(s)?s.endsWith('%')?+s.slice(0,-1)/100:+s:{e:V})(v.trim());
 const toT=v=>typeof v==='string'?v:v===null?'':isE(v)?v:typeof v==='boolean'?(v?'TRUE':'FALSE'):String(Number(v.toPrecision(15)));
 const toB=v=>typeof v==='boolean'?v:isE(v)?v:v===null?false:typeof v==='number'?v!==0:({TRUE:true,FALSE:false})[v.toUpperCase()]??{e:V};
 const rk=v=>typeof v==='number'?0:typeof v==='string'?1:2;
 const z=t=>t==='number'?0:t==='string'?'':false;const ord=(a,b)=>{if(a===null)a=z(typeof b);if(b===null)b=z(typeof a);const ra=rk(a),rb=rk(b);if(ra!==rb)return ra<rb?-1:1;if(ra===1)return(a=a.toLowerCase())<(b=b.toLowerCase())?-1:a>b?1:0;return a<b?-1:a>b?1:0};
 const rect=n=>n[0]==='g'?n.slice(1):n[0]==='r'?[n[1],n[2],n[1],n[2]]:null;
 const cellsOf=q=>{const o=[];for(let r=q[1];r<=q[3];r++)for(let c=q[0];c<=q[2];c++)o.push(get(c,r));return o};
 const nums=a=>{const o=[];for(const x of a){const q=rect(x);for(const v of q?cellsOf(q):[toN(ev(x))]){if(isE(v))return v;if(typeof v==='number')o.push(v)}}return o};
 const look=(v,l,t)=>{let f=-1;for(let k=0;k<l.length;k++){const x=l[k];if(x===null||isE(x)||rk(x)!==rk(v))continue;const o=ord(x,v);if(!t){if(!o)return k}else if(t>0?o<=0:o>=0)f=k;else break}return f};
 const Z=n=>{const v=toN(ev(n));return isE(v)?v:Math.trunc(v)};
 const RQ=(a,i,n)=>{if(!cnt(a,n,n+1))return {e:V};const q=rect(a[i]);return q||{e:V}};
 const cnt=(a,l,h)=>a.length>=l&&a.length<=h;
 const fin=x=>Number.isFinite(x)?x:{e:U};
 const sm=x=>x.reduce((s,y)=>s+y,0);
 const side=(a,l)=>{if(!cnt(a,1,2))return {e:V};const t=toT(ev(a[0]));if(isE(t))return t;const n=a.length===2?Z(a[1]):1;if(isE(n))return n;if(n<0)return {e:V};return l?t.slice(0,n):n===0?'':t.slice(-n)};
 const part=(a,k)=>{if(!cnt(a,1,1))return {e:V};let n=toN(ev(a[0]));if(isE(n))return n;n=Math.floor(n);if(n<61||n>2958465)return {e:U};const d=new Date((n-25569)*864e5);return[d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()][k]};
 const N2=(a,f)=>{const x=nums(a);return isE(x)?x:f(x)};
 const FN={
  SUM:a=>N2(a,x=>fin(sm(x))),
  AVERAGE:a=>N2(a,x=>x.length?fin(sm(x)/x.length):{e:D}),
  MIN:a=>N2(a,x=>x.length?Math.min(...x):0),
  MAX:a=>N2(a,x=>x.length?Math.max(...x):0),
  COUNT:a=>{let n=0;for(const x of a){const q=rect(x);for(const v of q?cellsOf(q):[ev(x)]){if(typeof v==='number')n++;else if(!q&&(typeof v==='boolean'||typeof v==='string'&&!isE(toN(v))))n++}}return n},
  IF:a=>{if(!cnt(a,2,3))return {e:V};const c=toB(ev(a[0]));if(isE(c))return c;return c?ev(a[1]):a.length===3?ev(a[2]):false},
  VLOOKUP:a=>{const v=ev(a[0]);if(isE(v))return v;if(v===null)return {e:A};const q=RQ(a,1,3);if(isE(q))return q;const col=Z(a[2]);if(isE(col))return col;const ap=a.length===4?toB(ev(a[3])):true;if(isE(ap))return ap;if(col<1)return {e:V};if(col>q[2]-q[0]+1)return {e:R};const k=look(v,cellsOf([q[0],q[1],q[0],q[3]]),ap?1:0);return k<0?{e:A}:get(q[0]+col-1,q[1]+k)},
  INDEX:a=>{const q=RQ(a,0,2);if(isE(q))return q;let row=Z(a[1]);if(isE(row))return row;let col=1;if(a.length===3){col=Z(a[2]);if(isE(col))return col}else if(q[1]===q[3]&&q[2]>q[0]){col=row;row=1}if(row<1||col<1)return {e:V};if(row>q[3]-q[1]+1||col>q[2]-q[0]+1)return {e:R};return get(q[0]+col-1,q[1]+row-1)},
  MATCH:a=>{const v=ev(a[0]);if(isE(v))return v;if(v===null)return {e:A};const q=RQ(a,1,2);if(isE(q))return q;let t=1;if(a.length===3){t=Z(a[2]);if(isE(t))return t;t=Math.sign(t)}if(q[1]!==q[3]&&q[0]!==q[2])return {e:A};const k=look(v,cellsOf(q),t);return k<0?{e:A}:k+1},
  CONCAT:a=>{let s='';for(const x of a){const q=rect(x);for(const v of q?cellsOf(q):[ev(x)]){const t=toT(v);if(isE(t))return t;s+=t}}return s},
  LEFT:a=>side(a,1),RIGHT:a=>side(a,0),LEN:a=>{if(!cnt(a,1,1))return {e:V};const t=toT(ev(a[0]));return isE(t)?t:t.length},
  DATE:a=>{if(!cnt(a,3,3))return {e:V};const p=a.map(Z);for(const v of p)if(isE(v))return v;const[y,m,d]=p;if(y<1900||y>9999)return {e:U};const s=Math.round(Date.UTC(y,m-1,d)/864e5)+25569;return s>=61&&s<=2958465?s:{e:U}},
  YEAR:a=>part(a,0),MONTH:a=>part(a,1),DAY:a=>part(a,2),
 };
 function ev(n){
  const k=n[0];
  if(k==='l')return n[1];
  if(k==='r')return get(n[1],n[2]);
  if(k==='g'||k==='m')return {e:k==='g'?V:'#NAME?'};
  if(k==='n'){const x=toN(ev(n[2]));return isE(x)?x:x===0?0:-x}
  if(k==='p'){const x=toN(ev(n[1]));return isE(x)?x:x/100}
  if(k==='f'){const f=FN[n[1]];return f===undefined?{e:'#NAME?'}:f(n[2])}
  const op=n[1],a=ev(n[2]),b=ev(n[3]);
  if(op==='&'){const s=toT(a);if(isE(s))return s;const t=toT(b);return isE(t)?t:s+t}
  if(op[0]==='='||op[0]==='<'||op[0]==='>'){if(isE(a))return a;if(isE(b))return b;const o=ord(a,b);return op==='='?o===0:op==='<>'?o!==0:op==='<'?o<0:op==='>'?o>0:op==='<='?o<=0:o>=0}
  const x=toN(a);if(isE(x))return x;const y=toN(b);if(isE(y))return y;
  if(op==='/')return y?fin(x/y):{e:D};
  if(op==='^'){if(!x&&!y)return {e:U};if(!x&&y<0)return {e:D};const p=Math.pow(x,y);return Number.isNaN(p)?{e:U}:fin(p)}
  return fin(op==='+'?x+y:op==='-'?x-y:x*y);
 }
 const fmt=v=>isE(v)?v.e:typeof v==='boolean'?(v?'TRUE':'FALSE'):typeof v==='string'?JSON.stringify(v):String(v===0?0:v);
 return L.map(x=>`${x.f}\t${fmt(get(x.c,x.r))}\n`).join('');
}
for(const d of fs.readdirSync(I).sort()){fs.mkdirSync(O+'/'+d,{recursive:true});fs.writeFileSync(O+'/'+d+'/values.txt',workbook(fs.readFileSync(I+'/'+d+'/workbook.txt','utf8')))}
