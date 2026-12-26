'use strict';
const {analyse,summary,main,extra,demo,bray}=Aqua;
const $=sel=>document.querySelector(sel), app=$('#app'), modal=$('#modal');
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>n.toLocaleString('en-US'), pct=(x,n)=>((100*x/n).toFixed(1)+'%');
const icons={
 down:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',plus:'M5 12h14M12 5v14',chev:'m6 9 6 6 6-6',
 up:'M12 16V3M6 9l6-6 6 6M4 15v5h16v-5',close:'M5 5l14 14M19 5 5 19',
 dna:'M4 2c0 12 16 8 16 20M20 2C20 14 4 10 4 22M5 5h14M5 19h14M7.5 8h9M7.5 16h9',
 cluster:'M8 5a3 3 0 1 0-6 0 3 3 0 0 0 6 0ZM22 7a3 3 0 1 0-6 0 3 3 0 0 0 6 0ZM15 19a3 3 0 1 0-6 0 3 3 0 0 0 6 0ZM8 5.5l8 1M6.4 8l4.2 8m6.9-6.4-4.1 6.8',
 match:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6',
 div:'M12 2a10 10 0 1 0 10 10H12ZM16 2.6a9 9 0 0 1 5.4 5.5H16Z',
 pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 csv:'M3 4h18v16H3ZM3 10h18M3 15h18M10 10v10',file:'M6 2h8l5 5v15H6ZM14 2v6h5M9 12h7M9 16h6',
 wave:'M2 8q2-3 5 0t5 0 5 0 5 0M2 14q2-3 5 0t5 0 5 0 5 0M2 20q2-3 5 0t5 0 5 0 5 0'
};
const icon=k=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
const colors=['#167bcb','#73882c','#48a9d1','#41b997','#d0618e','#00a394','#8461d8','#196ae3','#57a73b','#a158af','#365e9c','#c2614e'];
const color=k=>k<0?'#f2a234':colors[k];
const name=k=>k<0?'Unassigned':main[k].common;
const tax=k=>k<0?'Unassigned':main[k].name;
const sw=k=>`<span class="sw" style="--c:${color(k)}"></span>`;
const tag=(t,c='')=>`<span class="tag ${c}">${esc(t)}</span>`;
const bt=(a,t,x='',cls='link')=>`<button class="${cls}" data-act="${a}" data-val="${esc(x)}">${t}</button>`;
const el=(k,t)=>`<div class="line"><span>${k}</span><b>${t}</b></div>`;
const select=(id,l,opts,x)=>`<div class="select"><select id="${id}" aria-label="${esc(l)}">${opts.map(([k,v])=>`<option value="${esc(k)}" ${String(x)===String(k)?'selected':''}>${esc(v)}</option>`).join('')}</select>${icon('chev')}</div>`;
const table=(headers,rows)=>rows.length?`<div class="tableWrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(t=>`<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<div class="empty">No matching records in this selection.</div>';
const files=demo(),views={overview:'Biodiversity overview',taxonomy:'Taxonomic assignments',compare:'Compare sites',methods:'Analysis methods'};
let data,view='overview',site=-1,isDemo=true,mode='taxa',filter='all',search='',page=0,chart='fraction',grouping='taxa',cached;
const current=()=>summary(data,site);
const scope=i=>i<0?'All sites':data.sites[i].id+' · '+data.sites[i].name;
const idText=v=>v.identity<0?'—':(v.identity*100).toFixed(2)+'%';
const groupName=c=>c.labels.size===1?name([...c.labels][0]):c.labels.size?'Mixed assignments':'Unassigned';
const review=c=>c.labels.size>1?'Mixed labels':c.unresolved?(c.labels.size?'Partial match':c.count===1?'Singleton':'Review'):'Matched';
function reset(){site=-1;mode='taxa';filter='all';search='';page=0}
function go(key){if(location.hash==='#'+key){render();scrollTo(0,0)}else location.hash=key}
function hero(){
 const choose=view==='overview'||view==='taxonomy';
 return `<section class="hero"><canvas id="ocean" aria-hidden="true"></canvas>
 <div class="eyebrow">Marine eDNA <span class="badge">${isDemo?'Simulated survey':'Uploaded survey'}</span></div>
 <h1>${views[view]}</h1><div class="meta">
 ${choose?select('scope','Filter by site',[[-1,'All sites'],...data.sites.map((s,i)=>[i,scope(i)])],site):''}
 <span>${icon('pin')}${!choose||site<0?data.sites.length+(data.sites.length===1?' site':' sites'):data.sites[site].id+(data.sites[site].depth?' · '+data.sites[site].depth+' m':'')}</span>
 <span>${icon('dna')}Fish COI</span>
 <span>${icon('wave')}${isDemo?'Shelf to slope':'Local files'}</span></div></section>`
}
// Perspective bathymetric wireframe, decorative only.
function ocean(){
 const c=$('#ocean');if(!c)return;
 const w=c.clientWidth,h=c.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
 c.width=w*dpr;c.height=h*dpr;
 const b=c.getContext('2d');b.scale(w*dpr/1240,h*dpr/200);
 const grad=b.createRadialGradient(920,100,0,920,100,460);
 grad.addColorStop(0,'#0b749b65');grad.addColorStop(1,'#083e6800');
 b.fillStyle=grad;b.fillRect(0,0,1240,200);
 const lines=[];
 for(let j=0;j<68;j++){
   const t=j/67,pts=[];
   for(let i=0;i<218;i++){
    const x=220+i*5.5+90*t, u=x/115;
    const y=78+t*154-42*Math.sin(u*1.22-1.7*t+0.7)-22*Math.sin(u*2.24+t*4)-59*Math.exp(-(((x-905+280*t)/113)**2))-53*Math.exp(-(((x-1115-60*t)/157)**2))+6*Math.sin(6*u-4*t);
    pts.push([x,y])
   }
   lines.push(pts);
   b.beginPath();b.moveTo(...pts[0]);for(const p of pts)b.lineTo(...p);
   b.lineTo(1500,320);b.lineTo(0,320);b.fillStyle='#03214525';b.fill();
   b.strokeStyle=`rgba(${t<.48?'79,225,240':'48,177,245'},${.72-t*.36})`;b.lineWidth=.82;b.stroke();
   if(j%2===0){b.fillStyle='#8cf2ff99';for(let i=0;i<pts.length;i+=2){const [x,y]=pts[i];b.fillRect(x,y,1.3,1.3)}}
 }
 b.strokeStyle='#63cfff33';b.lineWidth=.5;
 for(let i=0;i<218;i+=2){b.beginPath();for(let j=0;j<68;j++)b.lineTo(...lines[j][i]);b.stroke()}
 b.globalCompositeOperation='destination-in';
 const fade=b.createLinearGradient(w<650?530:210,0,890,0);fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');b.fillStyle=fade;b.fillRect(0,0,1240,200);
}
function metrics(s){
 const items=[
 ['Reads analysed',num(s.total),num(s.raw.length)+' input reads','dna','#136ce0','#e9f3ff'],
 ['Assigned reads',pct(s.assigned,s.total),num(s.assigned)+' panel matches','match','#008b82','#def8f3'],
 ['MOTU richness',s.richness,num(s.vs.length)+' unique sequences','cluster','#7555d7','#f1edff'],
 ['Shannon index',s.H.toFixed(3),'Simpson diversity '+s.D.toFixed(3),'div','#b66a05','#fff2dd']];
 return `<section class="metrics">${items.map(([title,v,helper,ic,fg,bg])=>`<article class="card metric">
 <span class="symbol" style="--fg:${fg};--bg:${bg}">${icon(ic)}</span><div class="label">${title}</div><strong>${v}</strong><div class="sub">${helper}</div></article>`).join('')}</section>`;
}
function composition(s){
 let acc=0;
 const by=[...s.items].sort((a,b)=>(a.ref<0)-(b.ref<0));
 const ring=by.map(({ref,count})=>{
   const arc=100*count/s.total,gap=by.length===1?0:Math.min(.44,arc*.05);
   const item=`<circle cx="100" cy="100" r="84" fill="none" stroke-width="27" stroke="${color(ref)}" pathLength="100" stroke-dasharray="${arc-gap} ${100-arc+gap}" stroke-dashoffset="${-acc}" data-act="tax" data-val="${ref}" data-tip="${esc(name(ref))} · ${num(count)} reads"></circle>`;acc+=arc;return item;
 }).join('');
 return `<section class="card chart"><div class="row"><h2>Read composition</h2>${select('chart','Show abundance as',[['fraction','Relative %'],['count','Read count']],chart)}</div>
 <div class="donutbox"><div class="donut"><svg viewBox="0 0 200 200" aria-label="Read composition, detailed in the adjacent list">${ring}</svg><div class="center"><strong>${num(s.total)}</strong><small>reads</small></div></div>
 <div class="legend">${by.map(({ref,count})=>bt('tax',sw(ref)+esc(name(ref))+'<b>'+(chart==='count'?num(count):pct(count,s.total))+'</b>',ref,'')).join('')}</div></div>
 <div class="chartFoot fine">Read shares can differ from fish population proportions.</div></section>`
}
function plot(s){
 const xs=s.vs.map(v=>v.x),ys=s.vs.map(v=>v.y);
 const bounds=vals=>{let a=Math.min(...vals),b=Math.max(...vals),mid=(a+b)/2,r=Math.max(.06,(b-a)*.60);return [mid-r,mid+r]};
 const [x0,x1]=bounds(xs),[y0,y1]=bounds(ys);
 let svg='';
 for(let i=0;i<=4;i++){
  let x=64+i*120,y=12+i*49;
  svg+=`<path d="M${x} 12V208M64 ${y}H544" fill="none" stroke="#dbe4ed" stroke-dasharray="3 4"/>
  <text x="${x}" y="228" text-anchor="middle">${(x0+(x1-x0)*i/4).toFixed(2)}</text>
  <text x="55" y="${y+4}" text-anchor="end">${(y1-(y1-y0)*i/4).toFixed(2)}</text>`;
 }
 for(const v of s.vs){
   const x=64+480*(v.x-x0)/(x1-x0),y=12+196*(y1-v.y)/(y1-y0);
   let fill=grouping==='taxa'?color(v.ref):v.ref<0?color(-1):'#117fba';
   if(grouping==='site')fill=site<0?['#146bdf','#0a9e8f','#8e68e5','#cf725b','#cf70ac','#a44','#7a9a13','#575769'][v.sites.indexOf(Math.max(...v.sites))]:'#146bdf';
   svg+=`<circle class="dot" cx="${x}" cy="${y}" r="${Math.min(8,2.8+Math.log2(v.count)*.63)}" fill="${fill}" data-act="group" data-val="${v.group}" data-tip="${v.group} · ${esc(name(v.ref))}&#10;${num(v.count)} reads · ${v.s.length} bp"></circle>`;
 }
 return `<section class="card chart"><div class="row"><h2>Sequence clusters</h2>
 ${select('grouping','Colour points by',[['taxa','Taxon'],['status','Match status'],...(site<0&&data.sites.length>1?[['site','Top site']]:[])],grouping)}</div>
 <svg class="plot" viewBox="0 0 565 255" role="img" aria-label="Principal components of unique reads. Select a point for group evidence.">${svg}<text x="304" y="250" text-anchor="middle">PC1</text><text text-anchor="middle" transform="translate(13 110) rotate(-90)">PC2</text></svg>
 <div class="chartFoot fine">${grouping==='taxa'?'Each dot is a unique sequence. Larger dots have more reads.':grouping==='status'?'<span><i class="sw" style="--c:#117fba"></i>Matched</span><span>'+sw(-1)+'Unassigned</span>':data.sites.map((x,i)=>'<span><i class="sw" style="--c:'+['#146bdf','#0a9e8f','#8e68e5','#cf725b','#cf70ac','#a44','#7a9a13','#575769'][i]+'"></i>'+x.id+'</span>').join('')}</div></section>`;
}
function qc(s){
 return `<article class="card"><h2>Read quality</h2>${el('Input reads',num(s.raw.length))}${el('Passed',num(s.total)+' · '+pct(s.total,s.raw.length))}${el('Excluded',num(s.raw.length-s.total))}${Object.entries(s.qc).map(([n,x])=>el(n,num(x))).join('')}
 <p class="fine divider">${s.raw.some(r=>r.q===null)?'FASTA records have no base-quality scores. ':''}${new Set(s.vs.map(v=>v.s.length)).size===1?'All retained reads are '+s.vs[0].s.length+' bp long.':'Retained lengths range from '+Math.min(...s.vs.map(v=>v.s.length))+' to '+Math.max(...s.vs.map(v=>v.s.length))+' bp.'}</p></article>`;
}
function groupTable(clusters){
 return table(['MOTU','Panel label','Reads','Sites','Status'],clusters.map(c=>[bt('group',c.id,c.id),esc(groupName(c)),num(c.count),c.sites.filter(Boolean).length,tag(review(c),review(c)==='Matched'?'':'amber')]));
}
function overview(s){
 const queue=s.clusters.filter(c=>c.unresolved||c.labels.size>1);
 return metrics(s)+`<div class="twin">${composition(s)}${plot(s)}</div>
 <div class="two"><section class="card"><div class="row"><h2>Groups for review</h2>${bt('review','View groups')}</div>
 ${queue.length?groupTable(queue.slice(0,5)):'<p class="sub">All groups have a single consistent panel label.</p>'}
 <p class="sub divider">${queue.length?'These groups contain unresolved reads or conflicting labels. A missing reference can explain an unmatched group.':'Panel matches are provisional.'}</p></section>${qc(s)}</div>`;
}
function taxonomy(s){
 const tabs=[['taxa','Taxa'],['groups','MOTUs'],['reads','Reads']];
 const options=mode==='groups'?[['all','All groups'],['review','For review']]:[['all','All labels'],...s.items.map(a=>[a.ref,name(a.ref)]),...(mode==='reads'?[['excluded','Excluded by QC']]:[])];
 return `<section class="card"><div class="row"><div class="tabs">${tabs.map(([k,t])=>`<button data-act="mode" data-val="${k}" aria-pressed="${k===mode}">${t}</button>`).join('')}</div>${bt('csv',icon('down')+' Survey CSV','summary','')}</div>
 <div class="filters">${select('filter','Filter table',options,filter)}<input id="query" type="search" value="${esc(search)}" placeholder="${mode==='reads'?'Find a read or MOTU':'Search by name or ID'}" aria-label="Search table"></div><div id="results">${results(s)}</div></section>`;
}
function results(s){
 const contains=x=>x.toLowerCase().includes(search.toLowerCase());
 const matches=ref=>filter==='all'||filter===String(ref);
 let rows,body;
 const chunk=a=>{page=Math.min(page,Math.max(0,Math.ceil(a.length/25)-1));return a.slice(page*25,(page+1)*25)};
 if(mode==='taxa'){
   rows=s.items.filter(a=>matches(a.ref)&&contains(name(a.ref)+' '+tax(a.ref)+' '+(main[a.ref]?.id||'')));
   body=table(['Panel label','Scientific name','Source ID','Reads','Relative abundance','Evidence'],chunk(rows).map(({ref,count})=>[sw(ref)+esc(name(ref)),'<i>'+esc(tax(ref))+'</i>',source(ref),num(count),bar(count,s.total,color(ref)),bt('tax','Inspect reads',ref)]))
 }else if(mode==='groups'){
   rows=s.clusters.filter(c=>(filter==='all'||c.unresolved||c.labels.size>1)&&contains(c.id+' '+groupName(c)+' '+[...c.labels].map(tax).join(' ')));
   body=groupTable(chunk(rows));
 }else{
   rows=s.raw.filter(r=>(r.issue?(filter==='all'||filter==='excluded'):matches(r.v.ref))&&contains(r.id+' '+(r.issue||(r.v.group+' '+name(r.v.ref)+' '+tax(r.v.ref)))+' '+scope(r.site)));
   body=table(['Read ID','Site','bp','Mean Q','MOTU','Panel label','Best identity','Decision'],chunk(rows).map(r=>[esc(r.id),data.sites[r.site].id,r.len,r.q===null?'—':r.q.toFixed(1),r.v?bt('group',r.v.group,r.v.group):'—',r.v?esc(name(r.v.ref)):'—',r.v?idText(r.v):'—',esc(r.issue||r.v.reason)]));
 }
 return body+`<div class="toolbar"><small>${num(rows.length)} records · ${esc(scope(site))}</small>${rows.length>25?`<div class="inline"><button data-act="prev" ${!page?'disabled':''}>Previous</button><small>${page+1} / ${Math.ceil(rows.length/25)}</small><button data-act="next" ${page*25+25>=rows.length?'disabled':''}>Next</button></div>`:''}</div>
 <p class="sub">Identity is the fraction of matching bases across the full read. Only hits of at least 95% are shown. ${mode==='groups'?'Select a group to see the distribution by site.':'Panel labels are candidate matches.'}</p>`;
}
const source=k=>k<0?'—':`<a rel="noreferrer" target="_blank" href="${esc(main[k].url)}">${esc(main[k].id)}</a>`;
const bar=(n,total,c)=>`${pct(n,total)}<span class="bar"><i style="width:${100*n/total}%;--c:${c}"></i></span>`;
function stations(sums){
 return table(['Site','Sample','Depth','Passed','Matched','MOTUs','Shannon','Simpson'],sums.map((s,i)=>[data.sites[i].id,esc(data.sites[i].name),data.sites[i].depth?data.sites[i].depth+' m':'—',num(s.total),pct(s.assigned,s.total),s.richness,s.H.toFixed(3),s.D.toFixed(3)]))
}
function compare(){
 const sums=data.sites.map((s,i)=>summary(data,i)),all=summary(data);
 return `<section class="card"><div class="row"><h2>Site diversity</h2>${bt('csv',icon('down')+' Site CSV','sites','')}</div>${stations(sums)}
 ${sums.length===1?'<div class="note">For a comparison, start a new analysis with two or more sample files from the same COI window.</div>':''}</section>
 <section class="card"><h2>Community composition</h2><p class="sub">Each bar shows the share of retained reads for one site.</p>
 ${sums.map((s,i)=>`<div class="line"><b>${esc(scope(i))}</b><small>${num(s.total)} reads</small></div><div style="margin-top:6px;display:flex;height:30px;border-radius:6px;overflow:hidden">${all.items.map(({ref})=>{const n=s.items.find(a=>a.ref===ref)?.count||0;return n?`<div style="background:${color(ref)};width:${100*n/s.total}%" data-tip="${esc(name(ref))} · ${pct(n,s.total)}"></div>`:''}).join('')}</div>`).join('')}
 <div class="inline divider">${all.items.map(a=>`<small>${sw(a.ref)} ${esc(name(a.ref))}</small>`).join('')}</div>
 ${table(['Label',...data.sites.map(s=>s.id)],all.items.map(a=>[esc(name(a.ref)),...sums.map(s=>pct(s.items.find(t=>t.ref===a.ref)?.count||0,s.total))]))}</section>
 ${sums.length>1?`<section class="card"><h2>Bray–Curtis dissimilarity</h2><p class="sub">Compares MOTU proportions across sites. Zero means identical proportions and one means no shared groups.</p>
 ${table(['Site',...data.sites.map(s=>s.id)],sums.map((s,i)=>[data.sites[i].id,...sums.map(t=>`<span style="padding:5px 10px;border-radius:5px;background:rgba(8,130,196,${bray(s,t)*.38})">${bray(s,t).toFixed(3)}</span>`)]))}</section>`:''}`;
}
function methods(){
 return `<article class="card"><div class="row"><h2>Scope of the prototype</h2>${tag('SIH25042','blue')}</div>
 <p>AquaMOTU compares marine fish COI reads with 12 authenticated fish barcodes from the <a href="https://www.fda.gov/food/reference-databases-and-monitoring-programs-food/reference-standard-sequence-library-seafood-identification-rssl" target="_blank" rel="noreferrer">FDA Reference Standard Sequence Library</a>. All files and calculations stay in this browser tab. Refreshing loads the simulated survey.</p>
 <div class="note">Use one plain FASTA or FASTQ file per site, with single-end reads from the same COI 5′ window. The name of each file identifies the sample. The demo supports up to 8 files, 12 MB total, 25,000 records and 1,200 unique retained sequences.</div>
 <h3>Quality and duplicate reads</h3><p>The app rejects sequences outside 80–655 bases, ambiguous symbols and FASTQ records with mean Phred+33 quality below 20. It groups identical reads in either orientation for computation and restores their counts for abundance. IDs serve only as record labels.</p>
 <h3>How a label is assigned</h3><p>A neural network with two hidden layers (48 and 24 units) learned from 4,320 simulated fragments of the 12 barcodes. It takes the normalized counts of five-base words, combining both DNA orientations. A separate search checks ungapped identity over the complete read on both strands. Only hits at 95% or higher are retained.</p>
 <p>To assign a candidate label, the best identity must reach 98% and lead the runner-up by at least one percentage point. The neural prediction must agree unless the best match is exact. These thresholds are prototype choices. Identity measures base agreement and does not estimate the probability of a correct species label.</p>
 <h3>How molecular groups are formed</h3><p>Across all sites, unique sequences are sorted by descending count with a lexical tie break. Each joins the first equal-length representative with at least 97% identity on either strand or starts a new molecular operational taxonomic unit (MOTU). This step ignores labels. Differing lengths, sequencing errors and shifts in the starting position can split groups. Closely related species can merge. Singletons count separately.</p>
 <p>Principal component analysis (PCA) projects the five-base profiles of distinct sequences onto two axes. Filtering keeps the survey axes fixed. “Top site” uses the largest raw count, with ties going to the first site. Distances in this plot are approximate.</p>
 <h3>Reading diversity</h3><p>Richness counts observed MOTUs, including unresolved ones. For each MOTU’s share p of retained reads, Shannon H = −Σ p ln(p) and Simpson diversity = 1 − Σ p². Bray–Curtis uses half the sum of absolute differences between site proportions. Different sampling effort and detection biases limit comparisons. <a href="https://pubmed.ncbi.nlm.nih.gov/30408260/" rel="noreferrer" target="_blank">Read abundance limitations</a></p></article>
 <article class="card"><h2>Simulated survey check</h2><p>The example uses simulated reads from five panel species plus two fish intentionally excluded from training and matching. Read counts and depths are fictional. The omitted fish test whether the system can leave reads unresolved. An unmatched group alone cannot establish a new species.</p>
 <div class="note">The example has 3,112 input records, 40 quality exclusions, 2,752 reads from panel species and 320 from withheld fish. Independent deep-sea validation is still required. No live NCBI search is performed.</div>
 <div class="inline divider">${files.map((f,i)=>bt('sample',icon('down')+f.name+'.'+f.ext,i,'')).join('')}${bt('demo','Load example','','primary')}</div></article>
 <article class="card"><h2>Barcode provenance</h2><p>Select a specimen ID to inspect the original public source. Only the 12 panel records can generate a label.</p>
 ${table(['Common name','Scientific name','Specimen ID','Voucher','Role'],[...main,...extra].map((r,i)=>[esc(r.common),'<i>'+esc(r.name)+'</i>',`<a target="_blank" rel="noreferrer" href="${esc(r.url)}">${esc(r.id)}</a>`,esc(r.voucher),i<main.length?'Panel':'Withheld']))}</article>`;
}
function render(){
 view=Object.hasOwn(views,location.hash.slice(1))?location.hash.slice(1):'overview';
 document.querySelectorAll('nav a').forEach(a=>{const on=a.hash==='#'+view;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 cached=summary(data,['overview','taxonomy'].includes(view)?site:-1);
 app.innerHTML=hero()+({overview,taxonomy,compare,methods})[view](cached);
 ocean();
}
function show(title,html){
 modal.innerHTML=`<div class="row"><h2 id="modalTitle">${esc(title)}</h2><button class="close" data-act="close" aria-label="Close">${icon('close')}</button></div>${html}`;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function group(id){
 const c=cached.clusters.find(t=>t.id===id);
 if(!c)return;
 const all=summary(data).clusters.find(t=>t.id===id);
 show(id+' · '+groupName(c),`<p>${esc(scope(cached.site))} · ${num(c.count)} reads · ${c.vs.length} unique sequences</p>
 ${tag(review(c),review(c)==='Matched'?'':'amber')}
 ${el('Unassigned reads',num(c.unresolved))}${el('Representative length',c.vs[0].s.length+' bp')}
 ${[...c.labels].map(k=>el('<i>'+esc(tax(k))+'</i>',source(k))).join('')}
 <h3 class="divider">Across the full survey</h3>${all.sites.map((n,i)=>el(esc(scope(i)),num(n))).join('')}
 <p>${c.unresolved?'Unresolved reads may reflect a gap in this small panel, a different marker window or a sequencing error. This result alone cannot establish novelty.':'A panel label is a candidate identification. This group can include closely related sequences.'}</p>${bt('inspect','View group reads',id,'primary')}`);
}
function download(filename,content,type='text/plain'){
 const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');
 a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function cell(x){
 let t=String(x??'');
 if(typeof x==='string'&&/^[\s]*[=+@-]/.test(t))t="'"+t;
 return '"'+t.replaceAll('"','""')+'"';
}
function csv(kind){
 const s=cached,rows=[],src=isDemo?'Simulated':'Uploaded';
 if(kind==='sites'){
  rows.push(['site_id','sample','depth_m','input','retained','matched','MOTUs','Shannon_ln','Simpson_1-D']);
  data.sites.forEach((f,i)=>{const a=summary(data,i);rows.push([f.id,f.name,f.depth,f.n,a.total,a.assigned,a.richness,a.H,a.D])})
 }else if(kind==='summary'){
  rows.push(['scope','motu','state','panel_candidates','reads','unassigned','percent_retained','richness','Shannon_ln','Simpson_1-D']);
  for(const c of s.clusters)rows.push([scope(s.site),c.id,review(c),[...c.labels].map(tax).join(' | '),c.count,c.unresolved,100*c.count/s.total,s.richness,s.H,s.D]);
 }else if(kind==='taxa'){
  rows.push(['scope','common_name','scientific_name','specimen','reads','percent_retained']);
  for(const a of s.items)rows.push([scope(s.site),name(a.ref),tax(a.ref),main[a.ref]?.id,a.count,100*a.count/s.total]);
 }else{
  rows.push(['site_id','sample','read_id','bp','mean_Q','QC','MOTU','candidate','matched_specimen','best_identity_percent_if_ge95','decision','PC1','PC2']);
  for(const r of s.raw)rows.push([data.sites[r.site].id,data.sites[r.site].name,r.id,r.len,r.q,r.issue||'Pass',r.v?.group,r.v?tax(r.v.ref):'',main[r.v?.ref]?.id,r.v?.identity>=0?r.v.identity*100:'',r.v?.reason,r.v?.x,r.v?.y]);
 }
 download('AquaMOTU-'+src+'-'+kind+'.csv','\uFEFF'+rows.map((r,i)=>[i?src:'data_source',...r].map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
function printReport(){
 const s=cached;
 $('#printout').innerHTML=`<h1>AquaMOTU · Marine eDNA report</h1>
 <p>${isDemo?'Simulated survey':'Uploaded survey'} · ${esc(scope(s.site))} · Fish COI · ${new Date().toLocaleDateString('en-GB')}</p>
 <h2>Quality and diversity</h2>
 <p>${num(s.total)} of ${num(s.raw.length)} reads passed. ${num(s.assigned)} reads matched the panel (${pct(s.assigned,s.total)}). ${num(s.total-s.assigned)} remain unassigned.</p>
 <p>Richness ${s.richness} MOTUs · Shannon ${s.H.toFixed(3)} · Simpson ${s.D.toFixed(3)}</p>
 <h2>Read composition</h2>${table(['Panel candidate','Specimen','Reads','Relative share'],s.items.map(a=>[esc(tax(a.ref)),esc(main[a.ref]?.id||'—'),num(a.count),pct(a.count,s.total)]))}
 <h2>All survey sites</h2>${stations(data.sites.map((t,i)=>summary(data,i)))}
 <h2>Interpretation</h2><p>Candidate matching uses 12 FDA RSSL barcodes, 98% minimum full-read ungapped identity, a one-point margin and a neural agreement check for imperfect hits. MOTUs use 97% equal-length greedy grouping. Read proportions can differ from organism abundance. Unresolved groups need expert review. ${isDemo?'These simulated samples include two intentionally withheld species.':''}</p>
 <h2>Molecular groups</h2>${table(['MOTU','Panel label','Reads','Unassigned','Status'],s.clusters.map(c=>[c.id,esc(groupName(c)),c.count,c.unresolved,review(c)]))}`;
 modal.close();window.print();
}
function exportsDialog(){
 const opts=[['print','file','Printable report','Use the print menu to save a PDF.'],['taxa','csv','Taxa CSV','Candidate names, counts and relative shares.'],['summary','csv','MOTU summary CSV','Group evidence and biodiversity indices.'],['reads','csv','Read evidence CSV','Read IDs, quality, identities and decisions.'],['sites','csv','All sites CSV','Quality and diversity metrics for each site.']];
 show('Export results',`<p>${isDemo?'Simulated survey':'Uploaded survey'} · ${esc(scope(cached.site))}. Table searches are ignored.</p><div class="options">${opts.map(([id,ic,title,msg])=>bt(id==='print'?'print':'csv',icon(ic)+'<span>'+title+'<small>'+msg+'</small></span>',id,'')).join('')}</div>`);
}
function newDialog(){
 show('New analysis',`<p>Choose one file per sampling site. Use fish COI reads from the same region and starting position. Files stay on this device.</p>
 <label class="filebox">${icon('up')}<strong>Select files or drop them here</strong><small>FASTA / FASTQ · Up to 8 files · 12 MB total</small><input id="uploads" type="file" accept=".fa,.fas,.fasta,.fq,.fastq,.fna,.txt" multiple></label>
 <div id="chosen"></div><p class="fine">80–655 bp · Mean FASTQ quality ≥20 · Up to 25,000 reads and 1,200 unique sequences. Your current results stay until a new analysis succeeds.</p>
 <p id="err" class="error" role="alert"></p>
 <div class="row">${bt('demo','Load example')}<button id="start" class="primary" disabled>Analyse files</button></div>
 <div class="divider"><small>Try the simulated survey files</small><div class="inline">${files.map((f,i)=>bt('sample',f.name+'.'+f.ext,i)).join('')}</div></div>`);
 let batch=[];const zone=$('.filebox'),start=$('#start');
 const choose=fs=>{
   batch=Array.from(fs);const fail=batch.length>8?'Select at most eight files.':batch.reduce((t,x)=>t+x.size,0)>12000000?'Your files exceed 12 MB.':'';
   $('#chosen').textContent=batch.map((f,i)=>'S0'+(i+1)+' · '+f.name).join('  /  ');
   $('#err').textContent=fail;start.disabled=!!fail||!batch.length;
 };
 $('#uploads').onchange=e=>choose(e.target.files);
 zone.ondragover=e=>{e.preventDefault();zone.classList.add('drag')};
 zone.ondragleave=()=>zone.classList.remove('drag');
 zone.ondrop=e=>{e.preventDefault();zone.classList.remove('drag');choose(e.dataTransfer.files)};
 start.onclick=async()=>{
  const input=batch.slice();
  start.disabled=true;start.textContent='Analysing…';
  try{
    const loaded=await Promise.all(input.map(async f=>({name:f.name,text:await f.text()})));
    await new Promise(r=>setTimeout(r,35));
    if(!modal.open||!start.isConnected)return;
    const next=analyse(loaded);
    data=next;isDemo=false;reset();modal.close();go('overview');
  }catch(error){if(modal.open&&start.isConnected){$('#err').textContent=error.message;start.disabled=false;start.textContent='Analyse files'}}
 };
}
function showRows(){page=0;$('#results').innerHTML=results(cached)}
function setup(){
 $('#upload').insertAdjacentHTML('afterbegin',icon('plus'));
 $('#export').insertAdjacentHTML('afterbegin',icon('down'));
 $('#export').setAttribute('aria-label','Export results');
 const example=analyse(files);
 data=example;render();
 document.addEventListener('click',e=>{
  $('#tip').hidden=true;
  const b=e.target.closest('[data-act]');
  if(!b)return;
  const x=b.dataset.val;
  switch(b.dataset.act){
    case 'export':exportsDialog();break;
    case 'close':modal.close();break;
    case 'new':newDialog();break;
    case 'csv':csv(x);break;
    case 'print':printReport();break;
    case 'sample':download('S0'+(+x+1)+'-'+files[x].name.replaceAll(' ','-')+'.'+files[x].ext,files[x].text);break;
    case 'demo':data=example;isDemo=true;reset();modal.close();go('overview');break;
    case 'tax':mode='reads';filter=x;page=0;search='';go('taxonomy');break;
    case 'group':group(x);break;
    case 'review':mode='groups';filter='review';search='';page=0;go('taxonomy');break;
    case 'inspect':mode='reads';filter='all';page=0;search=x;modal.close();go('taxonomy');break;
    case 'mode':mode=x;filter='all';search='';page=0;render();break;
    case 'prev':case 'next':page+=b.dataset.act==='next'?1:-1;$('#results').innerHTML=results(cached);$('.filters').scrollIntoView({block:'start'});break;
  }
 });
 document.addEventListener('change',e=>{
   const k=e.target.id,x=e.target.value;
   if(k==='scope'){site=Number(x);filter='all';search='';page=0;if(grouping==='site')grouping='taxa'}
   else if(k==='chart')chart=x;
   else if(k==='grouping')grouping=x;
   else if(k==='filter'){filter=x;showRows();return}
   else return;
   render();$('#'+k)?.focus({preventScroll:true});
 });
 document.addEventListener('input',e=>{if(e.target.id==='query'){search=e.target.value;showRows()}});
 window.addEventListener('hashchange',()=>{modal.close();render();scrollTo(0,0)});
 window.addEventListener('resize',ocean);
 const tip=$('#tip');
 document.addEventListener('pointermove',e=>{
   const target=e.target.closest('[data-tip]');
   if(!target||modal.open){tip.hidden=true;return}
   tip.textContent=target.dataset.tip;tip.hidden=false;
   tip.style.left=Math.max(5,Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8))+'px';
   tip.style.top=Math.max(5,Math.min(e.clientY+16,innerHeight-tip.offsetHeight-8))+'px';
 });
 window.addEventListener('scroll',()=>tip.hidden=true);
}
setup();
