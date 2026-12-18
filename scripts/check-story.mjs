import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// Exercise the same CSV reader and scene selection as the public generator.
const html=readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
const stats=html.slice(html.indexOf('\nconst themes='),html.indexOf('\nconst canvas='));
const story=html.slice(html.indexOf('function buildStory(s)'),html.indexOf('function render(i,t,transition'));
const {readCSV,analyze,buildStory}=runInNewContext(stats+story+';({readCSV,analyze,buildStory})');
function check(finished,restarts,expected,{early=0,seconds=1,missing=false}={}){
 const header='timestamp,mode,mode2,wpm,acc,testDuration,bailedOut,incompleteTestSeconds'+(missing?'':',restartCount');
 const rows=Array.from({length:finished+early},(_,i)=>[
  Date.UTC(2026,1,1,0,i*60), 'time',15,110,96,15,i>=finished,i===0?seconds:0,...(missing?[]:[i===0?restarts:0])
 ].join(','));
 const csv=[header,...rows].join('\n');
 const names=buildStory(analyze(readCSV(csv))).map(s=>s.title);
 assert(!names.includes('Calendar')&&!names.includes('After hours'));
 assert.equal(names.at(-1),'Share card');
 const actual=Array.from(names.filter(n=>['One more try','The rematch','Where time went'].includes(n)));
 assert.deepEqual(actual,expected,JSON.stringify({finished,restarts,early,seconds,missing,actual}));
}
const restart='One more try', streak='The rematch', time='Where time went';
check(101,25,[],{seconds:99999});
check(100,25,[restart,streak,time]);
check(99,25,[restart,streak,time]);
check(4001,1000,[]); // 19.996% rounds to 20% in a label.
check(4,1,[restart,time]);
check(4,1,[restart],{seconds:0});
check(8,1,[restart,time],{early:1});
check(9,1,[],{early:1});
check(4,0,[],{missing:true,seconds:300});
check(4,'invalid',[]);
check(4,0,[]);
check(1,1,[restart]);
console.log('12 story selection checks passed');
