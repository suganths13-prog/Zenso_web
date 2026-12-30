# ZENSO · Part 3

The Next.js App Router storefront, staff area and admin area now use Supabase Auth and PostgreSQL. The admin overview, products, categories, inventory, clothing rack and storefront use live catalog data. Existing sample orders, staff activity and sales reports remain labelled demos. The account page, staff profile and admin team directory use live profiles. Access changes on the team page affect real accounts.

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

The existing ZENSO project has migrations 001–004 applied. Do not rerun them there. For an authorized empty environment, use the Supabase SQL Editor in order:

1. [Schema](supabase/migrations/001_initial_schema.sql) creates ten core tables plus minimal orders and system_settings records, constraints, indexes, profile sync and timestamp triggers. Access starts closed.
2. [Role policies](supabase/migrations/002_rls_policies.sql) grants explicit privileges and defines session-aware RLS and restricted RPC functions. Keep zenso_private outside the exposed API schemas.
3. [Storage](supabase/migrations/003_storage_policies.sql) creates four buckets and object policies. Keep customer avatars private under USER_UUID/filename with a 2 MiB limit.
4. [Inventory management](supabase/migrations/004_inventory_management.sql) runs after 003. It creates 12 initial active categories, extended product fields, a global SKU registry, inventory_movements, product_audit, role policies and transactional save functions. The three catalog buckets become private. Apply before adding catalog media. Existing direct public bucket URLs would need migration to the new delivery paths.

## Publishing a product

1. Sign in at /admin/login with an active admin or super admin. In Categories, edit an initial category or add one. Its slug must be unique. Set display order, upload a category image and enable Active. A nonempty category must have its products reassigned before removal.
2. Open /admin/products/new. Enter a name, unique SKU, category and base price in INR. Sale price, included tax percentage, tags and fabric details are optional. Tax is descriptive only. No checkout calculation is performed.
3. Choose an image view before selecting files. Use Earlier or Later to order them. The first image is the cover. Sizes and colours are independent. Add only the combinations you sell, each with a unique SKU and starting quantity. The storefront shows active variants and their adjusted prices. A product with no active stock shows Out of stock.
4. Optionally choose a self-contained GLB or glTF 2.0 model. Include meshes and a scene and embed all buffers and textures. Preview is available after validation and saving on compatible browsers.
5. Save inactive to keep a draft. Activate both category and product to publish. Check /collections, /products?category=YOUR-SLUG and /products/YOUR-PRODUCT-SLUG in a signed-out browser. Reload an already open page after a change. There is no realtime subscription.
6. Adjust units and enter a reason in /admin/inventory. Check History for initial stock and adjustments. Changes in the product editor receive a default reason. Deleting a variant removes associated cart lines but preserves its audit snapshot. Stale product and inventory edits are rejected. A future order workflow should use a single database transaction with stock validation and idempotency. Order processing and payments are outside this release.

## Media and operations

- product-images and category-images accept JPEG, PNG and WebP up to 5 MiB each and 32 megapixels. The server decodes, resizes and re-encodes to WebP with Sharp.
- product-3d-models accepts GLB and GLTF up to 25 MiB. The app stores one model and up to 16 images per product. Use a Node host supporting 48 MiB server action requests. The UI limits combined files to 45 MiB per save. Some hosting plans impose smaller request limits.
- The database stores relative /media/BUCKET/published/UUID.EXT URLs. Preserve the private bucket setting. Anonymous requests use Storage RLS tied to visible catalog rows. Admin access permits authenticated preview of drafts. Product data is saved atomically through save_catalog_product. Storage uploads precede the database write. Failed uploads and replaced files have best-effort cleanup. Review storage for orphaned objects after network interruptions.
- Lists fetch Supabase data in batches, then filter, sort and paginate in the browser. For large catalogs, move filtering and pagination to server queries. The clothing rack is a visual grid with links to individual product previews.
- [Database tests](supabase/tests/catalog.sql) run in SQL Editor in a transaction that rolls back. They check duplicate SKUs, negative stock, stale edits, category dependencies, adjustment logs and retained deletion history.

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
