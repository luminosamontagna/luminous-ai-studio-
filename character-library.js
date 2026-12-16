/* Luminosa V7.5 — Master Character Library */
(()=>{
'use strict';
const FORMAT='luminosa-character-library',VERSION=1,MAX=100,CAP=25*1024*1024;
const voiceNames=['','Heart','Bella','Michael','Adam'];
function nameKey(name){return name.trim().normalize('NFKC').toLowerCase().replace(/\s+/g,' ');}
function cleanProfile(c){
if(!c||typeof c.name!=='string'||typeof c.description!=='string')throw Error('Every character needs a name and description.');
const name=c.name.trim(),description=c.description.trim(),image=c.image||'',voice=c.voice||'';
if(!name||name.length>100||!description||description.length>4000)throw Error('Character name must be 1–100 characters and description 1–4000.');
if(typeof image!=='string'||(image&&(!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)||image.length>=1000000)))throw Error('Unsupported or oversized character image: '+name);
if(!voiceNames.includes(voice))throw Error('Unsupported voice assignment for '+name+'.');
return {key:nameKey(name),name,description,image,voice};
}
function checkLimit(rows){
if(rows.length>MAX||JSON.stringify(rows).length*2>CAP)throw Error('Master library limit: 100 characters or 25 MB of profile data. Export a backup and remove unused entries.');
}
function parsePackage(raw){
const p=JSON.parse(raw);
if(!p||p.format!==FORMAT||p.version!==VERSION||!Array.isArray(p.characters)||!p.characters.length||p.characters.length>MAX)throw Error('Invalid Luminosa character package (version 1 required).');
const list=p.characters.map(cleanProfile);
if(new Set(list.map(x=>x.key)).size!==list.length)throw Error('Package contains duplicate character names. Give distinct variants different names.');
checkLimit(list);return list;
}
function mergeProfiles(old,added){const map=new Map(old.map(x=>[x.key,x]));let count=0;for(const c of added)if(!map.has(c.key)){map.set(c.key,c);count++;}const rows=[...map.values()];checkLimit(rows);return {rows,count,skipped:added.length-count};}

function castKey(n){return nameKey(n.replace(/[’‘]/g,"'"));}
function findCast(script,known,style){
const map=new Map(),norm=castKey(script);
const add=(name,description,voice='')=>{if(!name.trim()||map.size>=20||map.has(castKey(name)))return;map.set(castKey(name),{name:name.trim(),description,voice,selected:true});};
for(const c of known){const key=castKey(c.name),esc=key.replace(/[.*+?^$(){}|[\]\\]/g,'\\function mount(){');if(new RegExp('(?:^|[^\\p{L}\\p{N}])'+esc+'(?=$|[^\\p{L}\\p{N}])','u').test(norm))add(c.name,c.description,c.voice||'');}
const skip=/^(narrator|narration|voiceover|camera|music|sound|lighting|location|title|dialogue|action|duration|visuals|transition|scene|shot|style|cast|character|characters|notes|setting|description)$/i;
for(const line of script.split(/\r?\n/)){
const m=line.trim().match(/^Character:\s*([^|]{1,80})\|\s*([^|]{1,3500})(?:\|\s*(Heart|Bella|Michael|Adam))?$/i);
const speaker=line.trim().match(/^([\p{Lu}][\p{L}\p{M} ’'\-]{0,49}):\s*\S/u);
if(!m&&!speaker)continue;const name=(m?m[1]:speaker[1]).trim();if(!m&&(skip.test(name)||name.split(/\s+/).length>4))continue;
const old=known.find(c=>castKey(c.name)===castKey(name));if(old){add(old.name,old.description,old.voice||'');continue;}
add(name,m?m[2].trim():'Fictional character named '+name+'. Choose story-appropriate features, clothing and age. '+style+'.',m?(voiceNames.find(x=>x.toLowerCase()===(m[3]||'').toLowerCase())||''):'');
}
return [...map.values()];
}
function castPrompt(p,style){return 'Original fictional movie character portrait. Name: '+p.name+'. Appearance and role: '+p.description+'. Style: '+style+'. One subject, clear face and clothing, neutral background, family-friendly, no text or watermark.';}

function mount(){
const charSection=document.getElementById('characterName')?.closest('section');
if(!charSection||document.getElementById('l75-library'))return;
const panel=document.createElement('section');panel.id='l75-library';
panel.innerHTML='<h2>Master Character Library — V7.6</h2><p class="hint">Keep reusable character profiles and reference images across movie projects. Library copies stay on this device and are separate from each movie. They are not uploaded to GitHub or an AI service. Export backups before clearing browser storage or moving devices.</p><button type="button" id="l75-capture">Save current project characters to master library</button><label>Import Luminosa character package (.json)<input type="file" id="l75-import" accept=".json,application/json"></label><p class="hint">Existing names are not overwritten. Give alternate costumes or appearances a distinct name. Optional voice assignments are saved as profile metadata; automatic dialogue assignment is not yet connected.</p><details><summary>Add a new master character manually</summary><label>Character name<input id="l75-name" maxlength="100"></label><label>Appearance and personality<textarea id="l75-description" maxlength="4000"></textarea></label><label>Preferred English voice<select id="l75-voice"><option value="">Not assigned</option><option>Heart</option><option>Bella</option><option>Michael</option><option>Adam</option></select></label><label>Reference photo (optional)<input type="file" id="l75-image" accept="image/*"></label><button id="l75-add" type="button">Save new master character</button></details><p id="l75-count" class="hint"></p><div class="row"><button class="secondary" id="l75-all" type="button">Select all</button><button class="secondary" id="l75-none" type="button">Clear selection</button></div><div id="l75-list"></div><button id="l75-use" type="button">Add selected characters to current movie</button><button id="l75-export" class="secondary" type="button">Export complete character library</button><button id="l75-export-selected" class="secondary" type="button">Export selected characters</button><p id="l75-status" role="status" aria-live="polite">Opening master library...</p>';
charSection.before(panel);
const q=k=>document.getElementById('l75-'+k),msg=t=>q('status').textContent=t;
let db=null,rows=[],selected=new Set(),busy=true;
function controls(){for(const k of ['capture','import','name','description','voice','image','add','all','none','use','export','export-selected'])q(k).disabled=busy||!db||(['use','export-selected'].includes(k)&&!selected.size)||(k==='export'&&!rows.length);for(const el of q('list').querySelectorAll('button,input,select'))el.disabled=busy||!db;}
function readAll(){return new Promise((resolve,reject)=>{const tx=db.transaction('characters','readonly'),r=tx.objectStore('characters').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('Read failed'));tx.onabort=()=>reject(tx.error||Error('Read aborted'));});}
function mutate(fn){return new Promise((resolve,reject)=>{try{const tx=db.transaction('characters','readwrite'),store=tx.objectStore('characters'),r=store.getAll();let result,error;r.onsuccess=()=>{try{result=fn(r.result,store);}catch(e){error=e;tx.abort();}};tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error||tx.error||Error('Library save failed.'));}catch(e){reject(e);}});}
async function appendProfiles(list){
const result=await mutate((old,store)=>{const m=mergeProfiles(old,list);const keys=new Set(old.map(x=>x.key));for(const item of m.rows)if(!keys.has(item.key))store.add(item);return {count:m.count,skipped:m.skipped};});
rows=await readAll();render();return result;
}
async function work(fn){if(busy||!db)return;busy=true;controls();try{await fn();}catch(e){msg(e?.message||'Character library action failed.');}finally{busy=false;controls();}}
function render(){
rows.sort((a,b)=>a.name.localeCompare(b.name));selected=new Set([...selected].filter(k=>rows.some(x=>x.key===k)));
const list=q('list');list.replaceChildren();
for(const item of rows){
const row=document.createElement('div');row.className='item';
const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.style.width='auto';check.checked=selected.has(item.key);check.onchange=()=>{if(check.checked)selected.add(item.key);else selected.delete(item.key);controls();};label.append(check,document.createTextNode(' '+item.name));row.append(label);
if(item.image){const img=document.createElement('img');img.className='reference';img.alt=item.name+' reference';img.loading='lazy';img.style.maxHeight='140px';img.src=item.image;row.append(img);}
const desc=document.createElement('p');desc.className='hint';desc.textContent=item.description;row.append(desc);
const v=document.createElement('select');v.setAttribute('aria-label','Preferred voice for '+item.name);for(const n of voiceNames)v.add(new Option(n||'No voice assigned',n));v.value=item.voice||'';v.onchange=()=>work(async()=>{const voice=v.value;await mutate((old,store)=>{const current=old.find(x=>x.key===item.key);if(!current)throw Error('Character no longer exists.');store.put({...current,voice});});rows=await readAll();render();msg('Voice preference saved.');});row.append(v);
const remove=document.createElement('button');remove.type='button';remove.className='secondary';remove.textContent='Remove master copy';remove.onclick=()=>{if(confirm('Remove '+item.name+' from the master library? Existing project profiles remain unchanged.'))void work(async()=>{await mutate((old,store)=>store.delete(item.key));rows=await readAll();render();msg('Master copy removed.');});};row.append(remove);list.append(row);
}
q('count').textContent=rows.length+' / '+MAX+' reusable characters • '+(JSON.stringify(rows).length*2/1048576).toFixed(2)+' MB of profile data.';
if(!rows.length){const p=document.createElement('p');p.className='hint';p.textContent='No master characters yet. Save your current movie cast or import a package.';list.append(p);}
controls();
}
function report(r){msg(r.count+' character(s) saved. '+r.skipped+' existing name(s) skipped.');}
q('capture').onclick=()=>work(async()=>{
if(!characters.length)throw Error('Add character profiles to your movie first.');
const list=characters.map(c=>cleanProfile({name:c.name,description:c.description,image:c.image||'',voice:voiceNames.includes(c.voice)?c.voice:''}));
report(await appendProfiles(list));
});
q('import').onchange=()=>{const file=q('import').files[0];if(!file)return;void work(async()=>{try{if(file.size>CAP)throw Error('Character package is too large.');const list=parsePackage(await file.text());for(const c of list){if(c.image){const im=new Image();im.src=c.image;try{await im.decode();}catch(e){throw Error('Invalid reference image: '+c.name);}}}report(await appendProfiles(list));}finally{q('import').value='';}});};
q('add').onclick=()=>work(async()=>{
const name=q('name').value,description=q('description').value,voice=q('voice').value,f=q('image').files[0];let image='';
if(f){if(f.size>20*1024*1024)throw Error('Choose an image under 20 MB.');const url=URL.createObjectURL(f);try{const im=new Image();im.src=url;await im.decode();const scale=Math.min(1,640/Math.max(im.naturalWidth,im.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(im.naturalWidth*scale));canvas.height=Math.max(1,Math.round(im.naturalHeight*scale));canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);image=canvas.toDataURL('image/jpeg',.72);}finally{URL.revokeObjectURL(url);}}
const r=await appendProfiles([cleanProfile({name,description,voice,image})]);report(r);if(r.count){for(const k of ['name','description','image','voice'])q(k).value='';}
});
q('all').onclick=()=>{selected=new Set(rows.map(x=>x.key));render();};q('none').onclick=()=>{selected.clear();render();};
function exportRows(list){if(!list.length)return;download('Luminosa-Character-Library.json',JSON.stringify({format:FORMAT,version:VERSION,characters:list.map(({name,description,image,voice})=>({name,description,image,voice}))},null,2),'application/json');msg('Character package prepared. Save the JSON file to Files. It contains reference images; share only with people you trust.');}
q('export').onclick=()=>exportRows(rows);q('export-selected').onclick=()=>exportRows(rows.filter(x=>selected.has(x.key)));
q('use').onclick=()=>work(async()=>{
if(characterEditing>=0||imageBusy||document.getElementById('characterName').value.trim()||document.getElementById('characterDescription').value.trim()||referenceImage)throw Error('Finish or cancel the current character edit first.');
const existing=new Set(characters.map(c=>nameKey(c.name))),requested=rows.filter(x=>selected.has(x.key)),added=requested.filter(x=>!existing.has(x.key)).map(({name,description,image,voice})=>({name,description,image,voice}));
if(!added.length){msg('All selected names are already in this movie. No profiles changed.');return;}
if(characters.length+added.length>30)throw Error('Use at most 30 character profiles per movie to limit local project size.');
const title=document.getElementById('title').value||'Untitled project';
if(!confirm('Add '+added.length+' character(s) to '+title+'? Existing names will be kept.'))return;
const nextCharacters=characters.concat(added);
const nextProjects={...projects,[id]:JSON.parse(JSON.stringify({...data(),characters:nextCharacters}))};
try{localStorage.setItem('luminosaV3',JSON.stringify({projects:nextProjects,id}));}catch(e){throw Error('Project storage is full or unavailable. No characters were added. Export a project backup and reduce unused profiles first.');}
characters=nextCharacters;projects=nextProjects;renderProject();document.getElementById('lv6-refresh')?.click();document.getElementById('l71-refresh')?.click();msg(added.length+' character(s) added to '+title+'. '+(requested.length-added.length)+' existing name(s) kept.');
});

const castPanel=document.createElement('section');castPanel.id='l76-cast';
castPanel.innerHTML='<h2>AI Cast Director — V7.6 Beta</h2><p class="hint">Discover known names and dialogue speakers from the current movie script and scenes. This is a local rule-based scan, not full AI story understanding. Review proposed characters and edit their appearance before generating portraits. Existing character designs are reused.</p><label>Optional extra cast instructions<textarea id="l76-extra" placeholder="Character: Mira | adult explorer, green coat, curly hair | Bella" maxlength="20000"></textarea></label><button id="l76-scan" type="button">Discover cast from current movie</button><div id="l76-plan"></div><label><input id="l76-consent" type="checkbox" style="width:auto"> I approve sending the displayed new portrait prompts to the public AI image provider.</label><button id="l76-run" type="button">Create missing character portraits</button><button id="l76-stop" class="secondary" type="button" disabled>Stop after current portrait</button><p class="hint">Keep the app open. New portraits save individually to the master library; existing designs are not overwritten. Review images before adding them to your movie. Free provider quotas may interrupt generation.</p><a href="https://huggingface.co/spaces/black-forest-labs/FLUX.1-schnell" target="_blank" rel="noopener noreferrer">Open official image generator</a><button id="l76-use" class="secondary" type="button">Select discovered cast in master library</button><p id="l76-status" role="status" aria-live="polite">Discover the cast to begin.</p>';
panel.before(castPanel);
const cq=k=>document.getElementById('l76-'+k),cm=t=>cq('status').textContent=t;
let plan=[],castProject='',castStyle='',castRunning=false,castStop=false;
function known(){const m=new Map();for(const c of [...rows,...characters])m.set(castKey(c.name),c);return [...m.values()];}
function drawCast(){
const box=cq('plan');box.replaceChildren();const existing=known();
for(const p of plan){
const old=existing.find(c=>castKey(c.name)===castKey(p.name));const row=document.createElement('div');row.className='item';
const label=document.createElement('label'),ch=document.createElement('input');ch.type='checkbox';ch.style.width='auto';ch.checked=p.selected;ch.disabled=castRunning;ch.onchange=()=>{p.selected=ch.checked;cq('consent').checked=false;};label.append(ch,document.createTextNode(' '+p.name+(old?' — existing profile':' — new portrait')));row.append(label);
if(!old){const desc=document.createElement('textarea'),preview=document.createElement('p');desc.value=p.description;desc.maxLength=4000;desc.disabled=castRunning;desc.oninput=()=>{p.description=desc.value;cq('consent').checked=false;preview.textContent=castPrompt(p,castStyle);};row.append(desc);preview.className='hint';preview.textContent=castPrompt(p,castStyle);row.append(preview);}
else{const desc=document.createElement('p');desc.className='hint';desc.textContent=old.description;row.append(desc);}
box.append(row);
}
for(const k of ['scan','extra','run','use','consent'])cq(k).disabled=castRunning||!db||(['run','use','consent'].includes(k)&&(!plan.length||String(id)!==castProject));cq('stop').disabled=!castRunning||castStop;
}
cq('scan').onclick=()=>{if(busy||castRunning||!db)return;castProject=String(id);castStyle=document.getElementById('style').value;plan=findCast([document.getElementById('script').value,...scenes.map(s=>s.description),cq('extra').value].join('\n').slice(0,65000),known(),castStyle);cq('consent').checked=false;drawCast();cm(plan.length?plan.length+' proposed characters. Review and edit before authorizing.':'No names found. Add Character: Name | appearance lines and scan again.');};
cq('extra').oninput=()=>{cq('consent').checked=false;};
cq('stop').onclick=()=>{castStop=true;cq('stop').disabled=true;cm('Stopping after current portrait.');};
async function portraitData(blob){const url=URL.createObjectURL(blob);try{const im=new Image();im.src=url;await im.decode();const scale=Math.min(1,640/Math.max(im.naturalWidth,im.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(im.naturalWidth*scale));canvas.height=Math.max(1,Math.round(im.naturalHeight*scale));canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.78);}finally{URL.revokeObjectURL(url);}}
cq('run').onclick=async()=>{
if(busy||castRunning||!db||String(id)!==castProject)return;
if(!cq('consent').checked){cm('Approve the displayed portrait prompts first.');return;}
const pending=plan.filter(p=>p.selected&&!known().some(c=>castKey(c.name)===castKey(p.name)));
if(!pending.length){cm('All selected profiles already exist.');return;}
if(pending.length>8){cm('Select up to 8 new characters per batch.');return;}
if(!window.LuminosaImageEngine?.generate){cm('Image engine unavailable; use the official demo.');return;}
try{pending.forEach(p=>cleanProfile({...p,image:''}));}catch(e){cm(e.message);return;}
castRunning=true;busy=true;castStop=false;cq('consent').checked=false;controls();drawCast();let n=0;
try{for(const p of pending){if(castStop||String(id)!==castProject||document.visibilityState==='hidden')break;if(known().some(c=>castKey(c.name)===castKey(p.name)))continue;cm('Generating '+p.name+' ('+(n+1)+' of '+pending.length+'). Keep app visible.');const result=await window.LuminosaImageEngine.generate(castPrompt(p,castStyle),true);if(String(id)!==castProject)throw Error('Project changed.');const image=await portraitData(result.blob);if(String(id)!==castProject)throw Error('Project changed.');const saved=await appendProfiles([cleanProfile({...p,image})]);n+=saved.count;drawCast();}cm(n+' new portraits saved. Review in Master Character Library. '+(n<pending.length?'Authorize again to resume.':'Select discovered cast below.'));}
catch(e){cm('Generation stopped: '+(e.name==='AbortError'?'Provider timed out.':e.message)+' '+n+' portraits saved. No automatic retries.');}
finally{castRunning=false;busy=false;castStop=false;controls();drawCast();}
};
cq('use').onclick=()=>{if(busy||String(id)!==castProject)return;const keys=new Set(plan.filter(p=>p.selected).map(p=>castKey(p.name)));selected=new Set(rows.filter(c=>keys.has(castKey(c.name))).map(c=>c.key));render();panel.scrollIntoView({behavior:'smooth',block:'start'});msg(selected.size+' master profiles selected. Review and add to current movie.');};
document.addEventListener('click',()=>queueMicrotask(()=>{if(!castRunning&&castProject&&castProject!==String(id)){plan=[];castProject='';cq('consent').checked=false;drawCast();cm('Project changed. Discover the new cast.');}}));
drawCast();

function renderProject(){windowLuminosaRender();refresh();status('Project saved on this device.');}
const windowLuminosaRender=()=>globalProjectRender();
controls();
(async()=>{try{
db=await new Promise((resolve,reject)=>{const r=indexedDB.open('luminosa-master-characters-v75',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('characters'))r.result.createObjectStore('characters',{keyPath:'key'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('Storage unavailable'));r.onblocked=()=>reject(Error('Storage blocked'));});
rows=await readAll();render();msg('Master library ready.');
}catch(e){db=null;msg('Master library storage unavailable. Existing movie profiles are unchanged.');}finally{busy=false;controls();drawCast();}})();
}
const globalProjectRender=()=>render();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
