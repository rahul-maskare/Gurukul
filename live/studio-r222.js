/* Live R22.2 — shared player and host controls shipped as one revision. */
let HOST_ID = CONFIG.ROOM_ID + "-host";
const $ = (id) => document.getElementById(id);
const player = $("player"), yt = $("yt");

let isAdmin = false, peer = null, hls = null;
let lastSeq = -1;
let state = { slots: [{}], current: -1, seq: 0, viewers: 0, mirror: true };
const localFiles = [null];
const conns = new Map(), calls = new Map();
let liveStream = null, rawStream = null, autoNext = true, pickIdx = 0, curType = null, vmuted = false, dragging = false, ytPaused = false;
let actx, dest, sendGain, monGain, srcNode, meterAn, meterTimer = 0; // Web Audio graph (admin): source -> sendGain -> dest (to viewers)
const fileVid = $("fileVid");

/* ---------- helpers ---------- */
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ytId = (u) => (u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/) || [])[1] || null;
function setStatus(t, cls) { const s = $("status"); s.textContent = t; s.className = "badge " + cls; }
let toastTimer;
function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 3500); }
function loadHls(cb) { // HLS.js is fetched only when needed (faster first load)
  if (window.Hls) return cb();
  const s = document.createElement("script");
  s.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js"; s.onload = s.onerror = cb; document.head.appendChild(s);
}
/* Mirror applies to camera sources only; viewers receive the flag from the host */
function applyMirror(o) { const it = o.slots[o.current]; player.classList.toggle("mirror", !!(it && it.type === "camera" && o.mirror)); }

/* ---------- player ---------- */
function teardown() {
  player.onerror = null; document.body.classList.remove("watching");
  if (hls) { hls.destroy(); hls = null; }
  if(yt.hasAttribute("src")) yt.removeAttribute("src"); yt.hidden = true;
  player.hidden = false; player.pause(); player.removeAttribute("src"); player.srcObject = null; player.load();
  player.loop = fileVid.loop = false; fileVid.pause(); fileVid.removeAttribute("src"); fileVid.hidden = true; fileVid.load();
}
function tryPlay() { // sound first, fall back to muted autoplay
  player.play().catch(() => { if (!player.muted) { player.muted = true; player.play().catch(() => {}); } });
}
function showItem(item) {
  teardown(); curType = item && item.type;
  if ($("unmute")) $("unmute").hidden = unlocked || isAdmin;
  if (!item || !item.type) { $("idle").hidden = false; return; }
  $("idle").hidden = true;
  if (item.type !== "url") return; // camera/file/screen arrive through WebRTC
  const L = parseLink(item.url);     // links.js: YouTube, Facebook, Vimeo, .mp4, .m3u8, any other link
  if (!isAdmin) { document.body.classList.add("watching"); goFullscreen(); }
  if (L.kind === "iframe") {
    yt.hidden = false; player.hidden = true;
    yt.src = L.yt ? L.src + (isAdmin || unlocked ? "" : "&mute=1") : L.src;
    if (L.yt) yt.onload = () => yt.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
    return;
  }
  player.muted = false; // sound first; tryPlay() falls back to muted only if the browser refuses
  if (L.kind === "hls") loadHls(() => {
    if (window.Hls && Hls.isSupported()) { hls = new Hls(); hls.loadSource(L.src); hls.attachMedia(player); } else player.src = L.src;
    tryPlay();
  });
  else {
    if (L.kind === "auto") player.onerror = () => { player.onerror = null; player.pause(); player.hidden = true; yt.hidden = false; yt.src = L.src; }; // not a video file: try as a web page
    player.src = L.src; tryPlay();
  }
}
function showStream(s) {
  teardown(); $("idle").hidden = true;
  player.muted = vmuted; player.srcObject = s; tryPlay();
  if ($("unmute")) $("unmute").hidden = unlocked;
  if (!isAdmin) { document.body.classList.add("watching"); goFullscreen(); }
}
player.onended = () => { if (isAdmin && autoNext) playNext(); };
window.addEventListener("message", (e) => {
  if (!isAdmin || !/youtube/.test(e.origin)) return;
  try { const d = JSON.parse(e.data); if (d.event === "onStateChange" && d.info === 0 && autoNext) playNext(); } catch (_) {}
});
$("fsBtn")?.addEventListener("click", async () => {
  if (!document.fullscreenElement && !document.webkitFullscreenElement) return goFullscreen();
  try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
  catch { toast("Use your browser to exit fullscreen"); }
});

/* ---------- one-press sound + fullscreen (browsers require a gesture) ---------- */
let unlocked = false;
const GESTURES = ["pointerdown", "click", "keydown", "touchstart"];
function goFullscreen() {
  const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen || d.msRequestFullscreen;
  if (!f || document.fullscreenElement || document.webkitFullscreenElement) return;
  try { const r = f.call(d); if (r && r.catch) r.catch(() => {}); } catch (_) {}
}
function unlock(e) {
  if (e && e.target && e.target.closest && e.target.closest("#adminBtn,#pinModal,#drawer,#fsBtn,#installBtn,#flipFab,#volBtn")) return;
  if (unlocked) return;
  unlocked = true;
  if (!isAdmin) player.muted = vmuted;
  yt.contentWindow && yt.contentWindow.postMessage(JSON.stringify({ event: "command", func: "unMute", args: [] }), "*");
  if ($("unmute")) $("unmute").hidden = true; goFullscreen();
  GESTURES.forEach((t) => document.removeEventListener(t, unlock, true));
}
GESTURES.forEach((t) => document.addEventListener(t, unlock, true));


/* ---------- admin-only connection log (viewers keep no log: nothing slows playback) ---------- */
const netLog = [];
function nlog(m) { netLog.push(new Date().toLocaleTimeString() + " " + m); if (netLog.length > 60) netLog.shift(); const b = $("adminLog"); if (b && b.offsetParent) b.textContent = netLog.join("\n"); }
/* attempts 0-1 use all paths; later attempts alternate with "relay only" (TURN) so a bad direct path can never trap a viewer */
function peerOpts(attempt) {
  const relay = !!CONFIG.RELAY_FALLBACK && attempt >= 2 && Math.floor(attempt / 2) % 2 === 1;
  return Object.assign({ debug: 0, config: { iceServers: CONFIG.ICE_SERVERS, iceCandidatePoolSize: 4, iceTransportPolicy: relay ? "relay" : "all" } }, CONFIG.PEER_SERVER || {});
}
/* optional: fresh TURN credentials from a provider API (CONFIG.TURN_API_URL) */
function loadIce() {
  if (!CONFIG.TURN_API_URL) return Promise.resolve();
  const timeout = new Promise((r) => setTimeout(r, 4000));
  const get = fetch(CONFIG.TURN_API_URL).then((r) => r.json()).then((a) => { if (Array.isArray(a) && a.length) CONFIG.ICE_SERVERS = a.concat(CONFIG.ICE_SERVERS); }).catch(() => {});
  return Promise.race([get, timeout]);
}

/* ---------- VIEWER (uses ViewerNet from net.js) ---------- */
let vnet = null, lastGood = Date.now(), resets = 0;
function startViewer() {
  if (!window.RTCPeerConnection || !window.Peer) {
    setStatus("Unsupported browser", "wait"); $("idle").hidden = false;
    $("idle").firstElementChild.textContent = "WebRTC: " + (window.RTCPeerConnection ? "yes" : "NO") + ", PeerJS: " + (window.Peer ? "yes" : "NO") + ". " +
      (window.RTCPeerConnection ? "The PeerJS library could not load (network/blocked CDN?)." : "This browser has no WebRTC. Update Android System WebView / Chrome, or use Chrome, Puffin or TV Bro.");
    return;
  }
  vnet = new ViewerNet({
    Peer: window.Peer, hostId: HOST_ID, peerOpts: peerOpts, // no onLog: viewers do no logging
    handlers: {
      onStatus: setStatus, onMessage: onHostMsg, onCount: (n) => ($("count").textContent = n),
      onOpen: () => { if (typeof hostAttemptActive === "function" && hostAttemptActive()) abortHost(); }, // a host is live -> this device stays a viewer
      onStream: (s, meta, call) => {
        if (meta.seq && meta.seq < lastSeq) return false;          // stale call from an older broadcast
        if (meta.seq) lastSeq = meta.seq;
        showStream(s); setStatus("Live", "live");
        try { call.peerConnection.getReceivers().forEach((r) => { if ("playoutDelayHint" in r) r.playoutDelayHint = 0.1; if ("jitterBufferTarget" in r) r.jitterBufferTarget = 50; }); } catch (_) {}
      },
    },
  });
  vnet.start();
  window.addEventListener("online", () => vnet.reconnectNow());
  document.addEventListener("visibilitychange", () => { if (!document.hidden) vnet.reconnectNow(); });
  setInterval(watchdog, 5000);
}
/* Retry loop: if the live connection is not established (or stalls), reset it; after 3 resets reload the page. Repeats until live. */
function watchdog() {
  if (isAdmin || !vnet || (typeof hostAttemptActive === "function" && hostAttemptActive())) return;
  if (vnet.connOpen() && (!vnet.wanted || vnet.streamOk)) { lastGood = Date.now(); resets = 0; return; }
  if (Date.now() - lastGood < (vnet.connOpen() ? 25000 : 40000)) return;
  lastGood = Date.now();
  if (++resets >= 3) location.reload(); else vnet.hardReset();
}
function onHostMsg(m) {
  if (m.t === "ctl") { if (curType === "url") applyCtl(m.a, m.v); return; } // admin video controls (link videos only)
  if (m.viewers != null) $("count").textContent = m.viewers;
  applyMirror(m);
  const it = m.slots[m.current], isStream = !!(it && it.type && it.type !== "url");
  if (m.seq !== lastSeq) {
    lastSeq = m.seq; showItem(it);
    if (isStream) { setStatus("Setting up video…", "wait"); vnet.wantStream(); } else vnet.stopWanting();
  } else if (isStream && !vnet.streamOk) vnet.wantStream();    // reconnected but video is not flowing
}

const ytCmd = (func, args) => yt.contentWindow && yt.contentWindow.postMessage(JSON.stringify({ event: "command", func, args: args || [] }), "*");
const mediaEl = () => (!fileVid.hidden ? fileVid : !player.hidden ? player : null);
function applyCtl(a, v) { // runs on the admin AND on viewers (link videos)
  if (!yt.hidden) { if (a === "play") ytCmd("playVideo"); else if (a === "pause") ytCmd("pauseVideo"); return; }
  const el = mediaEl(); if (!el) return;
  if (a === "play") el.play().catch(() => {}); else if (a === "pause") el.pause();
  else if (a === "seek") el.currentTime = v; else if (a === "loop") el.loop = !!v;
}
/* ---------- viewer sound is ALWAYS on (no mute controls exist) ---------- */
function forceSound() {
  if (isAdmin || !unlocked) return;
  if (player.muted) player.muted = false;
  if (fileVid.muted) fileVid.muted = false;
  if (player.volume < 1) player.volume = 1;
  if (!yt.hidden) { ytCmd("unMute"); ytCmd("setVolume", [100]); }
}
player.addEventListener("volumechange", forceSound);
setInterval(forceSound, 2000);
// WebRTC starts only when the room is known. No separate login or service worker.
const iceReady=loadIce()
window.addEventListener('DOMContentLoaded',async()=>{
 await iceReady
 if(!entry10){setStatus('Open the shared viewer link','wait');return}
 if(!window.Peer){setStatus('Connection library unavailable. Reload to retry.','wait');return}
 if(entry10[1]==='host'){
  try{
   if(typeof studioReady !== 'function' || !studioReady()){
     setStatus('Studio incomplete','wait')
     $('idle').firstElementChild.textContent='Close Live and reopen it from the staff portal. If this continues, refresh the live module files.'
     return
   }
   history.replaceState(null,'',location.pathname+location.search)
   setStatus('Opening studio…','wait')
   const {request}=await import('../js/connection.js')
   const session=await request('studio12',{ticket:entry10[2]})
   if(!session?.lease||!session.room)throw Error()
   CONFIG.ROOM_ID=session.room;HOST_ID=session.room+'-host'
   if(parent!==window)parent.postMessage({type:'studio12',lease:session.lease},location.origin)
   let timer,renewing=false,last=false,expires,closed=false
   const close=()=>{
    if(closed)return
    closed=true;clearTimeout(timer);clearTimeout(expires)
    window.publish12=null;window.renewStudio=null
    isAdmin=false;hostAttempt=false;hnet?.stop();stopLive();teardown()
    clearInterval(meterTimer);clearTimeout(tuneTimer)
    $("drawer").hidden=true;$("adminBtn").hidden=true;$("idle").hidden=false
    $("idle").firstElementChild.textContent="Hosting session ended. Choose Close live studio above, then start again."
    setStatus("Hosting session ended","wait")
   }
   const arm=()=>{clearTimeout(expires);expires=setTimeout(close,94000)}
   arm()
   async function pulse(){
    if(renewing||closed)return
    clearTimeout(timer);renewing=true
    const on=state.current>=0
    try{
     const answer=await request('pulse12',{lease:session.lease,on})
     if(closed)return
     if(answer.closed||answer.room!==session.room)return close()
     last=on;arm()
     timer=setTimeout(pulse,last===(state.current>=0)?30000:0)
    }catch{if(!closed)timer=setTimeout(pulse,7000)}
    finally{renewing=false}
   }
   let renewed=0
   window.renewStudio=()=>{
    if(!closed&&!renewing&&Date.now()-renewed>4000){renewed=Date.now();pulse()}
   }
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)window.renewStudio?.()})
   window.publish12=()=>{if(last!==(state.current>=0))pulse()}
   timer=setTimeout(pulse,30000)
   addEventListener('pagehide',()=>{closed=true;clearTimeout(timer);clearTimeout(expires);request('pulse12',{lease:session.lease,close:true}).catch(()=>{})},{once:true})
   startHost()
  }catch{setStatus('Reopen Live from the staff portal','wait')}
 }
 else startViewer()
})

;
/* admin.js - admin popup, queue, sources, live controls. Needs config.js, net.js, app.js */
/* ---------- ADMIN / HOST ---------- */
function bumpSeq() { state.seq = Math.max(Date.now(), state.seq + 1); } // time-based: always newer than any earlier host session
const pub = () => ({ slots: state.slots.map((slot,i)=>i===state.current?slot:{}), current: state.current, seq: state.seq, viewers: conns.size, mirror: state.mirror });
function broadcast() { window.publish12?.(); $("count").textContent = conns.size; conns.forEach((c) => c.open && c.send(pub())); }

/* ---------- host networking (uses HostNet from net.js): one direct peer connection per viewer, no cap ---------- */
let hnet = null, hostAttempt = false, tuneTimer = 0;
const hostAttemptActive = () => hostAttempt;
function startHost() {
  hostAttempt = true;
  hnet = new HostNet({
    Peer: window.Peer, hostId: HOST_ID, peerOpts: peerOpts(0), conns,
    handlers: {
      onStatus: (t, c) => { if (isAdmin) setStatus(t, c); }, onLog: nlog, onPeer: (p) => (peer = p),
      onReady: becomeAdmin,                                   // we own the host id: this device is the host
      onTaken: (n) => {                                       // host id already owned by someone else
        if (!hostAttempt) return;
        if (vnet && vnet.connOpen()) abortHost();             // a host is LIVE -> stay a viewer
        else if (n >= 10) abortHost("Could not take the host role. Another session may still be live.");
      },
      onJoin: (conn) => { conn.send(pub()); if (liveStream) callViewer(conn.peer); },
      onWant: (id) => { if (!liveStream) return; const old = calls.get(id); if (old) { try { old.close(); } catch (_) {} } callViewer(id); },
      onViewers: (n) => { $("count").textContent = n; $("shareCount").textContent = n; broadcast(); clearTimeout(tuneTimer); tuneTimer = setTimeout(tuneAll, 1500); },
    },
  });
  hnet.start();
}
/* Single active host: a second device can never claim the role; it is routed back to the live viewer instead */
function abortHost(msg) {
  hostAttempt = false; if (hnet) { hnet.stop(); hnet = null; } peer = null;
  toast(msg || "A host is already live. You are watching as a viewer.");
  if (vnet) vnet.reconnectNow();
}
function becomeAdmin() {
  if (isAdmin || !hostAttempt) return;
  hostAttempt = false; isAdmin = true; if (vnet) vnet.stop();
  bindStudio();
  document.body.classList.add("admin");
  teardown(); $("idle").hidden = false; if ($("unmute")) $("unmute").hidden = true; $("idle").firstElementChild.textContent = "Pick a queue and press Go live.";
  try { const s = JSON.parse(localStorage.getItem("p2p_slots")); if (Array.isArray(s) && s.length) state.slots = s; } catch (_) {}
  localFiles.length = 0; state.slots.forEach(() => localFiles.push(null));
  setStatus("Hosting", "live"); renderSlots(); toggleStudio(true);
  $("shareLink").value = location.origin + location.pathname.replace(/index\.html$/, "")+"?v=R22.2#watch="+CONFIG.ROOM_ID;
}
/* quality per viewer shrinks as the audience grows, so more viewers never means failures */
function perViewerBitrate() { return Math.max(CONFIG.MIN_BITRATE, Math.min(CONFIG.MAX_BITRATE, Math.floor(CONFIG.HOST_UPLOAD_BPS / Math.max(1, conns.size)))); }
function tuneCall(call) {
  try {
    const rate = perViewerBitrate();
    call.peerConnection.getSenders().forEach((s) => {
      if (!s.track || s.track.kind !== "video") return;
      s.track.contentHint = "detail";
      const p = s.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}];
      p.encodings[0].maxBitrate = rate; p.degradationPreference = "maintain-resolution";
      s.setParameters(p).catch(() => {});
    });
  } catch (_) {}
}
function tuneAll() { calls.forEach(tuneCall); }
function callViewer(id) {
  if (!peer || !liveStream) return;
  const call = peer.call(id, liveStream, { metadata: { seq: state.seq } });
  calls.set(id, call);
  call.on("close", () => { if (calls.get(id) === call) calls.delete(id); });
  setTimeout(() => tuneCall(call), 400);
}
let fileUrl="", stopDrawing=null, generation=0;
function fileNote(text){
  const node=$("fileNotice");
  if(node){node.textContent=text;node.hidden=!text}
  else if(text)toast(text);
}
function captureFile(){
  const direct=fileVid.captureStream||fileVid.mozCaptureStream;
  if(direct){
    try{
      const stream=direct.call(fileVid);
      if(stream.getVideoTracks().length)return stream;
      stream.getTracks().forEach(track=>track.stop());
    }catch{}
  }
  const canvas=document.createElement('canvas');
  if(!canvas.captureStream||!fileVid.videoWidth)throw Error("Video capture unavailable");
  const scale=Math.min(1,1280/Math.max(fileVid.videoWidth,fileVid.videoHeight));
  canvas.width=Math.round(fileVid.videoWidth*scale);
  canvas.height=Math.round(fileVid.videoHeight*scale);
  const ctx=canvas.getContext('2d',{alpha:false});
  let id,active=true;
  const draw=()=>{
    if(!active)return;
    if(fileVid.readyState>=2)ctx.drawImage(fileVid,0,0,canvas.width,canvas.height);
    id=fileVid.requestVideoFrameCallback?fileVid.requestVideoFrameCallback(draw):setTimeout(draw,42);
  };
  stopDrawing=()=>{active=false;if(fileVid.requestVideoFrameCallback)fileVid.cancelVideoFrameCallback?.(id);else clearTimeout(id)};
  draw();return canvas.captureStream(24);
}
function stopLive() {
  generation++;
  stopDrawing?.();stopDrawing=null;
  fileVid.onerror=null;
  if(fileUrl){URL.revokeObjectURL(fileUrl);fileUrl=""}
  calls.forEach((c) => c.close()); calls.clear();
  if (rawStream) { rawStream.getTracks().forEach((t) => t.stop()); rawStream = null; }
  liveStream = null;
  if (srcNode) { try { srcNode.disconnect(); } catch (_) {} srcNode = null; }
}
const camConstraints = (f, exact) => ({ facingMode: exact ? { exact: f } : { ideal: f }, width: { ideal: 1920 }, height: { ideal: 1080 } });

/* ---- audio: everything sent to viewers goes through one Web Audio graph, so camera mic,
   screen audio and video-file sound all reach viewers, with volume / mute control ---- */
function audioInit() {
  if (actx) return;
  actx = new (window.AudioContext || window.webkitAudioContext)();
  dest = actx.createMediaStreamDestination(); sendGain = actx.createGain(); monGain = actx.createGain();
  sendGain.connect(dest); monGain.connect(actx.destination);          // viewers / admin's own speakers
  meterAn = actx.createAnalyser(); meterAn.fftSize = 256; sendGain.connect(meterAn);
  applyGains();
}
function routeAudio(node, monitor) { // monitor = let the admin hear it too (not for the mic: echo)
  audioInit();
  if (srcNode) { try { srcNode.disconnect(); } catch (_) {} }
  srcNode = node; node.connect(sendGain); if (monitor) node.connect(monGain);
}
async function getCam(f) {
  const v = camConstraints(f);
  try { return await navigator.mediaDevices.getUserMedia({ video: v, audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) {
    if (["NotAllowedError", "NotFoundError", "OverconstrainedError"].includes(e.name)) { toast("Microphone unavailable: streaming video without sound"); return navigator.mediaDevices.getUserMedia({ video: v }); }
    throw e;
  }
}
let openingSource = false;
async function playSlot(i) {
  if (!isAdmin || openingSource) return;
  openingSource = true;
  try { await openSource(i); } finally { openingSource = false; }
}
const formatHint="This browser could not broadcast the video. Try MP4 (H.264/AAC) or WebM. MKV support depends on the browser and codecs.";
async function openSource(i) {
  const before=generation;
  const it = state.slots[i]; if (!it || !it.type) return;
  if (it.type === "file" && !localFiles[i]) return toast("Select the video file again: browsers can't keep local files after a reload.");
  try {
    if (it.type !== "url") { audioInit(); await actx.resume(); }
  if(!isAdmin||before!==generation)return;
  stopLive(); teardown(); $("idle").hidden = true; if ($("unmute")) $("unmute").hidden = true; $("loopCk").checked = false; ytPaused = false;
    if (it.type === "url") showItem(it);
    else if (it.type === "file") {
      fileVid.hidden = false; player.hidden = true; fileVid.muted = false; fileVid.volume = 1;
      const turn=generation;
      fileUrl=URL.createObjectURL(localFiles[i]);
      fileVid.src=fileUrl;
      let timeout;
      try{
        await Promise.race([fileVid.play(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error("Video timeout")),18000)})]);
      }finally{clearTimeout(timeout)}
      if(!isAdmin||turn!==generation)return;
      if(!fileVid.videoWidth)throw Error("No video track");
      rawStream=captureFile();
      if(!rawStream.getVideoTracks().length)throw Error("No video capture");
      fileVid.onerror=()=>{if(turn===generation){stopAll();fileNote(formatHint);toggleStudio(true)}};
      fileNote("");
      if (!fileVid._n) fileVid._n = actx.createMediaElementSource(fileVid); // reliable file audio
      routeAudio(fileVid._n, true);
    } else {
      rawStream = it.type === "camera" ? await getCam(it.facing || "user") : await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const at = rawStream.getAudioTracks();
      if (at.length) routeAudio(actx.createMediaStreamSource(new MediaStream(at)), false);
      else toast(it.type === "screen" ? "No audio shared. Tick “Share audio” in the picker." : "No microphone audio captured");
      rawStream.getVideoTracks()[0].onended = stopAll;
    }
    if (rawStream) liveStream = new MediaStream([...rawStream.getVideoTracks(), ...dest.stream.getAudioTracks()]);
    if (liveStream && (it.type === "camera" || it.type === "screen")) { player.muted = true; player.srcObject = liveStream; player.play().catch(() => {}); }
  } catch (e) {
    if(!isAdmin||generation>before+1)return;
    stopAll();
    if(it.type==="file"){toggleStudio(true);fileNote(formatHint)}
    else toast("Could not start this source: " + e.message);
    return;
  }
  if(!isAdmin||generation!==before+1){stopLive();return}
  curType = it.type; state.current = i; bumpSeq();
  applyMirror(state); broadcast();
  if (liveStream) { let k = 0; conns.forEach((_, id) => setTimeout(() => callViewer(id), 120 * k++)); } // staggered so hundreds of viewers do not stall the host
  renderSlots();
}
/* Flip front/back camera while live: swap the video track inside existing calls (no reconnect) */
async function flipCamera() {
  const it = state.slots[state.current];
  if (!liveStream || !it || it.type !== "camera") return;
  const old = liveStream.getVideoTracks()[0], from = it.facing || "user", to = from === "user" ? "environment" : "user";
  old.stop(); // most phones can't open two cameras at once
  let nt;
  try {
    try { nt = (await navigator.mediaDevices.getUserMedia({ video: camConstraints(to, true) })).getVideoTracks()[0]; it.facing = to; }
    catch (_) { toast("That camera isn't available"); nt = (await navigator.mediaDevices.getUserMedia({ video: camConstraints(from) })).getVideoTracks()[0]; }
  } catch (e) { toast("Camera error: " + e.message); return stopAll(); }
  nt.contentHint = "detail"; nt.onended = stopAll;
  liveStream.removeTrack(old); liveStream.addTrack(nt); rawStream.removeTrack(old); rawStream.addTrack(nt);
  calls.forEach((c) => { try { c.peerConnection.getSenders().forEach((s) => { if (s.track && s.track.kind === "video") s.replaceTrack(nt); }); } catch (_) {} });
  player.srcObject = liveStream; player.play().catch(() => {});
  broadcast(); renderSlots();
}
function playNext() {
  for (let i = state.current + 1; i < state.slots.length; i++) if (state.slots[i].type) return playSlot(i);
  stopAll();
}
function stopAll() { stopLive(); teardown(); $("idle").hidden = false; state.current = -1; bumpSeq(); applyMirror(state); broadcast(); renderSlots(); }

/* ---------- queue editor ---------- */
function save() { try { localStorage.setItem("p2p_slots", JSON.stringify(state.slots.map((s) => (s.type === "url" ? s : {})))); } catch (_) {} }
function setSlot(i, obj) { state.slots[i] = obj; if (obj.type !== "file") localFiles[i] = null; save(); broadcast(); renderSlots(); }
function move(i, d) {
  const j = i + d; if (j < 0 || j >= state.slots.length) return;
  [state.slots[i], state.slots[j]] = [state.slots[j], state.slots[i]];
  [localFiles[i], localFiles[j]] = [localFiles[j], localFiles[i]];
  if (state.current === i) state.current = j; else if (state.current === j) state.current = i;
  save(); broadcast(); renderSlots();
}
function refreshCtrl() {
  const it = state.slots[state.current], t = isAdmin && it ? it.type : null, live = !!liveStream;
  const show = (id, f) => { const el = $(id); if (el) el.hidden = !f; };
  show("ctrl", !!t); show("noLive", !t); show("flipFab", t === "camera" && live);
  if (!t) { clearInterval(meterTimer); meterTimer = 0; return; }
  const yTube = t === "url" && !yt.hidden, media = t === "file" || t === "url";
  show("audioRow", live); show("volRow", live); show("avRow", live); show("monRow", media);
  show("vidCtl", media); show("seekRow", !yTube); show("camRow", t === "camera" && live); show("mirrorRow", t === "camera");
  const vt = live && liveStream.getVideoTracks()[0]; if (vt) $("vidBtn").textContent = vt.enabled ? "🙈 Hide video" : "👁 Show video";
  if (live && !meterTimer) meterTimer = setInterval(drawMeter, 120);
  if (!live) { clearInterval(meterTimer); meterTimer = 0; }
}
function renderSlots() {
  $("slots").innerHTML = state.slots.map((s, i) => {
    const t = s.type, sel = (k) => (t === k ? "sel" : ""), many = state.slots.length > 1;
    return `<div class="slot ${i === state.current ? "on" : ""}">
      <div class="top"><b>${i + 1}</b><span class="title">${t ? esc(s.title || t) : "Queue " + (i + 1) + " (empty)"}</span>${i === state.current ? '<span class="chip">Live</span>' : ""}</div>
      <div class="row"><input data-url="${i}" placeholder="Paste any video link: YouTube, Facebook, .mp4, .m3u8…" value="${t === "url" ? esc(s.url) : ""}"><button data-a="url" data-i="${i}" class="${sel("url")}">Set</button></div>
      <div class="row">
        <button data-a="file" data-i="${i}" class="${sel("file")}">📁 File</button>
        <button data-a="camera" data-i="${i}" class="${sel("camera")}">📷 Camera</button>
        <button data-a="screen" data-i="${i}" class="${sel("screen")}">🖥 Screen</button></div>
      ${t === "camera" ? `<div class="row"><button data-a="facing" data-i="${i}">🔄 ${s.facing === "environment" ? "Back" : "Front"} camera: tap to switch</button></div>` : ""}
      <div class="row"><button class="go" data-a="play" data-i="${i}">▶ Go live</button>
        <button data-a="up" data-i="${i}" aria-label="Move up">↑</button><button data-a="down" data-i="${i}" aria-label="Move down">↓</button><button data-a="clear" data-i="${i}" aria-label="Clear">✕</button>${many ? `<button data-a="remove" data-i="${i}" aria-label="Remove queue">🗑</button>` : ""}</div>
    </div>`;
  }).join("");
  refreshCtrl();
}
/* ---------- live controls ---------- */
const meterBuf = new Uint8Array(256), fmt = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
function drawMeter() { if (!meterAn) return; meterAn.getByteTimeDomainData(meterBuf); let m = 0; for (let i = 0; i < 256; i++) m = Math.max(m, Math.abs(meterBuf[i] - 128)); $("meterI").style.width = Math.min(100, (m / 128) * 150) + "%"; }
function applyGains() { if (sendGain) sendGain.gain.value = $("muteBtn").dataset.m === "1" ? 0 : $("sendVol").value / 100; }
function ctl(a, v) { applyCtl(a, v); conns.forEach((c) => c.open && c.send({ t: "ctl", a, v })); }
const skipBy = (d) => { const el = mediaEl(); if (el && isFinite(el.duration)) ctl("seek", Math.min(el.duration, Math.max(0, el.currentTime + d))); };
window.addEventListener('pagehide',()=>{
 stopLive();
 if(hnet)hnet.stop()
 if(vnet)vnet.stop()
 document.querySelectorAll('video,audio').forEach(v=>v.srcObject?.getTracks?.().forEach(t=>t.stop()))
})

function studioReady() {
  const required = "drawer slots filePick fileVid addQueue stopAll adminBtn closeDrawer shareLink shareCount sendVol muteBtn vidBtn loopCk vidCtl seek timeLbl meterI";
  return required.split(" ").every(id => $(id)) && typeof HostNet === "function" && typeof parseLink === "function";
}
function toggleStudio(open) {
  if (!isAdmin) return;
  $("drawer").hidden = !open;
  $("adminBtn").setAttribute("aria-expanded", String(open));
  $(open ? "closeDrawer" : "adminBtn").focus({preventScroll:true});
}
// Called once, after the session exchange and host registration succeed.
function bindStudio() {
  const on = (id, event, handler) => $(id)?.addEventListener(event, handler);
  on("adminBtn", "click", () => toggleStudio(true));
  on("closeDrawer", "click", () => toggleStudio(false));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("drawer").hidden) toggleStudio(false);
  });
  on("slots", "click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const i = +b.dataset.i, a = b.dataset.a;
    if (a === "url") { const u = document.querySelector(`[data-url="${i}"]`).value.trim(); if (u) setSlot(i, { type: "url", url: u, title: parseLink(u).label }); }
    else if (a === "file") { e.preventDefault();pickIdx=i;
      const picker=$("filePick");picker.value="";
      window.renewStudio?.();picker.click(); }
    else if (a === "camera") setSlot(i, { type: "camera", title: "Live camera", facing: "user" });
    else if (a === "screen") setSlot(i, { type: "screen", title: "Screen share" });
    else if (a === "facing") {
      if (i === state.current && liveStream) flipCamera();
      else { state.slots[i].facing = state.slots[i].facing === "environment" ? "user" : "environment"; broadcast(); renderSlots(); }
    }
    else if (a === "play") playSlot(i);
    else if (a === "up" || a === "down") move(i, a === "up" ? -1 : 1);
    else if (a === "clear") setSlot(i, {});
    else if (a === "remove" && state.slots.length > 1) {
      const live = i === state.current; state.slots.splice(i, 1); localFiles.splice(i, 1);
      if (live) stopAll(); else if (state.current > i) state.current--;
      save(); broadcast(); renderSlots();
    }
  });
  on("addQueue", "click", () => { state.slots.push({}); localFiles.push(null); save(); broadcast(); renderSlots(); toast("Queue " + state.slots.length + " added"); });
  on("filePick", "change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    e.target.value="";
    if(!isAdmin||!state.slots[pickIdx])return;
    window.renewStudio?.();
    if(!f.size||(!/^video\//i.test(f.type)&&!/[.](mp4|m4v|webm|mov|mkv)$/i.test(f.name)))return fileNote("Choose a non-empty video file.");
    // Keep pending files in this document only. Never publish or persist on selection.
    if(pickIdx===state.current)stopAll();
    localFiles[pickIdx]=f;
    state.slots[pickIdx]={type:"file",title:f.name};
    renderSlots();fileNote("Selected "+f.name+" — press Go live to broadcast.");
  });
  on("autoNext", "change", (e) => (autoNext = e.target.checked));
  on("mirrorCk", "change", (e) => { state.mirror = e.target.checked; applyMirror(state); broadcast(); });
  on("flipBtn", "click", flipCamera);
  on("flipFab", "click", flipCamera);
  on("stopAll", "click", stopAll);
  
  on("sendVol", "input", applyGains);
  on("muteBtn", "click", () => { const b = $("muteBtn"); b.dataset.m = b.dataset.m === "1" ? "0" : "1"; b.textContent = b.dataset.m === "1" ? "🔇 Unmute audio" : "🎤 Mute audio"; applyGains(); });
  on("monVol", "input", () => { const v = $("monVol").value / 100; if (monGain) monGain.gain.value = v; player.volume = v; ytCmd("setVolume", [v * 100]); });
  on("vidBtn", "click", () => { const t = liveStream && liveStream.getVideoTracks()[0]; if (t) { t.enabled = !t.enabled; $("vidBtn").textContent = t.enabled ? "🙈 Hide video" : "👁 Show video"; } });
  on("back10", "click", () => skipBy(-10));
  on("fwd10", "click", () => skipBy(10));
  on("playPause", "click", () => { const el = mediaEl(), was = el ? el.paused : ytPaused; if (!el) ytPaused = !was; ctl(was ? "play" : "pause"); });
  on("seek", "input", () => (dragging = true));
  on("seek", "change", () => { dragging = false; const el = mediaEl(); if (el && isFinite(el.duration)) ctl("seek", ($("seek").value / 1000) * el.duration); });
  on("loopCk", "change", (e) => ctl("loop", e.target.checked));
  fileVid.onended = () => { if (isAdmin && autoNext && !fileVid.loop) playNext(); };
  setInterval(() => { // progress bar
    if (!isAdmin || $("vidCtl").hidden) return;
    const el = mediaEl(); if (!el || !isFinite(el.duration)) return;
    if (!dragging) $("seek").value = (el.currentTime / el.duration) * 1000;
    $("timeLbl").textContent = fmt(el.currentTime) + " / " + fmt(el.duration);
  }, 500);
  
  /* ---------- popup tabs + share ---------- */
  document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("on", x === b));
    document.querySelectorAll(".tab").forEach((t) => (t.hidden = t.id !== b.dataset.tab));
  }));
  on("copyLink", "click", async () => {
    try { await navigator.clipboard.writeText($("shareLink").value); toast("Viewer link copied"); } catch (_) { $("shareLink").select(); toast("Select the link and copy it"); }
  });
  
}
