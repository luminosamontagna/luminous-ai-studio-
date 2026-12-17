/* Luminosa V6.9 — two production modes, local script planner */
(()=>{
'use strict';
function planScenes(source,seconds){
const text=String(source).trim();
if(!text||text.length>40000)throw Error('Enter a story of 1–40,000 characters.');
if(!Number.isInteger(seconds)||seconds<15||seconds>180)throw Error('Choose a target duration of 15–180 seconds.');
const lines=text.split(/\r?\n/);
const groups=[];let group=null;
const heading=/^(?:#{1,6}\s*)?(?:\*\*)?(?:scene|shot)\s+\d+\s*(?:[:.\-–—]\s*|\s+)?(.*?)(?:\*\*)?$/i;
for(const line of lines){
const m=line.trim().match(heading);
if(m){group={title:m[1].trim()||'Scene '+(groups.length+1),body:[]};groups.push(group);}
else{if(!group){group={title:'Opening',body:[]};groups.push(group);}group.body.push(line);}
}
let units;
const explicit=lines.some(l=>heading.test(l.trim()));
if(explicit){units=groups.map(g=>({title:g.title,description:g.body.join('\n').trim()})).filter(g=>g.description);}
else{
const paragraphs=text.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean);
units=paragraphs.map((description,i)=>({title:'Scene '+(i+1),description}));
if(units.length===1){const sentences=text.match(/[^.!?]+(?:[.!?]+|$)/g)||[text];const size=Math.max(1,Math.ceil(sentences.length/Math.min(6,Math.ceil(seconds/15))));if(sentences.length>1){units=[];for(let i=0;i<sentences.length;i+=size)units.push({title:'Scene '+(units.length+1),description:sentences.slice(i,i+size).join('').trim()});}}
}
if(!units.length)throw Error('Add scene descriptions beneath the headings.');
if(units.length>30||units.length>seconds)throw Error('Too many scene blocks. Use no more than 30 and at least one second per scene.');
const n=units.length,weights=units.map(u=>Math.max(1,u.description.split(/\s+/).length)),total=weights.reduce((a,b)=>a+b,0);
const quotas=weights.map(w=>(seconds-n)*w/total),durations=quotas.map(q=>1+Math.floor(q));
let remain=seconds-durations.reduce((a,b)=>a+b,0);
const rank=quotas.map((q,i)=>({i,r:q-Math.floor(q)})).sort((a,b)=>b.r-a.r||a.i-b.i);
for(let i=0;i<remain;i++)durations[rank[i].i]++;
return units.map((u,i)=>({title:u.title,description:u.description,duration:durations[i],camera:'Automatic cinematic',effects:'',voice:''}));
}
function mount(){
const main=document.querySelector('main');if(!main||document.getElementById('l69-home'))return;
const old=main.firstElementChild;
const home=document.createElement('section');home.id='l69-home';
home.innerHTML='<h2>Welcome to Luminosa</h2><p class="hint">One independent studio. Two production experiences.</p><div class="l69-modes"><button id="l69-quick" type="button" aria-pressed="false"><strong>Quick Movie Mode</strong><span>Story → scene plan → production</span></button><button id="l69-pro" type="button" aria-pressed="true"><strong>Professional Studio</strong><span>Direct every production stage</span></button></div><p id="l69-current" class="hint" role="status"></p>';
const quick=document.createElement('section');quick.id='l69-quick-panel';quick.hidden=true;
quick.innerHTML='<h2>Quick Movie — Story Director</h2><p class="hint">Prepare an editable production plan locally from scene headings or paragraphs. This is a rule-based planner, not generative AI. No upload, model or payment required. Video and voice generation are separate steps.</p><label>Movie title<input id="l69-title" maxlength="180"></label><label>Story or complete script<textarea id="l69-story" rows="10" maxlength="40000" placeholder="Paste your story or script with Scene 1, Scene 2 headings..."></textarea></label><div class="row"><button class="secondary" type="button" id="l69-load">Load current project script</button><button class="secondary" type="button" id="l69-example">Load Episode 6 example</button></div><label>Target movie duration<select id="l69-duration"><option value="15">15 seconds</option><option value="30">30 seconds</option><option value="60">1 minute</option><option value="90">90 seconds</option><option value="120">2 minutes</option><option value="180">3 minutes</option></select></label><label>Visual style<select id="l69-style"></select></label><label>Aspect ratio<select id="l69-ratio"></select></label><p id="l69-cast" class="hint"></p><button class="secondary" id="l69-characters" type="button">Manage project characters</button><button id="l69-plan" type="button">Prepare scene plan</button><div id="l69-preview"></div><div class="row"><button id="l69-append" type="button" disabled>Append planned scenes</button><button id="l69-replace" class="secondary" type="button" disabled>Replace scene plan</button></div><p id="l69-status" role="status" aria-live="polite"></p><p class="hint">Planned duration is a target, not a rendered movie length. Current AI video provider creates short clips; assemble multiple clips in the movie timeline.</p>';
const pro=document.createElement('section');pro.id='l69-pro-panel';
pro.innerHTML='<h2>Professional Production Studios</h2><p class="hint">Choose a stage. All existing tools are preserved. Planned tools will be added as their engines become available.</p><div id="l69-grid" class="l69-grid"></div>';
main.prepend(home,quick,pro);
const q=k=>document.getElementById('l69-'+k);
const css=document.createElement('style');css.textContent='#l69-home button span,#l69-grid button span{display:block;font-size:12px;font-weight:400;line-height:1.4;margin-top:6px}.l69-modes,.l69-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.l69-modes button,.l69-grid button{text-align:left;margin:0;min-height:86px;overflow-wrap:anywhere}.l69-modes button[aria-pressed="false"],.l69-grid button{background:#292e38;color:white;border:1px solid #434853}.l69-grid button strong{color:#e7c65a;display:block}.l69-grid button:disabled{opacity:.65}#l69-quick-panel[hidden],#l69-pro-panel[hidden],main>section[hidden]{display:none!important}#l69-preview .item{white-space:pre-wrap}#l69-quick-panel textarea{min-height:180px}';
document.head.append(css);
const advanced=Array.from(main.children).filter(n=>n.tagName==='SECTION'&&![home,quick,pro].includes(n));
if(old&&old.querySelector('h2')?.textContent==='Production shortcuts')old.hidden=true;
const stages=[
['Script Studio','Write and save your movie','script'],
['Character Studio','Manage appearance and references','characterName'],
['Master Character Library','Reuse and import character profiles','l75-library'],
['AI Cast Director','Discover story cast and create portraits','l76-cast'],
['Scene Director','Plan shots and camera directions','sceneTitle'],
['AI Visual Studio','Text-to-image beta, storyboard and AI clips','luminosa-v6'],
['Hybrid Director','Queue and save approved AI video shots','l74-queue'],
['Voice Studio','Generate character voices and dialogue','l63'],
['Speaking Character Studio','Test audio-driven facial animation','l77'],
['Audio & Music Studio','Import music and mix dialogue','l61-music'],
['Movie Editor','Arrange clips in your timeline','lv6-list'],
['Render Studio','Check duration, add credits and export','l61-export'],
['Media Library','Save and reuse local media','l66'],
['Publishing Studio','Prepare your exported file for release','l69-publish'],
['Project Library','Open and back up project files','library'],
['Lip Synchronization','Planned — not yet implemented',null]];
function mode(which){
const isQuick=which==='quick';
quick.hidden=!isQuick;pro.hidden=isQuick;
q('quick').setAttribute('aria-pressed',String(isQuick));q('pro').setAttribute('aria-pressed',String(!isQuick));
advanced.forEach(n=>{n.hidden=isQuick||n===old;});
if(isQuick)sync(false);else q('current').textContent='Professional mode • '+(document.getElementById('title')?.value||'Untitled project');
}
function jump(target){
mode('pro');const node=document.getElementById(target);
if(node)node.closest('section')?.scrollIntoView({behavior:'smooth',block:'start'});
else q('current').textContent='This production stage is unavailable in this browser.';
}
for(const [name,desc,target] of stages){const b=document.createElement('button');b.type='button';const title=document.createElement('strong'),caption=document.createElement('span');title.textContent=name;caption.textContent=desc;b.append(title,caption);b.disabled=!target;if(target)b.onclick=()=>jump(target);q('grid').append(b);}
const publishing=document.createElement('section');publishing.id='l69-publish';
publishing.innerHTML='<h2>Publishing Studio — Release Preparation</h2><p class="hint">Export your movie in Render Studio first. Save the completed file on this device, review it, then upload it yourself. No automatic posting, account connection or guaranteed audience reach.</p><label>Release title<input id="l69-release-title"></label><label>Release description<textarea id="l69-release-description"></textarea></label><button type="button" id="l69-release-fill">Use current project title</button><button class="secondary" type="button" id="l69-release-copy">Copy release title and description</button><div class="row"><a href="https://studio.youtube.com/" target="_blank" rel="noopener noreferrer">YouTube Studio</a><a href="https://www.tiktok.com/upload" target="_blank" rel="noopener noreferrer">TikTok Upload</a><a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">Instagram</a><a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer">Facebook</a></div><p id="l69-release-status" class="hint" role="status"></p>';
main.append(publishing);advanced.push(publishing);
q('release-fill').onclick=()=>{q('release-title').value=document.getElementById('title').value;q('release-status').textContent='Project title loaded. Write your release description.';};
q('release-copy').onclick=async()=>{const text=q('release-title').value+'\n\n'+q('release-description').value;try{await navigator.clipboard.writeText(text);q('release-status').textContent='Release text copied.';}catch(e){q('release-status').textContent='Clipboard unavailable. Select and copy the fields manually.';}};
for(const key of ['style','ratio'])for(const option of document.getElementById(key).options)q(key).add(new Option(option.text,option.value));
let prepared=null,sourceProject=null,loadedProject=null;
function invalidate(){prepared=null;sourceProject=null;q('preview').replaceChildren();q('append').disabled=true;q('replace').disabled=true;}
function sync(force){const project=String(id);if(force||loadedProject!==project){q('title').value=document.getElementById('title').value;q('story').value=document.getElementById('script').value;q('style').value=document.getElementById('style').value;q('ratio').value=document.getElementById('ratio').value;loadedProject=project;invalidate();}q('cast').textContent='Current cast: '+(characters.map(c=>c.name).join(', ')||'No characters yet. Add references in Character Studio.');q('current').textContent='Quick mode • '+(document.getElementById('title').value||'Untitled project');}
q('quick').onclick=()=>mode('quick');q('pro').onclick=()=>mode('pro');q('characters').onclick=()=>jump('characterName');
q('load').onclick=()=>{if(q('story').value.trim()&&q('story').value!==document.getElementById('script').value&&!confirm('Replace the unsaved story in Quick Movie Mode with the current project script?'))return;sync(true);};
q('example').onclick=()=>{if(q('story').value.trim()&&!confirm('Replace only the Quick Movie draft text? Your saved project is unchanged until you apply a plan.'))return;q('title').value='Paco & Liliy — Episode 6: The Secret of the Dinosaur Egg';q('duration').value='60';q('style').value='Photorealistic Cinematic';q('ratio').value='9:16 Vertical';q('story').value=['Scene 1: After the storm\nNoah’s ark rests on the mountains of Ararat. Paco and Liliy watch from their silver saucer as sunlight breaks through the clouds.','Scene 2: Ham’s secret\nInside a quiet chamber, Ham uncovers a large egg hidden beneath a blanket. Paco and Liliy notice movement.','Scene 3: A new life\nThe egg cracks and a baby dinosaur emerges. Ham gently reassures the creature. Liliy whispers, “It is a baby dinosaur!”','Scene 4: A mysterious departure\nIn the distance a surviving Nephilim spacecraft rises beyond the mountains. Paco and Liliy prepare to follow it.'].join('\n\n');invalidate();q('status').textContent='Example loaded into the draft. Prepare and review the scene plan.';};
for(const key of ['title','story','duration','style','ratio'])q(key).addEventListener('input',invalidate);
q('plan').onclick=()=>{invalidate();try{prepared=planScenes(q('story').value,Number(q('duration').value));sourceProject=String(id);for(const [i,s] of prepared.entries()){const row=document.createElement('div');row.className='item';row.textContent=(i+1)+'. '+s.title+' — '+s.duration+' s\n'+s.description;q('preview').append(row);}q('append').disabled=false;q('replace').disabled=false;q('status').textContent=prepared.length+' scenes • '+prepared.reduce((sum,s)=>sum+s.duration,0)+' seconds planned. Review before applying.';}catch(e){q('status').textContent=e.message;}};
function apply(replace){if(!prepared||sourceProject!==String(id)){invalidate();q('status').textContent='Project changed. Prepare a fresh scene plan.';return;}if(editing>=0){q('status').textContent='Finish the existing scene edit in Professional Studio first.';return;}if(replace&&scenes.length&&!confirm('Replace '+scenes.length+' existing planned scenes? Your media and character profiles are not changed. Export a backup first if needed.'))return;if(!replace&&scenes.length&&!confirm('Append '+prepared.length+' scenes to the current plan?'))return;document.getElementById('title').value=q('title').value.trim()||document.getElementById('title').value;document.getElementById('script').value=q('story').value;document.getElementById('style').value=q('style').value;document.getElementById('ratio').value=q('ratio').value;document.getElementById('quality').value='720p HD';scenes=replace?prepared.map(s=>({...s})):scenes.concat(prepared.map(s=>({...s})));render();save();document.getElementById('lv6-refresh')?.click();const ratio={'9:16 Vertical':'720,1280','16:9 Widescreen':'1280,720','1:1 Square':'720,720'}[q('ratio').value];const output=document.getElementById('lv6-ratio');if(output&&ratio){output.value=ratio;output.dispatchEvent(new Event('change',{bubbles:true}));}invalidate();q('status').textContent='Scene plan applied. '+document.getElementById('status').textContent;const message=q('status').textContent;mode('pro');q('current').textContent=message;document.getElementById('sceneTitle').closest('section').scrollIntoView({behavior:'smooth'});}
q('append').onclick=()=>apply(false);q('replace').onclick=()=>apply(true);
mode('pro');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
