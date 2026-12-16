Gurukul Final Attendance and Student Management
Deploy backend/Code.gs as a new Apps Script version. Replace website index.html, js/, css/, assets/ together. Keep your existing database; back up first. Existing API URL retained in js/config.js; change only if deployment URL changes.
School branding uses assets/logo.webp throughout; replace this one file for future branding changes. Principal signature URL remains a school setting.
Grant student ID card printing in Permissions. Non-admin users can print only students in their assigned classes; profile editing remains a separate teacher permission. Sign out and back in after changing permissions. No assigned classes means no student access.
Tests are local only: node tests/verify.cjs and node verify.cjs. Do not deploy test files. Live Apps Script, mobile rendering and printer verification still required. Historical duplicate rows are retained for safety.
