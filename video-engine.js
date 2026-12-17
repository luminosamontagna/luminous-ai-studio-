/* Luminosa Studio 6.0 Beta */
(() => {
'use strict';
const base='https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space';
const api=base+'/gradio_api';
async function generate(image,prompt,duration,consent){
if(!consent)throw Error('Confirm upload permission first.');
if(!(image instanceof Blob)||!image.size||!['image/jpeg','image/png','image/webp'].includes(image.type)||image.size>10000000)throw Error('Choose a JPG, PNG or WebP under 10 MB.');
if(!prompt.trim())throw Error('Enter a short motion prompt.');
const controller=new AbortController();
const timer=setTimeout(()=>controller.abort(),240000);
async function request(path,options={}){
const r=await fetch(api+path,{...options,credentials:'omit',signal:controller.signal});
if(!r.ok)throw Error('Provider HTTP '+r.status);
return r;
}
try{
const form=new FormData();
form.append('files',image,image.name||'reference.jpg');
const files=await(await request('/upload',{method:'POST',body:form})).json();
if(!Array.isArray(files)||typeof files[0]!=='string')throw Error('Image upload failed.');
const job=await(await request('/call/generate_video',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[{path:files[0],meta:{_type:'gradio.FileData'}},prompt.trim(),4,'blurry, flickering, distorted anatomy, watermark, inconsistent character',Math.min(5,Math.max(0.5,Number(duration)||2)),1,1,42,true]})})).json();
if(typeof job.event_id!=='string')throw Error('No job ID returned.');
const stream=await(await request('/call/generate_video/'+encodeURIComponent(job.event_id))).text();
for(const block of stream.split(/\r?\n\r?\n/)){
const event=block.match(/^event:\s*(.+)$/m)?.[1].trim();
const data=block.split(/\r?\n/).filter(s=>s.startsWith('data:')).map(s=>s.slice(5).trim()).join('\n');
if(event==='error')throw Error('Provider rejected the request or GPU quota is unavailable.');
if(event!=='complete')continue;
const output=JSON.parse(data)[0];
const file=output?.video||output;
if(!file?.url&&!file?.path)throw Error('No video returned.');
const link=new URL(file.url||api+'/file='+encodeURIComponent(file.path),base);
if(link.origin!==base||!link.pathname.startsWith('/gradio_api/file='))throw Error('Unexpected video URL.');
return link.href;
}
throw Error('No completed video returned.');
}finally{clearTimeout(timer);}
}
window.LuminosaVideoEngine={generate};
function mount(){
if(document.getElementById('luminosa-v6'))return;
const panel=document.createElement('section');
panel.id='luminosa-v6';
panel.innerHTML=`<h2>AI Visual Studio — V7.4 Beta</h2>
<p class="hint">Experimental silent clips (0.5-5 seconds). Public Hugging Face provider; authentication, GPU quota and availability may prevent generation. No payment or API token is requested. Use family-friendly prompts and authorized, non-sensitive images.</p>
<label>Saved character reference<select id="lv6-character"></select></label>
<button class="secondary" id="lv6-refresh" type="button">Refresh characters and scenes</button>
<label>Or upload an image<input id="lv6-image" type="file" accept="image/jpeg,image/png,image/webp"></label>
<img id="lv6-thumb" class="reference" alt="Selected reference" hidden style="max-height:160px">
<label>Scene<select id="lv6-scene"></select></label>
<button class="secondary" id="lv6-use" type="button">Use selected scene as motion prompt</button>
<label>Motion prompt<textarea id="lv6-prompt" placeholder="Describe movement in a single short shot."></textarea></label>
<label>Duration (seconds)<input id="lv6-duration" type="number" min="0.5" max="5" step="0.1" value="2"></label><button class="secondary" id="lv6-queue-add" type="button">Add current shot to production queue</button><p id="lv6-queue-add-status" class="hint" role="status"></p>
<label><input id="lv6-consent" type="checkbox" style="width:auto"> I authorize sending this selected image and prompt to the third-party provider.</label>
<label><input id="lv6-auto-save" type="checkbox" style="width:auto" checked> Automatically add and save successful AI clips to the shared movie timeline on this device</label><p class="hint">Keep the app open until local saving is confirmed. Turn this off if you want to review clips before adding them. Download important videos as backups.</p><button id="lv6-generate" type="button">Generate Test Video</button>
<p id="lv6-status" role="status" aria-live="polite">Ready for a test.</p>
<video id="lv6-video" controls playsinline hidden></video>
<a id="lv6-download" hidden target="_blank" rel="noopener noreferrer">Open / Save Generated Video</a>
<button id="lv6-add-generated" class="secondary" type="button" hidden>Add generated clip to timeline</button><p id="lv6-auto-status" class="hint" role="status" aria-live="polite"></p><button id="lv6-open-timeline" class="secondary" type="button">Open movie timeline</button>
<details open><summary>Local cinematic camera motion</summary><label>Camera motion<select id="lv6-motion-style"><option value="in">Slow push in</option><option value="out">Slow pull back</option><option value="left">Pan left</option><option value="right">Pan right</option><option value="up">Tilt up</option><option value="down">Tilt down</option><option value="still">Static shot</option></select></label><label>Local shot length (2–15 seconds)<input id="lv6-motion-length" type="number" min="2" max="15" step="1" value="5"></label><button id="lv6-local-motion" class="secondary" type="button">Create local motion clip (no AI or upload)</button><p class="hint">Renders a still image with a virtual camera move, then adds the silent shot to the timeline. This is not AI character animation or lip sync. Keep the app visible.</p></details><p><a href="https://huggingface.co/spaces/zerogpu-aoti/wan2-2-fp8da-aoti-faster" target="_blank" rel="noopener noreferrer">Open provider demo if direct generation fails</a></p>`;
const voice=document.createElement('section');
voice.innerHTML=`<h2>Voice &amp; Captions - V5</h2>
<p class="hint">Preview narration using voices available in your browser. Playback only, not audio export. Caption times are based on planned scene durations.</p>
<label>Narration or dialogue<textarea id="lv6-narration" placeholder="Type or paste your narration"></textarea></label>
<button id="lv6-use-script" class="secondary" type="button">Copy movie script</button>
<label>Available voice<select id="lv6-voice"></select></label>
<label>Speech speed<input id="lv6-rate" type="number" min="0.5" max="2" step="0.1" value="1"></label>
<div class="row"><button id="lv6-speak" type="button">Preview voice</button><button id="lv6-stop" class="secondary" type="button">Stop voice</button></div>
<button id="lv6-srt" type="button">Export planned scene captions (.srt)</button>
<p id="lv6-voice-status" role="status"></p>`;
const timeline=document.createElement('section');
timeline.innerHTML=`<h2>Movie Timeline - V7.4 Beta</h2>
<p class="hint">Import short clips, arrange them and export a silent combined video if your browser supports recording. Clips and their order save locally in this browser when storage is available. This is one shared movie draft, not a separate timeline for each project. Keep original files as backups. Export is 720p, not 4K, without audio or captions. Keep the app visible during export.</p>
<p id="lv6-storage-status" role="status" aria-live="polite">Opening local clip storage...</p><label>Add local video clips<input id="lv6-clips" type="file" accept="video/*" multiple></label><div id="lv6-list"></div>
<video id="lv6-play" controls playsinline hidden></video>
<button id="lv6-play-all" class="secondary" type="button">Play timeline in order</button>
<label>Output aspect ratio<select id="lv6-ratio"><option value="720,1280">9:16 vertical</option><option value="1280,720">16:9 widescreen</option><option value="720,720">1:1 square</option></select></label>
<button id="lv6-inspect" class="secondary" type="button">Check timeline duration</button><p id="lv6-inspect-status" class="hint" role="status">Check clip lengths before exporting.</p><button id="lv6-export" type="button">Export silent combined video</button>
<button id="lv6-cancel" class="secondary" type="button" disabled>Cancel export</button>
<p id="lv6-timeline-status" role="status" aria-live="polite"></p>
<video id="lv6-output" controls playsinline hidden></video>
<a id="lv6-output-link" hidden>Download combined video</a>`;
const preview=document.getElementById('videoFile')?.closest('section');
if(preview){preview.before(panel,voice,timeline);const note=preview.querySelector('p');if(note)note.textContent='Preview local videos here. AI and timeline previews are above.';}
else(document.querySelector('main')||document.body).append(panel,voice,timeline);
const style=document.createElement('style');
style.textContent='#luminosa-v6 [hidden],main [id^="lv6-"][hidden]{display:none!important}main a[id^="lv6-"]{color:#e7c65a;overflow-wrap:anywhere}main button:disabled{opacity:.55}';
document.head.append(style);
const header=document.querySelector('header');
if(header)for(const n of header.childNodes)if(n.nodeType===3)n.textContent=n.textContent.replace(/Version [\d.]+(?: Beta)?/,'Version 7.7 Beta');
const el=k=>document.getElementById('lv6-'+k);
const image=el('image'),prompt=el('prompt'),consent=el('consent'),choice=el('character'),sceneChoice=el('scene'),thumb=el('thumb');
let refs=[],shotRefs=[],thumbnailURL='',lastVideo='',clipList=[],playbackIndex=-1,playing=false,exportCancel=false,exporting=false,outURL='',projectKey='',lastJob=null,copyingGenerated=false,generatingVideo=false,localVideoURL='',batchActive=false;
function currentProject(){return typeof id==='undefined'?'':String(id);}
function clearResult(){lastVideo='';lastJob=null;if(localVideoURL)URL.revokeObjectURL(localVideoURL);localVideoURL='';el('auto-status').textContent='';el('video').pause();el('video').removeAttribute('src');el('video').load();el('video').hidden=true;el('download').hidden=true;el('download').removeAttribute('href');el('download').removeAttribute('download');el('add-generated').hidden=true;}
function showThumb(){if(thumbnailURL)URL.revokeObjectURL(thumbnailURL);thumbnailURL='';const ref=choice.value!==''?refs[Number(choice.value)]:null;if(ref)thumb.src=ref.image;else if(image.files[0]){thumbnailURL=URL.createObjectURL(image.files[0]);thumb.src=thumbnailURL;}else thumb.removeAttribute('src');thumb.hidden=!thumb.hasAttribute('src');consent.checked=false;}
function refresh(){refs=typeof characters!=='undefined'&&Array.isArray(characters)?characters.filter(c=>typeof safeImage==='function'&&safeImage(c.image)).map(c=>({name:c.name,image:c.image})):[];shotRefs=typeof scenes!=='undefined'&&Array.isArray(scenes)?scenes.map(s=>({...s})):[];choice.replaceChildren(new Option('Upload a separate image',''));refs.forEach((c,i)=>choice.add(new Option(c.name,String(i))));sceneChoice.replaceChildren(new Option('Write your own motion prompt',''));shotRefs.forEach((s,i)=>sceneChoice.add(new Option(`${i+1}. ${s.title}`,String(i))));showThumb();}
function resetProject(){if(projectKey===currentProject())return;projectKey=currentProject();image.value='';prompt.value='';el('narration').value='';clearResult();refresh();el('status').textContent='Project changed. Choose a reference and motion prompt.';}
projectKey=currentProject();refresh();el('refresh').onclick=refresh;
document.addEventListener('click',()=>queueMicrotask(resetProject));document.getElementById('importer')?.addEventListener('change',()=>setTimeout(resetProject,500));
choice.onchange=()=>{if(choice.value!=='')image.value='';showThumb();};
image.onchange=()=>{if(image.files.length)choice.value='';showThumb();};
prompt.oninput=()=>{consent.checked=false;};
el('duration').oninput=()=>{consent.checked=false;};
el('use').onclick=()=>{const s=sceneChoice.value!==''?shotRefs[Number(sceneChoice.value)]:null;if(!s){el('status').textContent='Select a saved scene first.';return;}prompt.value=[s.description,s.camera,s.effects].filter(Boolean).join('\n');el('duration').value=Math.min(5,Math.max(.5,Number(s.duration)||2));consent.checked=false;};
el('open-timeline').onclick=()=>el('list').closest('section').scrollIntoView({behavior:'smooth',block:'start'});
el('generate').onclick=async()=>{
const btn=el('generate'),status=el('status'),project=currentProject();
if(generatingVideo||copyingGenerated||batchActive)return;
generatingVideo=true;btn.disabled=true;el('auto-save').disabled=true;updateGeneratedButton();
try{
if(!consent.checked)throw Error('Confirm upload permission first.');
const text=prompt.value,duration=el('duration').value,auto=el('auto-save').checked;
const ref=choice.value!==''?refs[Number(choice.value)]:null;
const selected=ref?await(await fetch(ref.image)).blob():image.files[0];
status.textContent='Submitting video test...';
const href=await generate(selected,text,duration,true);
if(project!==currentProject()){status.textContent='Project changed; result not attached. Open or save this completed result using the link below.';el('download').href=href;el('download').hidden=false;return;}
clearResult();lastVideo=href;lastJob={id:crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2),href,project};
el('video').src=href;el('video').hidden=false;el('download').href=href;el('download').hidden=false;el('add-generated').hidden=false;
status.textContent='Video returned. '+(auto?'Saving the completed clip locally...':'Save it before the link expires.');
if(auto)await saveGenerated(lastJob);
else el('auto-status').textContent='Automatic saving is off. Add this clip manually after review.';
}catch(e){status.textContent='Test failed: '+(e.name==='AbortError'?'Request timed out.':e.message)+'. '+(lastVideo?'Previous successful video is still available. ':'')+'No automatic retry. Try the provider demo; do not pay or enter a token.';}
finally{generatingVideo=false;btn.disabled=copyingGenerated;el('auto-save').disabled=false;consent.checked=false;updateGeneratedButton();}
};

const speech=window.speechSynthesis;let voices=[];
function updateVoices(){voices=speech?.getVoices()||[];el('voice').replaceChildren(new Option('Browser default',''));voices.forEach((v,i)=>el('voice').add(new Option(`${v.name} (${v.lang})`,String(i))));}
updateVoices();speech?.addEventListener('voiceschanged',updateVoices);
el('use-script').onclick=()=>{el('narration').value=document.getElementById('script')?.value||'';};
el('speak').onclick=()=>{const text=el('narration').value.trim(),status=el('voice-status');if(!speech||!window.SpeechSynthesisUtterance){status.textContent='Speech preview unavailable in this browser.';return;}if(!text){status.textContent='Enter narration first.';return;}speech.cancel();const utterance=new SpeechSynthesisUtterance(text);if(el('voice').value!=='')utterance.voice=voices[Number(el('voice').value)]||null;utterance.rate=Math.min(2,Math.max(.5,Number(el('rate').value)||1));utterance.onend=()=>status.textContent='Voice preview finished.';utterance.onerror=e=>status.textContent='Voice preview unavailable: '+e.error;speech.speak(utterance);status.textContent='Playing voice preview...';};
el('stop').onclick=()=>{speech?.cancel();el('voice-status').textContent='Stopped.';};
function stamp(ms){let t=Math.round(ms),h=Math.floor(t/3600000),m=Math.floor(t/60000)%60,s=Math.floor(t/1000)%60;return [h,m,s].map(x=>String(x).padStart(2,'0')).join(':')+','+String(t%1000).padStart(3,'0');}
el('srt').onclick=()=>{let ms=0;const list=typeof scenes!=='undefined'?scenes:[];const srt=list.map((s,i)=>{const start=ms;ms+=Math.max(1,Math.min(600,Number(s.duration)||10))*1000;return `${i+1}\n${stamp(start)} --> ${stamp(ms)}\n${String(s.description||'').replace(/\n{2,}/g,'\n')}\n`;}).join('\n');if(!srt){el('voice-status').textContent='Add a scene first.';return;}download('Luminosa-planned-captions.srt',srt,'text/plain');el('voice-status').textContent='Planned captions exported.';};
const player=el('play'),timelineStatus=el('timeline-status'),storageStatus=el('storage-status');
const clipLimit=100*1024*1024,totalLimit=250*1024*1024;
let timelineLoading=true,clipDB=null,storageReady=false;
function saveClips(){
if(!storageReady)return Promise.resolve(false);
const draft={clips:clipList.map(c=>({name:c.name,blob:c.blob,generatedId:c.generatedId||null})),ratio:el('ratio').value};
storageStatus.textContent='Saving movie timeline on this device...';
return new Promise(resolve=>{try{const tx=clipDB.transaction('drafts','readwrite');tx.objectStore('drafts').put(draft,'movie');tx.oncomplete=()=>{for(const c of clipList)if(draft.clips.some(d=>d.blob===c.blob))c.persisted=true;storageStatus.textContent='Movie timeline saved locally ('+draft.clips.length+' clips).';resolve(true);};tx.onabort=()=>{storageStatus.textContent='Movie timeline save failed. Keep your original videos.';resolve(false);};}catch(e){storageStatus.textContent='Movie timeline save failed. Keep your original videos.';resolve(false);}});
}
async function restoreClips(){
try{
if(!window.indexedDB)throw Error('Local storage unavailable');
clipDB=await new Promise((resolve,reject)=>{const q=indexedDB.open('luminosa-media-v65',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('drafts'))q.result.createObjectStore('drafts');};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Storage blocked'));});
const draft=await new Promise((resolve,reject)=>{const tx=clipDB.transaction('drafts','readonly'),q=tx.objectStore('drafts').get('movie');q.onsuccess=()=>resolve(q.result||{clips:[]});q.onerror=()=>reject(q.error);tx.onabort=()=>reject(tx.error);});
if(!Array.isArray(draft.clips)||draft.clips.length>30||draft.clips.some(c=>!(c.blob instanceof Blob)||!c.blob.size||c.blob.size>clipLimit)||draft.clips.reduce((n,c)=>n+c.blob.size,0)>totalLimit)throw Error('Saved movie draft invalid');
clipList=draft.clips.map(c=>({name:String(c.name),blob:c.blob,url:URL.createObjectURL(c.blob),generatedId:typeof c.generatedId==='string'?c.generatedId:null,persisted:true}));
if(['720,1280','1280,720','720,720'].includes(draft.ratio))el('ratio').value=draft.ratio;
storageReady=true;
storageStatus.textContent='Movie timeline saved locally ('+clipList.length+' clips).';
if(clipList.length)timelineStatus.textContent='Restored '+clipList.length+' saved clips in order.';
}catch(e){storageStatus.textContent='Local movie storage unavailable. Clips are temporary; keep original files.';}
finally{timelineLoading=false;renderClips();}
}
el('ratio').addEventListener('change',()=>{void saveClips();});
function cameraFrame(cw,ch,iw,ih,mode,t){t=Math.max(0,Math.min(1,t));const ease=t*t*(3-2*t);let zoom=1,px=.5,py=.5;if(mode==='in')zoom=1+.14*ease;else if(mode==='out')zoom=1.14-.14*ease;else if(['left','right','up','down'].includes(mode)){zoom=1.20;if(mode==='left')px=1-ease;if(mode==='right')px=ease;if(mode==='up')py=1-ease;if(mode==='down')py=ease;}const z=Math.max(cw/iw,ch/ih)*zoom,w=iw*z,h=ih*z;return{x:(cw-w)*px,y:(ch-h)*py,w,h};}
let motionBusy=false;
el('local-motion').onclick=async()=>{
if(motionBusy||timelineLoading||exporting||batchActive)return;
const btn=el('local-motion'),status=el('status');let url='',stream,rec,frame,timer;
motionBusy=true;btn.disabled=true;el('motion-length').disabled=true;el('motion-style').disabled=true;
try{
if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw Error('Local motion recording unsupported.');
const ref=choice.value!==''?refs[Number(choice.value)]:null;
const blob=ref?await(await fetch(ref.image)).blob():image.files[0];
if(!(blob instanceof Blob)||!blob.type.startsWith('image/')||!blob.size||blob.size>10000000)throw Error('Select an image under 10 MB.');
if(clipList.length>=30)throw Error('Timeline full.');
url=URL.createObjectURL(blob);const picture=new Image();
await new Promise((resolve,reject)=>{picture.onload=resolve;picture.onerror=()=>reject(Error('Cannot open image'));picture.src=url;});
const canvas=document.createElement('canvas');[canvas.width,canvas.height]=el('ratio').value.split(',').map(Number);
const ctx=canvas.getContext('2d'),seconds=Math.min(15,Math.max(2,Number(el('motion-length').value)||5)),motion=el('motion-style').value;
const mime=['video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime)throw Error('No compatible encoder.');
function draw(t){const g=cameraFrame(canvas.width,canvas.height,picture.naturalWidth,picture.naturalHeight,motion,t);ctx.fillStyle='black';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(picture,g.x,g.y,g.w,g.h);}
draw(0);stream=canvas.captureStream(24);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2500000});const chunks=[];
const done=new Promise((resolve,reject)=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onstop=()=>resolve(new Blob(chunks,{type:rec.mimeType||mime}));rec.onerror=e=>reject(e.error||Error('Recording failed'));});done.catch(()=>{});
rec.start(250);const start=performance.now();status.textContent='Creating motion clip. Keep the page visible.';
await new Promise((resolve,reject)=>{timer=setTimeout(()=>reject(Error('Motion recording timed out.')),seconds*1000+10000);function tick(now){const t=Math.min(1,(now-start)/(seconds*1000));draw(t);if(t>=1){clearTimeout(timer);resolve();}else frame=requestAnimationFrame(tick);}frame=requestAnimationFrame(tick);});
rec.stop();const clip=await done;if(!clip.size)throw Error('Empty clip');
addClip(clip,'Local-'+motion+'-'+(clipList.length+1)+(clip.type.includes('mp4')?'.mp4':'.webm'));await saveClips();timelineStatus.textContent='Local motion clip added.';status.textContent='Local motion clip ready in Movie Timeline. No image was uploaded.';
}catch(e){status.textContent='Local motion: '+e.message;}finally{clearTimeout(timer);cancelAnimationFrame(frame);if(rec&&rec.state!=='inactive')rec.stop();stream?.getTracks().forEach(t=>t.stop());if(url)URL.revokeObjectURL(url);motionBusy=false;btn.disabled=false;el('motion-length').disabled=false;el('motion-style').disabled=false;}
};
function stopPlayback(){playing=false;playbackIndex=-1;player.pause();player.removeAttribute('src');player.load();player.hidden=true;}
let checkingTimeline=false;
async function clipSeconds(url){
const v=document.createElement('video');v.preload='metadata';v.muted=true;v.playsInline=true;
try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>finish(Error('Clip metadata timed out.')),12000);function finish(e){clearTimeout(timer);v.onloadedmetadata=v.onerror=null;e?reject(e):resolve();}v.onloadedmetadata=()=>finish();v.onerror=()=>finish(Error('Cannot read clip metadata.'));v.src=url;});
if(!Number.isFinite(v.duration)||v.duration<=0)throw Error('Clip duration unavailable.');return v.duration;
}finally{v.removeAttribute('src');v.load();}
}
function renderClips(){const list=el('list');list.replaceChildren();clipList.forEach((c,i)=>{const row=document.createElement('div');row.className='item';const label=document.createElement('p');label.textContent=`${i+1}. ${c.name}`;row.append(label);const actions=document.createElement('div');actions.className='row';for(const [title,fn,disabled] of [['Up',()=>swap(i,-1),i===0],['Down',()=>swap(i,1),i===clipList.length-1],['Remove',()=>{stopPlayback();URL.revokeObjectURL(c.url);clipList.splice(i,1);renderClips();void saveClips();},false]]){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=title;b.disabled=exporting||timelineLoading||batchActive||disabled;b.onclick=fn;actions.append(b);}row.append(actions);const save=document.createElement('a');save.href=c.url;save.download=c.name;save.textContent='Save original clip';save.style.color='#d4af37';row.append(save);list.append(row);});el('export').disabled=timelineLoading||exporting||batchActive||!clipList.length;el('play-all').disabled=timelineLoading||exporting||batchActive||!clipList.length;el('clips').disabled=timelineLoading||exporting||batchActive;el('ratio').disabled=timelineLoading||exporting||batchActive;updateGeneratedButton();el('cancel').disabled=!exporting;el('inspect').disabled=timelineLoading||exporting||batchActive||checkingTimeline||!clipList.length;el('inspect-status').textContent='Timeline changed or refreshed. Check clip lengths before exporting.';}
function swap(i,delta){stopPlayback();[clipList[i],clipList[i+delta]]=[clipList[i+delta],clipList[i]];renderClips();void saveClips();}
function addClip(file,name,generatedId=null){if(exporting||timelineLoading)throw Error('Movie timeline busy.');if(clipList.length>=30)throw Error('Maximum 30 clips per draft.');if(!(file instanceof Blob)||!file.size||file.size>clipLimit)throw Error('Choose a nonempty clip under 100 MB.');if(clipList.reduce((n,c)=>n+c.blob.size,0)+file.size>totalLimit)throw Error('Movie draft exceeds 250 MB. Save originals and remove unused clips.');clipList.push({name,blob:file,url:URL.createObjectURL(file),generatedId,persisted:false});renderClips();}
el('clips').onchange=()=>{if(batchActive){el('clips').value='';return;}try{for(const f of el('clips').files)addClip(f,f.name);timelineStatus.textContent=`${clipList.length} clip(s) in timeline.`;}catch(e){timelineStatus.textContent=e.message;}el('clips').value='';void saveClips();};
function findGenerated(list,jobId){return list.find(c=>c.generatedId===jobId);}
function updateGeneratedButton(){
const saved=lastJob&&findGenerated(clipList,lastJob.id);
el('add-generated').textContent=saved?(saved.persisted?'Already saved to timeline':'Retry saving timeline'):'Add generated clip to timeline';
el('add-generated').disabled=timelineLoading||exporting||batchActive||copyingGenerated||generatingVideo||!lastJob||!!saved?.persisted;
}
async function saveGenerated(job){
if(!job||copyingGenerated||batchActive)return;
const active=()=>lastJob===job&&currentProject()===job.project;
const msg=t=>{if(active())el('auto-status').textContent=t;};
copyingGenerated=true;el('generate').disabled=true;updateGeneratedButton();
let timer,controller;
try{
if(!active())throw Error('Project changed. Use the original video download link.');
if(timelineLoading||exporting||motionBusy)throw Error('Timeline busy. Try adding the clip again.');
let existing=findGenerated(clipList,job.id);
if(!existing){
msg('Downloading completed clip to this device...');
controller=new AbortController();timer=setTimeout(()=>controller.abort(),45000);
const r=await fetch(job.href,{credentials:'omit',signal:controller.signal});
if(!r.ok)throw Error('Video download unavailable (HTTP '+r.status+').');
const blob=await r.blob();
if(!blob.type.startsWith('video/')||!blob.size||blob.size>clipLimit)throw Error('Provider did not return a supported video under 100 MB.');
if(!active())throw Error('Project changed. Clip not added to the shared timeline.');
if(localVideoURL)URL.revokeObjectURL(localVideoURL);
localVideoURL=URL.createObjectURL(blob);
el('video').src=localVideoURL;el('download').href=localVideoURL;
const name='Generated-clip-'+Date.now()+(blob.type.includes('mp4')?'.mp4':'.webm');
el('download').download=name;
addClip(blob,name,job.id);
existing=findGenerated(clipList,job.id);
}
const saved=existing.persisted||await saveClips();
if(saved){timelineStatus.textContent='AI clip saved to timeline. '+clipList.length+' clip(s).';msg('Saved automatically on this device ('+clipList.length+' timeline clips). Download a backup if needed.');if(active())el('status').textContent='Video returned and saved locally.';}
else{timelineStatus.textContent='Clip added in this session, but local storage failed.';msg('Clip added but not saved permanently. Download it now or retry saving.');}
}catch(e){msg((e.name==='AbortError'?'Download timed out.':e.message)+' Use the video download link and import manually if needed.');}
finally{clearTimeout(timer);copyingGenerated=false;el('generate').disabled=generatingVideo;updateGeneratedButton();}
}
el('add-generated').onclick=()=>saveGenerated(lastJob);

async function playNext(){if(!playing)return;playbackIndex++;if(playbackIndex>=clipList.length){playing=false;timelineStatus.textContent='Timeline playback finished.';return;}player.hidden=false;player.src=clipList[playbackIndex].url;try{await player.play();}catch(e){playing=false;timelineStatus.textContent='Playback blocked. Tap the video play button.';}}
player.onended=playNext;el('play-all').onclick=()=>{if(batchActive)return;stopPlayback();playing=true;playNext();};
el('inspect').onclick=async()=>{if(checkingTimeline||exporting||timelineLoading||batchActive||!clipList.length)return;checkingTimeline=true;el('inspect').disabled=true;const snapshot=clipList.slice();try{let total=0;for(let i=0;i<snapshot.length;i++){el('inspect-status').textContent='Checking clip '+(i+1)+' of '+snapshot.length+'…';total+=await clipSeconds(snapshot[i].url);}if(snapshot.length!==clipList.length||snapshot.some((c,i)=>c!==clipList[i]))throw Error('Timeline changed. Check again.');el('inspect-status').textContent=snapshot.length+' clips • '+total.toFixed(1)+' seconds of source footage. '+(total>180?'Over the 180-second sound export limit; shorten the timeline.':'Compare with your dialogue duration before export. Actual rendered duration may vary slightly.');}catch(e){el('inspect-status').textContent=e.message;}finally{checkingTimeline=false;el('inspect').disabled=timelineLoading||exporting||!clipList.length;}};
el('cancel').onclick=()=>{exportCancel=true;};
el('export').onclick=async()=>{if(exporting||motionBusy||batchActive||!clipList.length)return;if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){timelineStatus.textContent='This browser cannot export combined videos. Timeline playback remains available.';return;}stopPlayback();exporting=true;exportCancel=false;renderClips();const snapshot=[...clipList];const canvas=document.createElement('canvas');[canvas.width,canvas.height]=el('ratio').value.split(',').map(Number);const ctx=canvas.getContext('2d');let recorder,stream,source,done;try{const mime=['video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime)throw Error('No supported video encoder.');stream=canvas.captureStream(24);recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2500000});const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};done=new Promise((resolve,reject)=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType||mime}));recorder.onerror=e=>reject(e.error||Error('Encoding failed.'));});done.catch(()=>{});ctx.fillStyle='black';ctx.fillRect(0,0,canvas.width,canvas.height);recorder.start(500);
for(let i=0;i<snapshot.length;i++){if(exportCancel)throw Error('Export cancelled.');timelineStatus.textContent=`Recording clip ${i+1} of ${snapshot.length} in real time...`;source=document.createElement('video');source.muted=true;source.playsInline=true;source.preload='auto';source.src=snapshot[i].url;await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Clip loading timed out.')),15000);source.onloadeddata=()=>{clearTimeout(timer);resolve();};source.onerror=()=>{clearTimeout(timer);reject(Error('Unsupported clip: '+snapshot[i].name));};if(source.readyState>=2){clearTimeout(timer);resolve();}});if(!Number.isFinite(source.duration)||source.duration>180)throw Error('Each clip must be no longer than 3 minutes.');if(exportCancel)throw Error('Export cancelled.');await source.play();await new Promise((resolve,reject)=>{let frame=0;const timer=setTimeout(()=>finish(Error('Clip playback timed out.')),Math.max(15000,source.duration*1000+10000));function finish(err){clearTimeout(timer);cancelAnimationFrame(frame);source.pause();err?reject(err):resolve();}function draw(){if(exportCancel){finish(Error('Export cancelled.'));return;}const w=source.videoWidth,h=source.videoHeight,scale=Math.min(canvas.width/w,canvas.height/h);ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,(canvas.width-w*scale)/2,(canvas.height-h*scale)/2,w*scale,h*scale);if(source.ended){finish();return;}frame=requestAnimationFrame(draw);}draw();});source.removeAttribute('src');source.load();source=null;}
recorder.stop();const blob=await done;if(!blob.size)throw Error('Encoder returned no video.');if(outURL)URL.revokeObjectURL(outURL);outURL=URL.createObjectURL(blob);el('output').src=outURL;el('output').hidden=false;el('output-link').href=outURL;el('output-link').download='Luminosa-movie.'+(blob.type.includes('mp4')?'mp4':'webm');el('output-link').hidden=false;timelineStatus.textContent='Silent combined video ready. Save it to Files.';}catch(e){timelineStatus.textContent=e.message;}finally{if(source){source.pause();source.removeAttribute('src');source.load();}if(recorder&&recorder.state!=='inactive')recorder.stop();stream?.getTracks().forEach(t=>t.stop());exporting=false;renderClips();}};

/* V7.4 Hybrid Director — saved, consented, sequential AI video jobs */
const queuePanel=document.createElement('section');
queuePanel.id='l74-queue';
queuePanel.innerHTML='<h2>Hybrid Director — Production Queue V7.4</h2><p class="hint">Prepare multiple short shots in AI Visual Studio. Choose an image or character reference, motion prompt and duration, then tap Add current shot to production queue. Each shot keeps a local copy of its input. Run approved shots sequentially and save each result before starting the next. This does not generate images, dialogue or a finished movie automatically.</p><p class="hint">Keep this app visible and use only one Luminosa window. Do not change projects during production. Free provider limits may stop the queue. The movie timeline remains shared across projects; new footage is appended in queue order.</p><button id="l74-visual" class="secondary" type="button">Prepare a shot in AI Visual Studio</button><p id="l74-progress" role="status"></p><div id="l74-list"></div><label><input id="l74-consent" type="checkbox" style="width:auto"> I authorize sending the listed unfinished shots’ images and motion prompts to the public AI video provider. I have permission to use these images.</label><button id="l74-run" type="button">Generate remaining queued shots</button><button id="l74-stop" class="secondary" type="button" disabled>Stop after current shot</button><p id="l74-status" role="status" aria-live="polite">Opening saved shot queue…</p><button id="l74-timeline" class="secondary" type="button">Open movie timeline</button>';
panel.before(queuePanel);
const q74=k=>document.getElementById('l74-'+k);
let queue=[],queueProject='',queueLoading=true,queueEdit=false,stopBatch=false,queueEpoch=0;
const queueCap=12,queueBytes=60*1024*1024;
const newShotId=()=> 'queue-'+(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2));
const queueMsg=t=>q74('status').textContent=t;
const safeQueueHref=href=>{try{const u=new URL(href);return u.origin===base&&u.pathname.startsWith('/gradio_api/file=')?u.href:'';}catch(_){return '';}};
function validShot(x){return x&&typeof x.id==='string'&&x.id.startsWith('queue-')&&typeof x.title==='string'&&typeof x.prompt==='string'&&x.prompt.trim()&&x.prompt.length<=4000&&Number.isFinite(x.seconds)&&x.seconds>=.5&&x.seconds<=5&&x.image instanceof Blob&&['image/jpeg','image/png','image/webp'].includes(x.image.type)&&x.image.size>0&&x.image.size<=10000000;}
function shotState(shot,clips){const match=clips.find(c=>c.generatedId===shot.id);return match?(match.persisted?'saved':'unsaved'):shot.done?'removed':shot.href?'download':'pending';}
function queueRead(project){return new Promise((resolve,reject)=>{const tx=clipDB.transaction('drafts','readonly');const req=tx.objectStore('drafts').get('queue-v74:'+project);req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error);tx.onabort=()=>reject(tx.error||Error('Queue read failed.'));});}
function queueWrite(project,rows){return new Promise((resolve,reject)=>{if(!storageReady||!clipDB){reject(Error('Local storage is unavailable.'));return;}try{const tx=clipDB.transaction('drafts','readwrite');tx.objectStore('drafts').put(rows.map(x=>({...x})),'queue-v74:'+project);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Queue save failed.'));}catch(e){reject(e);}});}
function renderQueue(){
const lock=batchActive||queueLoading||queueEdit||!storageReady||queueProject!==currentProject();
const list=q74('list');list.replaceChildren();let saved=0,remaining=0,seconds=0;
queue.forEach((shot,i)=>{
const state=shotState(shot,clipList);if(state==='saved'||state==='removed')saved++;else{remaining++;seconds+=shot.seconds;}
const row=document.createElement('div');row.className='item';
const title=document.createElement('p');title.textContent=(i+1)+'. '+shot.title+' — '+shot.seconds+' s • '+({saved:'Saved to timeline',unsaved:'Needs local save',removed:'Completed earlier; no longer in timeline',download:'Video returned; download pending',pending:'Ready to generate'}[state]);
const desc=document.createElement('p');desc.className='hint';desc.textContent=shot.prompt;
row.append(title,desc);
const remove=document.createElement('button');remove.type='button';remove.className='secondary';remove.textContent='Remove from queue (keep timeline clip)';remove.disabled=lock;remove.onclick=()=>editQueue(queue.filter(x=>x.id!==shot.id));row.append(remove);
if(state==='download'){const reset=document.createElement('button');reset.type='button';reset.className='secondary';reset.textContent='Discard expired video link and regenerate';reset.disabled=lock;reset.onclick=()=>{if(confirm('Discard the previous provider link? The next authorized run will request a new video for this shot.'))void editQueue(queue.map(x=>x.id===shot.id?{...x,href:''}:x));};row.append(reset);}
list.append(row);
});
if(!queue.length){const p=document.createElement('p');p.className='hint';p.textContent='No queued shots. Prepare a shot and add it from AI Visual Studio.';list.append(p);}
q74('progress').textContent=saved+' of '+queue.length+' shots completed • '+remaining+' remaining ('+seconds.toFixed(1)+' s target).';
q74('run').disabled=lock||!remaining;q74('stop').disabled=!batchActive||stopBatch;q74('consent').disabled=lock;
el('queue-add').disabled=lock||queue.length>=queueCap;
}
async function loadQueue(){
const p=currentProject();if(batchActive||queueEdit)return;
const epoch=++queueEpoch;queueProject=p;queueLoading=true;queue=[];q74('consent').checked=false;renderQueue();
try{
if(!storageReady)throw Error('Local movie storage unavailable. Queue is disabled.');
const rows=await queueRead(p);
if(epoch!==queueEpoch)return;
if(!Array.isArray(rows)||rows.length>queueCap||rows.some(x=>!validShot(x))||new Set(rows.map(x=>x.id)).size!==rows.length||rows.reduce((n,x)=>n+x.image.size,0)>queueBytes)throw Error('Saved queue is invalid; no data overwritten.');
queue=rows.map(x=>({...x,href:safeQueueHref(x.href),done:x.done===true}));
queueMsg('Saved queue ready. Add or review shots before authorizing generation.');
}catch(e){if(epoch===queueEpoch){queueMsg(e.message);queueProject='';}}
finally{if(epoch===queueEpoch){queueLoading=false;renderQueue();}}
}
async function editQueue(next){
if(batchActive||queueEdit||queueLoading||queueProject!==currentProject())return false;
queueEdit=true;q74('consent').checked=false;renderQueue();
try{await queueWrite(queueProject,next);queue=next;queueMsg('Production queue saved locally.');return true;}
catch(e){queueMsg(e.message+' Existing saved queue was not replaced.');return false;}
finally{queueEdit=false;renderQueue();if(queueProject!==currentProject())void loadQueue();}
}
el('queue-add').onclick=async()=>{
if(batchActive||queueEdit||queueLoading||queueProject!==currentProject())return;
const p=currentProject(),status=el('queue-add-status');let blob;
try{
const text=prompt.value.trim(),seconds=Number(el('duration').value);
const ref=choice.value!==''?refs[Number(choice.value)]:null;
if(!text||text.length>4000||!Number.isFinite(seconds)||seconds<.5||seconds>5)throw Error('Enter a motion prompt up to 4000 characters and a duration of 0.5–5 seconds.');
queueEdit=true;renderQueue();
blob=ref?await(await fetch(ref.image)).blob():image.files[0];
const shot={id:newShotId(),title:(ref?ref.name:blob?.name||'Scene artwork').slice(0,100),prompt:text,seconds,image:blob,href:'',done:false};
if(!validShot(shot))throw Error('Choose a JPEG, PNG or WebP image under 10 MB.');
if(queue.length>=queueCap||queue.reduce((n,x)=>n+x.image.size,0)+blob.size>queueBytes)throw Error('Queue limit: 12 shots or 60 MB of input images.');
if(p!==currentProject()||p!==queueProject)throw Error('Project changed; shot not added.');
queueEdit=false;
if(await editQueue([...queue,shot])){status.textContent='Shot '+queue.length+' saved in the production queue. Prepare another shot or open Hybrid Director.';}
else status.textContent='Shot could not be saved. See the queue status.';
}catch(e){status.textContent=e.message;}
finally{queueEdit=false;renderQueue();if(queueProject!==currentProject())void loadQueue();}
};
q74('visual').onclick=()=>panel.scrollIntoView({behavior:'smooth',block:'start'});
q74('timeline').onclick=()=>timeline.scrollIntoView({behavior:'smooth',block:'start'});
q74('stop').onclick=()=>{stopBatch=true;q74('stop').disabled=true;queueMsg('Stopping after the current shot is saved. No further jobs will be submitted.');};
async function downloadQueued(href){const url=safeQueueHref(href);if(!url)throw Error('Invalid provider video link.');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);try{const r=await fetch(url,{credentials:'omit',signal:controller.signal});if(!r.ok)throw Error('Video download HTTP '+r.status+'.');const blob=await r.blob();if(!blob.type.startsWith('video/')||!blob.size||blob.size>clipLimit)throw Error('Provider did not return a valid video under 100 MB.');return blob;}finally{clearTimeout(timer);}}
q74('run').onclick=async()=>{
if(batchActive||queueLoading||queueEdit||!storageReady||queueProject!==currentProject()||generatingVideo||copyingGenerated||motionBusy||exporting||checkingTimeline){queueMsg('Studio is busy or storage is unavailable. Finish other operations first.');return;}
if(!q74('consent').checked){queueMsg('Confirm permission to send the listed images and prompts first.');return;}
const p=currentProject(),pending=queue.filter(x=>!['saved','removed'].includes(shotState(x,clipList)));
if(!pending.length)return;
if(clipList.length+pending.filter(x=>!findGenerated(clipList,x.id)).length>30){queueMsg('Not enough timeline capacity (30 clips maximum). Save backups and remove unused footage first.');return;}
if(lastJob&&!findGenerated(clipList,lastJob.id)){queueMsg('Save your previous manually generated clip first, or change projects only after backing it up.');return;}
q74('consent').checked=false;batchActive=true;stopBatch=false;stopPlayback();el('generate').disabled=true;el('local-motion').disabled=true;renderClips();renderQueue();
let current=null;
try{
for(const shot of pending){
if(stopBatch||p!==currentProject()||document.visibilityState==='hidden')break;
current=shot;const n=queue.indexOf(shot)+1;let existing=findGenerated(clipList,shot.id);
if(!existing){
if(!shot.href){
queueMsg('Generating shot '+n+' of '+queue.length+' — '+shot.title+'. Keep Luminosa visible.');
shot.href=await generate(shot.image,shot.prompt,shot.seconds,true);
await queueWrite(p,queue);
}
if(p!==currentProject())throw Error('Project changed; returned video link saved to original queue. No clip appended.');
queueMsg('Downloading and saving shot '+n+' of '+queue.length+'…');
const blob=await downloadQueued(shot.href);
if(p!==currentProject())throw Error('Project changed; no clip appended.');
const name='Queue-'+n+'-'+shot.title.replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,48)+'-'+Date.now()+(blob.type.includes('mp4')?'.mp4':'.webm');
addClip(blob,name,shot.id);existing=findGenerated(clipList,shot.id);
}
if(!existing?.persisted&&!await saveClips())throw Error('Local timeline save failed. The clip remains in this session; retry saving before closing the app.');
shot.done=true;shot.href='';await queueWrite(p,queue);
renderQueue();timelineStatus.textContent='Queued shot saved. '+clipList.length+' timeline clip(s).';
current=null;
}
const left=queue.filter(x=>!['saved','removed'].includes(shotState(x,clipList))).length;
queueMsg(left?'Queue paused. '+left+' shot(s) remaining. Review and authorize again to continue.':'All queued shots completed. Open Movie Timeline to review and check duration.');
}catch(e){queueMsg('Queue stopped'+(current?' at '+current.title:'')+': '+(e.name==='AbortError'?'Request timed out.':e.message)+' Previously saved clips are retained. No automatic retries.');}
finally{batchActive=false;stopBatch=false;el('generate').disabled=generatingVideo||copyingGenerated;el('local-motion').disabled=motionBusy;renderClips();renderQueue();if(queueProject!==currentProject())void loadQueue();}
};
document.addEventListener('click',()=>queueMicrotask(()=>{if(!batchActive&&!queueEdit&&!queueLoading&&queueProject&&queueProject!==currentProject())void loadQueue();}));
document.getElementById('importer')?.addEventListener('change',()=>setTimeout(()=>{if(!batchActive&&!queueEdit&&!queueLoading&&queueProject!==currentProject())void loadQueue();},500));
renderQueue();

renderClips();void restoreClips().then(loadQueue);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();

/* Luminosa 6.1 - local sound production beta */
(() => {
'use strict';
function mount(){
if(document.getElementById('l61'))return;
const p=document.createElement('section');p.id='l61';
p.innerHTML='<h2>Audio & Movie Production - V7.0 Beta</h2><p class="hint">Use the silent timeline export or select a local video. Add recorded or imported narration and optional music. Files stay on this device. Export is real-time, up to 720p, for tests up to 3 minutes. Source video sound is not included.</p><label>Or choose local video<input id="l61-video" type="file" accept="video/*"></label><label>Narration audio<input id="l61-narr" type="file" accept="audio/*,.m4a,.wav,.mp3"></label><div class="row"><button id="l61-record" type="button">Record narration</button><button id="l61-stop" type="button" disabled>Stop recording</button></div><audio id="l61-audio" controls style="width:100%" hidden></audio><a id="l61-save" hidden>Save narration</a><label>Narration starts at (seconds)<input id="l61-offset" type="number" min="0" max="180" step="0.1" value="0"></label><label>Optional music or sound effects<input id="l61-music" type="file" accept="audio/*,.m4a,.wav,.mp3"></label><label>Music volume (0 to 100)<input id="l61-volume" type="number" min="0" max="100" value="15"></label><label><input id="l61-loop" type="checkbox" style="width:auto"> Loop music until movie ends</label><details open><summary>Opening title and closing credits</summary><label><input id="l61-titles" type="checkbox" style="width:auto"> Add cinematic title and closing credit overlays</label><label>Opening title<input id="l61-title-text" maxlength="120" placeholder="Movie title"></label><button id="l61-title-fill" class="secondary" type="button">Use current project title</button><label>Closing credit<input id="l61-credit" maxlength="120" value="Created and produced with Luminosa AI Movie Studio"></label><p class="hint">Overlays use existing footage at the start and end; they do not extend the movie. For best results use a movie of at least 8 seconds.</p></details><button id="l61-check" class="secondary" type="button">Check video and dialogue length</button><p id="l61-check-status" class="hint" role="status">Check before rendering.</p><button id="l61-export" type="button">Export movie with sound</button><button id="l61-cancel" type="button" disabled>Cancel sound export</button><p id="l61-status" role="status" aria-live="polite">Choose narration or record your voice.</p><video id="l61-result" controls playsinline hidden></video><a id="l61-download" hidden>Download movie with sound</a><button id="l61-share" class="secondary" type="button" disabled>Share or save finished movie</button><p id="l61-share-status" class="hint" role="status"></p>';
(document.getElementById('lv6-output')?.closest('section')||document.querySelector('main').lastElementChild).after(p);
const $=k=>document.getElementById('l61-'+k),msg=t=>{$('status').textContent=t;};
let narr=null,narrURL='',outputURL='',mic=null,record=null,busy=false,cancel=false,checking=false,finishedFile=null;
const mime=(types)=>types.find(t=>MediaRecorder.isTypeSupported(t));
function controls(){const locked=busy||!!mic||checking;$('record').disabled=locked;$('stop').disabled=!record||record.state!=='recording';$('export').disabled=locked;$('check').disabled=locked;$('cancel').disabled=!busy;for(const k of ['video','narr','music','offset','volume','loop','titles','title-text','title-fill','credit'])$(k).disabled=locked;$('share').disabled=locked||!finishedFile;}
$('title-fill').onclick=()=>{$('title-text').value=(document.getElementById('title')?.value||'').slice(0,120);};
function mediaDuration(src,type){return new Promise((resolve,reject)=>{const m=document.createElement(type);m.preload='metadata';if(type==='video'){m.muted=true;m.playsInline=true;}const timer=setTimeout(()=>finish(Error('Media metadata timed out.')),15000);function finish(err){clearTimeout(timer);m.onloadedmetadata=m.onerror=null;const d=m.duration;m.removeAttribute('src');m.load();if(err)reject(err);else if(!Number.isFinite(d)||d<=0)reject(Error('Media duration unavailable.'));else resolve(d);}m.onloadedmetadata=()=>finish();m.onerror=()=>finish(Error('Cannot read '+type+' metadata.'));m.src=src;});}
$('check').onclick=async()=>{if(busy||mic||checking)return;checking=true;controls();let videoURL='',audioURL='';try{const f=$('video').files[0],old=document.getElementById('lv6-output');const src=f?(videoURL=URL.createObjectURL(f)):old&&!old.hidden&&old.src;if(!src)throw Error('Export the silent timeline or choose a local video first.');$('check-status').textContent='Checking media lengths…';const v=await mediaDuration(src,'video');const a=narr?await mediaDuration(audioURL=URL.createObjectURL(narr),'audio'):0;const end=a?Math.max(0,Number($('offset').value)||0)+a:0;const gap=end-v;$('check-status').textContent='Video '+v.toFixed(1)+' s • '+(narr?'Narration ends at '+end.toFixed(1)+' s. ':'No narration selected. ')+(v>180?'Video exceeds the 180-second export limit.':gap>.15?'Add at least '+gap.toFixed(1)+' seconds of video or shorten the narration.':narr?'Narration fits.':'Add narration or music before export.');}catch(e){$('check-status').textContent=e.message;}finally{if(videoURL)URL.revokeObjectURL(videoURL);if(audioURL)URL.revokeObjectURL(audioURL);checking=false;controls();}};
$('share').onclick=async()=>{if(!finishedFile)return;try{if(!navigator.share||!navigator.canShare?.({files:[finishedFile]}))throw Error('File sharing is unavailable here. Use the download link above.');await navigator.share({files:[finishedFile]});$('share-status').textContent='Share sheet completed.';}catch(e){$('share-status').textContent=e.name==='AbortError'?'Sharing canceled. Your movie remains available.':e.message;}};
function wrapTitle(ctx,text,maxWidth){const out=[];let line='';for(const word of text.trim().split(/\s+/)){const test=line?line+' '+word:word;if(line&&ctx.measureText(test).width>maxWidth){out.push(line);line=word;}else line=test;}if(line)out.push(line);return out;}
function drawTitle(ctx,canvas,text){if(!text.trim())return;ctx.save();const w=canvas.width,h=canvas.height;let font=Math.max(14,Math.floor(Math.min(w,h)*.047));ctx.font='bold '+font+'px Arial';let lines=wrapTitle(ctx,text,w*.82);while(font>12&&(lines.length>4||lines.some(l=>ctx.measureText(l).width>w*.84))){font--;ctx.font='bold '+font+'px Arial';lines=wrapTitle(ctx,text,w*.82);}const height=lines.length*font*1.35+font*1.3;ctx.fillStyle='rgba(9,11,16,.78)';ctx.fillRect(0,(h-height)/2,w,height);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f1d58a';lines.forEach((l,i)=>ctx.fillText(l,w/2,h/2+(i-(lines.length-1)/2)*font*1.35,w*.88));ctx.restore();}
function setNarr(b){narr=b;if(narrURL)URL.revokeObjectURL(narrURL);narrURL=URL.createObjectURL(b);$('audio').src=narrURL;$('audio').hidden=false;$('save').href=narrURL;$('save').download='Luminosa-narration.'+(b.type.includes('mp4')?'m4a':b.type.includes('wav')?'wav':b.type.includes('mpeg')?'mp3':b.type.includes('webm')?'webm':b.name?.split('.').pop()||'audio');$('save').hidden=false;msg('Narration ready. Tap play to listen.');}
$('narr').onchange=()=>{if($('narr').files[0])setNarr($('narr').files[0]);};
$('record').onclick=async()=>{if(busy||mic)return;$('record').disabled=true;try{if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Microphone recording unavailable. Use Voice Memos and import the audio file.');mic=await navigator.mediaDevices.getUserMedia({audio:true});const type=mime(['audio/mp4','audio/webm;codecs=opus','audio/webm']);record=new MediaRecorder(mic,type?{mimeType:type}:{});const parts=[];record.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};record.onstop=()=>{const b=new Blob(parts,{type:record.mimeType||type||'audio/mp4'});mic?.getTracks().forEach(t=>t.stop());mic=null;record=null;if(b.size){$('narr').value='';setNarr(b);}else msg('Recording empty. Try again.');controls();};record.onerror=()=>{msg('Recording failed.');if(record?.state==='recording')record.stop();};record.start();controls();msg('Recording narration. Tap Stop recording when finished.');}catch(e){mic?.getTracks().forEach(t=>t.stop());mic=null;record=null;controls();msg(e.message);}};
$('stop').onclick=()=>{if(record?.state==='recording')record.stop();};
$('cancel').onclick=()=>{cancel=true;};
$('export').onclick=async()=>{
if(busy||mic||checking)return;
let ac,stream,rec,video,localURL,frame,timer;const nodes=[];
try{
const file=$('video').files[0],old=document.getElementById('lv6-output');
if(!file&&(!old||old.hidden||!old.src))throw Error('First export a silent video in Movie Timeline, or choose a local video here.');
const music=$('music').files[0];if(!narr&&!music)throw Error('Add narration or music first.');
if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream||!(window.AudioContext||window.webkitAudioContext))throw Error('Sound export unsupported in this browser.');
if([narr,music].some(b=>b&&b.size>25*1024*1024))throw Error('Use audio files under 25 MB.');
busy=true;cancel=false;controls();$('audio').pause();old?.pause();msg('Preparing audio and video...');
ac=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();if(ac.state!=='running')throw Error('Audio engine could not start. Tap Export again.');
const dest=ac.createMediaStreamDestination();
const tracks=[];for(const [b,gain,offset,loop] of [[narr,1,Math.max(0,Number($('offset').value)||0),false],[music,Math.max(0,Math.min(100,Number($('volume').value)||0))/100,0,$('loop').checked]])if(b){const buffer=await ac.decodeAudioData(await b.arrayBuffer());tracks.push({buffer,gain,offset,loop});}
video=document.createElement('video');video.muted=true;video.playsInline=true;video.preload='auto';video.src=file?(localURL=URL.createObjectURL(file)):old.src;
await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Video load timed out.')),15000);video.onloadeddata=()=>{clearTimeout(t);resolve();};video.onerror=()=>{clearTimeout(t);reject(Error('Video cannot be decoded.'));};if(video.readyState>=2){clearTimeout(t);resolve();}});
if(!Number.isFinite(video.duration)||video.duration<=0||video.duration>180)throw Error('Choose a video between 0 and 180 seconds.');
if(narr&&tracks[0].offset+tracks[0].buffer.duration>video.duration+.15&&!window.confirm('Narration is longer than this movie and will be cut off. Export anyway?'))throw Error('Export stopped. Add more video or shorten narration.');
if(!video.videoWidth||!video.videoHeight)throw Error('Video dimensions unavailable.');
if(tracks.every(t=>t.offset>=video.duration||t.gain===0))throw Error('Audio starts beyond the movie or volume is zero.');
if(cancel)throw Error('Cancelled.');
const canvas=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(video.videoWidth,video.videoHeight),720/Math.min(video.videoWidth,video.videoHeight));canvas.width=Math.max(2,2*Math.floor(video.videoWidth*scale/2));canvas.height=Math.max(2,2*Math.floor(video.videoHeight*scale/2));const ctx=canvas.getContext('2d');const useTitles=$('titles').checked,opening=($('title-text').value||document.getElementById('title')?.value||'').trim(),closing=$('credit').value.trim(),titleSpan=Math.min(2.5,video.duration/3);function paint(){ctx.drawImage(video,0,0,canvas.width,canvas.height);if(useTitles){if(video.currentTime<titleSpan)drawTitle(ctx,canvas,opening);else if(video.currentTime>=video.duration-titleSpan)drawTitle(ctx,canvas,closing);}}paint();
stream=canvas.captureStream(24);for(const t of dest.stream.getAudioTracks())stream.addTrack(t);
const type=mime(['video/mp4;codecs=avc1.42001f,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm']);if(!type)throw Error('No compatible audio/video encoder.');
rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:2500000,audioBitsPerSecond:128000});const parts=[];rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};const done=new Promise((resolve,reject)=>{rec.onstop=()=>resolve(new Blob(parts,{type:rec.mimeType||type}));rec.onerror=e=>reject(e.error||Error('Encoding failed.'));});done.catch(()=>{});
await video.play();if(cancel)throw Error('Cancelled.');rec.start(250);const now=ac.currentTime;for(const t of tracks){if(t.offset>=video.duration||!t.gain)continue;const n=ac.createBufferSource(),g=ac.createGain();n.buffer=t.buffer;n.loop=!!t.loop;g.gain.value=t.gain;n.connect(g);g.connect(dest);const elapsed=Math.max(0,video.currentTime-t.offset);if(!n.loop&&elapsed>=t.buffer.duration)continue;n.start(now+Math.max(0,t.offset-video.currentTime),n.loop?elapsed%t.buffer.duration:elapsed);nodes.push(n);}
await new Promise((resolve,reject)=>{function end(e){clearTimeout(timer);cancelAnimationFrame(frame);video.onended=null;e?reject(e):resolve();}function draw(){if(cancel)return end(Error('Cancelled.'));paint();msg('Exporting with sound: '+Math.floor(video.currentTime)+' / '+Math.ceil(video.duration)+' seconds. Keep this page visible.');if(video.ended)return end();frame=requestAnimationFrame(draw);}video.onended=()=>end();timer=setTimeout(()=>end(Error('Playback timed out.')),video.duration*1000+15000);draw();});
rec.stop();const b=await done;if(!b.size)throw Error('Empty export.');if(outputURL)URL.revokeObjectURL(outputURL);outputURL=URL.createObjectURL(b);$('result').src=outputURL;$('result').hidden=false;$('download').href=outputURL;$('download').download='Luminosa-movie-with-sound.'+(b.type.includes('mp4')?'mp4':'webm');finishedFile=new File([b],$('download').download,{type:b.type});$('download').hidden=false;$('share-status').textContent='Play the finished movie first, then share or download it.';msg('Movie with sound exported. Play it to verify and save it. Audio longer than the video is cut at the end.');
}catch(e){msg('Sound export: '+e.message);}finally{clearTimeout(timer);cancelAnimationFrame(frame);nodes.forEach(n=>{try{n.stop();}catch(e){}});if(video){video.pause();video.removeAttribute('src');video.load();}if(localURL)URL.revokeObjectURL(localURL);if(rec&&rec.state!=='inactive')rec.stop();stream?.getTracks().forEach(t=>t.stop());if(ac)await ac.close().catch(()=>{});busy=false;controls();}
};
controls();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();

/* Luminosa 6.2 - local AI voice beta */
(() => {
'use strict';
function mount(){
if(document.getElementById('l62'))return;
const mixer=document.getElementById('l61');
if(!mixer)return;
const p=document.createElement('section');p.id='l62';
p.innerHTML='<h2>AI Voice &amp; Character Dialogue - V6.2 Beta</h2><p class="hint">English AI speech, generated on this device using Kokoro. First use downloads the model and runtime (over 90 MB); Wi-Fi recommended. No account or paid API. Keep the page open. Start with one short line.</p><label>Character or narrator name<input id="l62-name" value="Narrator" maxlength="60"></label><label>Dialogue or narration<textarea id="l62-text" maxlength="400" placeholder="Enter a short English line"></textarea></label><button id="l62-copy" class="secondary" type="button">Use existing narration text</button><label>AI voice<select id="l62-voice"><option value="af_heart">Heart - US female</option><option value="af_bella">Bella - US female</option><option value="am_michael">Michael - US male</option><option value="am_adam">Adam - US male</option></select></label><label>Speech speed<input id="l62-speed" type="number" min="0.7" max="1.3" step="0.1" value="1"></label><button id="l62-generate" type="button">Generate AI voice</button><p id="l62-status" role="status" aria-live="polite">Ready. No model downloaded yet.</p><audio id="l62-player" controls hidden style="width:100%"></audio><a id="l62-save" hidden style="color:#d4af37">Download voice WAV</a><button id="l62-use" class="secondary" type="button" disabled>Use this voice in movie</button><p class="hint">One narration track at a time. Set its starting time in Audio &amp; Movie Production. Automatic lip sync is not included.</p>';
mixer.before(p);
const $=k=>document.getElementById('l62-'+k),msg=t=>{$('status').textContent=t;};
let model=null,busy=false,file=null,href='';
async function synthesizeVoice(text,name,voice,speed){
if(!text||text.length>400)throw Error('Enter 1 to 400 English characters.');
if(!['af_heart','af_bella','am_michael','am_adam'].includes(voice))throw Error('Choose a supported AI voice.');
if(busy)throw Error('Voice generator is already busy.');
busy=true;controls();
try{
if(!model){msg('Loading local AI model. Keep this page visible and use Wi-Fi.');const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js');model=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm'});}
msg('Generating AI speech on this device...');
const speech=await model.generate(text,{voice,speed:Math.min(1.3,Math.max(.7,Number(speed)||1))});const blob=await speech.toBlob();
if(!(blob instanceof Blob)||blob.size<44||blob.size>25*1024*1024)throw Error('Invalid audio result. Try a shorter line.');
const clean=String(name).replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,50)||'Narrator';
return new File([blob],clean+'-'+voice+'.wav',{type:'audio/wav'});
}finally{busy=false;controls();}
}
window.LuminosaSpeech=Object.freeze({generate:synthesizeVoice,isBusy:()=>busy});
$('copy').onclick=()=>{$('text').value=(document.getElementById('lv6-narration')?.value||'').slice(0,400);};
function controls(){for(const k of ['name','text','copy','voice','speed','generate'])$(k).disabled=busy;$('use').disabled=busy||!file;}
$('generate').onclick=async()=>{
if(busy)return;
const text=$('text').value.trim();if(!text||text.length>400){msg('Enter 1 to 400 English characters.');return;}
const name=$('name').value.trim().replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,50)||'Narrator';
const voice=$('voice').value,speed=Math.min(1.3,Math.max(.7,Number($('speed').value)||1));
$('player').pause();
try{
const next=await synthesizeVoice(text,name,voice,speed);const nextURL=URL.createObjectURL(next);if(href)URL.revokeObjectURL(href);file=next;href=nextURL;$('player').src=href;$('player').hidden=false;$('save').href=href;$('save').download=file.name;$('save').hidden=false;msg('AI voice ready. Play it, download it or use it in your movie.');
}catch(e){msg('AI voice failed: '+(e?.message||String(e))+'. Previous successful audio is preserved. You can still record or import narration.');}finally{busy=false;controls();}
};
$('use').onclick=()=>{if(!file||busy)return;const input=document.getElementById('l61-narr');if(!input||input.disabled){msg('Audio mixer busy or unavailable. Stop recording or export first.');return;}try{const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;if(input.files.length!==1||input.files[0].size!==file.size)throw Error('File transfer unavailable');input.dispatchEvent(new Event('change',{bubbles:true}));mixer.scrollIntoView();msg('Voice transferred to audio mixer. Set narration start time there.');}catch(e){msg('Save the WAV and select it under Narration audio in the audio mixer.');}};
controls();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();

/* Luminosa 6.3 - multi-character dialogue timeline beta */
(() => {
'use strict';
function mount(){
if(document.getElementById('l63'))return;
const mixer=document.getElementById('l61'),voice=document.getElementById('l62');
if(!mixer||!voice)return;
const p=document.createElement('section');p.id='l63';
p.innerHTML='<h2>Multi-Character Dialogue - V6.8 Beta</h2><p class="hint">Generate a voice above, add it here, then generate the next character. Lines are automatically placed in sequence with a 0.3 second gap. Adjust timing and volume as needed. Up to 20 lines and 180 seconds. This shared dialogue draft is saved locally in this browser when storage is available. Download your mix as a backup. Lip sync is not included.</p><button id="l63-add" type="button">Add current AI voice to dialogue timeline</button><label>Or import dialogue audio<input id="l63-import" type="file" accept="audio/*,.wav,.mp3,.m4a"></label><div id="l63-list"></div><button id="l63-mix" type="button">Build dialogue soundtrack</button><audio id="l63-player" controls hidden style="width:100%"></audio><a id="l63-save" hidden style="color:#d4af37">Download dialogue WAV</a><button id="l63-use" class="secondary" type="button" disabled>Use dialogue soundtrack in movie</button><p id="l63-status" role="status" aria-live="polite">Add your first character voice.</p>';
mixer.before(p);
const $=k=>document.getElementById('l63-'+k),msg=t=>{$('status').textContent=t;};
const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
const rows=[];let busy=false,file=null,href='',db=null,ready=false,lastVoice='',batching=false,batchStop=false;
const note=document.createElement('p');note.className='hint';note.setAttribute('role','status');note.textContent='Opening local dialogue storage...';p.insertBefore(note,$('add'));
function persist(){if(!ready)return Promise.resolve();const snapshot=rows.map(({name,start,volume,blob})=>({name,start,volume,blob}));note.textContent='Saving dialogue...';return new Promise(resolve=>{try{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(snapshot,'dialogue');tx.oncomplete=()=>{note.textContent='Dialogue saved on this device ('+snapshot.length+' lines).';resolve();};tx.onabort=()=>{note.textContent='Save failed. Download your soundtrack before closing.';resolve();};}catch(e){note.textContent='Save failed. Download your soundtrack before closing.';resolve();}});}
const max=180,rate=24000;
const batch=document.createElement('details');batch.open=true;
batch.innerHTML='<summary>Batch script to AI dialogue — V6.8</summary><p class="hint">Write one line per character using Name | Voice | Dialogue. Voices: Michael, Bella, Adam or Heart. English only. Generate sequentially on this device. Existing dialogue is kept; remaining lines stay in the editor if a line fails. Up to 20 total lines and 180 seconds. Build and save the soundtrack when done.</p><label>Dialogue script<textarea id="l63-batch-text" rows="9" maxlength="10000" placeholder="Paco | Michael | Look, Liliy!"></textarea></label><button id="l63-batch-example" type="button" class="secondary">Load Episode 6 starter dialogue</button><button id="l63-batch-run" type="button">Generate and append script voices</button><button id="l63-batch-stop" type="button" class="secondary" disabled>Stop after current line</button><p id="l63-batch-status" role="status" aria-live="polite">Ready for a script.</p>';
p.insertBefore(batch,$('list'));
function parseBatch(source){
const voices={michael:'am_michael',bella:'af_bella',adam:'am_adam',heart:'af_heart'};
return source.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map((line,i)=>{
const parts=line.split('|');const name=(parts.shift()||'').trim(),key=(parts.shift()||'').trim().toLowerCase(),text=parts.join('|').trim();
if(!name||name.length>60||!Object.prototype.hasOwnProperty.call(voices,key)||!text||text.length>400)throw Error('Check line '+(i+1)+': Name | Michael, Bella, Adam or Heart | Dialogue (1–400 characters).');
return {line,name,voice:voices[key],text};
});
}
$('batch-example').onclick=()=>{
const target=$('batch-text');if(target.value.trim()&&!confirm('Replace the text in this script editor? Existing audio is not changed.'))return;
target.value=['Narrator | Adam | The storm had passed. Noah’s ark rested on the mountains of Ararat.','Paco | Michael | Liliy, look! Something is moving inside the ark.','Liliy | Bella | Paco, I think Ham is hiding a secret.','Ham | Adam | Easy, little one. You are safe now.','Liliy | Bella | It is a baby dinosaur!','Paco | Michael | This adventure is not over yet.'].join('\n');
$('batch-status').textContent='Episode 6 starter loaded. Edit the lines or generate them.';
};
$('batch-stop').onclick=()=>{batchStop=true;controls();$('batch-status').textContent='Stopping after the current line...';};
$('batch-run').onclick=async()=>{
if(busy)return;
const target=$('batch-text'),status=$('batch-status');let lines;
try{lines=parseBatch(target.value);if(!lines.length)throw Error('Enter a script first.');if(rows.length+lines.length>20)throw Error('Maximum 20 dialogue lines total.');if(!window.LuminosaSpeech||window.LuminosaSpeech.isBusy())throw Error('Wait for the voice generator to become available.');}catch(e){status.textContent=e.message;return;}
if(rows.length&&!confirm('Append '+lines.length+' lines to the existing '+rows.length+' dialogue lines?'))return;
busy=true;batching=true;batchStop=false;controls();let completed=0;
try{
for(const item of lines){
if(batchStop)break;
status.textContent='Generating '+(completed+1)+' of '+lines.length+': '+item.name+'. Keep the app open.';
const audio=await window.LuminosaSpeech.generate(item.text,item.name,item.voice,1);
await add(audio,audio.name);
completed++;
target.value=lines.slice(completed).map(x=>x.line).join('\n');
}
status.textContent=completed+' of '+lines.length+' lines added. '+(completed===lines.length?'Build dialogue soundtrack below.':'Resume the remaining script when ready.');
}catch(e){status.textContent='Stopped after '+completed+' line(s): '+e.message+'. Remaining text is ready to retry.';}
finally{busy=false;batching=false;batchStop=false;controls();}
};
const duration=()=>rows.reduce((m,r)=>Math.max(m,r.start+r.buffer.duration),0);
window.LuminosaDialogue=Object.freeze({list:()=>busy?[]:rows.map((r,i)=>({index:i,name:r.name,duration:r.buffer.duration})),get:(i)=>{if(busy||!rows[i])throw Error('Saved dialogue unavailable. Refresh the speaking studio.');const r=rows[i];return new File([wav(r.buffer)],r.name.replace(/\.[^.]+$/,'')+'.wav',{type:'audio/wav'});}});
function controls(){for(const k of ['add','import','mix'])$(k).disabled=busy||(k==='mix'&&!rows.length);$('use').disabled=busy||!file;for(const n of $('list').querySelectorAll('input,button'))n.disabled=busy;for(const k of ['batch-text','batch-example','batch-run'])$(k).disabled=busy;$('batch-stop').disabled=!batching||batchStop;}
function invalidate(){file=null;$('player').pause();$('player').removeAttribute('src');$('player').load();$('player').hidden=true;$('save').hidden=true;$('save').removeAttribute('href');if(href)URL.revokeObjectURL(href);href='';controls();}
function render(){
const list=$('list');list.replaceChildren();
rows.forEach((r,i)=>{
const box=document.createElement('div');box.className='item';
const title=document.createElement('p');title.textContent=(i+1)+'. '+r.name+' ('+r.buffer.duration.toFixed(2)+' s)';box.append(title);
for(const [key,label,upper,step] of [['start','Start time (seconds)',180,.1],['volume','Volume (%)',100,1]]){
const l=document.createElement('label');l.textContent=label;const n=document.createElement('input');n.type='number';n.min='0';n.max=String(upper);n.step=String(step);n.value=String(r[key]);n.onchange=()=>{r[key]=Math.max(0,Math.min(upper,Number(n.value)||0));n.value=String(r[key]);invalidate();msg('Timing or volume changed. Build the soundtrack again.');void persist();};l.append(n);box.append(l);}
const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='Remove line';b.onclick=()=>{rows.splice(i,1);lastVoice='';invalidate();render();msg('Line removed.');void persist();};box.append(b);list.append(box);
});controls();}
async function add(blob,name){if(!Offline)throw Error('Offline audio mixing unavailable.');if(rows.length>=20)throw Error('Maximum 20 lines.');if(rows.reduce((n,r)=>n+r.blob.size,0)+blob.size>60*1024*1024)throw Error('Draft exceeds 60 MB.');if(!blob.size||blob.size>25*1024*1024)throw Error('Choose audio under 25 MB.');const ctx=new Offline(1,1,rate);const buffer=await ctx.decodeAudioData(await blob.arrayBuffer());const start=rows.length?Math.ceil((duration()+.3)*10)/10:0;if(!buffer.duration||start+buffer.duration>max)throw Error('Dialogue must fit within 180 seconds.');rows.push({name,buffer,start,volume:100,blob});invalidate();render();msg('Added '+name+'. '+rows.length+' line(s), '+duration().toFixed(1)+' seconds.');await persist();}
$('add').onclick=async()=>{if(busy)return;const source=document.getElementById('l62-player'),save=document.getElementById('l62-save');if(!source||source.hidden||!source.src.startsWith('blob:')||!save||save.hidden){msg('Generate an AI voice above first.');return;}const url=source.src,name=save.download||'AI voice';if(url===lastVoice){msg('This generated voice is already added. Generate the next line.');return;}busy=true;controls();try{const r=await fetch(url);if(!r.ok)throw Error('Voice unavailable. Generate it again.');await add(await r.blob(),name);lastVoice=url;}catch(e){msg(e.message);}finally{busy=false;controls();}};
$('import').onchange=async()=>{const b=$('import').files[0];if(!b||busy)return;busy=true;controls();try{await add(b,b.name);}catch(e){msg(e.message);}finally{busy=false;$('import').value='';controls();}};
function wav(buffer){const samples=buffer.getChannelData(0),bytes=new ArrayBuffer(44+samples.length*2),v=new DataView(bytes);const word=(s,o)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};word('RIFF',0);v.setUint32(4,bytes.byteLength-8,true);word('WAVE',8);word('fmt ',12);v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,buffer.sampleRate,true);v.setUint32(28,buffer.sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);word('data',36);v.setUint32(40,samples.length*2,true);let peak=1;for(const x of samples)peak=Math.max(peak,Math.abs(x));for(let i=0;i<samples.length;i++){const x=samples[i]/peak;v.setInt16(44+i*2,Math.round(x*(x<0?32768:32767)),true);}return new File([bytes],'Luminosa-dialogue.wav',{type:'audio/wav'});}
$('mix').onclick=async()=>{if(busy||!rows.length)return;busy=true;controls();try{const seconds=duration();if(!Offline||seconds<=0||seconds>max)throw Error('Dialogue must fit within 180 seconds.');msg('Mixing dialogue on this device...');const ctx=new Offline(1,Math.ceil(seconds*rate),rate);for(const r of rows){const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=r.buffer;g.gain.value=r.volume/100;src.connect(g);g.connect(ctx.destination);src.start(r.start);}const next=wav(await ctx.startRendering());invalidate();file=next;href=URL.createObjectURL(file);$('player').src=href;$('player').hidden=false;$('save').href=href;$('save').download=file.name;$('save').hidden=false;msg('Soundtrack ready: '+seconds.toFixed(1)+' seconds. Choose a movie at least this long.');}catch(e){msg('Mix failed: '+e.message);}finally{busy=false;controls();}};
$('use').onclick=()=>{if(busy||!file)return;const input=document.getElementById('l61-narr'),offset=document.getElementById('l61-offset');if(!input||!offset||input.disabled||offset.disabled){msg('Audio mixer unavailable or busy.');return;}try{const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;if(input.files.length!==1||input.files[0].size!==file.size)throw Error('Transfer failed');offset.value='0';input.dispatchEvent(new Event('change',{bubbles:true}));msg('Dialogue transferred. Add a video at least '+duration().toFixed(1)+' seconds long and export with sound.');mixer.scrollIntoView();}catch(e){msg('Download dialogue WAV and import it in Narration audio. Set narration start to 0.');}};
busy=true;render();
(async()=>{try{
if(!window.indexedDB)throw Error('Storage unavailable');
db=await new Promise((resolve,reject)=>{const q=indexedDB.open('luminosa-dialogue-v64',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('drafts'))q.result.createObjectStore('drafts');};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Storage blocked'));});
const saved=await new Promise((resolve,reject)=>{const tx=db.transaction('drafts','readonly'),q=tx.objectStore('drafts').get('dialogue');q.onsuccess=()=>resolve(q.result||[]);q.onerror=()=>reject(q.error);tx.onabort=()=>reject(tx.error);});
if(!Array.isArray(saved)||saved.length>20)throw Error('Invalid draft');
const restored=[];for(const r of saved){if(!(r.blob instanceof Blob)||!Offline)throw Error('Saved audio unavailable');const ctx=new Offline(1,1,rate);const buffer=await ctx.decodeAudioData(await r.blob.arrayBuffer());restored.push({name:String(r.name),start:Math.max(0,Math.min(180,Number(r.start)||0)),volume:Math.max(0,Math.min(100,Number(r.volume)||0)),blob:r.blob,buffer});}
rows.push(...restored);ready=true;note.textContent='Dialogue saved on this device ('+rows.length+' lines).';if(rows.length)msg('Saved dialogue restored. Build your soundtrack again.');
}catch(e){note.textContent='Local storage unavailable. Changes are temporary; download your soundtrack.';}finally{busy=false;render();}})();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();

/* Luminosa 6.6 - local media library */
(()=>{
'use strict';
function mount(){
if(document.getElementById('l66'))return;
const mixer=document.getElementById('l61');if(!mixer)return;
const p=document.createElement('section');p.id='l66';
p.innerHTML='<h2>Media Library - V6.6 Beta</h2><p class="hint">Save selected media locally in this browser for reuse. Shared library: 40 files, 250 MB total, 100 MB per video, 25 MB per audio. Download important work as a backup. Browser storage can be cleared.</p><label>Import video or audio<input id="l66-import" type="file" accept="video/*,audio/*,.wav,.mp3,.m4a,.mp4,.webm" multiple></label><label>Save current output<select id="l66-source"><option value="lv6-video">AI generated video</option><option value="l62-player">AI character voice</option><option value="l63-player">Dialogue soundtrack</option><option value="l61-audio">Narration</option><option value="lv6-output">Silent movie</option><option value="l61-result">Completed movie with sound</option></select></label><button id="l66-capture" type="button">Save selected output to library</button><p id="l66-status" role="status" aria-live="polite">Opening library...</p><div id="l66-list"></div><video id="l66-video" controls playsinline hidden></video><audio id="l66-audio" controls hidden style="width:100%"></audio>';
mixer.after(p);
const $=k=>document.getElementById('l66-'+k),msg=t=>{$('status').textContent=t;};
let db=null,items=[],busy=true,previewURL='';
const cap=250*1048576;
function controls(){for(const k of ['import','capture','source'])$(k).disabled=busy||!db;for(const b of $('list').querySelectorAll('button'))b.disabled=busy||!db;}
function previewOff(){for(const k of ['video','audio']){const a=$(k);a.pause();a.removeAttribute('src');a.load();a.hidden=true;}if(previewURL)URL.revokeObjectURL(previewURL);previewURL='';}
function readAll(){return new Promise((resolve,reject)=>{const t=db.transaction('media','readonly'),q=t.objectStore('media').getAll();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);t.onabort=()=>reject(t.error);});}
function info(){return items.length+' files · '+(items.reduce((n,x)=>n+x.blob.size,0)/1048576).toFixed(1)+' MB saved locally.';}
function ext(b,kind){return b.type.includes('wav')?'wav':b.type.includes('mpeg')?'mp3':b.type.includes('webm')?'webm':kind==='audio'?'m4a':'mp4';}
function kindOf(b){if(b.type.startsWith('audio/'))return 'audio';if(b.type.startsWith('video/'))return 'video';if(/\.(wav|mp3|m4a|aac)$/i.test(b.name||''))return 'audio';if(/\.(mp4|mov|webm)$/i.test(b.name||''))return 'video';return '';}
async function save(blob,name,kind){
if(!(blob instanceof Blob)||!blob.size||!['audio','video'].includes(kind)||blob.size>(kind==='audio'?25:100)*1048576)throw Error('Unsupported or oversized media file.');
const item={id:crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2),name:String(name||('Luminosa-'+kind+'.'+ext(blob,kind))).slice(0,160),kind,blob,created:Date.now()};
await new Promise((resolve,reject)=>{const t=db.transaction('media','readwrite'),store=t.objectStore('media'),q=store.getAll();let problem='';q.onsuccess=()=>{const all=q.result;if(all.length>=40||all.reduce((n,x)=>n+x.blob.size,0)+blob.size>cap){problem='Library full. Download and remove unused media.';t.abort();return;}store.put(item);};t.oncomplete=resolve;t.onabort=()=>reject(Error(problem||t.error?.message||'Storage failed'));});
items=await readAll();render();
}
window.LuminosaMedia=Object.freeze({saveVideo:async(blob,name)=>{if(busy||!db)throw Error('Media library busy or unavailable. Download the video as a backup.');busy=true;controls();try{await save(blob,name,'video');msg(info());}finally{busy=false;controls();}}});
function transfer(item,target){const input=document.getElementById(target);if(!input||input.disabled)throw Error('Target busy or unavailable.');const dt=new DataTransfer();dt.items.add(new File([item.blob],item.name,{type:item.blob.type}));input.files=dt.files;if(input.files.length!==1||input.files[0].size!==item.blob.size)throw Error('Transfer unavailable. Download and import manually.');input.dispatchEvent(new Event('change',{bubbles:true}));input.closest('section')?.scrollIntoView();}
function downloadItem(item){const url=URL.createObjectURL(item.blob),a=document.createElement('a');a.href=url;a.download=item.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
async function remove(item){if(!confirm('Remove this saved library copy?'))return;previewOff();await new Promise((resolve,reject)=>{const t=db.transaction('media','readwrite');t.objectStore('media').delete(item.id);t.oncomplete=resolve;t.onabort=()=>reject(t.error);});items=await readAll();render();}
function render(){
const list=$('list');list.replaceChildren();items.sort((a,b)=>b.created-a.created);
for(const item of items){const box=document.createElement('div');box.className='item';const label=document.createElement('p');label.textContent=item.name+' · '+item.kind+' · '+(item.blob.size/1048576).toFixed(2)+' MB';box.append(label);
const actions=[['Preview',()=>{previewOff();previewURL=URL.createObjectURL(item.blob);const a=$(item.kind);a.src=previewURL;a.hidden=false;a.scrollIntoView();}],['Download',()=>downloadItem(item)],...(item.kind==='video'?[['Add to movie timeline',()=>transfer(item,'lv6-clips')],['Use as movie video',()=>transfer(item,'l61-video')]]:[['Use as narration',()=>transfer(item,'l61-narr')],['Use as music',()=>transfer(item,'l61-music')],['Add to dialogue',()=>transfer(item,'l63-import')]]),['Remove library copy',()=>remove(item)]];
for(const [name,action] of actions){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=name;b.onclick=async()=>{if(busy)return;busy=true;controls();try{await action();msg(info());}catch(e){msg(e?.message||'Media action failed.');}finally{busy=false;controls();}};box.append(b);}list.append(box);}
controls();}
$('import').onchange=async()=>{if(busy)return;busy=true;controls();try{for(const f of $('import').files)await save(f,f.name,kindOf(f));msg(info());}catch(e){msg(e.message+' Earlier files may already be saved.');}finally{$('import').value='';busy=false;controls();}};
$('capture').onclick=async()=>{if(busy)return;busy=true;controls();try{const key=$('source').value,a=document.getElementById(key);if(!a||a.hidden||!a.src)throw Error('Create the selected output first.');const url=new URL(a.src);if(url.protocol!=='blob:'&&(key!=='lv6-video'||url.origin!=='https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space'))throw Error('Unsupported output source.');const r=await fetch(url.href,{credentials:'omit'});if(!r.ok)throw Error('Output unavailable. Download and import manually.');const b=await r.blob(),kind=a.tagName==='VIDEO'?'video':'audio';if(b.type&&!b.type.startsWith(kind+'/')&&b.type!=='application/octet-stream')throw Error('Unexpected media response.');const links={'l62-player':'l62-save','l63-player':'l63-save','l61-audio':'l61-save','lv6-output':'lv6-output-link','l61-result':'l61-download'};const name=document.getElementById(links[key]||'')?.download||'Luminosa-'+key+'-'+Date.now()+'.'+ext(b,kind);await save(b,name,kind);msg(info());}catch(e){msg(e.message);}finally{busy=false;controls();}};
controls();
(async()=>{try{if(!window.indexedDB)throw Error('Storage unavailable');db=await new Promise((resolve,reject)=>{const q=indexedDB.open('luminosa-library-v66',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('media'))q.result.createObjectStore('media',{keyPath:'id'});};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Storage blocked'));});items=await readAll();render();msg(info());}catch(e){db=null;msg('Library unavailable. Download important media directly.');}finally{busy=false;controls();}})();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();

/* Luminosa V7.1 — project-specific visual storyboard */
(()=>{
'use strict';
function imagePrompt(scene,cast,style,ratio){
return ['Create a single cinematic still image, not a collage or a video.','Visual style: '+style+'. Aspect ratio: '+ratio+'.','Scene: '+scene.title+'. '+scene.description,scene.camera?'Camera: '+scene.camera:'',scene.effects?'Lighting and effects: '+scene.effects:'',cast.length?'Character continuity (use the same reference appearance if available):\n'+cast.map(c=>c.name+': '+c.description).join('\n'):'','Natural proportions, coherent lighting, consistent clothing, no watermarks or captions. Family-friendly cinematic composition.'].filter(Boolean).join('\n\n');
}
function mount(){
const target=document.getElementById('luminosa-v6');if(!target||document.getElementById('l71-storyboard'))return;
const panel=document.createElement('details');panel.id='l71-storyboard';panel.open=true;
panel.innerHTML='<summary>Scene Storyboard &amp; Image Studio — V7.2</summary><p class="hint">Prepare consistent still-image prompts, import scene artwork and reuse it as video input. Images are saved for the current project in this browser. Try experimental text-to-image below or import your own artwork. The external image provider receives only your approved text prompt, not your reference images. AI video has a separate upload permission.</p><button type="button" class="secondary" id="l71-refresh">Refresh project scenes and cast</button><label>Storyboard scene<select id="l71-scene"></select></label><div id="l71-cast"></div><button type="button" id="l71-prepare">Prepare still-image prompt</button><textarea id="l71-prompt" rows="7" placeholder="Your scene image prompt"></textarea><button type="button" class="secondary" id="l71-copy">Copy image prompt</button><details open><summary>AI Image Generator — experimental</summary><p class="hint">Public FLUX.1 Schnell demo by Black Forest Labs on Hugging Face. Free public GPU quota is limited; no token or payment is requested. Generated images may vary from your character descriptions. This is text-to-image, not reference-image conditioning.</p><label>Image dimensions<select id="l71-image-size"><option value="576,1024">9:16 portrait — 576 × 1024</option><option value="1024,576">16:9 landscape — 1024 × 576</option><option value="768,768">Square — 768 × 768</option></select></label><label>Seed (0–2147483647)<input id="l71-seed" type="number" min="0" max="2147483647" step="1" value="42"></label><label><input id="l71-random" type="checkbox" style="width:auto" checked> Random seed</label><label><input id="l71-image-consent" type="checkbox" style="width:auto"> I authorize sending this text prompt to Black Forest Labs’ public Hugging Face demo. Do not include confidential information.</label><button id="l71-image-generate" type="button">Generate AI scene image</button><button id="l71-image-cancel" type="button" class="secondary" disabled>Stop waiting for image</button><p class="hint">Stopping the wait may not cancel the provider’s server job. No automatic retry.</p><p id="l71-image-status" role="status" aria-live="polite">Ready to test the public image provider.</p><img id="l71-image-result" class="reference" alt="Generated scene artwork" hidden><a id="l71-image-download" hidden>Download generated image</a><button id="l71-image-save" type="button" class="secondary" disabled>Save generated image to storyboard</button><p><a href="https://huggingface.co/spaces/black-forest-labs/FLUX.1-schnell" target="_blank" rel="noopener noreferrer">Open official image demo if direct generation fails</a></p></details><label>Import artwork for selected scene<input id="l71-import" type="file" accept="image/jpeg,image/png,image/webp" multiple></label><p class="hint">Up to 40 saved images across projects, 100 MB total, 10 MB per image. Back up important images separately.</p><p id="l71-status" role="status" aria-live="polite">Opening storyboard storage…</p><div id="l71-list"></div>';
target.querySelector('h2').after(panel);
const q=k=>document.getElementById('l71-'+k),msg=t=>q('status').textContent=t;
let db=null,busy=true,project='',items=[],urls=[],selectedCast=new Set(),shotList=[],imageController=null,generatedImage=null,generatedURL='';
const maxFile=10000000,totalCap=100*1048576;
const pid=()=>String(id);
function controls(){q('import').disabled=busy||!db||!q('scene').value;q('refresh').disabled=busy;for(const b of q('list').querySelectorAll('button'))b.disabled=busy;for(const k of ['scene','prepare','prompt','image-size','seed','random','image-consent','image-generate'])q(k).disabled=busy;q('image-cancel').disabled=!imageController;q('image-save').disabled=busy||!db||!generatedImage||generatedImage.project!==pid();for(const b of q('cast').querySelectorAll('input'))b.disabled=busy;}
function revoke(){for(const u of urls)URL.revokeObjectURL(u);urls=[];}
function readAll(){return new Promise((resolve,reject)=>{const tx=db.transaction('images','readonly'),r=tx.objectStore('images').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);tx.onabort=()=>reject(tx.error);});}
function selectedScene(){const n=Number(q('scene').value)-1;return q('scene').value&&shotList[n]?shotList[n]:null;}
function refreshOptions(reset=false){
const old=q('scene').value;shotList=scenes.map(s=>({...s}));q('scene').replaceChildren(new Option('Select a saved scene',''));shotList.forEach((s,i)=>q('scene').add(new Option((i+1)+'. '+s.title,String(i+1))));if(!reset&&shotList[Number(old)-1])q('scene').value=old;else if(shotList.length)q('scene').value='1';
if(reset){selectedCast=new Set(characters.map((_,i)=>i));q('prompt').value='';q('image-consent').checked=false;const sizes={'9:16 Vertical':'576,1024','16:9 Widescreen':'1024,576','1:1 Square':'768,768'};q('image-size').value=sizes[document.getElementById('ratio').value]||'576,1024';}
q('cast').replaceChildren();const title=document.createElement('p');title.textContent='Include character profiles in the prompt:';q('cast').append(title);
characters.forEach((c,i)=>{const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.style.width='auto';check.checked=selectedCast.has(i);check.onchange=()=>{if(check.checked)selectedCast.add(i);else selectedCast.delete(i);};label.append(check,document.createTextNode(' '+c.name));q('cast').append(label);});
if(!characters.length){const p=document.createElement('p');p.className='hint';p.textContent='Add characters in Character Studio first, if needed.';q('cast').append(p);}
controls();
}
function render(){revoke();q('list').replaceChildren();const p=pid();for(const item of items.filter(x=>x.project===p).sort((a,b)=>b.created-a.created)){
const row=document.createElement('div');row.className='item';const img=document.createElement('img');img.className='reference';img.alt=item.sceneTitle+' storyboard image';img.style.maxHeight='180px';const url=URL.createObjectURL(item.blob);urls.push(url);img.src=url;const label=document.createElement('p');label.textContent=item.sceneTitle+' — '+item.name;row.append(img,label);
const buttons=[['Use image for video',()=>useImage(item)],['Download image',()=>{const a=document.createElement('a');a.href=url;a.download=item.name;document.body.append(a);a.click();a.remove();}],['Remove saved image',async()=>{if(!confirm('Remove this storyboard copy? Original files are unchanged.'))return;await transaction(store=>store.delete(item.id));items=await readAll();render();msg('Storyboard image removed.');}]];
for(const [name,action] of buttons){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=name;b.onclick=async()=>{if(busy)return;busy=true;controls();try{await action();}catch(e){msg(e.message);}finally{busy=false;controls();}};row.append(b);}q('list').append(row);}
if(!q('list').children.length){const p=document.createElement('p');p.className='hint';p.textContent='No saved artwork for this project yet.';q('list').append(p);}controls();}
function transaction(action){return new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');try{action(tx.objectStore('images'),tx);}catch(e){tx.abort();reject(e);}tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Storyboard storage limit reached or write failed.'));});}
async function add(file,scene,projectId){
if(!['image/jpeg','image/png','image/webp'].includes(file.type)||!file.size||file.size>maxFile)throw Error('Choose a JPEG, PNG or WebP under 10 MB.');
const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();if(!im.naturalWidth||!im.naturalHeight)throw Error('Invalid image.');}finally{URL.revokeObjectURL(url);}
const item={id:crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2),project:projectId,sceneTitle:scene.title,description:scene.description,name:file.name.slice(0,160),blob:file,created:Date.now()};
await transaction((store,tx)=>{const r=store.getAll();r.onsuccess=()=>{const all=r.result;if(all.length>=40||all.reduce((sum,x)=>sum+x.blob.size,0)+file.size>totalCap){tx.abort();return;}store.put(item);};});
}
function useImage(item){
if(item.project!==pid())throw Error('Project changed. Refresh storyboard.');
const input=document.getElementById('lv6-image');if(!input||input.disabled)throw Error('Video input unavailable.');
try{const dt=new DataTransfer();dt.items.add(new File([item.blob],item.name,{type:item.blob.type}));input.files=dt.files;if(input.files.length!==1||input.files[0].size!==item.blob.size)throw Error('Transfer failed.');input.dispatchEvent(new Event('change',{bubbles:true}));}catch(e){throw Error('Download the image and choose it in the AI Video image input manually.');}
document.getElementById('lv6-prompt').value=item.description;document.getElementById('lv6-consent').checked=false;msg('Artwork and scene direction transferred. Choose AI video or local camera motion below.');input.scrollIntoView({behavior:'smooth',block:'center'});
}
function sync(force=false){if(busy)return;const p=pid();if(force||project!==p){const changed=project!==p;project=p;refreshOptions(changed||force);render();if(db)msg('Storyboard for '+(document.getElementById('title').value||'Untitled project')+'.');}}
q('refresh').onclick=()=>sync(true);q('scene').onchange=()=>{q('prompt').value='';q('image-consent').checked=false;controls();};
q('prepare').onclick=()=>{const scene=selectedScene();if(!scene){msg('Save a scene in Scene Director, then refresh.');return;}q('prompt').value=imagePrompt(scene,characters.filter((_,i)=>selectedCast.has(i)),document.getElementById('style').value,document.getElementById('ratio').value);q('image-consent').checked=false;msg('Image prompt ready. Generate a scene image here or copy it to another image tool.');};
q('copy').onclick=async()=>{if(!q('prompt').value.trim())return;try{await navigator.clipboard.writeText(q('prompt').value);msg('Image prompt copied.');}catch(e){q('prompt').focus();q('prompt').select();msg('Select and copy the prompt manually.');}};

const imageBase='https://black-forest-labs-flux-1-schnell.hf.space';
function parseImageResult(stream){
for(const block of stream.split(/\r?\n\r?\n/)){
const event=block.match(/^event:\s*(.+)$/m)?.[1].trim(),data=block.split(/\r?\n/).filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trim()).join('\n');
if(event==='error')throw Error('Image provider rejected the job or GPU quota is unavailable.');
if(event!=='complete')continue;
const result=JSON.parse(data),image=result?.[0];
if(!image||typeof image!=='object'||(!image.url&&!image.path))throw Error('Provider did not return an image file.');
const raw=image.url||imageBase+'/gradio_api/file='+encodeURIComponent(image.path);
if(typeof raw!=='string'||!raw.startsWith(imageBase+'/gradio_api/file='))throw Error('Unexpected image output URL.');
return {url:raw,seed:Number.isInteger(result[1])?result[1]:null};
}
throw Error('Provider did not return a completed image.');
}
async function requestImage(prompt,seed,random,size,controller){
const [w,h]=size.split(',').map(Number);
if(![[576,1024],[1024,576],[768,768]].some(([x,y])=>x===w&&y===h))throw Error('Unsupported image dimensions.');
if(!Number.isInteger(seed)||seed<0||seed>2147483647)throw Error('Invalid seed.');
if(!prompt.trim()||prompt.length>6000)throw Error('Enter a prompt of 1–6000 characters.');
async function req(path,opts={}){const r=await fetch(imageBase+path,{...opts,credentials:'omit',redirect:'error',signal:controller.signal});if(!r.ok)throw Error('Image provider HTTP '+r.status);return r;}
const info=await(await req('/gradio_api/info')).json();
const endpoint=info?.named_endpoints?.['/infer'];
if(!endpoint||endpoint.parameters?.length!==6||endpoint.parameters.map(p=>p.parameter_name||'').join(',')!=='prompt,seed,randomize_seed,width,height,num_inference_steps')throw Error('Provider API unavailable or its input signature changed. Open the official demo instead.');
const job=await(await req('/gradio_api/call/infer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[prompt,seed,random,w,h,4]})})).json();
if(typeof job.event_id!=='string'||!job.event_id)throw Error('Image provider did not return a job ID.');
const result=parseImageResult(await(await req('/gradio_api/call/infer/'+encodeURIComponent(job.event_id))).text());
const url=new URL(result.url);
if(url.origin!==imageBase||!url.pathname.startsWith('/gradio_api/file='))throw Error('Unexpected image output URL.');
const r=await fetch(url.href,{credentials:'omit',redirect:'error',signal:controller.signal});
if(!r.ok)throw Error('Cannot retrieve generated image.');
const blob=await r.blob();
if(!['image/jpeg','image/png','image/webp'].includes(blob.type)||!blob.size||blob.size>maxFile)throw Error('Unexpected or oversized image response.');
return {blob,seed:result.seed};
}
window.LuminosaImageEngine={generate:async(text,approved)=>{if(approved!==true)throw Error('Authorize portrait prompt first.');if(busy)throw Error('Image studio busy.');busy=true;const controller=new AbortController();imageController=controller;controls();const timer=setTimeout(()=>controller.abort(),180000);try{return await requestImage(text,0,true,'768,768',controller);}finally{clearTimeout(timer);imageController=null;busy=false;controls();sync();}}};
const imageStatus=t=>q('image-status').textContent=t;
for(const k of ['prompt','image-size','seed','random'])q(k).addEventListener('input',()=>q('image-consent').checked=false);
q('image-cancel').onclick=()=>{if(imageController){imageController.abort();q('image-cancel').disabled=true;imageStatus('Stopping the wait…');}};
q('image-generate').onclick=async()=>{
if(busy)return;const scene=selectedScene(),projectId=pid(),prompt=q('prompt').value.trim(),seed=Number(q('seed').value),random=q('random').checked,size=q('image-size').value;
if(!scene){imageStatus('Save and select a scene first.');return;}if(!prompt||prompt.length>6000){imageStatus('Prepare a prompt of 1–6000 characters.');return;}if(!q('image-consent').checked){imageStatus('Confirm permission to send this text to the image provider.');return;}
busy=true;const controller=new AbortController();imageController=controller;controls();q('image-consent').checked=false;
const timer=setTimeout(()=>controller.abort(),180000);
try{
imageStatus('Checking the public image provider, then submitting your prompt. Keep the app open.');
const result=await requestImage(prompt,seed,random,size,controller);
if(pid()!==projectId)throw Error('Project changed. Return to your original project and generate again.');
const url=URL.createObjectURL(result.blob);try{const im=new Image();im.src=url;await im.decode();}catch(e){URL.revokeObjectURL(url);throw Error('Returned image cannot be decoded.');}
if(generatedURL)URL.revokeObjectURL(generatedURL);generatedURL=url;
const ext=result.blob.type==='image/png'?'png':result.blob.type==='image/webp'?'webp':'jpg';
const file=new File([result.blob],'Luminosa-scene-'+Date.now()+'.'+ext,{type:result.blob.type});
generatedImage={file,scene,project:projectId};
q('image-result').src=url;q('image-result').hidden=false;q('image-download').href=url;q('image-download').download=file.name;q('image-download').hidden=false;
if(result.seed!==null)q('seed').value=String(result.seed);
imageStatus('Image returned. Review it, download it or save it to the storyboard. '+(result.seed!==null?'Seed: '+result.seed+'.':''));
}catch(e){imageStatus((e.name==='AbortError'?'Stopped or timed out.':e.message)+' Previous successful image is retained. You can use the official demo or import artwork.');}
finally{clearTimeout(timer);imageController=null;busy=false;controls();sync();}
};
q('image-save').onclick=async()=>{if(busy||!db||!generatedImage||generatedImage.project!==pid())return;const result=generatedImage;busy=true;controls();try{await add(result.file,result.scene,result.project);items=await readAll();render();imageStatus('Image saved to this project’s storyboard. Use it for video below.');generatedImage=null;}catch(e){imageStatus(e.message+' Download your image as a backup.');}finally{busy=false;controls();sync();}};

q('import').onchange=async()=>{if(busy)return;const scene=selectedScene(),projectId=pid(),files=Array.from(q('import').files);if(!scene||!files.length)return;busy=true;controls();try{for(const file of files)await add(file,scene,projectId);items=await readAll();render();msg(files.length+' image(s) saved in the storyboard.');}catch(e){try{items=await readAll();render();}catch(_){}msg(e.message+' Earlier images may already be saved.');}finally{q('import').value='';busy=false;controls();sync();}};
document.addEventListener('click',()=>queueMicrotask(()=>sync()));document.getElementById('importer')?.addEventListener('change',()=>setTimeout(()=>sync(),500));
controls();(async()=>{try{db=await new Promise((resolve,reject)=>{const r=indexedDB.open('luminosa-storyboard-v71',1);r.onupgradeneeded=()=>r.result.createObjectStore('images',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Storage blocked.'));});items=await readAll();}catch(e){db=null;msg('Storyboard storage unavailable. You can still prepare image prompts and import images directly in AI Visual Studio.');}finally{busy=false;sync(true);}})();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
