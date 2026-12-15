// Add to the existing Apps Script project. Do not replace Code.gs.
// Optional read-only diagnostic; run manually as project owner.
function inspectGurukulUpgrade() {
  const issues = [];
  const c = config();
  if (!c.ORG_TITLE) issues.push('Missing organization title');
  if (!props().getProperty('TOKEN_SECRET')) issues.push('Missing token secret');
  const ids = new Set();
  users().forEach(u => { if (ids.has(u.UserID)) issues.push('Duplicate user ID: ' + u.UserID); ids.add(u.UserID); });
  return { issues: issues, entityCount: Object.keys(ENT).length, academicSession: currentSession() };
}
