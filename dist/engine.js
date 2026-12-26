/* AquaMOTU | Small single-window marine fish COI surveys. No network requests. */
(function (g) {
'use strict';
const {main,extra}=g.MarinePanel, model=g.MarineModel;
const letters='ACGT';
if(model.names.join()!==main.map(r=>r.id).join()) throw Error('Model and fish panel do not match.');
const reverse=s=>Array.from(s,ch=>'TGCA'[letters.indexOf(ch)]).reverse().join('');
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const keys=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const pad=n=>String(n).padStart(2,'0');
function parse(text) {
  const lines=text.replace(/^\uFEFF/,'').split(/\r\n?|\n/);
  let j=0, rows=[];
  function skip(){while(j<lines.length&&!lines[j].trim())j++}
  skip();
  const type=lines[j]?.[0];
  if(!['>','@'].includes(type))throw Error('Expected a FASTA (>) or FASTQ (@) header. Check the first line.');
  while(j<lines.length){
    const line=j+1, header=lines[j++];
    if(header[0]!==type)throw Error('Unexpected header on line '+line+'. Use one format per file.');
    const id=header.slice(1).trim().split(/\s+/)[0];
    if(!id||id.length>200)throw Error('Enter a read ID of 1–200 characters on line '+line+'.');
    let seq='',q=null;
    if(type==='>'){
      while(j<lines.length && !lines[j].startsWith('>')){
        if(lines[j].startsWith('@'))throw Error('Mixed file formats on line '+(j+1)+'.');
        seq+=lines[j++].trim();
      }
    }else{
      while(j<lines.length && !lines[j].startsWith('+')){
        if(lines[j].startsWith('@'))throw Error('Missing + separator after '+id+'.');
        seq+=lines[j++].trim();
      }
      if(j>=lines.length) throw Error('Missing + separator after '+id+'.');
      j++;
      let score='';
      while(j<lines.length&&score.length<seq.length)score+=lines[j++];
      if(score.length!==seq.length||/[^!-~]/.test(score)) throw Error('Invalid quality length or character for '+id+'.');
      q=0;
      for(let c=0;c<score.length;c++)q+=score.charCodeAt(c)-33;
      q/=seq.length;
    }
    if(!seq)throw Error('Empty sequence for '+id+'.');
    rows.push({id,seq:seq.toUpperCase(),q});
    if(rows.length>25000)throw Error('The browser demo accepts 25,000 reads per survey.');
    skip();
  }
  return rows;
}
function profile(s) {
  const v=new Float64Array(1024);
  let x=0,y=0;
  for(let j=0;j<s.length;j++){
    const b=letters.indexOf(s[j]);
    x=((x<<2)&1023)+b;
    y=(y>>2)+((3-b)<<8);
    if(j>=4)v[Math.min(x,y)]++;
  }
  const len=Math.sqrt(v.reduce((a,b)=>a+b*b,0));
  for(let j=0;j<v.length;j++)v[j]/=len;
  return v;
}
function predict(v) {
  for (let l=0;l<model.layers.length;l++){
    const {w,b}=model.layers[l], z=b.slice();
    for(let j=0;j<v.length;j++) if(v[j]) {
      const row=w[j];
      for(let i=0;i<z.length;i++)z[i]+=v[j]*row[i];
    }
    if(l<model.layers.length-1)for(let i=0;i<z.length;i++)z[i]=Math.max(z[i],0);
    v=z;
  }
  return v.indexOf(Math.max(...v));
}
// An ungapped match with <=e substitutions must share at least n-6-7e
// exact 7-mers at one offset. Check every offset that meets that bound.
const index=new Map();
for (let k=0;k<main.length;k++){
  const seq=main[k].seq;
  for(let p=0;p<=seq.length-7;p++){
    const word=seq.slice(p,p+7);
    if(!index.has(word))index.set(word,[]);
    index.get(word).push([k,p]);
  }
}
function evidence(s,rc,neural) {
  const n=s.length, floor=n-6-7*Math.floor(n*0.05);
  const hits=main.map(()=>({score:-1}));
  for(const strand of [s,rc]){
    const tally=new Map();
    for(let p=0;p<=n-7;p++){
      const positions=index.get(strand.slice(p,p+7));
      if(!positions)continue;
      for(const [r,offset] of positions){
        const start=offset-p;
        if(start<0||start+n>655)continue;
        const key=1024*r+start;
        tally.set(key,(tally.get(key)||0)+1);
      }
    }
    for(const [key,count] of tally)if(count>=floor){
      const r=key>>10, start=key&1023;
      let agree=0;
      for(let p=0;p<n;p++)if(strand[p]===main[r].seq[start+p])agree++;
      if(agree*100>=95*n&&agree/n>hits[r].score)hits[r]={score:agree/n,start};
    }
  }
  const ranked=hits.map((h,k)=>({...h,k})).sort((a,b)=>b.score-a.score);
  const best=ranked[0], runner=ranked[1];
  const reason=best.score<0?'No close match':best.score<.98?'Below 98% identity':
    best.score-runner.score<.01-1e-10?'Ambiguous match':
    best.score<1&&best.k!==neural?'Model disagreement':'Matched';
  return {ref:reason==='Matched'?best.k:-1,reason,identity:best.score,near:best.score<0?-1:best.k,neural};
}
function similar(a,b) {
  if(a.length!==b.length)return false;
  const max=Math.floor(a.length*.03);
  for(let i=0,d=0;i<a.length;i++)if(a[i]!==b[i]&&++d>max)return false;
  return true;
}
// Power iteration on centered 5-mer vectors. Work with unique variants.
function project(variants){
  const n=variants.length;
  const mean=new Float64Array(1024);
  for(const v of variants)for(let i=0;i<1024;i++)mean[i]+=v.vec[i]/n;
  const cols=variants.map(v=>v.vec.map((x,i)=>x-mean[i]));
  const dot=(x,y)=>{let t=0;for(let i=0;i<x.length;i++)t+=x[i]*y[i];return t};
  const axes=[];
  for(let a=0;a<2;a++){
    let d=Float64Array.from(keys(1024,i=>Math.cos((i+5)*(a+1))));
    for(let t=0;t<32;t++){
      const z=new Float64Array(1024);
      for(const v of cols) {
        const w=dot(v,d);
        for(let i=0;i<1024;i++)z[i]+=v[i]*w;
      }
      for(const prev of axes){
        const w=dot(z,prev);
        for(let i=0;i<1024;i++)z[i]-=w*prev[i];
      }
      const mag=Math.sqrt(dot(z,z));
      if(mag<1e-10){d=z.fill(0);break;}
      d=z.map(x=>x/mag);
    }
    axes.push(d);
    variants.forEach((v,i)=>v[a?'y':'x']=dot(cols[i],d));
  }
}
function analyse(files) {
  if(!files.length||files.length>8)throw Error('Choose one to eight sample files.');
  const raw=[], variants=new Map(), sites=[];
  for(const [site,f] of files.entries()){
    let input;
    try{input=parse(f.text)}catch(e){throw Error(f.name+' · '+e.message)}
    if(raw.length+input.length>25000)throw Error('The browser demo accepts 25,000 reads per survey.');
    sites.push({name:f.name,depth:f.depth??null,id:'S'+pad(site+1),n:input.length});
    let kept=0;
    for(const {id,seq,q} of input){
      const len=seq.length, issue=/[^ACGT]/.test(seq)?'Ambiguous or invalid':len<80||len>655?'Outside length range':q!==null&&q<20?'Low quality':'';
      const rec={id,len,q,site,issue};
      raw.push(rec);
      if(issue)continue;
      kept++;
      const rc=reverse(seq), key=rc<seq?rc:seq;
      if(!variants.has(key))variants.set(key,{s:key,rc:rc<seq?seq:rc,n:0,sites:sitesFor(files)});
      if(variants.size>1200)throw Error('More than 1,200 unique sequences. Use a smaller survey for the browser demo.');
      rec.v=variants.get(key);
      rec.v.n++;rec.v.sites[site]++;
    }
    if(!kept)throw Error(f.name+' · No reads passed. Use 80–655 bp A/C/G/T sequences and mean Phred ≥20 for FASTQ.');
  }
  const vs=[...variants.values()].sort((a,b)=>b.n-a.n||(a.s<b.s?-1:1)),centers=[];
  for(const v of vs){
    v.vec=profile(v.s);
    Object.assign(v,evidence(v.s,v.rc,predict(v.vec)));
    let group=centers.find(c=>similar(c.s,v.s)||similar(c.s,v.rc));
    if(!group){group={s:v.s,id:'M'+String(centers.length+1).padStart(3,'0')};centers.push(group)}
    v.group=group.id;
  }
  project(vs);
  for(const v of vs)delete v.vec;
  return {raw,vs,sites};
}
function sitesFor(files){return files.map(()=>0)}
function diversity(counts) {
  const N=sum(counts), p=counts.filter(c=>c>0).map(c=>c/N);
  return {richness:p.length,H:-sum(p.map(x=>x*Math.log(x)))||0,D:N?1-sum(p.map(x=>x*x)):0};
}
function summary(data,site=-1){
  const raw=data.raw.filter(r=>site<0||r.site===site);
  const vs=data.vs.filter(v=>site<0||v.sites[site]).map(v=>({...v,count:site<0?v.n:v.sites[site]}));
  const groups=new Map(),taxa=new Map(),qc={};
  for(const r of raw)if(r.issue)qc[r.issue]=(qc[r.issue]||0)+1;
  let total=0,assigned=0;
  for(const v of vs){
    const {ref,count,group}=v;
    if(!groups.has(group))groups.set(group,{id:group,count:0,unresolved:0,labels:new Set(),vs:[],sites:sitesFor(data.sites)});
    const c=groups.get(group);
    c.count+=count;c.vs.push(v);
    v.sites.forEach((x,i)=>{if(site<0||site===i)c.sites[i]+=x});
    if(ref>=0){assigned+=count;c.labels.add(ref)}else c.unresolved+=count;
    total+=count;
    taxa.set(ref,(taxa.get(ref)||0)+count);
  }
  const clusters=[...groups.values()].sort((a,b)=>b.count-a.count);
  const items=[...taxa].map(([ref,count])=>({ref,count})).sort((a,b)=>b.count-a.count);
  return {site,raw,vs,clusters,items,total,assigned,qc,...diversity(clusters.map(c=>c.count))};
}
function bray(s,t) {
  const a=new Map(s.clusters.map(c=>[c.id,c.count/s.total]));
  for(const c of t.clusters)a.set(c.id,(a.get(c.id)||0)-c.count/t.total);
  return sum([...a.values()].map(Math.abs))/2;
}
function demo(){
  let seed=25042;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const species=[main[7],main[5],main[6],main[4],main[2],extra[0],extra[1]];
  const matrix=[[168,342,40,207,137,60,6],[392,215,178,136,79,104,0],[510,13,335,0,0,112,38]];
  return matrix.map((counts,site)=>{
    const fq=site===1, reads=[];
    function add(s,q='I'){
      const id='R'+pad(site+1)+'_'+String(reads.length+1).padStart(5,'0');
      reads.push(fq?'@'+id+'\n'+s+'\n+\n'+q.repeat(s.length):'>'+id+'\n'+s);
    }
    counts.forEach((count,j)=>{
      const base=species[j].seq.slice(85,265);
      const pool=[base];
      for(let k=1;k<19;k++){
        const a=base.split('');
        for(let e=0;e<1+k%3;e++){
          const pos=Math.floor(rand()*a.length);
          a[pos]=letters[(letters.indexOf(a[pos])+1+Math.floor(rand()*3))%4];
        }
        pool.push(a.join(''));
      }
      for(let i=0;i<count;i++){
        const s=rand()<.23?base:pool[Math.floor(rand()*pool.length)];
        add(rand()<.15?reverse(s):s);
      }
    });
    for(let i=0;i<6;i++)add('N'+species[0].seq.slice(0,179));
    for(let i=0;i<4;i++)add(species[0].seq.slice(0,42));
    if(fq)for(let i=0;i<10;i++)add(species[0].seq.slice(85,265),'!');
    return {name:['Shelf','Shelf break','Upper slope'][site],depth:[55,180,620][site],text:reads.join('\n')+'\n',ext:fq?'fastq':'fasta'};
  });
}
g.Aqua={parse,reverse,analyse,diversity,summary,bray,demo,main,extra};
})(globalThis);
