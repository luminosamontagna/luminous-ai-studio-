/* Luminosa V7.8 — experimental speaking portrait studio */
(()=>{
'use strict';
const CONTRACTS={
sadtalker:{endpoint:'/generate',names:['source_image','driven_audio','preprocess','still_mode','pose_style','expression_scale'],defaults:['crop',false,0,1]},
moda:{endpoint:'/generate_motion',names:['source_image_path','driving_audio_path','emotion_name','cfg_scale'],defaults:['None',1.2]}
};
const CONFIG_KEY='luminosa-speaking-backend-v79';
function backendOrigin(raw){
const match=String(raw||'').trim().match(/^https:\/\/([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.hf\.space\/?$/i);
if(!match)throw Error('Enter the HTTPS origin of your own Hugging Face Space, ending in .hf.space. No paths, credentials or tokens.');
return 'https://'+match[1].toLowerCase()+'.hf.space';
}
function apiArgs(info,kind){
const contract=CONTRACTS[kind];
if(!contract)throw Error('Choose a supported backend type.');
const entry=info?.named_endpoints?.[contract.endpoint];
if(!entry||entry.parameters?.map(p=>p.parameter_name).join(',')!==contract.names.join(','))throw Error('Backend API does not match the selected engine. No files uploaded.');
return {endpoint:contract.endpoint,defaults:contract.defaults.slice()};
}
function resultFromSSE(body,BASE){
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
p.innerHTML='<h2>Speaking Character Studio — V7.9 Beta</h2><p class="hint">Connect your own compatible Hugging Face Space for experimental portrait animation. No provider is selected by default. Check the connection before uploading any media. Free GPU limits still apply even to an owner-controlled Space. Use only public, non-confidential fictional assets. Human face close-ups only; animal or nonhuman characters and full-body animation are not verified.</p><details open><summary>Animation backend connection</summary><label>Engine contract<select id="l77-engine"><option value="sadtalker">SadTalker — dedicated Space</option><option value="moda">MoDA — dedicated Space</option></select></label><label>Space app address<input id="l77-backend" type="url" placeholder="https://your-space.hf.space" autocomplete="off" spellcheck="false"></label><button id="l77-check" type="button" class="secondary">Check backend connection (no media upload)</button><p id="l77-connection" role="status" aria-live="polite">No backend verified.</p><p class="hint">A successful connection check confirms API compatibility only, not GPU availability or animation quality. Configuration stays on this device. No account credentials or API tokens are stored.</p><a href="./animation-backend/SETUP.md" target="_blank" rel="noopener noreferrer">Dedicated backend setup guide</a></details><button id="l77-refresh" class="secondary" type="button">Refresh saved characters and dialogue</button><label>Character<select id="l77-char"></select></label><img id="l77-image" class="reference" alt="Selected character reference" hidden style="max-height:240px"><label>Optional alternate portrait<input id="l77-upload" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Saved dialogue line<select id="l77-audio"></select></label><audio id="l77-voice" controls hidden style="width:100%"></audio><button id="l77-preview" class="secondary" type="button">Preview selected dialogue</button><label><input id="l77-consent" type="checkbox" style="width:auto"> I authorize sending the displayed portrait and selected voice audio to the verified Space address above. I have permission to use these files.</label><button id="l77-generate" type="button">Generate speaking character</button><button id="l77-stop" class="secondary" type="button" disabled>Stop waiting</button><p class="hint">Keep Luminosa visible. Stopping the wait might not cancel a server job. No automatic retries. If successful, the original video with speech is saved to Media Library; the silent timeline exporter does not preserve its audio.</p><p id="l77-status" role="status" aria-live="polite">Refresh saved characters and dialogue to begin.</p><video id="l77-result" controls playsinline hidden></video><a id="l77-download" hidden style="color:#d4af37">Download speaking video</a><button id="l77-save" class="secondary" type="button" disabled>Save speaking video to Media Library</button><p class="hint">If GPU hosting is unavailable, preserve your draft and stop here. No automatic switch to another public demo.</p>';
anchor.after(p);const q=k=>document.getElementById('l77-'+k),msg=t=>q('status').textContent=t;
let cast=[],lines=[],project='',busy=false,controller=null,voiceURL='',imageURL='',resultURL='',result=null,saved=false,providerURL='',quotaBlocked=false,verified=null,checking=false;
function controls(){for(const k of ['refresh','char','audio','upload','preview','consent','generate','engine','backend','check'])q(k).disabled=busy||checking;q('generate').disabled=busy||checking||quotaBlocked||!verified;q('stop').disabled=!controller;q('save').disabled=busy||checking||!result||saved;}
function resetConnection(){verified=null;quotaBlocked=false;q('consent').checked=false;q('connection').textContent='Connection not verified. Check the backend before generating.';controls();}
try{const cfg=JSON.parse(localStorage.getItem(CONFIG_KEY)||'null');if(cfg&&CONTRACTS[cfg.kind]){q('engine').value=cfg.kind;q('backend').value=backendOrigin(cfg.origin);}}catch(_){}
q('backend').oninput=resetConnection;q('engine').onchange=resetConnection;
q('check').onclick=async()=>{
if(busy||checking)return;resetConnection();let origin,kind;
try{origin=backendOrigin(q('backend').value);kind=q('engine').value;}catch(e){q('connection').textContent=e.message;return;}
checking=true;controls();const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),20000);
try{q('connection').textContent='Checking '+origin+' (no media upload)…';const r=await fetch(origin+'/gradio_api/info',{signal:abort.signal,credentials:'omit',redirect:'error',cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status+' — Space may be private, paused or still building.');const contract=apiArgs(await r.json(),kind);verified={origin,kind,endpoint:contract.endpoint};q('backend').value=origin;try{localStorage.setItem(CONFIG_KEY,JSON.stringify({origin,kind}));}catch(_){}q('connection').textContent='API verified: '+origin+contract.endpoint+'. No media uploaded. GPU availability and output quality are not yet verified.';}catch(e){q('connection').textContent='Connection check failed: '+(e.name==='AbortError'?'Timed out.':e.message)+' No files uploaded.';}finally{clearTimeout(timer);checking=false;controls();}
};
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
if(busy||checking||quotaBlocked||!verified)return;
const BASE=verified.origin,kind=verified.kind,ENDPOINT=verified.endpoint;
let chosen;try{if(backendOrigin(q('backend').value)!==BASE||q('engine').value!==kind)throw Error('Backend changed. Check connection again.');chosen=selection();if(!q('consent').checked)throw Error('Authorize the selected image and audio first.');}catch(e){msg(e.message);return;}
const audio=window.LuminosaDialogue.get(chosen.line.index);busy=true;q('consent').checked=false;controller=new AbortController();const signal=controller.signal;controls();const timer=setTimeout(()=>controller.abort(),420000);let stage='Checking provider API';
try{
msg(stage+'…');const photo=chosen.source instanceof Blob?chosen.source:await(await fetch(chosen.source,{signal})).blob();if(!['image/jpeg','image/png','image/webp'].includes(photo.type)||!photo.size||photo.size>10000000)throw Error('Select a JPEG, PNG or WebP under 10 MB.');
async function req(path,opts={}){const r=await fetch(BASE+path,{...opts,signal,credentials:'omit',redirect:'error'});if(!r.ok)throw Error('HTTP '+r.status+' '+(await r.text()).slice(0,220));return r;}
const {defaults}=apiArgs(await(await req('/gradio_api/info')).json(),kind);
stage='Uploading approved portrait and voice';msg(stage+'…');const form=new FormData();const imageName='portrait.'+(photo.type==='image/png'?'png':photo.type==='image/webp'?'webp':'jpg');form.append('files',photo,imageName);form.append('files',audio,audio.name);const uploaded=await(await req('/gradio_api/upload',{method:'POST',body:form})).json();if(!Array.isArray(uploaded)||uploaded.length!==2||uploaded.some(x=>typeof x!=='string'||!x))throw Error('Provider did not return two uploaded file paths.');
const fd=(path,orig_name,mime_type)=>({path,orig_name,mime_type,meta:{_type:'gradio.FileData'}});
stage='Generating speaking portrait';msg(stage+'… Keep Luminosa visible.');const job=await(await req('/gradio_api/call'+ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[fd(uploaded[0],imageName,photo.type),fd(uploaded[1],audio.name,audio.type),...defaults]})})).json();if(typeof job.event_id!=='string'||!job.event_id)throw Error('No job identifier returned.');
providerURL=resultFromSSE(await(await req('/gradio_api/call'+ENDPOINT+'/'+encodeURIComponent(job.event_id))).text(),BASE);
stage='Downloading speaking video';msg(stage+'…');const response=await fetch(providerURL,{signal,credentials:'omit',redirect:'error'});if(!response.ok)throw Error('Video download HTTP '+response.status);const blob=await response.blob();if(!blob.type.startsWith('video/')||!blob.size||blob.size>100*1048576)throw Error('Invalid or oversized video output.');
const name='Speaking-'+chosen.name.replace(/[^a-zA-Z0-9_-]/g,'-')+'-'+Date.now()+'.'+(blob.type.includes('webm')?'webm':'mp4');const next=new File([blob],name,{type:blob.type});const url=URL.createObjectURL(next);if(resultURL)URL.revokeObjectURL(resultURL);result=next;resultURL=url;saved=false;q('result').src=url;q('result').hidden=false;q('download').href=url;q('download').download=name;q('download').hidden=false;stage='Saving locally';await saveResult();
}catch(e){const reason=e.name==='AbortError'?'Stopped or timed out.':String(e.message||e);if(/requested GPU duration|illegal duration/i.test(reason)){quotaBlocked=true;msg('GPU reservation rejected by the provider. This is a server limit, not your audio duration. Repeated attempts in this session are disabled. Your saved media and dialogue are unchanged.');}else{msg(stage+' failed: '+reason+' Previous saved media and dialogue are unchanged. '+(result&&!saved?'Download or save the returned video.':'No automatic retries.'));}}
finally{clearTimeout(timer);controller=null;busy=false;controls();}
};
controls();msg('Connect and check your own backend. Refresh saved characters and dialogue. Existing media is kept.');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
