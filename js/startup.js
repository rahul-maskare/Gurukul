// One startup operation at a time. An offline/temporary failure preserves authentication.
export function createSessionRestorer({hasSession,logout,consumeInitial,fetchSession,seedSnapshot,enter,loading,ready,failed}){
  let restoring=false;
  return async function resume(){
    if(restoring)return;
    if(!hasSession()){logout();return;}
    restoring=true;
    try{
      loading();
      const u=consumeInitial()||await fetchSession();
      if(u.snapshot)seedSnapshot(u.snapshot);
      await enter(u);
      ready();
    }catch(err){
      if(!hasSession()){logout();return;}
      failed(err);
    }finally{restoring=false;}
  };
}
