# ZENSO · Menswear

## Run the sample shop on your computer

Use Node 22.13+ or 24 LTS. From the directory containing package.json run:

```sh
npm ci
npm run build
npm run demo
```

Open http://127.0.0.1:3000. The demo ribbon identifies a local, read-only catalogue with four collections, eight sample garments, 48 size variants, two sample brands and illustrative rankings. Try filtering Shirts by Linen, open Stone Camp Shirt, choose M and add it to the bag. XXL is intentionally unavailable. The guest wishlist and bag use separate demo storage. Accounts, subscriptions, real orders and payments are disabled. No fixtures are written to Supabase.

Stop with Ctrl+C. For the actual store, configure the existing Supabase credentials in .env.local before building, rebuild after public configuration changes and run `npm start`. Do not set ZENSO_DEMO_PORT yourself. Production and demo commands use the same Next.js build. Only the demo command starts the loopback fixture service.

## Repeat the load test

After building, run `npm run test:load`. It starts an isolated local demo, checks for the demo banner and product content, then sends 1,000 simultaneous homepage requests and another 1,000 requests distributed across seven browsing URLs. It checks responses and reports request timing in milliseconds. Run `npm run test:load -- --baseline --home-only` to compare the homepage without the Node server optimizations. The runner has no remote target setting.

The Node server started by `npm start` shares simultaneous requests for identical public HTML only, for up to one additional second after rendering. The shared render uses a clean loopback request. Account, bag, wishlist, checkout, admin, staff, search queries, signed-in sessions, cookies, server actions and React navigation requests skip HTML sharing. Common bundled assets are preloaded within a memory budget. Restart after changing assets. These optimizations require the provided Node entry point. Development mode, direct `next start` and hosting adapters that bypass it have different performance.

The test does not establish capacity for the deployed host, external networks, live database, authenticated traffic or purchases. Use an authorized staging environment with representative data before planning a large launch.

---


The Next.js App Router storefront, staff area and admin area now use Supabase Auth and PostgreSQL. The admin overview, products, categories, inventory, clothing rack and storefront use live catalog data. Order queues, staff activity and paid-order summaries use real Supabase records. The account page, staff profile and admin team directory use live profiles. Access changes on the team page affect real accounts.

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

The existing ZENSO project has migrations 001–011 applied. Do not rerun them there. For an authorized empty environment, use the Supabase SQL Editor in order:

1. [Schema](supabase/migrations/001_initial_schema.sql) creates ten core tables plus minimal orders and system_settings records, constraints, indexes, profile sync and timestamp triggers. Access starts closed.
2. [Role policies](supabase/migrations/002_rls_policies.sql) grants explicit privileges and defines session-aware RLS and restricted RPC functions. Keep zenso_private outside the exposed API schemas.
3. [Storage](supabase/migrations/003_storage_policies.sql) creates four buckets and object policies. Keep customer avatars private under USER_UUID/filename with a 2 MiB limit.
4. [Inventory management](supabase/migrations/004_inventory_management.sql) runs after 003. It creates 12 initial active categories, extended product fields, a global SKU registry, inventory_movements, product_audit, role policies and transactional save functions. The three catalog buckets become private. Apply before adding catalog media. Existing direct public bucket URLs would need migration to the new delivery paths.

5. [Order management](supabase/migrations/005_order_management.sql) extends orders and creates order_items and order_status_history. On an instance at 004, back up the database, open SQL Editor → New query, paste the entire file and run it once as the project owner. Apply before updating the server. Existing dispatched rows become shipped. Older rows receive a migration baseline, with no invented history. Check that RLS is enabled on all three order tables. No new environment variables or buckets are needed.
6. [Customer cancellation](supabase/migrations/006_customer_cancellation.sql) runs once after 005. Customers can cancel their own pending or confirmed orders after entering a reason (1–500 characters) and confirming in My orders. Paid orders require a verified refund first. The database records the reason with the status change. Run supabase/tests/customer_cancellation.sql as one rollback-only test.
7. [Storefront](supabase/migrations/007_storefront.sql) adds the newsletter and ranked product functions.
8. [Storefront permissions](supabase/migrations/008_storefront_permissions.sql) binds both anonymous functions without opening private schema access.
9. [Customer shopping](supabase/migrations/009_customer_shopping.sql) adds wishlist ownership, contact phone, cart stock checks and address defaults.
10. [Order events](supabase/migrations/010_customer_order_events.sql) exposes status and time to the order owner.

11. [Checkout](supabase/migrations/011_checkout.sql) adds checkout, COD and payment reconciliation to the existing order tables. Run once with pg_cron available.

## Operating the order desk

- Use the existing [owner bootstrap](supabase/first_super_admin.sql) only if no super admin exists. Have the employee register and verify their account. An administrator validates the identity and grants staff access with an employee code in /admin/staff.
- Admins see all orders in /admin/orders. Open View and select the active employee. Removing the assignment removes that employee's access. The assignment control is available for open orders. Staff use /staff/orders. New means pending. Counts and customer history reflect the viewer's scope. Latest activity means order placements. Phone numbers are delivery contacts. The directory shows the most recent visible order's contact details.
- Search by name, phone or order number, then select status, order date in India and sort direction. Apply filters or clear them. Each page has up to 12 orders.
- Use View to inspect line items, totals, delivery information and history. Product images use stored catalog paths. An unavailable image shows a fallback. Orders retain name, size, colour and prices after catalog edits.
- Confirm each step from pending → confirmed → processing → packed → shipped → delivered. Staff may cancel pending and confirmed orders. Admins may also cancel processing and packed orders. Paid orders must be refunded by a trusted payment system before cancellation. Failed and refunded payments block forward movement. Shipping and delivery require payment or cash on delivery. Delivered and cancelled orders are terminal.
- Payment state is protected. Only an admin can record a delivered COD collection. Online payments require backend verification.
- Run `node --test tests/orders.test.mjs` on Node 24 for filter construction and transition tests. Run [order database tests](supabase/tests/orders.sql) and [role regression tests](supabase/tests/roles.sql) separately in SQL Editor, in full. Both roll back. Use a staging environment for additional signed-in checks with real authorized accounts.

## Publishing a product

1. Sign in at /admin/login with an active admin or super admin. In Categories, edit an initial category or add one. Its slug must be unique. Set display order, upload a category image and enable Active. A nonempty category must have its products reassigned before removal.
2. Open /admin/products/new. Enter a name, unique SKU, category and base price in INR. Sale price, included tax percentage, tags and fabric details are optional. Tax is descriptive only. Tax is treated as included in listed prices.
3. Choose an image view before selecting files. Use Earlier or Later to order them. The first image is the cover. Sizes and colours are independent. Add only the combinations you sell, each with a unique SKU and starting quantity. The storefront shows active variants and their adjusted prices. A product with no active stock shows Out of stock.
4. Optionally choose a self-contained GLB or glTF 2.0 model. Include meshes and a scene and embed all buffers and textures. Preview is available after validation and saving on compatible browsers.
5. Save inactive to keep a draft. Activate both category and product to publish. Check /collections, /products?category=YOUR-SLUG and /products/YOUR-PRODUCT-SLUG in a signed-out browser. Reload an already open page after a change. There is no realtime subscription.
6. Adjust units and enter a reason in /admin/inventory. Check History for initial stock and adjustments. Changes in the product editor receive a default reason. Deleting a variant removes associated cart lines but preserves its audit snapshot. Stale product and inventory edits are rejected. Checkout deducts stock transactionally and blocks deletion of variants in open orders.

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
- Staff sign in at /staff/login and land at /staff/dashboard. Staff see their assigned orders, related customers and status history. They can change their display name under /staff/profile.
- Admin and super admin sign in at /admin/login and land at /admin/dashboard.
- Next 16 uses proxy.ts for refresh. Server pages and actions validate Auth identity, active verified profiles and roles independently. The database checks the session ID against auth.sessions for private records. Logout revokes the current session. On network failure the app clears local auth cookies and warns about unconfirmed revocation.
- [Role tests](supabase/tests/roles.sql) run as SQL Editor owner in one transaction using temporary fixtures, with rollback. They exercise database roles, status transitions, role escalation, tenant isolation, hidden products, disabled accounts and revoked sessions. Run in an isolated test window. They do not exercise email delivery.
- For a browser smoke test, try each role's login, reload the destination, try cross-role routes, sign out and revisit the protected URL. Verify a disabled user cannot enter. Finish with an inbox-driven confirmation and password reset from the same browser.

## Part 4 file inventory

### Added

- `app/admin/(panel)/orders/[id]/page.tsx`
- `app/staff/(panel)/loading.tsx`
- `app/staff/(panel)/orders/[id]/page.tsx`
- `components/orders/Controls.tsx`
- `components/orders/Details.tsx`
- `lib/orders/actions.ts`
- `lib/orders/read.ts`
- `lib/orders/workflow.ts`
- `supabase/migrations/005_order_management.sql`
- `supabase/tests/orders.sql`
- `tests/orders.test.mjs`

### Modified

- `README.md`
- `app/admin/(panel)/[section]/page.tsx`
- `app/staff/(panel)/[section]/page.tsx`
- `components/admin/Charts.tsx`
- `components/admin/Overview.tsx`
- `components/shared/AccountForms.tsx`
- `components/shared/Orders.tsx`
- `components/staff/Overview.tsx`
- `lib/auth/actions.ts`
- `styles/catalog.css`
- `supabase/tests/roles.sql`
- `types/database.types.ts`

### Removed

- `services/demo.ts`

## Part 5 · Storefront

Use the existing environment and start with `npm ci` and `npm run dev`. Migrations 007 and 008 are already applied to ZENSO. Use the SQL files in order on a separate installation. Run `node --test tests/*.mjs` on Node 24 and run `supabase/tests/storefront.sql` as a single transaction in the SQL Editor.

- The category photos and combo banner use the existing category editor and private Supabase media route. Local editorial images fill gaps while uploads are missing. The campaign copy is in `components/customer/Campaign.tsx`.
- Mark an active product as a new arrival and give at least one active variant positive stock to feature it. Best Sellers ranks paid, delivered units only. Featured or available styles fill the section until those sales exist. No products are seeded.
- Guest wishlist IDs stay in the current browser. Customer bags and wishlists persist in Supabase. Cart quantities do not reserve inventory.
- Newsletter signup stores a normalized address once and gives the same response to repeat requests. Sending campaigns is separate. Set ZENSO_CONTACT_EMAIL and ZENSO_INSTAGRAM_URL only with verified business details.
- Publish approved shipping, return, privacy and terms copy before taking orders. Checkout is outside Part 5.

## Part 6 · Interactive studio

Run `npm ci` after pulling to install Three.js, React Three Fiber and Drei. No new database migration, key or bucket is needed.

- The rack prioritises one active product per core clothing category, favouring featured styles, then fills remaining spaces up to eight. With no products it links to active collections. The hanging shapes are illustrations. The selection panel uses the catalogue image and price.
- Drag horizontally to rotate. Focus the rack and use left/right arrows to select, A/D to turn, Home to reset and Enter to open. The buttons also work without dragging or WebGL.
- Use Admin → Products to upload front, back, side and detail photographs in the desired order. The gallery works without a model. For true 3D upload a self-contained GLB or embedded GLTF 2.0 file with its meshes and textures (25 MB maximum). Prefer compact GLB assets with baked materials for mobile. Upload an asset for each product that needs a 3D view.
- Add the exact product tag `look:streetwear`, `look:casual`, `look:formal` or `look:seasonal` to connect it to a look. Multiple matches open a group of styles. Untagged looks link to the corresponding collection.

## Part 7 · Customer shopping and accounts

Migrations 009 and 010 are already applied to ZENSO. No new secrets or storage buckets are needed. Keep APP_URL set to the HTTPS storefront origin in production and allow the auth callback URL with its query parameters in Supabase Auth. Local development uses http://localhost:3000.

- The guest cart stores up to 40 unique variant IDs and quantities in a 30-day HTTP-only cookie. It never stores prices. Signing in merges matching variants by taking the larger quantity and limiting it to current availability. This makes retries safe. Unavailable entries are skipped. Failed imports can be retried in the cart.
- Guest wishlists stay on the device. Signed-in customers have a separate Supabase wishlist. Moving a saved style into the authenticated cart is one database transaction.
- Use /account/profile to edit contact details. The contact number is separate from the verified Supabase Auth phone. Address and order access is owner-only. The customer timeline omits internal actor details.
- Totals use the current published catalogue and variant adjustments. Neither the bag nor wishlist reserves stock. Checkout rechecks the quote before placing the order.
- Run npm run check, node --test tests/*.mjs, and npm run build. Run supabase/tests/shopping.sql in a single SQL Editor execution. Its isolated test rows are rolled back.

## Part 8 · Checkout and test payments

Migration 011 has already run on the linked project. Use the existing public Supabase variables and APP_URL. Set the following only in the server's private environment for online testing, then restart. Never commit values or use NEXT_PUBLIC prefixes.

- RAZORPAY_KEY_ID must start with rzp_test_. Only this publishable identifier reaches Razorpay Checkout.
- RAZORPAY_KEY_SECRET authenticates gateway API requests and verifies Checkout callbacks.
- RAZORPAY_WEBHOOK_SECRET must match the separate test webhook secret.
- SUPABASE_SERVICE_ROLE_KEY is used solely by server-side online checkout and reconciliation. Treat it as privileged and never share it.

1. In the merchant's Razorpay Dashboard switch to Test Mode, generate test API keys, configure automatic capture and enable the merchant's supported payment options. Standard Checkout controls the actual method list. No UPI ID, bank details, customer prefill or merchant personal details are embedded in the code.
2. Configure an HTTPS test webhook at the public app origin plus /api/razorpay/webhook. Subscribe to payment.captured, payment.failed, order.paid, refund.created, refund.processed and refund.failed. Match the secret above. A localhost URL cannot receive external events. Test delivery before accepting orders. Only the test key prefix is accepted. Production activation requires separate code and merchant approval.
3. Admin → Orders → Checkout settings controls COD and the flat INR delivery charge. COD starts off, delivery starts at zero. Set a real rate explicitly. Admins can record a full COD collection after delivery. Assignment controls staff access. Treat all online orders as test records, including their impact on stock and reports. Do not dispatch them.
4. A successful database transaction clears the bag and deducts units. Failed address, stock or quote checks leave the bag untouched. Pending online orders expire after 15 minutes via the zenso-reservations cron job, checked every minute. Payment failures and dismissals cancel unpaid orders. Cancelled purchases do not repopulate the cart. Late captures on cancelled orders stay cancelled for admin refund review.
5. The backend checks the original gateway order ID, HMAC, captured status, currency and amount via Razorpay. The webhook uses the raw body signature and fetches current gateway state. Duplicate events cannot move stock twice. Check payment_events, order history, cron runs and the gateway dashboard when investigating interrupted requests.
6. Open a paid order in Admin → Orders to request a full refund before shipping. The backend uses X-Refund-Idempotency. Use the same action to check or retry ambiguous results. Verified processed refunds cancel eligible orders and restore stock. No automated partial refunds, returns after dispatch or COD refunds. Resolve these with the merchant. Monitor failed deliveries of webhook events and reconcile delayed captures before dispatch.
7. Run npm run check, npm run build and node --test tests/*.mjs. Run supabase/tests/checkout.sql in one SQL Editor execution to roll back all test records. Use a test deployment with merchant test credentials and isolated inventory to verify UPI, cards, delayed capture, failed checkout, dismissal, duplicate callbacks, signed webhook replay and refunds. Never use real payment credentials for these checks.

## Category showroom

Open a category from /collections or visit /collections/hoodies. The rail uses up to eight active products with pictures from the current category. The grid still lists the whole category. For the most natural overlap, upload a tightly cropped transparent front image and a matching back image. A real active GLB or GLTF enables the existing 3D viewer. A pair of photos only provides front and back views.

When a category has no photographed products, its rail displays eight editorial campaign looks. They carry no inventory, buying actions or prices. No campaign data is inserted into Supabase.

In Admin → Products, optionally add one tag per matching garment. Use each tag on only one product across the catalogue. These tags control the order on the rail and connect the fixed campaign photography to actual products. Untagged styles follow, featured first.

| Tag | Campaign outfit |
| --- | --- |
| rail:01 | Oatmeal hoodie |
| rail:02 | Bone white overshirt |
| rail:03 | Stone grey camp shirt |
| rail:04 | Olive chore jacket |
| rail:05 | Charcoal overcoat |
| rail:06 | Navy cable knit |
| rail:07 | Burnt orange corduroy jacket |
| rail:08 | Midnight black bomber |

The image set under public/rail is original AI-generated editorial artwork. Replace the corresponding campaign assets when changing the outfit styling. Never tag an unrelated product just to fill a slot. No migration or new credentials are required.
