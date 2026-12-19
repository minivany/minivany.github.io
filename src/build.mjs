// Buduje assets/data.js, index.html i en/index.html z plików src/:  node src/build.mjs
import {ui} from './ui.mjs';
import {readFileSync as r,writeFileSync as w} from 'node:fs';
const D=new URL('.',import.meta.url);
const lines=f=>r(new URL(f,D),'utf8').split(/\r?\n/).filter(l=>l.trim()&&!/^# /.test(l));
const cats=[],feats={},items={},pkgs={},cars={},err=[],warn=[];
for(const l of lines('features.txt')){const[id,en,pl]=l.split('|');
  if(id[0]=='#')cats.push({id:id.slice(1),en,pl,f:[]});else{if(feats[id])err.push('dup '+id);feats[id]={en,pl};cats.at(-1).f.push(id)}}
for(const l of lines('items.txt')){const[id,en,pl]=l.split('|');items[id]={en,pl}}
for(const l of lines('packages.txt')){const[n,pl]=l.split('|');pkgs[n]=pl}
let c;
for(const l of lines('data.txt')){
  if(l[0]=='@'){const[k,t]=l.slice(1).split('|');c=cars[k]={trims:t.split(','),f:{},p:[]};continue}
  if(l[0]=='$'||l[0]=='%'){const[en,pl,v]=l.slice(1).split('|'),a=v.split(',');if(a.length!=c.trims.length)err.push('ceny '+l);(c[l[0]=='$'?'price':'opts']??=[]).push({en,pl,v:a.map(x=>/^\d+$/.test(x)?+x:x)});continue}
  const n=c.trims.length,K=Object.keys(cars).at(-1);
  const set=(id,code)=>{if(!feats[id])err.push(`${K} nieznane ${id}`);if(c.f[id])err.push(`${K} powtórzone ${id}`);
    if(code.length!=n||/[^SOPX.\-]/.test(code))err.push(`${K} ${id} zły kod ${code}`);c.f[id]=code};
  if(l[0]=='*')l.slice(1).trim().split(/\s+/).forEach(i=>set(i,'S'.repeat(n)));
  else if(l[0]=='!'){const[en,pl]=l.slice(1).split('|').map(s=>s.trim());c.note={en,pl}}
  else if(l[0]=='+'){const[name,code,it,zl]=l.slice(1).split('|');if(!(name in pkgs))err.push(K+' pakiet? '+name);if(code.length!=n)err.push(K+name+code);
    c.p.push({n:name,c:code,i:it.trim()?it.trim().split(/\s+/).map(x=>{const[id,o]=x.split(':');if(!feats[id]&&!items[id])err.push(K+' element? '+id);return o?[id,o.split(',').map(Number)]:[id]}):[],...(zl&&{zl:+zl})})}
  else{const[id,code]=l.split(/\s+/);set(id,code)}
}
for(const[k,c]of Object.entries(cars)){
  const has=(p,id,t)=>p.c[t]!='-'&&p.i.some(([x,o])=>x==id&&(!o||o.includes(t)));
  // cechy znane tylko z opisu pakietu
  const ids=new Set(c.p.flatMap(p=>p.i.map(i=>i[0])).filter(i=>feats[i]));
  for(const id of ids)if(!c.f[id])c.f[id]=c.trims.map((_,t)=>c.p.some(p=>p.c[t]=='S'&&has(p,id,t))?'S':c.p.some(p=>has(p,id,t))?'P':'-').join('');
  for(const[id,code]of Object.entries(c.f))[...code].forEach((x,t)=>{
    const p=c.p.filter(p=>has(p,id,t));
    if(/[PX]/.test(x)&&!p.length)warn.push(`${k} ${c.trims[t]}: ${id}=${x} bez pakietu`);
    if(x=='-'&&p.length)warn.push(`${k} ${c.trims[t]}: ${id}=- a jest w ${p[0].n}`);
    if(/[PO]/.test(x)&&p.some(q=>q.c[t]=='S'))warn.push(`${k} ${c.trims[t]}: ${id}=${x} a pakiet seryjny`)});
}
if(err.length){console.error(err.join('\n'));process.exit(1)}
for(const c of cats)for(const id of c.f)if(!Object.values(cars).some(x=>x.f[id]))console.log('nieużywane',id);
console.log(warn.join('\n'));
const texts={},tpl=r(new URL('page.html',D),'utf8');
const e=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
for(const l of ['pl','en']){
  const miss=Object.keys(ui.pl).filter(k=>!(k in ui[l]));if(miss.length)throw 'brak tłumaczenia '+miss;
  texts[l]=Object.fromEntries(Object.entries(ui[l]).filter(([k])=>!k.startsWith('h_')));
  const cur=' aria-current="page"',v={lang:l,root:l=='pl'?'':'../',plhref:l=='pl'?'./':'../',enhref:l=='pl'?'en/':'./',plcur:l=='pl'?cur:'',encur:l=='en'?cur:''};
  w(new URL(l=='pl'?'../index.html':'../en/index.html',D),tpl.replace(/{{(\w+)}}/g,(_,k)=>{const x=k in v?v[k]:ui[l]['h_'+k]!=null?e(ui[l]['h_'+k]):null;if(x==null)throw 'brak '+k;return x}));
}
w(new URL('../assets/data.js',D),'window.DATA='+JSON.stringify({cats,feats,items,pkgs,cars,ui:texts})+';\n');
console.log(Object.keys(cars).length,'roczników/modeli,',Object.keys(feats).length,'cech,',Object.values(cars).reduce((a,c)=>a+Object.values(c.f).join('').length,0),'komórek');
