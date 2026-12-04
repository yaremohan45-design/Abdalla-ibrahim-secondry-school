# Abdalla Ibrahim School — integrated upgrade (test/staging build)

This package builds on the original uploaded website and adds role-aware portal screens. It is **not yet approved for live installation**: run it in a Supabase staging project first and verify all RLS policies and Edge Functions.

## Included
- School ID + password login (existing administrator may continue using their email + password).
- Main admin account creation for students and teachers via Edge Function.
- Official class-admin appointment by the main administrator.
- Student read-only own marks and attendance.
- Teacher assigned-class attendance and assigned-subject marks entry.
- Class administrator read-only class data, marks, attendance and ranking.
- Separate F1/F2/F3/F4 rankings and Midterm/Final reports.
- Admin time-off creation and approval/rejection.

## Before testing
1. Back up the current Supabase database. Do not run this migration against production first.
2. Create a separate Supabase staging project and load the original `supabase-schema.sql`.
3. Run `integrated-upgrade.sql` in staging.
4. In `app.js`, set `SUPABASE_URL` and the browser **publishable/anon** key. Never use a service-role key in browser code.
5. Deploy both Edge Functions in `supabase/functions/`. Set the Supabase function secret `SUPABASE_SERVICE_ROLE_KEY` only in Supabase Edge Function secrets. Never paste it into GitHub or this ZIP.
6. Preserve the existing administrator Auth user. Ensure its `public.profiles.role` remains `admin`.
7. Test every role with separate test accounts before publishing.

## School IDs
The create-account function creates an internal Auth email of `<school-id>@login.abdallaibrahim.school`; users enter their school ID on the login page. This is an internal login alias, not a mailbox. The function confirms the Auth user automatically.

## Roles
- `admin`: full school access and creates accounts / appoints class administrators.
- `teacher`: enters attendance for assigned classes and marks for assigned class+subject combinations.
- `class_admin`: read-only access to their assigned class.
- `student`: read-only access to own student record, marks and attendance.

## Important limitations of this staging build
- Existing records must be linked to Auth users before students/teachers can sign in. This is not automatic for historical rows.
- Teacher assignments are created from the class/subject lists supplied during account creation. There is no separate edit-assignment screen yet.
- Password change / forgotten-password screens are not included. Admin should reset credentials by issuing a replacement account workflow; implement secure reset before production.
- Student/teacher time-off self-request is not included; the main admin can record and approve/reject requests.
- Ranking currently displays rows returned by the view; production ranking must suppress incomplete students until all 11 subjects are entered and define tie handling.
- Edge Function and SQL must be tested against the exact Supabase schema and project settings.

## Deploying Edge Functions
Use Supabase CLI or Dashboard Edge Functions to deploy `create-school-user` and `appoint-class-admin`. Set `SUPABASE_SERVICE_ROLE_KEY` as a function secret. The service-role key must remain server-side.
