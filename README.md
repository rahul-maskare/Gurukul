# Gurukul ERP — frontend integration release

This is a partial upgrade, not a completed implementation of REQUIREMENTS.md. It preserves the supplied frontend and connects the existing metadata-driven ERP API to a module browser with record creation/editing/deletion, approval/rejection, local search and CSV export. It adds monthly/yearly selection, six report metrics, red absent remarks only, dynamic attendance buttons and browser speech recognition.

## Setup
1. Back up the existing website and Apps Script project. Do not change Script Properties or run initialSetup against a different spreadsheet.
2. Retain the existing Apps Script backend from your project. The supplied files did not contain a standalone backend source file. backend/Upgrade.gs is an optional diagnostic, not a replacement backend.
3. Review and secure the existing backend before exposing ERP modules: public news/config/health, teacher class restrictions, parent ownership, session validation, private photos, and generic write permissions need attention. The frontend cannot enforce these boundaries. Do not deploy to real users until verified.
4. Set js/config.js to the existing deployed Apps Script URL if needed. Serve the directory using HTTPS (or localhost for testing). Do not open index.html directly as file:// because ES modules require a server.
5. Replace assets/logo.svg with your official school logo if desired; the original logo was not supplied.

## Verification
All JavaScript files passed Node syntax checks. No live API calls, browser end-to-end tests, database migrations or production deployment were performed. Existing API support for erpMeta, erpList, erpSave, erpDelete, erpDecide, erpReport and yearly report is required. Print / Save PDF uses browser printing, not native PDF generation or sharing.

## Remaining work
The full feature list is retained in REQUIREMENTS.md. Dedicated workflows for finance, payroll, exams, admissions, inventory, leave approval integration, secure parent portal, backup restoration, scheduling, external integrations and server security are not completed by this release. Generic ERP forms do not constitute complete business workflows. Server pagination, restore UI, full PDF sharing, and production testing remain pending. Existing attendance and payroll calculation defects remain in the original backend. The ERP UI is for isolated testing until backend authorization is hardened.
