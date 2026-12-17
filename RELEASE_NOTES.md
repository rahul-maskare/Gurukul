# Gurukul School Devtola 2.4 — Secure smart workflow update
17 December 2026

## Deployment order
1. Back up Google Apps Script, school Sheets and existing GitHub website. Keep all script properties, canonical IDs, and database files.
2. Replace Code.gs in the existing Apps Script project with the single supplied backend/Code.gs. Deploy a new version of the same web app; do not change its /exec URL or initialize a new database.
3. Copy the CONTENTS of the web package's website/ into the existing GitHub Pages repository root. Refresh with Ctrl+F5. Versioned module/style URLs prevent mixing saved versions.
4. Build the Android project in Android Studio using the existing app signing key. Install only after build and device acceptance. The package ID is unchanged and version code is 6. Existing APKs continue to receive the legacy API token/response shape when they omit the new options.

## Security
- HTTPS transport; no pupil profile cache in persistent web storage. Browser default retains a signed token and device identifier for convenience, not passwords; uncheck Remember login for a tab-scoped session. Browser storage can still be inspected by the browser's user or compromised script. The authenticated browser must receive the readable data it displays.
- New teacher/employee clients request a versioned signed token bound to the registered device ID. Copying the token without that device ID fails. This is not hardware attestation; browser device IDs are accessible to the browser. Legacy clients receive legacy tokens; password or registered device reset invalidates tokens. Admin accounts retain their existing multi-device behavior.
- Session validation is separate from heavier directory synchronization. Backend authorization checks are retained, sensitive details fetched only through scoped APIs, and server configuration responses are restricted to needed fields.
- New staff photograph uploads are stored in a separately checked private Drive folder. Private references are hidden from directory responses; admin or the account owner retrieves staff photos through a scoped API. Student document photos continue to use the existing private canonical data flow. New bulk staff imports do not accept external photo URLs; use the authorized photo-upload workflow. Existing public Drive links are intentionally preserved to avoid breaking older records: to make them private, re-upload the photo through the new workflow and separately review/revoke old link sharing after confirming it is not needed. Legacy directory clients might not display newly private photos until upgraded; session/profile reports still resolve authorized photos.
- Android keeps session tokens sealed using Android Keystore, explicitly disables WebView debugging, disallows cleartext traffic, protects screenshots and blocks Developer Options/USB debugging. The warning includes Open settings and Close app. Disable Developer Options in Settings and reopen the app; the session is preserved. No APK rebuild is necessary for legacy clients to continue using the updated backend.
- No external AI model or free third-party service receives student, staff, Aadhaar, health, banking, attendance or photo data. No claim is made that authorized users cannot inspect data delivered to their device or that the database itself has new application-level field encryption.

## Intelligent workflow and feedback
- Smart next step prioritizes pending roll call for a checked-in teacher during working hours and checkout near shift end; actions remain manually confirmed.
- Admission progress and validation: trimmed fields, formatted parent number, uppercased IFSC, date order, valid Aadhaar/IFSC, and preserved leading-zero identifiers. Server duplicate/authorization checks remain authoritative.
- Successful registration/updates display a persistent receipt at the top of the current modal or panel, not an easily lost bottom message hidden by a modal. Failed writes preserve inputs. Successful one-off forms are cleared; selected edit fields are reset and closed; approved attendance registers/settings keep verified values visible rather than erase operational context.
- Bulk student registration retains only failed rows for correction and shows success/failure counts; no automatic retry of uncertain database writes. Staff import clears after full success; partially skipped imports retain their input. Temporary generated password displays are cleared when closed.
- The student name, profile, photos, class and attendance are not duplicated in new database sheets; existing master database and API URL preserved.

## Test status
Both local suites passed. See web TEST_REPORT.txt and Android tests/verification-output.txt for exact executed checks, including 10 security and 7 workflow/feedback scenarios per platform, server route tests, Android static checks, and browser transport tests. Live Apps Script, actual Android compilation and physical device/browser printing were not verified. No APK was compiled here because Android SDK and Gradle were absent.

## APK build
Open android/ in Android Studio, install the required SDK platform 35 and compatible Gradle/JDK, sync the project, and use Build > Generate Signed Bundle / APK > APK with the ORIGINAL app signing key. To locally build and test a debug APK, use build-debug.bat or build-debug.sh (after installing/generating the wrapper as described in README.md). Debug output would be app/build/outputs/apk/debug/app-debug.apk; it is not intended for production. A release build requires signing with your original key. No private signing key is included.
