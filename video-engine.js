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
panel.innerHTML=`<h2>AI Video Generation - Beta</h2>
<p class="hint">Experimental silent clips (0.5-5 seconds). Public Hugging Face provider; authentication, GPU quota and availability may prevent generation. No payment or API token is requested. Use family-friendly prompts and authorized, non-sensitive images.</p>
<label>Saved character reference<select id="lv6-character"></select></label>
<button class="secondary" id="lv6-refresh" type="button">Refresh characters and scenes</button>
<label>Or upload an image<input id="lv6-image" type="file" accept="image/jpeg,image/png,image/webp"></label>
<img id="lv6-thumb" class="reference" alt="Selected reference" hidden style="max-height:160px">
<label>Scene<select id="lv6-scene"></select></label>
<button class="secondary" id="lv6-use" type="button">Use selected scene as motion prompt</button>
<label>Motion prompt<textarea id="lv6-prompt" placeholder="Describe movement in a single short shot."></textarea></label>
<label>Duration (seconds)<input id="lv6-duration" type="number" min="0.5" max="5" step="0.1" value="2"></label>
<label><input id="lv6-consent" type="checkbox" style="width:auto"> I authorize sending this selected image and prompt to the third-party provider.</label>
<button id="lv6-generate" type="button">Generate Test Video</button>
<p id="lv6-status" role="status" aria-live="polite">Ready for a test.</p>
<video id="lv6-video" controls playsinline hidden></video>
<a id="lv6-download" hidden target="_blank" rel="noopener noreferrer">Open / Save Generated Video</a>
<button id="lv6-add-generated" class="secondary" type="button" hidden>Add generated clip to timeline</button>
<p><a href="https://huggingface.co/spaces/zerogpu-aoti/wan2-2-fp8da-aoti-faster" target="_blank" rel="noopener noreferrer">Open provider demo if direct generation fails</a></p>`;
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
timeline.innerHTML=`<h2>Movie Timeline - V6</h2>
<p class="hint">Import short clips, arrange them and export a silent combined video if your browser supports recording. Clips are session-only: keep original files. Export is 720p, not 4K, without audio or captions. Keep the app visible during export.</p>
<label>Add local video clips<input id="lv6-clips" type="file" accept="video/*" multiple></label><div id="lv6-list"></div>
<video id="lv6-play" controls playsinline hidden></video>
<button id="lv6-play-all" class="secondary" type="button">Play timeline in order</button>
<label>Output aspect ratio<select id="lv6-ratio"><option value="720,1280">9:16 vertical</option><option value="1280,720">16:9 widescreen</option><option value="720,720">1:1 square</option></select></label>
<button id="lv6-export" type="button">Export silent combined video</button>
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
if(header)for(const n of header.childNodes)if(n.nodeType===3)n.textContent=n.textContent.replace(/Version [\d.]+(?: Beta)?/,'Version 6.0 Beta');
const el=k=>document.getElementById('lv6-'+k);
const image=el('image'),prompt=el('prompt'),consent=el('consent'),choice=el('character'),sceneChoice=el('scene'),thumb=el('thumb');
let refs=[],shotRefs=[],thumbnailURL='',lastVideo='',clipList=[],playbackIndex=-1,playing=false,exportCancel=false,exporting=false,outURL='',projectKey='';
function currentProject(){return typeof id==='undefined'?'':String(id);}
function clearResult(){lastVideo='';el('video').pause();el('video').removeAttribute('src');el('video').load();el('video').hidden=true;el('download').hidden=true;el('download').removeAttribute('href');el('add-generated').hidden=true;}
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
el('generate').onclick=async()=>{const btn=el('generate'),status=el('status'),project=currentProject();btn.disabled=true;clearResult();try{if(!consent.checked)throw Error('Confirm upload permission first.');const text=prompt.value;const duration=el('duration').value;const ref=choice.value!==''?refs[Number(choice.value)]:null;const selected=ref?await(await fetch(ref.image)).blob():image.files[0];status.textContent='Submitting video test...';const href=await generate(selected,text,duration,true);if(project!==currentProject()){status.textContent='Project changed; result not attached.';return;}lastVideo=href;el('video').src=href;el('video').hidden=false;el('download').href=href;el('download').hidden=false;el('add-generated').hidden=false;status.textContent='Video returned. Save it before the link expires.';}catch(e){status.textContent='Test failed: '+(e.name==='AbortError'?'Request timed out.':e.message)+'. No automatic retry. Try the provider demo; do not pay or enter a token.';}finally{btn.disabled=false;consent.checked=false;}};
const speech=window.speechSynthesis;let voices=[];
function updateVoices(){voices=speech?.getVoices()||[];el('voice').replaceChildren(new Option('Browser default',''));voices.forEach((v,i)=>el('voice').add(new Option(`${v.name} (${v.lang})`,String(i))));}
updateVoices();speech?.addEventListener('voiceschanged',updateVoices);
el('use-script').onclick=()=>{el('narration').value=document.getElementById('script')?.value||'';};
el('speak').onclick=()=>{const text=el('narration').value.trim(),status=el('voice-status');if(!speech||!window.SpeechSynthesisUtterance){status.textContent='Speech preview unavailable in this browser.';return;}if(!text){status.textContent='Enter narration first.';return;}speech.cancel();const utterance=new SpeechSynthesisUtterance(text);if(el('voice').value!=='')utterance.voice=voices[Number(el('voice').value)]||null;utterance.rate=Math.min(2,Math.max(.5,Number(el('rate').value)||1));utterance.onend=()=>status.textContent='Voice preview finished.';utterance.onerror=e=>status.textContent='Voice preview unavailable: '+e.error;speech.speak(utterance);status.textContent='Playing voice preview...';};
el('stop').onclick=()=>{speech?.cancel();el('voice-status').textContent='Stopped.';};
function stamp(ms){let t=Math.round(ms),h=Math.floor(t/3600000),m=Math.floor(t/60000)%60,s=Math.floor(t/1000)%60;return [h,m,s].map(x=>String(x).padStart(2,'0')).join(':')+','+String(t%1000).padStart(3,'0');}
el('srt').onclick=()=>{let ms=0;const list=typeof scenes!=='undefined'?scenes:[];const srt=list.map((s,i)=>{const start=ms;ms+=Math.max(1,Math.min(600,Number(s.duration)||10))*1000;return `${i+1}\n${stamp(start)} --> ${stamp(ms)}\n${String(s.description||'').replace(/\n{2,}/g,'\n')}\n`;}).join('\n');if(!srt){el('voice-status').textContent='Add a scene first.';return;}download('Luminosa-planned-captions.srt',srt,'text/plain');el('voice-status').textContent='Planned captions exported.';};
const player=el('play'),timelineStatus=el('timeline-status');
function stopPlayback(){playing=false;playbackIndex=-1;player.pause();player.removeAttribute('src');player.load();player.hidden=true;}
function renderClips(){const list=el('list');list.replaceChildren();clipList.forEach((c,i)=>{const row=document.createElement('div');row.className='item';const label=document.createElement('p');label.textContent=`${i+1}. ${c.name}`;row.append(label);const actions=document.createElement('div');actions.className='row';for(const [title,fn,disabled] of [['Up',()=>swap(i,-1),i===0],['Down',()=>swap(i,1),i===clipList.length-1],['Remove',()=>{stopPlayback();URL.revokeObjectURL(c.url);clipList.splice(i,1);renderClips();},false]]){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=title;b.disabled=exporting||disabled;b.onclick=fn;actions.append(b);}row.append(actions);list.append(row);});el('export').disabled=exporting||!clipList.length;el('play-all').disabled=exporting||!clipList.length;el('clips').disabled=exporting;el('add-generated').disabled=exporting;el('cancel').disabled=!exporting;}
function swap(i,delta){stopPlayback();[clipList[i],clipList[i+delta]]=[clipList[i+delta],clipList[i]];renderClips();}
function addClip(file,name){if(exporting)return;if(clipList.length>=30)throw Error('Maximum 30 clips per session.');if(file.size>100*1024*1024)throw Error('Clip exceeds 100 MB.');clipList.push({name,url:URL.createObjectURL(file)});renderClips();}
el('clips').onchange=()=>{try{for(const f of el('clips').files)addClip(f,f.name);timelineStatus.textContent=`${clipList.length} clip(s) in timeline.`;}catch(e){timelineStatus.textContent=e.message;}el('clips').value='';};
el('add-generated').onclick=async()=>{const href=lastVideo;if(!href||exporting)return;el('add-generated').disabled=true;try{const r=await fetch(href,{credentials:'omit'});if(!r.ok)throw Error('Download unavailable.');const b=await r.blob();if(!b.type.startsWith('video/'))throw Error('Provider did not return video bytes.');addClip(b,'Generated clip '+(clipList.length+1));timelineStatus.textContent='Generated clip added.';}catch(e){timelineStatus.textContent=e.message+' Save the clip using its link and import it manually.';}finally{el('add-generated').disabled=exporting;}};
async function playNext(){if(!playing)return;playbackIndex++;if(playbackIndex>=clipList.length){playing=false;timelineStatus.textContent='Timeline playback finished.';return;}player.hidden=false;player.src=clipList[playbackIndex].url;try{await player.play();}catch(e){playing=false;timelineStatus.textContent='Playback blocked. Tap the video play button.';}}
player.onended=playNext;el('play-all').onclick=()=>{stopPlayback();playing=true;playNext();};
el('cancel').onclick=()=>{exportCancel=true;};
el('export').onclick=async()=>{if(exporting||!clipList.length)return;if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){timelineStatus.textContent='This browser cannot export combined videos. Timeline playback remains available.';return;}stopPlayback();exporting=true;exportCancel=false;renderClips();const snapshot=[...clipList];const canvas=document.createElement('canvas');[canvas.width,canvas.height]=el('ratio').value.split(',').map(Number);const ctx=canvas.getContext('2d');let recorder,stream,source,done;try{const mime=['video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime)throw Error('No supported video encoder.');stream=canvas.captureStream(24);recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2500000});const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};done=new Promise((resolve,reject)=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType||mime}));recorder.onerror=e=>reject(e.error||Error('Encoding failed.'));});done.catch(()=>{});ctx.fillStyle='black';ctx.fillRect(0,0,canvas.width,canvas.height);recorder.start(500);
for(let i=0;i<snapshot.length;i++){if(exportCancel)throw Error('Export cancelled.');timelineStatus.textContent=`Recording clip ${i+1} of ${snapshot.length} in real time...`;source=document.createElement('video');source.muted=true;source.playsInline=true;source.preload='auto';source.src=snapshot[i].url;await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Clip loading timed out.')),15000);source.onloadeddata=()=>{clearTimeout(timer);resolve();};source.onerror=()=>{clearTimeout(timer);reject(Error('Unsupported clip: '+snapshot[i].name));};if(source.readyState>=2){clearTimeout(timer);resolve();}});if(!Number.isFinite(source.duration)||source.duration>180)throw Error('Each clip must be no longer than 3 minutes.');if(exportCancel)throw Error('Export cancelled.');await source.play();await new Promise((resolve,reject)=>{let frame=0;const timer=setTimeout(()=>finish(Error('Clip playback timed out.')),Math.max(15000,source.duration*1000+10000));function finish(err){clearTimeout(timer);cancelAnimationFrame(frame);source.pause();err?reject(err):resolve();}function draw(){if(exportCancel){finish(Error('Export cancelled.'));return;}const w=source.videoWidth,h=source.videoHeight,scale=Math.min(canvas.width/w,canvas.height/h);ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,(canvas.width-w*scale)/2,(canvas.height-h*scale)/2,w*scale,h*scale);if(source.ended){finish();return;}frame=requestAnimationFrame(draw);}draw();});source.removeAttribute('src');source.load();source=null;}
recorder.stop();const blob=await done;if(!blob.size)throw Error('Encoder returned no video.');if(outURL)URL.revokeObjectURL(outURL);outURL=URL.createObjectURL(blob);el('output').src=outURL;el('output').hidden=false;el('output-link').href=outURL;el('output-link').download='Luminosa-movie.'+(blob.type.includes('mp4')?'mp4':'webm');el('output-link').hidden=false;timelineStatus.textContent='Silent combined video ready. Save it to Files.';}catch(e){timelineStatus.textContent=e.message;}finally{if(source){source.pause();source.removeAttribute('src');source.load();}if(recorder&&recorder.state!=='inactive')recorder.stop();stream?.getTracks().forEach(t=>t.stop());exporting=false;renderClips();}};
renderClips();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
