# ZENSO · Part 2

The Next.js App Router storefront, staff area and admin area now use Supabase Auth and PostgreSQL. Dashboard charts, sample orders, catalog tiles and sales numbers remain labelled demo data. The account page, staff profile and admin team directory use live profiles. Access changes on the team page affect real accounts.

## Run

Use Node 22.13+ or 24 LTS. From the project root:

```powershell
npm ci
Copy-Item .env.example .env.local
```

Populate the local file with the existing project's URL and publishable key from Supabase Connect. Never use a secret or service-role key. Set APP_URL to the trusted app origin without a path.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_KEY
APP_URL=http://localhost:3000
```

In Supabase Authentication, enable email/password with email confirmation. In URL Configuration, set the Site URL and allow these redirect destinations for development and their HTTPS equivalents for the deployed origin.

- http://localhost:3000/auth/callback
- http://localhost:3000/auth/callback?flow=recovery

Use the default ConfirmationURL link in both confirmation and password recovery templates. Open links in the browser that requested them so the PKCE cookie is available. Configure production SMTP before external onboarding. Never log email links, passwords or cookies.

Run `npm run dev` and visit http://localhost:3000. For production run `npm run build`, `npm run check`, then `npm start` on a Next.js server with the same environment. Rebuild after changing public settings. Part 1's static deployment cannot run server actions, proxy or session checks.

## Database

The existing ZENSO project has migrations 001–003 applied. Do not rerun them there. For an authorized empty environment, use the Supabase SQL Editor in order:

1. [Schema](supabase/migrations/001_initial_schema.sql) creates ten core tables plus minimal orders and system_settings records, constraints, indexes, profile sync and timestamp triggers. Access starts closed.
2. [Role policies](supabase/migrations/002_rls_policies.sql) grants explicit privileges and defines session-aware RLS and restricted RPC functions. Keep zenso_private outside the exposed API schemas.
3. [Storage](supabase/migrations/003_storage_policies.sql) creates four buckets and object policies. Publish only public assets under published/ with simple filenames. Images allow JPEG, PNG or WebP up to 5 MiB. Models allow GLB or GLTF up to 25 MiB. Private avatars use USER_UUID/filename and have a 2 MiB limit. Bucket MIME limits and extension checks do not inspect file contents. Validate bytes before accepting production uploads.

## Account ownership and roles

1. Register at /register and confirm your email. If a test account was created with an unknown password, use /forgot-password from the running application and complete /reset-password first.
2. Verify the intended owner's email and UUID independently in Supabase Authentication → Users. Verify control of that account and sign out other sessions before promotion.
3. As the project owner only, run [first_super_admin.sql](supabase/first_super_admin.sql) in the SQL Editor after replacing both placeholders. It refuses unverified, inactive or mismatched identities and refuses a second bootstrap. Never add it to automatic migrations.
4. Sign in at /admin/login. Use /admin/staff to grant or disable access. Check the verified user ID against the intended recipient. Staff require a unique employee code. Administrators can manage customers and staff. Super admins can additionally manage admins and access /admin/settings. No app role can assign super_admin.

Public registration always creates a customer. Only authenticated administrators can convert verified users to staff. Employee removal clears order assignments. Private account data is limited by RLS. Use Supabase Auth's verified contact change flow for phone or email. Editable profile columns are full_name and avatar_url.

## Routes and checks

- Storefront at /, /collections and /products. Customer-only pages at /account, /orders and /cart. Login at /login.
- Staff sign in at /staff/login and land at /staff/dashboard. Assigned staff can read their orders, use assigned_contacts() and advance pending → processing → dispatched → delivered. The operational UI still uses demo rows.
- Admin and super admin sign in at /admin/login and land at /admin/dashboard.
- Next 16 uses proxy.ts for refresh. Server pages and actions validate Auth identity, active verified profiles and roles independently. The database checks the session ID against auth.sessions for private records. Logout revokes the current session. On network failure the app clears local auth cookies and warns about unconfirmed revocation.
- [Role tests](supabase/tests/roles.sql) run as SQL Editor owner in one transaction using temporary fixtures, with rollback. They exercise database roles, status transitions, role escalation, tenant isolation, hidden products, disabled accounts and revoked sessions. Run in an isolated test window. They do not exercise email delivery.
- For a browser smoke test, try each role's login, reload the destination, try cross-role routes, sign out and revisit the protected URL. Verify a disabled user cannot enter. Finish with an inbox-driven confirmation and password reset from the same browser.
