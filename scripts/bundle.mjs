import fs from "node:fs";
const read=p=>fs.readFileSync(p,'utf8');
const page=read('web/index.html');
const fonts=page.match(/@font-face\{[^}]+\}/g).join('\n');
const files={};
for(const f of ['index.html','cover.jpg','favicon.png','MONKEYTYPE-LICENSE.txt','NOTICES.txt','music.aac','quotes.json']){
 const binary=/jpg$|png$|aac$/.test(f);
 files['/'+f]=fs.readFileSync('web/'+f,binary?'base64':'utf8');
}
const admin=read('worker/dashboard.html').replace('/*fonts*/',()=>fonts);
const pulse=read('worker/pulse.js');
fs.writeFileSync('dist/server/index.js',read('worker/index.js')+'\nconst files='+JSON.stringify(files)+',dashboard='+JSON.stringify(admin)+',pulse='+JSON.stringify(pulse)+';\n');
