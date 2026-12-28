// Per-session unlisted room. Never put permanent credentials into this public file.
const entry10=/^#(watch|host)=([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.exec(location.hash)
const CONFIG={ROOM_ID:entry10?.[1]==='host'?crypto.randomUUID():entry10?.[2]||'offline',MAX_BITRATE:25000000,MIN_BITRATE:300000,HOST_UPLOAD_BPS:12000000,
 RELAY_FALLBACK:false,TURN_API_URL:'',PEER_SERVER:null,ICE_SERVERS:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]}
