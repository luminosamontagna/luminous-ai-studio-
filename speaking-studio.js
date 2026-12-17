/* Luminosa V7.8 — experimental speaking portrait studio */
(()=>{
'use strict';
const BASE='https://multimodalart-moda-fast-talking-head.hf.space';
const ENDPOINT='/generate_motion';
const NAMES=['source_image_path','driving_audio_path','emotion_name','cfg_scale'];
const DEFAULTS=['None',1.2];
function apiArgs(info){
const entry=info?.named_endpoints?.[ENDPOINT];
if(!entry||entry.parameters?.map(p=>p.parameter_name).join(',')!==NAMES.join(','))throw Error('MoDA API is unavailable or its signature changed. No files uploaded.');
return DEFAULTS.slice();
}
function resultFromSSE(body){
for(const block of body.split(/\r?\n\r?\n/)){
const event=block.match(/^event:\s*(.+)$/m)?.[1].trim();
const data=block.split(/\r?\n/).filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trim()).join('\n');
if(event==='error'){let reason='';try{const x=JSON.parse(data);reason=typeof x==='string'?x:typeof x?.error==='string'?x.error:'';}catch(_){reason=data;}throw Error('Provider rejected the job'+(reason?' — '+reason.slice(0,350):'. No detailed cause returned.'));}
if(event==='complete'){const x=JSON.parse(data)?.[0];const f=x?.video||x;if(!f||(!f.url&&!f.path))throw Error('No video file returned.');const raw=f.url||BASE+'/gradio_api/file='+encodeURIComponent(f.path);const u=new URL(raw,BASE);if(u.origin!==BASE||!u.pathname.startsWith('/gradio_api/file='))throw Error('Unexpected video URL.');return u.href;}
}
throw Error('Provider did not return a completed video.');
}
function mount(){
const anchor=document.getElementById('l63');if(!anchor||document.getElementById('l77'))return;
const p=document.createElement('section');p.id='l77';
p.innerHTML='<h2>Speaking Character Studio — V7.8 Beta</h2><p class="hint">Experimental MoDA portrait animation (public Hugging Face demo). Select a saved human character and a saved dialogue line of up to 5 seconds. No separate file download needed. The previous EchoMimic provider reserved 200 seconds and was rejected. MoDA requests 120 seconds; free or unauthenticated GPU limits can still prevent generation. No paid service or token is used. Human face close-ups only; animal or nonhuman characters are not verified. This is not full-body movie generation.</p><button id="l77-refresh" class="secondary" type="button">Refresh saved characters and dialogue</button><label>Character<select id="l77-char"></select></label><img id="l77-image" class="reference" alt="Selected character reference" hidden style="max-height:240px"><label>Optional alternate portrait<input id="l77-upload" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Saved dialogue line<select id="l77-audio"></select></label><audio id="l77-voice" controls hidden style="width:100%"></audio><button id="l77-preview" class="secondary" type="button">Preview selected dialogue</button><label><input id="l77-consent" type="checkbox" style="width:auto"> I authorize sending the displayed reference portrait and selected voice audio to the public MoDA provider. I have permission to use these files.</label><button id="l77-generate" type="button">Generate speaking character</button><button id="l77-stop" class="secondary" type="button" disabled>Stop waiting</button><p class="hint">Keep Luminosa visible. Stopping the wait might not cancel a server job. No automatic retries. If successful, the original video with speech is saved to Media Library; the silent timeline exporter does not preserve its audio.</p><p id="l77-status" role="status" aria-live="polite">Refresh saved characters and dialogue to begin.</p><video id="l77-result" controls playsinline hidden></video><a id="l77-download" hidden style="color:#d4af37">Download speaking video</a><button id="l77-save" class="secondary" type="button" disabled>Save speaking video to Media Library</button><a href="https://huggingface.co/spaces/multimodalart/MoDA-fast-talking-head" target="_blank" rel="noopener noreferrer">Open MoDA demo if direct access fails</a>';
anchor.after(p);const q=k=>document.getElementById('l77-'+k),msg=t=>q('status').textContent=t;
let cast=[],lines=[],project='',busy=false,controller=null,voiceURL='',imageURL='',resultURL='',result=null,saved=false,providerURL='',quotaBlocked=false;
function controls(){for(const k of ['refresh','char','audio','upload','preview','consent','generate'])q(k).disabled=busy;q('generate').disabled=busy||quotaBlocked;q('stop').disabled=!controller;q('save').disabled=busy||!result||saved;}
function imageChoice(){const file=q('upload').files[0];if(file)return file;const c=cast[Number(q('char').value)];return q('char').value!==''&&c?c.image:null;}
function updateImage(){if(imageURL)URL.revokeObjectURL(imageURL);imageURL='';const source=imageChoice();if(source instanceof Blob){imageURL=URL.createObjectURL(source);q('image').src=imageURL;}else if(source){q('image').src=source;}else q('image').removeAttribute('src');q('image').hidden=!source;q('consent').checked=false;}
function refresh(){
if(busy)return;project=String(id);const old=q('char').selectedOptions[0]?.textContent||'';
cast=characters.filter(c=>typeof c.image==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(c.image));lines=window.LuminosaDialogue?.list()||[];
q('char').replaceChildren(new Option('Select saved character',''));cast.forEach((c,i)=>q('char').add(new Option(c.name,String(i))));const n=cast.findIndex(c=>c.name===old||/^liliy$/i.test(c.name));if(n>=0)q('char').value=String(n);else if(cast.length)q('char').value='0';
q('audio').replaceChildren(new Option('Select saved dialogue',''));lines.forEach((r,i)=>q('audio').add(new Option(r.name+' ('+r.duration.toFixed(2)+' s)',String(i))));if(lines.length===1)q('audio').value='0';q('upload').value='';q('voice').hidden=true;q('voice').removeAttribute('src');if(voiceURL)URL.revokeObjectURL(voiceURL);voiceURL='';updateImage();msg(cast.length+' saved portraits and '+lines.length+' dialogue lines available. Select and preview before approving.');controls();
}
function selection(){if(project!==String(id))throw Error('Project changed. Refresh saved characters and dialogue.');const source=imageChoice(),line=q('audio').value!==''?lines[Number(q('audio').value)]:null;if(!source||!line)throw Error('Select a portrait and dialogue line first.');const current=window.LuminosaDialogue?.list().find(r=>r.index===line.index);if(!current||current.name!==line.name||Math.abs(current.duration-line.duration)>.001)throw Error('Dialogue changed. Refresh and select again.');if(line.duration<=0||line.duration>5)throw Error('Choose a speech line of at most 5 seconds.');return {source,line,name:q('upload').files[0]?'Portrait':cast[Number(q('char').value)].name};}
q('refresh').onclick=refresh;q('char').onchange=()=>{q('upload').value='';updateImage();};q('upload').onchange=updateImage;q('audio').onchange=()=>{q('consent').checked=false;q('voice').pause();q('voice').hidden=true;};
q('preview').onclick=()=>{try{const {line}=selection();const audio=window.LuminosaDialogue.get(line.index);if(voiceURL)URL.revokeObjectURL(voiceURL);voiceURL=URL.createObjectURL(audio);q('voice').src=voiceURL;q('voice').hidden=false;q('voice').play().catch(()=>{});}catch(e){msg(e.message);}};
q('stop').onclick=()=>{controller?.abort();q('stop').disabled=true;};
async function saveResult(){if(!result||saved)return;await window.LuminosaMedia.saveVideo(result,result.name);saved=true;msg('Speaking video saved to Media Library with its original audio. Review facial movement and lip sync before using it.');}
q('save').onclick=async()=>{if(busy||saved||!result)return;busy=true;controls();try{await saveResult();}catch(e){msg(e.message);}finally{busy=false;controls();}};
q('generate').onclick=async()=>{
if(busy||quotaBlocked)return;
let chosen;try{chosen=selection();if(!q('consent').checked)throw Error('Authorize the selected image and audio first.');}catch(e){msg(e.message);return;}
const audio=window.LuminosaDialogue.get(chosen.line.index);busy=true;q('consent').checked=false;controller=new AbortController();const signal=controller.signal;controls();const timer=setTimeout(()=>controller.abort(),420000);let stage='Checking provider API';
try{
msg(stage+'…');const photo=chosen.source instanceof Blob?chosen.source:await(await fetch(chosen.source,{signal})).blob();if(!['image/jpeg','image/png','image/webp'].includes(photo.type)||!photo.size||photo.size>10000000)throw Error('Select a JPEG, PNG or WebP under 10 MB.');
async function req(path,opts={}){const r=await fetch(BASE+path,{...opts,signal,credentials:'omit',redirect:'error'});if(!r.ok)throw Error('HTTP '+r.status+' '+(await r.text()).slice(0,220));return r;}
const defaults=apiArgs(await(await req('/gradio_api/info')).json());
stage='Uploading approved portrait and voice';msg(stage+'…');const form=new FormData();const imageName='portrait.'+(photo.type==='image/png'?'png':photo.type==='image/webp'?'webp':'jpg');form.append('files',photo,imageName);form.append('files',audio,audio.name);const uploaded=await(await req('/gradio_api/upload',{method:'POST',body:form})).json();if(!Array.isArray(uploaded)||uploaded.length!==2||uploaded.some(x=>typeof x!=='string'||!x))throw Error('Provider did not return two uploaded file paths.');
const fd=(path,orig_name,mime_type)=>({path,orig_name,mime_type,meta:{_type:'gradio.FileData'}});
stage='Generating speaking portrait';msg(stage+'… Keep Luminosa visible.');const job=await(await req('/gradio_api/call'+ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[fd(uploaded[0],imageName,photo.type),fd(uploaded[1],audio.name,audio.type),...defaults]})})).json();if(typeof job.event_id!=='string'||!job.event_id)throw Error('No job identifier returned.');
providerURL=resultFromSSE(await(await req('/gradio_api/call'+ENDPOINT+'/'+encodeURIComponent(job.event_id))).text());
stage='Downloading speaking video';msg(stage+'…');const response=await fetch(providerURL,{signal,credentials:'omit',redirect:'error'});if(!response.ok)throw Error('Video download HTTP '+response.status);const blob=await response.blob();if(!blob.type.startsWith('video/')||!blob.size||blob.size>100*1048576)throw Error('Invalid or oversized video output.');
const name='Speaking-'+chosen.name.replace(/[^a-zA-Z0-9_-]/g,'-')+'-'+Date.now()+'.'+(blob.type.includes('webm')?'webm':'mp4');const next=new File([blob],name,{type:blob.type});const url=URL.createObjectURL(next);if(resultURL)URL.revokeObjectURL(resultURL);result=next;resultURL=url;saved=false;q('result').src=url;q('result').hidden=false;q('download').href=url;q('download').download=name;q('download').hidden=false;stage='Saving locally';await saveResult();
}catch(e){const reason=e.name==='AbortError'?'Stopped or timed out.':String(e.message||e);if(/requested GPU duration|illegal duration/i.test(reason)){quotaBlocked=true;msg('GPU reservation rejected by the provider. This is a server limit, not your audio duration. Repeated attempts in this session are disabled. Your saved media and dialogue are unchanged.');}else{msg(stage+' failed: '+reason+' Previous saved media and dialogue are unchanged. '+(result&&!saved?'Download or save the returned video.':'No automatic retries.'));}}
finally{clearTimeout(timer);controller=null;busy=false;controls();}
};
controls();msg('Tap Refresh saved characters and dialogue. Your existing dialogue is kept.');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
