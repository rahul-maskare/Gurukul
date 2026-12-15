# GURUKUL SMART ERP — EXISTING APPLICATION FEATURE EXPANSION

Act as a senior full-stack application developer, Google Apps Script architect, database engineer, UI/UX designer and school ERP specialist.

Upgrade my existing Gurukul Attendance System into a fully functional, production-oriented Gurukul Smart ERP.

This is an upgrade of an existing working application, NOT a new application development project.

Analyze the complete existing frontend, backend, database architecture, API routes, permissions, workflows and source files before implementing changes.

## 1. STRICT DEVELOPMENT RULES

- Do not rebuild the application from scratch.
- Do not remove any existing working feature.
- Do not unnecessarily redesign existing screens.
- Do not break existing API routes or frontend integrations.
- Preserve existing users, passwords, device bindings, attendance records, results, payroll records, photos and Google Drive files.
- Preserve existing database IDs and Script Properties.
- Do not regenerate the existing admin password.
- Do not create duplicate databases, folders, sheets or modules.
- Identify which features are fully implemented, partially implemented or missing.
- Complete partially implemented features before creating duplicate alternatives.
- Reuse existing functions, components, API handlers and database utilities wherever appropriate.
- Maintain backward compatibility.
- Implement safe, versioned and repeatable database migrations.
- Never delete existing data during setup or migration.
- Every new feature must have a working frontend, backend, database integration, permissions and validation.
- Do not create placeholder pages, dummy buttons, mock records or non-functional features.
- Do not claim a feature is complete unless its actual workflow is implemented and tested.

## 2. PRESERVE EXISTING WORKING FEATURES

Maintain and improve all existing features, including:

- User ID and password authentication.
- Staff and teacher device binding.
- GPS-based geofenced check-in and check-out.
- Late arrival detection.
- Dynamic check-in and check-out cards.
- Voice-based leave requests using Speech-to-Text.
- Teacher class-wise roll call.
- One-click Mark All Present.
- Automated parent absence email notifications.
- Monthly and yearly attendance statements.
- Six existing Bento attendance summary cards.
- View PDF, Open PDF, Print Report and Share PDF.
- Staff and student profile management.
- User permissions.
- Device reset.
- Attendance override.
- Bulk user import.
- Teacher allotment.
- Work assignment.
- Student promotion.
- Holiday management.
- In-app and email notifications.
- Academic session switching.
- Google Calendar leave synchronization.
- Payroll processing.
- Database backups.
- System health monitoring.
- Generic ERP record management.
- Approval workflows.
- Recycle bin and record restoration.

## 3. EXISTING BACKEND ARCHITECTURE

Continue using the existing Google Apps Script, Google Sheets and Google Drive architecture.

Reuse and extend the existing:

- HEAD
- STAFF
- STUDENT
- DIR
- CRED
- DBS
- BOOKS
- SPEC
- ENT
- ACCESS
- ROLES
- PERMS
- HOOKS
- SCOPE
- folder()
- openDb()
- locate()
- sheet()
- rows()
- save()
- appendRows()
- route()
- can()
- gate()
- upsert()
- erpMeta()
- erpList()
- erpSave()
- erpDelete()
- erpDecide()
- erpImport()
- erpReport()
- erpStats()

Use the existing metadata-driven ERP architecture wherever suitable.

For complex modules such as payroll, examinations, accounting, timetable generation, inventory transactions and leave calculations, implement dedicated business logic instead of relying only on generic CRUD forms.

# FEATURE IMPLEMENTATION REQUIREMENTS

## 4. ADVANCED ATTENDANCE MANAGEMENT

Add or complete:

- Staff attendance calendar.
- Student attendance calendar.
- Class-wise attendance dashboard.
- Department-wise attendance dashboard.
- Daily attendance register.
- Attendance correction request workflow.
- Admin approval or rejection of correction requests.
- Missing check-in detection.
- Missing check-out detection.
- Automatic absence marking after configured cutoff.
- Early departure detection.
- Late arrival duration calculation.
- Working hours calculation.
- Overtime calculation.
- Half-day calculation.
- Configurable working shifts.
- Multiple shift support.
- Employee-specific shifts.
- Configurable weekly holidays.
- Attendance regularization.
- Attendance locking after monthly approval.
- Attendance reopening with authorization.
- Attendance modification history.
- Bulk attendance correction.
- Attendance shortage alerts.
- Consecutive absence alerts.
- Monthly attendance comparison.
- Yearly attendance comparison.
- Attendance heatmap.
- Attendance percentage trends.
- Optional QR attendance with expiring signed QR tokens.
- Offline attendance queue with secure synchronization.
- Optional checkout location verification.
- GPS accuracy and stale-location validation.
- Configurable geofence for multiple branches.
- Duplicate attendance prevention.

Ensure attendance calculations correctly distinguish Present, Late, Absent, Half-Day, Approved Leave, Comp-off, Holiday, Week Off, Unmarked and Future Date.

Do not mark future dates absent or include future days in completed attendance calculations.

## 5. COMPLETE LEAVE MANAGEMENT

Expand the existing leave system into a complete approval-based module.

- Staff leave application.
- Student leave application.
- Parent leave application for linked students.
- Voice and text leave reasons.
- Single-day and multiple-day leave.
- Half-day leave.
- Casual leave.
- Sick leave.
- Earned leave.
- Paid leave.
- Unpaid leave.
- Compensatory leave.
- Custom leave types.
- Leave entitlement.
- Leave balance.
- Leave carry-forward.
- Leave approval hierarchy.
- Leave rejection with reason.
- Leave cancellation.
- Leave modification.
- Leave calendar.
- Department-wise leave dashboard.
- Leave conflict detection.
- Leave history.
- Leave attachments.
- Automatic attendance integration after approval.
- Google Calendar synchronization.
- Leave approval notifications.
- Leave balance reports.

A pending leave request must not overwrite confirmed attendance records.

## 6. STUDENT MANAGEMENT

Add or complete:

- Complete student profile.
- Admission number.
- Roll number.
- Student unique ID.
- Date of birth.
- Blood group.
- Guardian details.
- Emergency contacts.
- Address management.
- Previous school details.
- Student documents.
- Admission history.
- Academic history.
- Attendance history.
- Fee history.
- Examination history.
- Student portfolio.
- Student discipline records.
- Student counselling records.
- Student health records.
- Medical emergency information.
- Student achievements.
- Scholarship records.
- House allotment.
- Student ID card.
- Student exit pass.
- Authorized guardian pickup.
- Student transfer.
- Bulk student promotion.
- Section reassignment.
- Student withdrawal.
- Alumni management.
- Student clearance.

Restrict access to sensitive student information according to authorized roles.

## 7. ADMISSION MANAGEMENT

Complete the existing Admissions module with:

- Admission enquiry registration.
- Enquiry follow-up.
- Admission application form.
- Document submission.
- Document verification.
- Admission approval.
- Admission rejection.
- Waiting list.
- Seat availability.
- Class-wise admission capacity.
- Admission fee integration.
- Automatic student ID generation.
- Automatic enrollment after approval.
- Parent account linking.
- Admission acknowledgement.
- Admission receipt.
- Admission dashboard.
- Admission conversion reports.
- Admission history.

## 8. CLASS & ACADEMIC MANAGEMENT

Expand the existing Classes and Academics modules.

- Dynamic class creation.
- Dynamic section creation.
- Configurable classes instead of hardcoded Class 1 to Class 8.
- Subject creation.
- Class-wise subject allotment.
- Class teacher allotment.
- Subject teacher allotment.
- Teacher replacement.
- Academic curriculum.
- Syllabus management.
- Chapter management.
- Topic-wise syllabus tracking.
- Lesson planning.
- Teacher diary.
- Daily teaching records.
- Homework.
- Assignments.
- Assignment submissions.
- Assignment evaluation.
- Learning resources.
- Study material uploads.
- Remedial classes.
- Classroom observation.
- Academic calendar.
- Academic performance dashboard.
- Class-wise progress reports.

## 9. TIMETABLE & WORK MANAGEMENT

Add or complete:

- Class timetable.
- Teacher timetable.
- Subject timetable.
- Period configuration.
- School bell schedule.
- Break periods.
- Teacher availability.
- Teacher workload.
- Maximum teaching periods.
- Automatic timetable generation.
- Manual timetable editing.
- Timetable conflict detection.
- Teacher substitution.
- Absent teacher replacement suggestions.
- Duty roster.
- Assembly duties.
- Examination duties.
- Supervision duties.
- Work assignment.
- Recurring work assignments.
- Task priority.
- Task deadline.
- Task attachments.
- Task completion proof.
- Task approval.
- Task progress tracking.
- Overdue task notifications.
- Staff workload dashboard.

## 10. EXAMINATION & RESULTS

Complete the existing Exams and Results modules.

- Examination types.
- Examination planning.
- Examination schedule.
- Subject-wise exam configuration.
- Maximum marks.
- Minimum passing marks.
- Internal assessment.
- Practical marks.
- Theory marks.
- Assignment marks.
- Question bank.
- Examination seating arrangement.
- Invigilator allotment.
- Marks entry.
- Bulk marks import.
- Marks validation.
- Marks verification.
- Marks approval.
- Marks locking.
- Authorized marks correction.
- Automatic total calculation.
- Percentage calculation.
- Grade calculation.
- GPA where applicable.
- Pass or fail calculation.
- Rank calculation with tie handling.
- Subject-wise performance.
- Class-wise performance.
- Student-wise performance.
- Report card generation.
- Result publication.
- Result PDF download.
- Parent result access.
- Previous examination comparison.
- Annual result generation.
- Promotion recommendations for authorized human review.

Use one canonical marks database and migrate existing marks safely instead of maintaining conflicting duplicate records.

## 11. HUMAN RESOURCE MANAGEMENT

Expand the existing HR module.

- Employee profiles.
- Employee service book.
- Recruitment.
- Vacancy management.
- Job applications.
- Interview management.
- Employee onboarding.
- Joining formalities.
- Appointment details.
- Employee contracts.
- Contract expiry reminders.
- Employee documents.
- Document verification.
- Qualification records.
- Experience records.
- Staff training.
- Training certificates.
- Staff performance appraisal.
- Employee achievements.
- Employee grievances.
- Staff meeting management.
- Meeting minutes.
- Employee welfare.
- Employee resignation.
- Employee offboarding.
- Employee clearance.
- Final settlement.
- Experience certificate.
- Relieving letter.

## 12. ADVANCED PAYROLL MANAGEMENT

Upgrade the existing payroll processing system.

- Employee-specific salary structure.
- Effective-date-based salary revisions.
- Basic salary.
- Allowances.
- Deductions.
- Attendance-based salary.
- Paid leave calculation.
- Unpaid leave deduction.
- Half-day deduction.
- Late arrival deduction based on approved policy.
- Overtime payment.
- Comp-off adjustment.
- Salary advance.
- Employee loan.
- Loan installment deduction.
- Bonus.
- Incentive.
- Salary increment.
- Reimbursement.
- Applicable statutory deductions.
- Payroll preview.
- Payroll verification.
- Payroll approval.
- Payroll locking.
- Authorized payroll correction.
- Payslip generation.
- Payslip PDF.
- Salary payment status.
- Payment history.
- Monthly payroll register.
- Annual salary statement.
- Department-wise salary expenses.
- Payroll comparison dashboard.

Use configurable salary policies. Do not hardcode legal deductions or assume every leave type is unpaid.

Prevent duplicate payslips and accidental modification of approved payroll.

Consolidate the existing year-wise Payroll database and Finance-based payroll entities into a single canonical data source with backward compatibility.

## 13. FEES & ACCOUNTING

Expand the existing Finance module.

- Class-wise fee structure.
- Student-specific fee structure.
- Admission fees.
- Tuition fees.
- Examination fees.
- Transport fees.
- Custom fee heads.
- Monthly fees.
- Quarterly fees.
- Annual fees.
- Fee installments.
- Fee concessions.
- Scholarships.
- Late fee rules.
- Fee collection.
- Partial payments.
- Advance payments.
- Outstanding fees.
- Fee payment history.
- Fee receipts.
- Receipt PDF.
- Receipt cancellation.
- Fee refunds.
- Online payment integration.
- Payment verification.
- Payment reconciliation.
- Automatic fee reminders.
- Income management.
- Expense management.
- Cashbook.
- Bank ledger.
- Journal entries.
- Financial transaction ledger.
- Budget management.
- Vendor management.
- Purchase requests.
- Purchase orders.
- Expense approvals.
- Donation management.
- Financial audit.
- Financial dashboard.
- Monthly financial statements.
- Annual financial statements.

Financial transactions must have unique references, authorization, validation and complete audit history.

## 14. PARENT PORTAL

Create a complete parent portal using verified guardian-to-student relationships.

- Linked children.
- Child switching.
- Daily attendance.
- Monthly attendance.
- Attendance percentage.
- Absence notifications.
- Leave applications.
- Homework.
- Assignments.
- Examination schedule.
- Examination results.
- Report cards.
- Fee details.
- Outstanding fees.
- Payment receipts.
- School announcements.
- Academic calendar.
- Parent-teacher meeting booking.
- Teacher communication.
- Student exit permission.
- Parent consent forms.
- Feedback.
- Support requests.

Parents must only access their verified linked children's permitted records.

## 15. COMMUNICATION MANAGEMENT

Expand existing in-app and email communication.

- Centralized notification centre.
- Unread notification count.
- Read and unread status.
- Notification acknowledgement.
- Digital notice board.
- School circulars.
- Class-wise announcements.
- Department-wise announcements.
- Individual announcements.
- Scheduled notifications.
- Recurring notifications.
- Message templates.
- Email templates.
- SMS integration.
- WhatsApp Business API integration.
- Notification delivery queue.
- Failed delivery retry.
- Delivery status.
- Notification history.
- Emergency alerts.
- Parent-teacher meetings.
- Meeting appointment scheduling.
- Feedback management.
- Survey management.
- Complaint management.
- Helpdesk tickets.
- Ticket assignment.
- Ticket resolution.

Use official integrations only. External services must remain disabled until valid credentials and configuration are provided.

## 16. LIBRARY MANAGEMENT

Complete the existing Library module.

- Book catalogue.
- Book categories.
- Book accession numbers.
- Individual book copies.
- Barcode or QR labels.
- Library membership.
- Book issue.
- Book return.
- Book renewal.
- Book reservation.
- Book availability.
- Overdue tracking.
- Fine calculation.
- Fine payment.
- Lost book management.
- Damaged book management.
- Library stock verification.
- Digital learning resources.
- Library dashboard.
- Library reports.

## 17. TRANSPORT MANAGEMENT

Complete the existing Transport module.

- Vehicle profiles.
- Driver profiles.
- Conductor profiles.
- Route management.
- Bus stop management.
- Student transport allotment.
- Route capacity.
- Pickup and drop schedules.
- Transport attendance.
- Transport fees.
- Vehicle documents.
- Insurance expiry.
- Driving license expiry.
- Vehicle maintenance.
- Fuel records.
- Vehicle incident reports.
- Transport notifications.
- Transport dashboard.

## 18. INVENTORY & ASSET MANAGEMENT

Complete the existing Inventory module.

- Asset categories.
- Asset register.
- Asset identification numbers.
- QR asset labels.
- Asset allotment.
- Asset transfer.
- Asset return.
- Stock management.
- Stock inward.
- Stock outward.
- Stock adjustment.
- Minimum stock alerts.
- Purchase requests.
- Purchase approvals.
- Purchase orders.
- Supplier management.
- Equipment maintenance.
- Computer inventory.
- Furniture inventory.
- Laboratory inventory.
- Uniform inventory.
- Stationery inventory.
- Damaged stock.
- Asset disposal.
- Stock verification.
- Inventory reports.

Maintain a stock transaction ledger and prevent unauthorized negative stock.

## 19. FACILITY MANAGEMENT

Complete the existing Facility module.

- Classroom management.
- Laboratory management.
- Hostel management.
- Hostel room allotment.
- Hostel attendance.
- Mess management.
- Canteen management.
- Facility booking.
- Maintenance requests.
- Repair assignments.
- Maintenance schedules.
- Housekeeping schedules.
- Cleaning inspections.
- Utility expenses.
- Equipment servicing.
- Maintenance history.
- Facility dashboard.

## 20. CAMPUS SECURITY

Complete the existing Security module.

- Visitor registration.
- Visitor entry.
- Visitor exit.
- Visitor pass.
- Visitor history.
- Staff gate pass.
- Student gate pass.
- Gate pass approval.
- Guardian pickup verification.
- Security guard duty roster.
- Campus incident reports.
- Emergency contact directory.
- Emergency notification system.
- Safety drill records.
- Security dashboard.

## 21. EVENTS & ACTIVITIES

Complete the existing Activities module.

- School events.
- Event calendar.
- Event registration.
- Event attendance.
- Sports management.
- Sports teams.
- Competitions.
- Cultural activities.
- House management.
- House points.
- Clubs.
- Educational trips.
- Parent consent.
- Student participation.
- Achievements.
- Awards.
- Participation certificates.
- Event gallery.

## 22. DOCUMENT & CERTIFICATE MANAGEMENT

Expand the existing Documents module.

- Secure document vault.
- Student documents.
- Staff documents.
- Document categories.
- Document verification.
- Document approval.
- Document version history.
- Document expiry alerts.
- Custom document templates.
- Student ID cards.
- Staff ID cards.
- Bonafide certificates.
- Character certificates.
- Transfer certificates.
- Migration certificates where applicable.
- Achievement certificates.
- Participation certificates.
- Appointment letters.
- Experience letters.
- Relieving letters.
- Salary certificates.
- Fee receipts.
- Payslips.
- Report cards.
- Inward correspondence.
- Outward correspondence.
- Document numbering.
- QR-based document verification.
- PDF generation.
- PDF preview.
- Print.
- Download.
- Share.

Use restricted Google Drive permissions for private documents and student photos.

## 23. COMPLIANCE MANAGEMENT

Complete the existing Compliance module.

- School policies.
- Policy acknowledgement.
- Policy version history.
- School affiliation records.
- License records.
- Renewal reminders.
- Inspection records.
- Inspection checklists.
- Corrective actions.
- Compliance documents.
- Applicable government reporting.
- UDISE+ reporting assistance.
- Compliance calendar.
- Compliance dashboard.

Do not fabricate government integration capabilities or claim regulatory compliance without verification.

## 24. INTELLIGENCE & ANALYTICS

Expand the existing Intelligence_Alerts system.

- Consecutive student absence alerts.
- Low attendance percentage alerts.
- Repeated late arrival alerts.
- Missing checkout alerts.
- Suspicious device login alerts.
- Duplicate attendance alerts.
- Unusual attendance modification alerts.
- Pending leave approval alerts.
- Overdue work alerts.
- Pending fee alerts.
- Low stock alerts.
- Expiring document alerts.
- Vehicle insurance expiry alerts.
- Incomplete payroll alerts.
- Backup failure alerts.
- Application error alerts.
- Academic performance trend alerts.
- Class-wise analytics.
- Department-wise analytics.
- Attendance heatmaps.
- Monthly comparison charts.
- Annual comparison charts.
- Administrative recommendations.
- Optional AI assistant with authorized data access.

Every intelligence alert must have severity, source, creation time, affected record, status, acknowledgement and resolution history.

Do not automatically penalize students or staff based solely on AI-generated predictions.

## 25. REPORTING CENTRE

Create one centralized reporting module.

- Daily reports.
- Weekly reports.
- Monthly reports.
- Yearly reports.
- Custom date-range reports.
- Staff attendance reports.
- Student attendance reports.
- Class-wise attendance reports.
- Department-wise attendance reports.
- Leave reports.
- Late arrival reports.
- Working hours reports.
- Payroll reports.
- Examination reports.
- Result reports.
- Fee reports.
- Financial reports.
- Admission reports.
- Library reports.
- Transport reports.
- Inventory reports.
- Staff performance reports.
- Student performance reports.
- Audit reports.
- Custom report builder.
- Saved report templates.
- Search and filters.
- Grouping and sorting.
- PDF export.
- CSV export.
- Excel export.
- Print.
- Share.
- Authorized scheduled report delivery.

## 26. AUTOMATION ENGINE

Upgrade the existing scheduled jobs and trigger management.

- Automatic daily attendance processing.
- Configurable absence cutoff.
- Missing checkout detection.
- Leave synchronization.
- Automatic leave balance updates.
- Fee reminders.
- Overdue assignment reminders.
- Overdue work reminders.
- Document expiry reminders.
- Payroll processing reminders.
- Scheduled report generation.
- Notification delivery queue.
- Failed notification retries.
- Daily backups.
- Weekly backups.
- Monthly backups.
- Academic session rollover.
- Year-wise database preparation.
- Scheduled job history.
- Failed job monitoring.
- Manual job execution.
- Configurable automation schedules.

Do not delete unrelated Apps Script triggers when installing new triggers.

All scheduled jobs must be repeatable without generating duplicate records, notifications or transactions.

## 27. SECURITY & ACCESS CONTROL UPGRADES

Strengthen the existing authentication and permission architecture.

- Secure password storage with a suitable password derivation method.
- Backward-compatible migration of existing password hashes.
- Password change.
- Secure password reset.
- Session expiry.
- Session revocation.
- Logout from all devices.
- Device registration.
- Device reset history.
- Login rate limiting.
- Login attempt history.
- Account lockout.
- Role-based permissions.
- Module-level permissions.
- Action-level permissions.
- Record-level permissions.
- Field-level permissions.
- Branch-level permissions.
- Class-level permissions.
- Academic-session-level permissions.
- Sensitive record access restrictions.
- Server-side authorization for every API route.
- Audit logs.
- Security alerts.

Prevent privilege escalation, unauthorized record modification and access to other users' private data.

Do not expose password hashes, device identifiers, authentication secrets, private configuration, restricted announcements or system diagnostics through public API responses.

Treat device IDs and client-provided GPS as risk signals rather than guaranteed proof of identity or location.

## 28. DATABASE & DATA MANAGEMENT

Extend the existing Google Drive folder and spreadsheet architecture.

- Automatic database creation when required.
- Automatic sheet creation.
- Schema versioning.
- Safe schema migration.
- Unique record IDs.
- Referential integrity checks.
- Duplicate record prevention.
- Required field validation.
- Date validation.
- Numeric validation.
- Bulk import.
- Bulk export.
- Bulk record updates.
- Import preview.
- Import error reports.
- Search.
- Sorting.
- Filtering.
- Pagination.
- Soft deletion.
- Recycle bin.
- Record restoration.
- Archive management.
- Data retention policies.
- Academic session isolation.
- Branch isolation.
- Database health checks.

Reuse existing database files and their IDs. Create additional databases only when necessary.

Do not truncate structured JSON, document references, long descriptions or audit data using the existing 300-character limit. Apply field-specific validation and storage limits.

Preserve spreadsheet formula-injection protection.

## 29. BACKUP & RECOVERY

Upgrade the existing backup system.

- Manual backup.
- Daily backup.
- Weekly backup.
- Monthly backup.
- Backup manifest.
- Backup verification.
- Backup history.
- Backup retention policy.
- Backup size monitoring.
- Restricted backup permissions.
- Backup download where authorized.
- Restore preview.
- Selective database restoration.
- Full restoration workflow.
- Pre-restoration backup.
- Restoration confirmation.
- Restoration audit history.
- Recovery failure alerts.

Never overwrite live records during restoration without explicit authorized confirmation.

## 30. SYSTEM HEALTH & ADMINISTRATION

Add a dedicated system administration dashboard.

- Database status.
- Spreadsheet count.
- Record count.
- Storage usage.
- API response monitoring.
- Failed login count.
- Application errors.
- Scheduled job status.
- Last successful backup.
- Notification delivery failures.
- Apps Script quota monitoring.
- Email quota monitoring.
- Trigger management.
- System maintenance mode.
- Feature enable and disable controls.
- Application version.
- Database schema version.
- Migration history.
- System configuration.
- System audit logs.
- Administrative activity history.

# FRONTEND IMPLEMENTATION

## 31. ROLE-BASED DASHBOARDS

Provide dedicated dashboards for the existing supported roles:

- ADMIN
- PRINCIPAL
- VICE_PRINCIPAL
- HR
- ACCOUNTANT
- TEACHER
- EMPLOYEE
- STUDENT
- PARENT
- LIBRARIAN
- TRANSPORT
- SECURITY
- RECEPTIONIST
- AUDITOR

Each dashboard must display only authorized modules, actions, records and analytics.

Add additional roles only when required and integrate them with the existing permission system.

## 32. UI/UX REQUIREMENTS

Maintain the existing application design language and Bento dashboard style.

Add:

- Organized module navigation.
- Collapsible module categories.
- Role-based navigation.
- Global search.
- Quick actions.
- Notification centre.
- Dashboard summary cards.
- Interactive charts.
- Searchable data tables.
- Sorting.
- Advanced filters.
- Pagination.
- Add, edit, view and delete actions.
- Approval and rejection actions.
- Confirmation dialogs.
- Loading indicators.
- Empty states.
- Error states.
- Success messages.
- Responsive layouts.
- Mobile-friendly forms.
- Dark and light mode where supported.
- English and Hindi language support.
- Accessible text sizes.
- Consistent icons.
- PDF preview.
- Print-friendly layouts.

Preserve the existing attendance report styling. In attendance statement tables, highlight Absent in red only inside the Remarks column. Do not apply red styling to unrelated cells or the entire row.

## 33. FUNCTIONAL MODULE REQUIREMENTS

Every applicable module must support:

- Create records.
- View records.
- Edit records.
- Soft-delete records.
- Restore records.
- Search records.
- Filter records.
- Sort records.
- Paginate records.
- Bulk import.
- Bulk export.
- Record validation.
- Permission validation.
- Approval workflows.
- Audit history.
- Reports.
- Relevant notifications.
- Mobile responsiveness.

Implement actual module-specific business rules and workflows, not just generic data-entry tables.

# PERFORMANCE & RELIABILITY

## 34. OPTIMIZATION REQUIREMENTS

- Use batch spreadsheet reads and writes.
- Avoid repeatedly loading the entire user database.
- Avoid loading password hashes for unrelated operations.
- Use CacheService appropriately.
- Invalidate caches after relevant updates.
- Use LockService for critical writes.
- Keep lock duration short.
- Move email delivery and long-running jobs outside critical write locks.
- Prevent concurrent duplicate transactions.
- Use pagination instead of loading every record.
- Use efficient record lookup.
- Load modules on demand.
- Reduce unnecessary API requests.
- Prevent repeated API submissions.
- Handle Apps Script execution limits.
- Handle email and service quotas.
- Use resumable batch jobs for large operations.
- Provide meaningful error messages without exposing sensitive internal details.

## 35. FIX EXISTING IMPLEMENTATION ISSUES

Review and correct existing issues, including:

- Public configuration endpoints exposing unnecessary information.
- Public news endpoints exposing restricted announcements.
- Public system health endpoints.
- Inadequate password hashing strength.
- Session token expiry validation.
- Device binding enforcement after login.
- Broad ERP permissions exposing unrelated student or staff records.
- Missing branch and class-level record restrictions.
- Generic public entities bypassing record-level authorization.
- Generic entity fields accepting invalid or unauthorized values.
- Parent records not being consistently restricted to linked children.
- Future attendance dates affecting attendance and salary calculations.
- Half-day attendance not being calculated consistently.
- Leave requests directly overwriting attendance.
- Duplicate or conflicting payroll data sources.
- Duplicate or conflicting examination marks data sources.
- Generic 300-character truncation corrupting structured data.
- Duplicate record creation during repeated setup.
- Excessive spreadsheet reads and writes.
- Email sending while holding global script locks.
- Hardcoded class lists.
- Unsafe trigger deletion.
- Public sharing of private student and staff photos.
- Missing financial transaction validation.
- Missing timetable conflict detection.
- Missing inventory transaction validation.
- Missing backup retention and restoration workflows.

Preserve backward compatibility while correcting these issues.

# IMPLEMENTATION & DELIVERY

## 36. DEVELOPMENT SEQUENCE

Implement the upgrade in controlled phases:

Phase 1: Existing source code audit, security fixes, database migration and performance improvements.

Phase 2: Attendance, leave, directory, admissions, academic management and timetable.

Phase 3: Examinations, results, HR, payroll and finance.

Phase 4: Parent portal, communication, library, transport, inventory, facilities and campus security.

Phase 5: Documents, compliance, reporting, intelligence, automation and backup restoration.

Phase 6: Complete UI integration, role-based dashboards, regression testing and deployment documentation.

Do not attempt a destructive all-at-once replacement.

## 37. TESTING REQUIREMENTS

Test every implemented workflow using isolated test data.

Verify:

- Existing login continues working.
- Existing admin credentials remain unchanged.
- Existing device bindings remain intact.
- Existing attendance data remains accessible.
- Existing monthly and yearly reports remain functional.
- Existing PDF, print and share features remain functional.
- Every new module has a working frontend and backend.
- Every API action has proper authorization.
- Unauthorized users cannot access restricted records.
- Teachers cannot access unrelated classes.
- Parents cannot access unrelated students.
- Attendance calculations are correct.
- Leave approvals update attendance correctly.
- Payroll calculations follow configured policies.
- Fee transactions are consistent.
- Duplicate transactions are prevented.
- Database migrations preserve existing data.
- Repeated setup does not create duplicates.
- Scheduled jobs do not create duplicate records.
- Backup and restoration workflows operate safely.
- Mobile layouts work correctly.
- Existing features pass regression testing.

## 38. FINAL DELIVERABLES

Provide:

1. Existing feature audit.
2. Missing and partially implemented feature list.
3. Updated application source files.
4. Updated Google Apps Script backend.
5. Updated database schema definitions.
6. Safe database migration functions.
7. Updated API routes.
8. Updated role and permission mappings.
9. Fully integrated frontend screens.
10. Updated automation and trigger functions.
11. Configuration instructions.
12. Deployment instructions.
13. Testing results.
14. Known limitations.
15. Updated feature completion checklist.

For each module, clearly identify its status as:

- Fully implemented and tested.
- Implemented but awaiting configuration.
- Partially implemented.
- Not implemented.
- Requires external integration.

Do not describe untested or unfinished features as production-ready.

The final objective is to evolve the existing Gurukul Attendance System into a secure, scalable, modular and fully functional Gurukul Smart ERP while preserving all existing working functionality and historical data.

Start by inspecting the existing project files and mapping every current feature against these requirements. Then implement the upgrades directly in the existing application, phase by phase, without unnecessary duplication.