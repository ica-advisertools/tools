// Build property/index.html (Property Investment Return Calculator) as a password-locked page, and add its card to the landing page.
// Usage (repo root): PVW_PW='<team password>' node _build/build_property.js [--landing]
// Source: _work/property_src.html = the "Property Investment Return Calculator" artifact's page content (no viewer wrapper).
const fs=require('fs'),crypto=require('crypto');
const PW=String(process.env.PVW_PW||'').trim().toLowerCase(); if(!PW) throw 'set PVW_PW';
const salt=JSON.parse(Buffer.from(fs.readFileSync('vantage/index.html','utf8').match(/const PAYLOAD = "([^"]+)"/)[1],'base64').toString()).salt;
const ITER=250000, key=crypto.pbkdf2Sync(PW,Buffer.from(salt,'base64'),ITER,32,'sha256');
function dec(file,k){ const P=JSON.parse(Buffer.from(fs.readFileSync(file,'utf8').match(/const PAYLOAD = "([^"]+)"/)[1],'base64').toString());
  const ct=Buffer.from(P.ct,'base64'); const d=crypto.createDecipheriv('aes-256-gcm',k,Buffer.from(P.iv,'base64')); d.setAuthTag(ct.subarray(ct.length-16));
  return Buffer.concat([d.update(ct.subarray(0,ct.length-16)),d.final()]).toString('utf8'); }
try { dec('retirement/index.html',key); } catch(e){ console.error('That password does not open the existing pages. Nothing written.'); process.exit(1); }
function enc(text){ const iv=crypto.randomBytes(12); const c=crypto.createCipheriv('aes-256-gcm',key,iv);
  const ct=Buffer.concat([c.update(text,'utf8'),c.final(),c.getAuthTag()]);
  return Buffer.from(JSON.stringify({salt,iv:iv.toString('base64'),ct:ct.toString('base64'),iter:ITER})).toString('base64'); }
const stamp=new Date().toISOString().slice(0,10);
function lock(html,title,desc){ return fs.readFileSync('_build/lock_tpl.html','utf8').replaceAll('__TITLE__',title).replace('__DESC__',desc).replace('__STAMP__',stamp).replace('__PAYLOAD__',enc(html)); }
function check(file){ const k2=crypto.pbkdf2Sync('definitely-wrong',Buffer.from(salt,'base64'),ITER,32,'sha256');
  dec(file,key); let bad=false; try{ dec(file,k2); bad=true; }catch(e){} if(bad) throw 'wrong password opened '+file; console.log('checked',file); }
if (process.argv.includes('--landing')) {
  fs.writeFileSync('index.html', lock(fs.readFileSync('_build/landing.html','utf8'),'Adviser Tools','Enter the team password to open the adviser tools.'));
  check('index.html');
}
let s=fs.readFileSync('_work/property_src.html','utf8');
// The artifact is a whole document: keep what is inside <head> and <body> only, so it sits inside this page's own body.
s=s.replace(/^[\s\S]*?<head>/,'').replace(/<\/head>\s*<body>/,'').replace(/<\/body>\s*<\/html>\s*$/,'');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw 'expected one match ('+n+'): '+a.slice(0,70); s=s.replace(a,b); }
// Team version: no firm name
rep('<p class="eyebrow">Isaac Chong &amp; Associates · Property Return Statement</p>','<p class="eyebrow">Property Return Statement</p>');
rep('<input id="advisorName" type="text" value="Isaac Chong &amp; Associates">','<input id="advisorName" type="text" value="" placeholder="Adviser name">');
s=s.split('https://claude.ai/artifact/Xpdtf6qEQuVAxEtbgH2i1f').join('../loan/');
if(/Isaac Chong|Laura|laurahoi|9799/.test(s)) throw 'personal or firm details left in the team version';
const BACK=fs.readFileSync('vantage/index.html','utf8').match(/<a href="\.\.\/"[^>]*>← All tools<\/a>/)[0];
const head='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><style>[hidden]:not([hidden=until-found i]){display:none!important}body{padding-top:22px}</style>'+fs.readFileSync('_build/shim.js','utf8').trim()+'</head><body>'+BACK;
fs.mkdirSync('property',{recursive:true});
fs.writeFileSync('property/index.html', lock(head+s+'</body></html>','Property Investment Return Calculator','Enter the team password to open the calculator.')
  .replace('</style></head><body>\n<div class="lock"','</style></head><body>\n'+BACK+'\n<div class="lock"'));
check('property/index.html');
