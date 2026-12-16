'use strict';
(()=>{const btn=document.getElementById('luminosa-install'),msg=document.getElementById('luminosa-install-status');if(!btn||!msg)return;
let promptEvent=null;
const installed=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function refresh(){if(installed()){btn.hidden=true;msg.textContent='Studio is running from your Home Screen.';}else{btn.hidden=false;btn.textContent=promptEvent?'Install Luminosa':'How to install Luminosa';}}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event;refresh();});
window.addEventListener('appinstalled',()=>{promptEvent=null;refresh();msg.textContent='Installation completed.';});
btn.addEventListener('click',async()=>{if(promptEvent){const event=promptEvent;promptEvent=null;try{await event.prompt();const choice=await event.userChoice;msg.textContent=choice.outcome==='accepted'?'Installation accepted. Check your Home Screen.':'Installation canceled.';}catch(e){msg.textContent='Use your browser menu to install.';}refresh();}else{msg.textContent='iPhone: open this website in Safari, tap Share, then Add to Home Screen (enable Open as Web App if offered). Android: open in Chrome, tap its menu, then Install app or Add to Home screen. If inside another app, open in your regular browser first.';}});
refresh();if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{document.getElementById('luminosa-offline-status').textContent='Offline shell unavailable in this browser. Online studio remains available.';});
navigator.serviceWorker?.ready.then(()=>{document.getElementById('luminosa-offline-status').textContent='Offline app shell available. AI models and video generation may still need internet.';});
})();
