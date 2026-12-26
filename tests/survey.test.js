'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../dist/panel.js');
require('../dist/model.js');
require('../dist/engine.js');
const {parse,analyse,summary,reverse,main,extra,demo,diversity,bray}=Aqua;
const check=require('./checks.json');
const dna=main[0].seq.slice(75,255);
const run=(text)=>analyse([{name:'Example',text}]);
const fasta=sequences=>sequences.map((s,i)=>'>blind_'+i+'\n'+s).join('\n');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
const data=analyse(demo()),s=summary(data);
test('BOM, CRLF, lowercase and multiline sequences',()=>{
  assert.equal(parse('\uFEFF>test 1\r\nacgt\r\natta\r\n')[0].seq,'ACGTATTA');
  assert.equal(parse('@read\nACG\nTT\n+\nIII\nII\n')[0].q,40);
});
test('Truncated and malformed records fail clearly',()=>{
  for(const bad of ['','ACT','>bad','@one\nACGT\n+\nIII','@one\nACG','>\nACG','>1\nAT\n@2\nAC'])assert.throws(()=>parse(bad));
  assert.throws(()=>run('>bad\nNNNNN'),/No reads passed/);
});
test('Q20 boundary and invalid bases cause the expected decisions',()=>{
  const d=run(['5','4','I'].map((c,i)=>'@id\n'+(i===2?'N'+dna.slice(1):dna)+'\n+\n'+c.repeat(dna.length)).join('\n'));
  assert.deepEqual(d.raw.map(a=>a.issue),['','Low quality','Ambiguous or invalid']);
});
test('One sequence remains finite on both PCA axes',()=>{
 const a=summary(run(fasta([dna])));
 assert.equal(a.H,0);assert.equal(a.D,0);assert.equal(a.richness,1);
 assert.equal(a.vs[0].x,0);assert.equal(a.vs[0].y,0);
});
test('Read IDs never confer labels, including reversed duplicates',()=>{
 const d=run('>jelly_protist_coral\n'+dna+'\n>salmon\n'+reverse(dna)+'\n>fish\n'+'A'.repeat(160));
 assert.equal(d.vs.length,2);assert.equal(d.vs[0].ref,0);assert.equal(d.vs[0].n,2);
 assert.equal(d.vs[1].ref,-1);
});
test('Unrelated singletons occupy separate groups',()=>{
 const d=summary(run(fasta(['A'.repeat(160),'C'.repeat(160)])));
 assert.equal(d.richness,2);assert.equal(d.assigned,0);
 close(d.H,Math.log(2));close(d.D,.5);
});
test('Counts, scale invariance and complete turnover',()=>{
 close(diversity([20,20]).H,Math.log(2));close(diversity([0,1,1]).D,.5);
 const d=analyse([[dna],[dna,dna],['C'.repeat(120)]].map((a,i)=>({name:String(i),text:fasta(a)})));
 close(bray(summary(d,0),summary(d,1)),0);close(bray(summary(d,0),summary(d,2)),1);
});
test('Panel self-check on all 12 COI barcodes',()=>{
 const d=run(fasta(main.map(a=>a.seq)));
 d.raw.forEach((r,i)=>{assert.equal(r.v.ref,i);assert.equal(r.v.neural,i);close(r.v.identity,1)});
});
test('Three additional RSSL records match the annotated species',()=>{
 const d=run(fasta(check.map(a=>a.seq)));
 d.raw.forEach((r,i)=>assert.equal(main[r.v.ref].name,check[i].name));
});
test('Withheld fish have no assigned labels',()=>{
 const d=summary(run(fasta(extra.map(a=>a.seq))));
 assert.equal(d.assigned,0);assert.equal(d.richness,2);
});
test('Demo total, filters, indices and site totals',()=>{
 assert.deepEqual([s.raw.length,s.total,s.assigned,s.richness],[3112,3072,2752,7]);
 assert.deepEqual(s.qc,{'Ambiguous or invalid':18,'Outside length range':12,'Low quality':10});
 close(s.H,1.6973252188899413);close(s.D,.7861622704399956);
 assert.deepEqual([0,1,2].map(i=>summary(data,i).total),[960,1104,1008]);
 close(bray(summary(data,0),summary(data,2)),.7016865079365079);
});
test('Every retained demo read agrees with its known source or withheld status',()=>{
 const mix=[[168,342,40,207,137,60,6],[392,215,178,136,79,104,0],[510,13,335,0,0,112,38]];
 const expected=[7,5,6,4,2,-1,-1];
 mix.forEach((counts,i)=>{
  const truth=counts.flatMap((n,j)=>Array(n).fill(expected[j]));
  const reads=data.raw.filter(r=>r.site===i&&r.v);
  assert.deepEqual(reads.map(r=>r.v.ref),truth);
 });
 assert.deepEqual(s.clusters.filter(c=>c.unresolved).map(c=>c.count),[276,44]);
});
test('Empty surveys, too many files and excess records are rejected',()=>{
 assert.throws(()=>analyse([]));assert.throws(()=>analyse(Array(9).fill({})));
 assert.throws(()=>parse('>r\nA\n'.repeat(25001)),/25,000/);
});
