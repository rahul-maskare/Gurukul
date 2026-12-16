GURUKUL ATTENDANCE ONLY
Complete replacement frontend and Apps Script backend, based on existing attendance code.
1. Back up the existing website and Apps Script project. Keep the same spreadsheet and script project so database IDs and credentials remain available.
2. Replace Code.gs with backend/Code.gs. Remove old Examination.gs and other feature-specific script files from the active project AFTER backing them up. Do not delete spreadsheet tabs or Drive databases.
3. Deploy a new web app version. Keep existing deployment URL or update js/config.js. Run initialSetup only if necessary; existing credentials are preserved. Existing dailyJob and prepareYear triggers are compatible.
4. Replace website with index.html, js/, css/, assets/. Remove old result.js, erp.js and marksheet HTML from public hosting. Do not upload backend/ to public hosting.
5. Test admin login, teacher login, GPS check-in/out, student roster, mark attendance, report and permission denial on your actual deployment.
Student records use directory only; archived admission details are untouched. Existing class names are protected against rename/deletion to preserve historical records. New classes can be added. Assign teacher classes using Users. Existing temporary assignments remain effective until expiry; no new temporary assignments are managed here. Leave, holidays, device reset and backups are attendance support functions. Existing logo asset was unavailable, so a simple replacement SVG is included. Local syntax and static reference checks are not live integration tests.
