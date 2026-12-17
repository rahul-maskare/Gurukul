See **RELEASE_NOTES.md** for the current 2.4 deployment order, security changes, form automation and test limitations. The historical 2.3.1 session recovery behavior is retained.

# Gurukul School Devtola — Web 2.4 — secure smart workflow
This update adapts the original Gurukul Android 2.3 visual system to browsers. It is a distinct school-branded interface, with responsive light/dark themes, role-aware home, smart next-action guidance, searchable navigation drawer, previous-screen button, mobile quick navigation, consistent fields, and a dedicated sign-in page. The school logo is centralized at website/assets/logo.webp.

## Deploy
1. Back up the currently deployed GitHub Pages files and the Apps Script project/Google Sheets.
2. Copy **the contents of website/** into the root of the existing Gurukul GitHub Pages repository. Keep the directory structure (index.html, css/, js/, assets/). Do not publish tests or backend files to the public website.
3. The API URL in website/js/config.js is unchanged from the existing Gurukul application. If your endpoint differs, update that single setting and its allowed HTTPS origin in the HTML Content Security Policy.
4. To enable fast session restoration, replace its Code.gs with backend/Code.gs, keep the existing bound spreadsheet and script properties, and edit the existing web-app deployment to use the new version. Do not create a fresh blank database or rerun destructive setup. The included backend retains the Android 2.3 API and adds an optional sessionOnly flag to login and session. Older Android APKs and other services that omit the flag continue receiving the full snapshot. It includes attendanceGet and studentAdminUpdate. Do not open the website via file://; deploy over HTTPS.
5. Open https://rahul-maskare.github.io/Gurukul/ after deployment. Check administrator and teacher login, scoped attendance, profile, and ID card printing with test accounts before staff use. The live site has NOT been modified by this package. After deploying the files, use Ctrl+F5 or open the portal again; versioned JS and CSS URLs prevent mixing old and new cached modules.

## Functions retained
- Admin-only user registration, user management, permissions, classes and assignments (including temporary assignments), student admissions/bulk registration, attendance correction, reports and settings.
- Staff geofenced check-in/out, leave workflow; no personal attendance offered to administrator accounts.
- Teacher-assigned class roll call; student registration, profile changes and ID card access according to server permissions and class scope.
- Positive permissions, selected-field changes, centralized student admission data and student photos.
- Attendance reports and ID-card printing using browser Print / Save as PDF; report data and card data fetched freshly from authorized server endpoints, with unchanged print layouts.
- Cached authorized login snapshot, one-minute silent refresh, duplicate read coalescing, a single foreground loading overlay, and no automatic retry of uncertain writes.
- Existing student accounts do not log in; no removed ERP or marks module has been reintroduced.

## Login and privacy
The existing browser deviceId and token keys are preserved. A valid session is validated/renewed on open. The browser stores the signed token and remembered user ID, not the password; school policy and backend token expiration still apply. Browser storage is not equivalent to Android encrypted secure storage: sign out on shared devices. Clear-site-data or a different browser/device may require administrator device reset.
Student detail/profile data, card payloads and roster snapshots are not stored in persistent browser storage. They remain in memory while signed in. Actual authorization is enforced by Apps Script. The signed-in interface contains no external AI service and does not transmit pupil data to an AI model; recommendations are local, rules-based guidance. The Android native speech feature is not included in the browser; type a leave reason instead.

## Tests
Run node verify.cjs from the extracted package root (Node.js 20+). It runs syntax checks, HTML/asset checks, backend in-memory integration and unit tests, navigation, session restore, and browser transport/cache tests. The tests use synthetic records, not your live database. See TEST_REPORT.txt for the actual execution result.
Browser visual rendering/physical PDF printing and live Google Apps Script integration still require deployment acceptance testing. The print flow creates a private, temporary script-free frame and invokes browser printing; actual paper selection, print completion, and Save as PDF are handled by the browser. If asked, allow location permission on HTTPS. For ID cards use custom 54 × 86 mm size where supported; for attendance use A4 and disable browser headers/footers.

## Deployment acceptance checklist
- Open on desktop and mobile; verify light/dark theme, drawer, navigation, dialogs, uniform inputs and browser zoom.
- Sign in, close/reopen browser, confirm session restored. Sign out, verify dashboard is inaccessible.
- Check staff check-in/out inside school geofence, confirm leave is hidden after check-in.
- Test teacher roll call for assigned class and deny unassigned class; verify actual sheet record.
- Test permitted student registration, selective update, ID card with actual photo, and admin attendance correction.
- Preview and print a monthly attendance report (A4) and an ID card (54 × 86 mm); visually verify layout, text and photo.

## 2.3.1 startup recovery
- Starts on DOMContentLoaded without waiting for remote photographs or other slow images.
- Validates the remembered signed token with sessionOnly:true; authorized profile, role and attendance are returned without the full directory/roster snapshot.
- Opens the authorized portal and synchronizes the larger snapshot in a separate request. An older backend ignoring the flag remains compatible, but cannot provide the faster validation response.
- Suppresses background synchronization until the saved session is validated.
- Session request has a 30-second timeout. Independent recovery controls remain available even if the primary modules fail to load. After eight seconds a helpful waiting message appears.
- Retry or reload preserves the saved token. Switching accounts removes only the token, not the previously registered deviceId or remembered user ID. Expired/authentication-invalid tokens are cleared by the existing authentication flow.
- No database migration, API URL change, or APK rebuild required. Do not clear all browser site data; that also clears the registered device ID.
