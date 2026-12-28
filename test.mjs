import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const src=html.match(/<script id="model">([\s\S]*?)<\/script>/)[1];
const m=new Function(src+';return{A,STAGES,STUDY,TESTS,BAGS,BAG,single,reusable,diff,breakEven,usesAt,meals,sensitivity,advise,settled,undecided,ASK}')();
const near=(a,b,d=.01)=>assert.ok(Math.abs(a-b)<d,`${a} is not close to ${b}`);
const part=(a,b)=>html.slice(html.indexOf(`<section id="${a}">`),html.indexOf(`<section id="${b}">`));
test('the stages add up to the study\'s published totals',()=>{
  near(m.single,m.STUDY.single,.5);near(m.reusable(.9),m.STUDY.reusable,.5);assert.equal(Math.round(-m.diff(.9)*100),m.STUDY.less);
  for(const i of [1,2])assert.equal(m.STAGES.reduce((s,x)=>s+Math.round(x[i]),0),[m.STUDY.single,m.STUDY.reusable][i-1]);
});
test('other return rates reproduce the study\'s own break-even',()=>{
  assert.equal(Math.round(m.breakEven*100),m.STUDY.back);assert.equal(m.usesAt(m.breakEven),m.STUDY.uses);assert.equal(m.usesAt(.9),10);near(m.reusable(m.breakEven),m.single,1e-9);
});
test('the published results fit the 267 g container',()=>{for(const i of [2])near(m.STAGES[i][2]/m.STAGES[i][1],26.7/59,.002);assert.equal(193+31.5+42.5,m.A.reuse)});
test('reusable causes less at every stage except use, as the page says',()=>{for(const [n,a,b] of m.STAGES)assert.equal(Math.abs(b)<Math.abs(a),!n.startsWith('Use'),n)});
test('the amounts shown in What goes in match the report',()=>{
  const s=part('inventory','impact'),a=m.A,re=a.reuse/10,has=v=>assert.ok(s.includes(v),v);
  for(const g of [a.single,re]){has(`<b>${g} g</b>`);has(`<b>${(g*a.recycled).toFixed(1)} g</b>`);has(`<b>${(g*(1-a.recycled)).toFixed(1)} g</b>`);has(`= ${g} g`)}
  has(`${Math.round(50/3)} Wh`);has(`${(790/3000).toFixed(2)} L`);has(`${Math.round(a.washWh)} Wh`);has(`${(a.washWater/1000).toFixed(2)} L`);has(`${a.soap.toFixed(2)} g`);
  near(77*.267,a.washWh,.05);near(144*.267,a.washWater,.5);near(a.trunk*100,.6,.03);
});
test('every amount says where it comes from',()=>{const rows=part('inventory','impact').split('id="inv"')[1].match(/<tr><th scope="row">.*<\/tr>/g);assert.equal(rows.length,10);for(const x of rows)assert.match(x,/<td>(Assumed|Published|Published, part (assumed|from companies)|Adds up)<\/td><\/tr>$/)});
test('the study\'s result leads, and only the study\'s numbers are used',()=>{
  const impact=part('impact','interpret'),what=part('interpret','limits');
  for(const v of [`${m.STUDY.single} g`,`${m.STUDY.reusable} g`,`${m.STUDY.less}% less`])assert.ok(impact.includes(v),v);
  assert.ok(what.includes(`at least ${m.STUDY.back}% of containers come back. That is ${m.STUDY.uses} uses`));assert.ok(what.indexOf('class="stu"')<what.indexOf('id="verdict"'));
  assert.doesNotMatch(html,/calculator/i);assert.doesNotMatch(html,/UK government|gov\.uk|driving|28 g of CO/i);
});
test('the worked example matches its numbers',()=>{
  const s=part('impact','interpret');const re=m.A.reuse/10;
  for(const [g,k,w] of [[m.A.single,1,'single-use'],[re,2,'reusable']]){const c=m.STAGES[0][k],f=(c/g).toFixed(2);assert.equal(Math.round(g*f),Math.round(c));assert.ok(s.includes(`<strong>${g} g</strong><span>of plastic, ${w} container${k===2?'<br>267 g ÷ 10 meals':''}</span></div><em>×</em><div><strong>${f}</strong>`)&&s.includes(`${Math.round(c)} g</strong><span>CO₂e</span>`),w)}
  const at=['Start with one stage','Then do the same for every stage','id="stages"','Where does the carbon come from?','id="adds"','class="res"'].map(x=>s.indexOf(x));assert.ok(at.every((x,i)=>x>(at[i-1]??-1)),String(at));
  assert.doesNotMatch(html,/1,050 g|drives just to return/);
});
test('the three cases to try do what the lesson says',()=>{
  const c=[...html.matchAll(/data-b="(\d+)"/g)].map(x=>m.diff(x[1]/100));assert.equal(c.length,3);
  assert.ok(c[0]<-.4&&Math.abs(c[1])<.005&&c[2]>.5);assert.match(html,/id="back" min="50"/);
});
test('only the return rate changes the winner in the sensitivity analysis',()=>{
  const s=m.sensitivity();assert.equal(s.length,5);assert.deepEqual(s[0].slice(1).map(Math.round),[m.STUDY.single,m.STUDY.reusable]);
  for(const [n,a,r] of s){assert.ok(r/a-1>=m.diff(.9),n);assert.equal(r>a,n==='Only 70% come back')}
  assert.ok(Math.round(m.reusable(.9)-m.STAGES[3][2])===130);
});
test('our own work is labelled, credited and kept out of Sources',()=>{assert.equal(html.match(/class="eg"/g).length,5);const src=html.slice(html.indexOf('<footer id="sources">'),html.indexOf('</footer>',html.indexOf('<footer id="sources">'))),own=html.slice(html.indexOf('<details id="own">'),html.indexOf('</details>',html.indexOf('<details id="own">')));assert.doesNotMatch(src,/\b(we|our|ourselves|UK)\b/i);assert.match(src,/CC BY 4\.0/);for(const x of ['adaptation of an original work','have not been approved by the Nordic Council'])assert.ok(own.includes(x),x);assert.match(html,/an outlined label says so/);assert.doesNotMatch(html.match(/\.eg\{[^}]*\}/)[0],/ffd400/);assert.doesNotMatch(html,/left out here/)});
test('ten steps, each with one title, and the decision first',()=>{
  const steps=[...html.matchAll(/<section id="(\w+)"[^>]*>([\s\S]*?)<\/section>/g)];
  assert.deepEqual(steps.map(s=>s[1]),['question','scope','inventory','impact','interpret','change','limits','bags','check','yours']);
  for(const s of steps)assert.equal(s[2].match(/<h1/g).length,1,s[1]);
  assert.match(html,/<section id="question" class="on">/);assert.match(steps[0][2],/Imaginary restaurant, real study/);assert.match(steps[0][2],/Imaginary restaurant, real study[\s\S]*The numbers come from <a [^>]*>a real 2024 study/);assert.ok(part('limits','bags').includes("Quote the study, not this page"));assert.ok(html.includes(`${steps.length} steps, about`));
  for(const n of [1,2,3,4])assert.ok(html.includes(`Phase ${n} of 4`));
});
test('every link and fold inside the page points to something that exists',()=>{for(const [,id] of html.matchAll(/href="#(\w+)"/g))assert.ok(html.includes(`id="${id}"`),id);assert.equal(html.match(/<details/g).length,html.match(/<\/details>/g).length)});
test('the guess gets its own reply, and the study result answers it',()=>{
  assert.ok(m.A.reuse/m.A.single>4&&m.A.reuse/m.A.single<5);assert.match(html,/<p id="result5"><\/p>/);
  for(const s of ['Many people would say so','It does use far less plastic','You guessed reusable. In this study, that was right','You guessed single-use. In this study, reusable caused less carbon'])assert.ok(html.includes(s),s);
});
test('the ten-meal comparison shows the right plastic weights',()=>{
  const s=part('scope','inventory'),{single,reuse}=m.A;assert.ok(s.includes(`10 × ${single} g = ${10*single} g`)&&s.includes(`${reuse} g ÷ 10 meals = about ${Math.round(reuse/10)} g`)&&s.includes(`${reuse} g of plastic, and one single-use container takes ${single} g`));
  assert.ok(reuse<10*single/2&&reuse>4*single);assert.equal(s.match(/<svg/g).length,11);assert.match(s,/Functional unit:/);assert.match(s,/written for the public, companies and authorities/);
});
test('limits have their own step',()=>{assert.match(html,/<section id="limits">/);assert.match(html,/should not be the primary foundation for decision-making/)});
test('the system boundary is visible and says what is in and out',()=>{const s=part('scope','inventory');assert.doesNotMatch(s,/<details/);assert.match(s,/system boundary/);assert.ok(s.indexOf('Inside the boundary')<s.indexOf('4. End of life')&&s.indexOf('4. End of life')<s.indexOf('Outside the boundary'))});
test('the last interpretation step gives the conclusion before the limits',()=>{const s=part('limits','check');assert.ok(s.includes(`${m.STUDY.less}% less carbon per meal`)&&s.includes(`Below ${m.STUDY.back}%, single-use wins`));assert.ok(s.indexOf('What to do')<s.indexOf('How far can you trust this?'))});
test('81% returned means 6 uses, as explained',()=>{const n=100/(100-m.STUDY.back);assert.ok(part('interpret','change').includes(`100 ÷ ${100-m.STUDY.back} = ${n.toFixed(1)} meals`));assert.equal(Math.ceil(n),m.STUDY.uses)});
test('the last step shows the three answers, then one question at a time, then the result',()=>{const s=html.slice(html.indexOf('<section id="yours">'),html.indexOf('</main>'));
  assert.deepEqual([...s.matchAll(/data-k="([^"]+)"/g)].map(x=>x[1]),['Neither yet','PCF','Full LCA']);
  const order=['id="kinds"','id="quiz"','id="done" hidden','id="result"','id="collect"','id="print"'].map(x=>s.indexOf(x));assert.ok(order.every((x,i)=>x>(order[i-1]??-1)),String(order));
  assert.ok(part('limits','bags').includes('id="own"'))});
test('every path through the questions ends in one of the three answers',()=>{const Q={asked:['no','pcf','lca'],decision:['yes','no'],impacts:['carbon','many'],claim:['yes','no'],data:['yes','no'],design:['yes','no']};let n=0;
  const walk=(a,d)=>{assert.ok(d<=6);const todo=m.undecided(a);if(!todo.length){n++;return assert.ok(['Neither yet','PCF','Full LCA'].includes(m.settled(a).pick))}for(const v of Q[todo[0]])walk({...a,[todo[0]]:v},d+1)};walk({},0);assert.ok(n>5)});
test('the limits step answers its title and gives a reason for every unfair claim',()=>{
  const s=html.slice(html.indexOf('<section id="limits">'),html.indexOf('<section id="check">'));
  assert.ok(s.indexOf('Trust what drives the result')<s.indexOf('<blockquote>'));assert.equal(s.match(/<li>"[^<]*"<small>/g).length,2);
  assert.ok(s.includes("Two things the study can't tell you")&&s.includes(`Not below ${m.STUDY.back}% returned`));
});
test('each quick check question has one right answer and points to the step that explains it',()=>{
  const at=html.indexOf('const recap=')+12,recap=new Function('return '+html.slice(at,html.indexOf(';\n',at)))(),ids=[...html.matchAll(/<section id="(\w+)"/g)].map(x=>x[1]);
  assert.equal(recap.length,5);assert.match(html,/Five quick questions/);assert.ok(recap[4][0].includes(`used ${m.BAG.uses} times, but needs ${m.BAG.need} uses`));
  for(const [q,n,id,o] of recap){assert.equal(ids[n-1],id,q);assert.equal(o.filter(x=>x[1]).length,1,q);assert.ok(o.length>2&&o.every(x=>x[2]),q)}
});
test('the study is credited as its licence requires',()=>{for(const t of ['TemaNord 2024:515','creativecommons.org/licenses/by/4.0','This is an adaptation of an original work by the Nordic Council of Ministers. Responsibility for the views and opinions expressed in the adaptation rests solely with its author(s). The views and opinions in this adaptation have not been approved by the Nordic Council of Ministers.'])assert.ok(html.includes(t),t)});
const base={asked:'no',decision:'yes',impacts:'carbon',claim:'no',data:'yes',design:'yes'};
test('advice covers each outcome',()=>{
  assert.equal(m.advise(base).pick,'PCF');
  assert.equal(m.advise({...base,claim:'yes'}).pick,'Full LCA');
  assert.equal(m.advise({...base,impacts:'many'}).pick,'Full LCA');
  for(const k of ['decision','data','design'])assert.equal(m.advise({...base,[k]:'no'}).pick,'Neither yet');
});
test('advice appears as soon as no other answer could change it',()=>{
  assert.equal(m.settled({}),null);assert.equal(m.settled({asked:'no',decision:'no'}).pick,'Neither yet');
  assert.equal(m.settled({asked:'no',decision:'yes',impacts:'carbon',claim:'no'}),null);assert.equal(m.settled({asked:'no',decision:'yes',impacts:'carbon',claim:'no',data:'no'}).pick,'Neither yet');
  assert.deepEqual(m.settled(base),m.advise(base));assert.equal(m.settled({asked:'lca',data:'yes',design:'yes'}).pick,'Full LCA');assert.equal(m.settled({asked:'pcf',impacts:'carbon',claim:'no',data:'yes',design:'yes'}).pick,'PCF');assert.equal(m.settled({asked:'lca',data:'no'}).pick,'Neither yet');
  for(const k in m.ASK)for(const v of m.ASK[k])assert.ok(html.includes(`['${v}',`),v);
});
test('changing step only touches the steps, so other highlights survive',()=>assert.doesNotMatch(html,/\$\$\('\.on'\)/));
test('the biggest sources are the plastic and its end of life, as the page says',()=>{for(const i of [1,2]){const s=[...m.STAGES].sort((a,b)=>b[i]-a[i]);assert.deepEqual(s.slice(0,2).map(x=>x[0]),['Making the plastic','Burning and recycling'])}});
test('the T-shirt exercise has three right answers',()=>{const s=html.slice(html.indexOf('const shirt='),html.indexOf('],found='));assert.equal(s.match(/',1,'/g).length,3);assert.equal(s.match(/',0,'/g).length,2)});
test('page is self-contained and has no name tags left',()=>{assert.doesNotMatch(html,/<script[^>]+src=|<link|@import/i);assert.doesNotMatch(html,/name tag|sleeve|sticker|made.up|per event/i)});
test('the 13 impacts are all there, and reusable did better on 11',()=>{
  const rows=[...part('impact','interpret').matchAll(/<tr data-n="(\d)">.*<td class="([br])">/g)],n=c=>rows.filter(x=>!c||x[2]===c).reduce((s,x)=>s+ +x[1],0);
  assert.equal(n(),13);assert.equal(n('b'),11);assert.ok(html.includes("'Land use 27% higher, water scarcity 6% higher for reusable'"));
});
test('the lesson says where the study stops, and the chain links each step to the next',()=>{
  const s=part('scope','inventory'),flow=html.match(/<ol id="flow">[\s\S]*?<\/ol>/)[0];assert.match(s,/cradle-to-grave/);assert.match(s,/cradle-to-gate/);
  const at=['Oil and gas','1. Make the plastic','Plastic pellets','2. Shape the container','A container','3. Deliver it','At the restaurant'].map(x=>flow.indexOf(x));assert.ok(at.every((x,i)=>x>(at[i-1]??-1)),String(at));
  assert.equal(flow.match(/<svg/g).length,7);assert.equal(flow.match(/class="do"/g).length,3);
});
test('the shipping bags show both return rates and a fair takeaway, with the study\'s numbers',()=>{
  const s=part('bags','check'),[p,a,r]=m.BAGS;assert.deepEqual(m.BAGS.map(x=>Math.round(x[1])),[62,100,134]);assert.ok(m.BAG.uses<m.BAG.need&&m.usesAt(.75)===m.BAG.uses);
  assert.ok(r[2]/p[2]>9.5&&r[2]/p[2]<10&&m.A.reuse/m.A.single<5);
  assert.ok(s.includes(`<b>${m.BAG.uses}</b></td><td><b>${m.BAG.need}</b>`)&&s.includes(`<b>10</b></td><td><b>${m.STUDY.uses}</b>`)&&s.includes(`just over ${m.BAG.back}% of the bags`));
  assert.match(s,/an assumption, not a measurement/);assert.match(s,/id="bagOut" hidden/);
  assert.deepEqual(m.BAGS.map(x=>Math.round(x[3])),[62,100,63]);assert.ok(Math.abs(r[3]/p[3]-1)<.02&&r[3]<a[3]);assert.equal(m.usesAt(.9),10);
  assert.ok(s.includes(`Needs ${m.BAG.need-m.BAG.uses} more uses`)&&s.includes(`Wins, with ${10-m.STUDY.uses} uses to spare`)&&s.includes(`container needs ${m.STUDY.uses} uses. The bag needs ${m.BAG.need}`)&&s.includes('better on 11 of the other 12 impacts'));
});
test('Sources lists every figure under a real step, in order, and its links work',()=>{
  const at=html.indexOf('const SOURCES='),block=html.slice(at,html.indexOf('const num=',at)),ids=[...html.matchAll(/<section id="(\w+)"/g)].map(x=>x[1]),src=[...block.matchAll(/^(?:const SOURCES=\[)?\['(\w+)',\[\[/gm)].map(x=>x[1]);
  assert.deepEqual(src,ids.filter(x=>!['question','check','yours'].includes(x)));
  for(const [,a] of block.matchAll(/,\[('\w+'(?:,'\w+')*)\]\]/g))for(const x of a.replaceAll("'",'').split(','))assert.ok(ids.includes(x),x);
  for(const [,x] of html.matchAll(/href="#src-(\w+)"/g))assert.ok(src.includes(x),x);
  assert.deepEqual(['question','check','yours'].map(x=>ids.indexOf(x)+1),[1,9,10]);
});
test('the restaurant story runs through steps 2 to 6, one line each',()=>{
  const ids=['scope','inventory','impact','interpret','change','limits'];for(let i=0;i<5;i++)assert.equal(part(ids[i],ids[i+1]).match(/<p class="you">/g)?.length,1,ids[i]);
  assert.equal(html.match(/<p class="you">/g).length,5);assert.match(html,/are imaginary in every step/);
});
test('every step number mentioned in the text is the right one',()=>{
  const at=id=>[...html.matchAll(/<section id="(\w+)"/g)].findIndex(x=>x[1]===id)+1;
  for(const [x,id] of [['the bags in step ','bags'],['the chain in step ','inventory'],['That comes in step ','change'],['emission factors in step ','impact']])assert.ok(html.includes(x+at(id)),x);
  assert.equal(html.match(/in step \d/g).length,4);
});
test('the full list is visible, not folded',()=>{const s=part('inventory','impact');assert.doesNotMatch(s,/<details|id="four"/);assert.equal(s.match(/<table/g).length,1)});
test('step 7 calls this a teaching example, and the last step links the restaurant to the reader',()=>{assert.match(part('limits','bags'),/This is a teaching example\./);assert.match(html.slice(html.indexOf('<section id="yours">')),/restaurant\. Now think about your own product/)});
test('the data checklist fits any product, not only reusable ones',()=>{
  const at=html.indexOf('const collect=')+14,list=new Function('return '+html.slice(at,html.indexOf(';\n',at)))();
  assert.deepEqual(list.map(x=>x[0]),['Materials','Making','Delivery','Use','End of life']);assert.ok(list.every(x=>x.length===4));
  assert.doesNotMatch(list.map(x=>x[1]).join(' '),/come back|container|restaurant/);assert.match(html,/This works for any product/);
});
test('each phase is defined once, the same way, in its own step and on the printout',()=>{
  const ids=['scope','inventory','impact','interpret','change'],sheet=html.slice(html.indexOf('<h2>The four phases</h2>'));
  ['Goal and scope','Inventory','Impact assessment','Interpretation'].forEach((n,i)=>{
    const s=part(ids[i],ids[i+1]),d=[...s.matchAll(/<p class="def"><span><strong>([^<]+):<\/strong> ([^.,]+)/g)];
    assert.equal(d.length,1,n);assert.equal(d[0][1],n);assert.ok(s.indexOf('class="you"')<s.indexOf('class="def"'),n);assert.ok(sheet.includes(`<strong>${n}:</strong> ${d[0][2]}`),n)});
  assert.equal(html.match(/<p class="def">/g).length,4);
});
test('"Back to the lesson" on Sources goes to step 1',()=>assert.match(html,/src\?link\(\$\('#fwd'\),0,'Back to the lesson'\)/));
const names=new URL('./private-names.txt',import.meta.url);
test('the lesson and README contain no private names',{skip:!existsSync(names)&&'private-names.txt is kept on one computer only'},()=>{
  const list=readFileSync(names,'utf8').split('\n').map(x=>x.trim().toLowerCase()).filter(Boolean);assert.ok(list.length);
  const text=['index.html','README.md','test.mjs'].map(f=>readFileSync(new URL(f,import.meta.url),'utf8')).join('\n').toLowerCase();
  assert.deepEqual(list.filter(n=>text.includes(n)),[]);
});
test('the header, steps, Sources and buttons share one set of side margins',()=>{
  assert.match(html,/--side:max\(5vw,16px,50% - 540px\)/);assert.equal(html.match(/var\(--side\)/g).length,3);
});
