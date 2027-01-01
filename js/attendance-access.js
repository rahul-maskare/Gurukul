import {pcMode,requirePcSession} from './pc-verification.js'
// Mirrors server-side permissions for interface visibility; the backend
// independently validates every write and never trusts these client checks.
const assignedRole=role=>['TEACHER','EMPLOYEE'].includes(role);
export const canRollCall=(role,p={})=>role==='ADMIN'||assignedRole(role)&&p.can_mark_student_attendance===true&&!p.deny_roster&&!p.deny_mark;
export const canPromote=(role,p={})=>role==='ADMIN'||assignedRole(role)&&p.can_promote_students===true&&!p.deny_promote;
export const canRemote=(role,p={})=>!!role&&!['ADMIN','STUDENT','PARENT'].includes(role)&&p.MANUAL_REMOTE===true;
export async function attendanceBody(role,p,remote,locate){
 if(role==='ADMIN')return {};
 if(pcMode)return requirePcSession();
 if(remote){if(!canRemote(role,p))throw Error('Remote attendance permission required.');return {remote:true};}
 const fix=await locate();
 if(!fix||![fix.lat,fix.lng,fix.accuracy,fix.fixAt].every(Number.isFinite))throw Error('A fresh GPS fix is required. Enable location and retry.');
 return {lat:fix.lat,lng:fix.lng,accuracy:fix.accuracy,fixAt:fix.fixAt,remote:false};
}
