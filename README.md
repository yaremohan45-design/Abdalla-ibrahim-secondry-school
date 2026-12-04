# Abdalla Ibrahim School — School Management System

A responsive school administration website with:
- Admin/staff sign-in and account registration
- Dashboard with live totals
- Student, teacher and class record management (create, read, update, delete)
- Searchable tables
- Reports and class distribution statistics
- Print reports / save as PDF
- Supabase authentication, PostgreSQL database and Row Level Security

## Technology
- Frontend: HTML, CSS and JavaScript
- Backend: Supabase Auth + PostgreSQL + Row Level Security
- Hosting: GitHub Pages (free static frontend) + Supabase Free Plan (backend)

## Part 1 — Create the free backend
1. Visit https://supabase.com and create a free account.
2. Create a new project named `abdalla-ibrahim-school`.
3. Choose a strong database password and save it somewhere safe.
4. Wait until the project is ready.
5. Open **SQL Editor** in the Supabase dashboard.
6. Choose **New query**.
7. Open `supabase-schema.sql` from this project, copy all its contents, paste into the SQL editor, and click **Run**.
8. Go to **Project Settings → API** (or **Data API / API Keys**, depending on the dashboard layout).
9. Copy the **Project URL** and the **anon / publishable key**. Never use a `service_role` or secret key in the website.

## Part 2 — Connect the website
1. Open `app.js`.
2. At the very top, replace:
   - `PASTE_YOUR_SUPABASE_PROJECT_URL_HERE` with your Supabase Project URL.
   - `PASTE_YOUR_SUPABASE_ANON_KEY_HERE` with your anon/publishable key.
3. Save the file.

The anon/publishable key is intended for browser use. Your database is protected by the Row Level Security policies in `supabase-schema.sql`. Never put a service-role key in frontend code.

## Part 3 — Create your first administrator
1. On Supabase, open **Authentication → Providers → Email**.
2. For a simple first setup, you may temporarily turn off email confirmation. If you keep it enabled, confirm the verification email before signing in.
3. Publish the site using Part 4, then open it and create your account with your school email.
4. In Supabase, open **SQL Editor → New query**.
5. Run this query, replacing the email with the exact email you registered:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'YOUR_EMAIL_HERE');
```

6. Sign out and sign back in. The account should now be the administrator.

New registrations receive the `staff` role by default. Staff accounts cannot read or modify student, teacher or class records in this initial version. Only an administrator has access to school records. Do not promote staff unless authorized.

## Part 4 — Free publishing with GitHub Pages (Android-friendly)
1. Sign in at https://github.com or create a free account.
2. Create a new **public** repository named `abdalla-ibrahim-school`.
3. Upload these four files into the repository root:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `supabase-schema.sql` (keep a copy in the repository for your setup reference)
4. Open the repository **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Select branch `main` and folder `/ (root)`, then press **Save**.
7. Wait for the GitHub Pages deployment. Your website address will look like:
   `https://YOUR-GITHUB-USERNAME.github.io/abdalla-ibrahim-school/`

GitHub menus can look different on mobile. If you cannot see Settings, open the repository page and use the repository navigation/menu to find it. You can also enable **Desktop site** in your Android browser.

## Part 5 — Test the system
1. Open your published website.
2. Register your first account.
3. Promote that account to `admin` using Part 3.
4. Sign out and sign in again.
5. Add a class, teacher and student.
6. Check the dashboard totals and Reports & statistics.
7. Test editing and deleting a sample record.

## Important security and operating notes
- Never share your Supabase database password or secret/service-role key.
- The website uses HTTPS when served by GitHub Pages.
- Keep email confirmation enabled for normal operation after the first setup.
- Use strong passwords and only give administrator access to trusted school management.
- This starter version does not yet include attendance, fees/payments, exams, parent portals, SMS, or student/teacher self-service dashboards.
- Back up important school data regularly from Supabase.
- Free-plan quotas and product limits can change; check Supabase and GitHub current plan pages before launch.

## Troubleshooting
- **Setup required message:** check that the URL and anon/publishable key in `app.js` are correct, then commit the file again.
- **Invalid login credentials:** confirm the email, password and email verification status.
- **Profile not ready:** check that the SQL setup ran successfully and that the profile row exists.
- **Permission denied / empty records:** ensure your account role is `admin` in `public.profiles`, then sign out and back in.
- **Website not found:** check GitHub Pages deployment status and make sure `index.html` is in the repository root.


## Attendance and exam marks upgrade
1. Run `attendance-marks-schema.sql` in Supabase SQL Editor.
2. Upload the updated `index.html`, `styles.css`, and `app.js` to your GitHub repository.
3. IMPORTANT: before replacing `app.js`, copy your existing live `SUPABASE_URL` and `SUPABASE_ANON_KEY` values into the first two lines of the upgraded file. Keep the Publishable/anon key only; never use a service_role key.
4. Attendance is saved once per student per date. Marks are stored separately by subject and academic year. First/second monthly marks are out of 20; midterm/final exam components are out of 80.
5. Students must already exist and have a class assigned before attendance or marks can be entered.
