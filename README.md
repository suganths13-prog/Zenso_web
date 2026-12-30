# ZENSO · Part 1

Use Node.js 22.13+ or 24 LTS and npm. From the directory containing package.json run:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No credentials or database required.
For a production check stop dev, run `npm run build`, `npm run check`, then `npm start`.

| Preview | Routes |
| --- | --- |
| Store | /, /collections, /products, /cart, /login, /account, /orders |
| Staff | /staff/login, /staff/dashboard, /staff/orders, /staff/customers, /staff/profile |
| Admin | /admin/login, /admin/dashboard, /admin/products, /admin/categories, /admin/orders, /admin/customers, /admin/inventory, /admin/staff, /admin/reports, /admin/settings |

All records are fictional. Staff and admin routes are publicly accessible mockups. Open dashboards directly. Sign-in validates locally and sends nothing. Logout returns to the login screen. Search filters four preview styles. Checkout and data mutations are intentionally absent.

## Part 2 integration

Copy .env.example to .env.local and supply the same Supabase project URL and anon key for all interfaces when ready. The client factories are lazy. Storage will use the same clients. Keep privileged credentials out of browser code and source control.

Before adding private data, wire lib/supabase/middleware.ts into Next 16 proxy.ts, preserve refreshed cookies, and verify identity and trusted roles again in server data functions and mutations. Apply lib/utils/access.ts using verified roles. Enforce row-level policies for database and storage including assigned order restrictions. Navigation and route lists alone provide no user authorization.

GSAP is installed for future use. Manrope fonts are served locally. Campaign preview assets are generated images.

## File inventory

~~~
.env.example
.gitignore
README.md
app/(shop)/account/page.tsx
app/(shop)/cart/page.tsx
app/(shop)/collections/page.tsx
app/(shop)/layout.tsx
app/(shop)/login/page.tsx
app/(shop)/orders/page.tsx
app/(shop)/page.tsx
app/(shop)/products/page.tsx
app/admin/(panel)/[section]/page.tsx
app/admin/(panel)/layout.tsx
app/admin/login/page.tsx
app/layout.tsx
app/staff/(panel)/[section]/page.tsx
app/staff/(panel)/layout.tsx
app/staff/login/page.tsx
components/admin/Charts.tsx
components/admin/Overview.tsx
components/customer/Edit.tsx
components/customer/Navbar.tsx
components/shared/Login.tsx
components/shared/Orders.tsx
components/shared/Sidebar.tsx
components/staff/Overview.tsx
components/ui/Controls.tsx
components/ui/Data.tsx
hooks/useDrawer.ts
lib/supabase/client.ts
lib/supabase/config.ts
lib/supabase/middleware.ts
lib/supabase/server.ts
lib/utils/access.ts
next.config.mjs
package-lock.json
package.json
postcss.config.mjs
public/0.webp
public/1030.webp
public/515.webp
public/cherry.webp
services/demo.ts
styles/global.css
tsconfig.json
types/index.ts
~~~
