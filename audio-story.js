(() => {
"use strict";
const D=window.HISTORY,N=window.NARRATION_DATA;if(!D||!N)return;
const $=(s,r=document)=>r.querySelector(s),chapters=D.chapters;
const byId=id=>chapters.find(c=>c.id===id);
const source=id=>window.INLINE_AUDIO?.[id]||N.clips[id]?.src||"";
const voice=new Audio(),music=new Audio();
voice.preload="none";music.preload="auto";music.loop=true;music.src=source("soundtrack");
const dock=$("#audio-dock"),toggle=$("#audio-trigger"),vp=$("#voice-volume"),mp=$("#music-volume"),seek=$("#voice-seek");
let current=null,mode="idle",musicPending=false,duckFrame=0,readerId=null,playRequest=0,readerPlayback=false,deferredAuto=null;
const get=(k,def)=>{try{const val=localStorage.getItem(k);return val===null?def:val}catch{return def}};
const set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const clamp=(v,a,b)=>Math.min(Math.max(Number(v)||0,a),b);
vp.value=clamp(get("lanka-voice-volume",100),0,100);mp.value=clamp(get("lanka-music-volume",35),0,100);voice.volume=vp.value/100;music.volume=mp.value/100;
const fmt=x=>!Number.isFinite(x)||x<0?"0:00":Math.floor(x/60)+":"+String(Math.floor(x%60)).padStart(2,"0");
const has=id=>Boolean(N.clips[id]?.src||window.INLINE_AUDIO?.[id]);
const available=chapters.filter(c=>has(c.id));
function status(message){$("#audio-status").textContent=message}
function show(){dock.hidden=false;toggle.setAttribute("aria-expanded","true")}
function hide(){dock.hidden=true;toggle.setAttribute("aria-expanded","false")}
// This single looping music element lives for the lifetime of the page.
// Chapter changes, voice completion, and closing the reader never reset its source or time.
function musicLevel(){const target=clamp(mp.value/100,0,1)*((!voice.paused&&!voice.ended)?.55:1);cancelAnimationFrame(duckFrame);
  if(music.paused||matchMedia("(prefers-reduced-motion: reduce)").matches){music.volume=target;return}
  const start=music.volume,then=performance.now();function frame(now){const t=Math.min((now-then)/280,1);music.volume=start+(target-start)*t;if(t<1)duckFrame=requestAnimationFrame(frame)}duckFrame=requestAnimationFrame(frame)}
function syncMusic(){
 const enabled=has("soundtrack"),audible=enabled&&!music.paused&&!music.muted;
 const text=audible?"♫ Music on":music.muted?"♫ Music muted":"♫ Enable music";
 let b=$("#music-toggle");b.textContent=text;b.classList.toggle("active",audible);b.setAttribute("aria-pressed",String(audible));b.disabled=!enabled;
 $("#music-volume-label").textContent=mp.value+"%";$("#voice-volume-label").textContent=vp.value+"%";
 let rb=$("#reader-music");if(rb){rb.textContent=text;rb.classList.toggle("active",audible);rb.setAttribute("aria-pressed",String(audible));rb.disabled=!enabled}
 let hint=$("#audio-start-hint");if(hint)hint.textContent=audible?"Soundtrack playing continuously":music.muted?"Soundtrack muted — use the music control to unmute":"Sound begins with your first click or tap.";
 toggle.setAttribute("title",audible?"Audio controls · soundtrack playing":"Open audio controls");
}
function startMusic(quiet=true,gesture=false){
 if(!has("soundtrack")||!music.paused||(musicPending&&!gesture))return;
 musicPending=true;musicLevel();
 try{const p=music.play();Promise.resolve(p).then(()=>{musicPending=false;syncMusic()}).catch(()=>{musicPending=false;syncMusic();if(!quiet)status("Tap Enable music to start the soundtrack.")})}catch{musicPending=false;syncMusic()}
}
function toggleMusic(){
 // Mute rather than stop, keeping the score at its current position.
 if(music.muted){music.muted=false;startMusic(false,true)}else if(!music.paused){music.muted=true}else{music.muted=false;startMusic(false,true)}
 syncMusic();
}
function syncReader(){let b=$("#reader-narrate"),s=$("#reader-audio-seek"),tm=$("#reader-audio-time"),state=$("#reader-audio-state");if(!b)return;
 let active=readerId===current,isPlaying=active&&!voice.paused&&!voice.ended;b.textContent=isPlaying?"Ⅱ":"▶";b.setAttribute("aria-label",isPlaying?"Pause complete chapter narration":"Play complete chapter narration");b.disabled=!has(readerId);
 if(s){s.disabled=!active||!Number.isFinite(voice.duration);s.value=active&&voice.duration?voice.currentTime/voice.duration*100:0}if(tm)tm.textContent=active?fmt(voice.currentTime)+" / "+fmt(voice.duration):(N.clips[readerId]?.duration?fmt(N.clips[readerId].duration):"");
 if(state)state.textContent=!has(readerId)?"Recording unavailable":isPlaying?"Now reading the full chapter":deferredAuto===readerId?"Tap play to enable narration":active&&voice.ended?"Chapter narration complete":active&&mode==="paused"?"Narration paused":"Full chapter • automatic narration";
}
function sync(){let c=byId(current),idx=c?chapters.indexOf(c):-1,playing=!voice.paused&&!voice.ended;$("#audio-track-episode").textContent=c?`Chapter ${idx+1} of ${chapters.length}`:"Full chapter audio guide";$("#audio-track-name").textContent=c?.title||"The story of Lanka";$("#audio-play").textContent=playing?"Ⅱ":"▶";$("#audio-play").setAttribute("aria-label",playing?"Pause narration":"Play narration");$("#audio-wave").classList.toggle("playing",playing);
 $("#audio-elapsed").textContent=fmt(voice.currentTime);$("#audio-duration").textContent=fmt(Number.isFinite(voice.duration)?voice.duration:N.clips[current]?.duration);seek.disabled=!current||!Number.isFinite(voice.duration);seek.value=voice.duration?voice.currentTime/voice.duration*100:0;
 $("#audio-prev").disabled=idx<=0;$("#audio-next").disabled=idx>=chapters.length-1||!chapters.length;$("#audio-stop").disabled=!current;$("#audio-play").disabled=!available.length;
 $("#transcript-copy").textContent=N.clips[current]?.script||"Select a chapter to see its complete narration.";syncReader();syncMusic()}
function nextId(dir){let ix=chapters.findIndex(c=>c.id===current);let i=ix<0?(dir===1?0:chapters.length-1):ix+dir;while(i>=0&&i<chapters.length){if(has(chapters[i].id))return chapters[i].id;i+=dir}return null}
function play(id,{continuous=false,fromReader=false,restart=false,showDock=true}={}){
 if(!has(id)){status("This chapter's recording is unavailable.");syncReader();return}
 const request=++playRequest;deferredAuto=null;readerPlayback=fromReader;
 if(current!==id||restart||voice.ended){voice.pause();if(current!==id){current=id;voice.src=source(id);voice.playbackRate=Number($("#audio-speed").value)}try{voice.currentTime=0}catch{}}
 if(continuous)$("#audio-autoplay-next").checked=true;if(showDock)show();mode="playing";startMusic();status("Loading narration…");
 // play() is called directly in the chapter-opening click handler, preserving browser user activation.
 try{Promise.resolve(voice.play()).then(()=>{if(request!==playRequest)return;status("Now narrating");musicLevel();sync()}).catch(()=>{if(request!==playRequest)return;deferredAuto=fromReader?id:null;status("Tap play to enable audio.");mode="paused";sync()})}catch{deferredAuto=fromReader?id:null;mode="paused";sync()}
 sync();
}
function pause(){++playRequest;deferredAuto=null;voice.pause();mode="paused";status("Narration paused");musicLevel();sync()}
function stop(){++playRequest;deferredAuto=null;voice.pause();try{voice.currentTime=0}catch{}mode="idle";status("Narration stopped");musicLevel();sync()}
function toggleVoice(id=current,{fromReader=false}={}){if(!id){const c=available[0];if(c)play(c.id);return}if(current===id&&!voice.paused&&!voice.ended)pause();else play(id,{fromReader,showDock:!fromReader})}
toggle.setAttribute("aria-expanded","false");toggle.addEventListener("click",()=>dock.hidden?show():hide());$("#audio-close").onclick=hide;
$("#listen-journey").onclick=()=>{const c=available[0];if(c)play(c.id,{continuous:true,restart:true});else{show();startMusic(false);status("Narration recordings are unavailable.")}};
$("#audio-play").onclick=()=>toggleVoice();$("#audio-stop").onclick=stop;$("#audio-prev").onclick=()=>{let id=nextId(-1);if(id)play(id,{restart:true})};$("#audio-next").onclick=()=>{let id=nextId(1);if(id)play(id,{restart:true})};
$("#music-toggle").onclick=toggleMusic;mp.addEventListener("input",()=>{set("lanka-music-volume",mp.value);musicLevel();syncMusic()});vp.addEventListener("input",()=>{voice.volume=vp.value/100;set("lanka-voice-volume",vp.value);syncMusic()});
$("#audio-speed").onchange=e=>{voice.playbackRate=Number(e.target.value)};seek.oninput=()=>{if(Number.isFinite(voice.duration))voice.currentTime=seek.value/100*voice.duration};
voice.addEventListener("timeupdate",sync);voice.addEventListener("loadedmetadata",sync);voice.addEventListener("playing",()=>{mode="playing";status("Now narrating");musicLevel();sync()});voice.addEventListener("pause",()=>{musicLevel();sync()});
voice.addEventListener("ended",()=>{musicLevel();if($("#audio-autoplay-next").checked&&!readerPlayback){const id=nextId(1);if(id){play(id,{restart:true});return}}mode="idle";status("Chapter complete");sync()});voice.addEventListener("error",()=>{status("Recording could not load.");mode="idle";sync()});
music.addEventListener("playing",syncMusic);music.addEventListener("pause",syncMusic);music.addEventListener("volumechange",syncMusic);music.addEventListener("error",()=>{musicPending=false;syncMusic()});
// Most browsers prohibit audible autoplay on a new page. Unlock playback on the
// first trusted pointer, click or keyboard interaction, and retry once on a deep-linked chapter.
function unlockAudio(event){if(event&&event.isTrusted===false)return;
 if(event?.target?.closest?.("#music-toggle,#reader-music"))return;
 if(!music.muted)startMusic(true,true);
 if(deferredAuto&&$("#reader").open&&!event?.target?.closest?.("#reader-narrate,#close-reader,#reader-prev,#reader-next")){const id=deferredAuto;deferredAuto=null;play(id,{fromReader:true,showDock:false,restart:true})}
}
document.addEventListener("pointerdown",unlockAudio,{capture:true,passive:true});
document.addEventListener("click",unlockAudio,{capture:true,passive:true});
document.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")unlockAudio(e)},{capture:true});
window.LANKA_AUDIO={attachReader(id){
 readerId=id;const c=byId(id),el=$("#reader-content .reader-body");if(!el||!c)return;const old=el.querySelector(".reader-audio");if(old)old.remove();
 const div=document.createElement("div");div.className="reader-audio";div.innerHTML=`<button class="audio-main" id="reader-narrate" aria-label="Play complete chapter narration">▶</button><div class="audio-copy"><strong>${has(id)?"Full chapter narration":"Narration unavailable"}</strong><small id="reader-audio-state">Female storyteller · automatic narration</small></div><span class="reader-audio-time" id="reader-audio-time"></span><button id="reader-music" class="music-mini" aria-pressed="false">♫ Enable music</button><input id="reader-audio-seek" class="reader-audio-seek" type="range" min="0" max="100" value="0" step="0.1" aria-label="Chapter narration position" disabled>`;
 const heading=el.querySelector("h2");heading.after(div);$("#reader-narrate").onclick=()=>toggleVoice(id,{fromReader:true});$("#reader-music").onclick=toggleMusic;
 const details=document.createElement("details");details.className="reader-audio-transcript";const summary=document.createElement("summary");summary.textContent="Read complete audio transcript";const para=document.createElement("p");para.textContent=N.clips[id]?.script||"No recording is available.";details.append(summary,para);div.append(details);
 $("#reader-audio-seek").oninput=e=>{if(current===id&&Number.isFinite(voice.duration))voice.currentTime=e.target.value/100*voice.duration};
 $("#audio-autoplay-next").checked=false;syncReader();syncMusic();play(id,{fromReader:true,restart:true,showDock:false});
}};
$("#reader").addEventListener("close",()=>{if(readerPlayback&&readerId===current)stop();readerId=null;readerPlayback=false;deferredAuto=null;sync()});
const initial=new URLSearchParams(location.search).get("chapter");if(initial&&$("#reader").open)window.LANKA_AUDIO.attachReader(initial);sync();startMusic();
})();
