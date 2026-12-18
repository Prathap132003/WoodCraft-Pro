# WoodCraft Pro

*Crafting Spaces. Creating Excellence.*

A business platform for a carpentry and interior design business. It has an owner portal, a staff/workshop portal and a customer portal, all on one Supabase backend. It is bilingual (English/தமிழ்), and amounts are in INR.

## Status

This is being built in the roadmap order from the master brief. The table shows what is done so far.

| Phase | Scope | Status |
|---|---|---|
| 1 | Monorepo, shared packages, Supabase schema, RLS, auth, roles | ✅ Done, tested |
| 2 | Web design system, owner dashboard, customers, enquiries, projects | ✅ Done, tested in the browser |
| 2+ | Measurements (web), staff & customer portals, design gallery, notifications, team/roles | ✅ Done (web) |
| 3 | Expo SDK 58 mobile app: auth, role-based tabs, camera, voice notes, location, offline sync, push registration | ✅ Done (Android APK via EAS) |
| 4 | Quotation / invoice / payment **UI** and PDF generation | ⏳ Backend RPCs done and tested; UI pending |
| 5 | Inventory, suppliers, expenses, appointments UI | ⏳ Backend done (inventory/purchase RPCs tested); UI pending |
| 6–9 | Push delivery (Edge Function + FCM), deployment hardening, 3D showroom | ⏳ |

## Repository layout

```
apps/
  web/                  React 19 + Vite + Tailwind 4 + React Router 7 + TanStack Query + Zustand + RHF/Zod
  mobile/               Expo SDK 58 + Expo Router (src/app), SecureStore session, SQLite offline outbox
packages/
  shared-types/         Generated Supabase types + domain aliases
  shared-validation/    Zod schemas (error messages are i18n keys)
  shared-services/      Typed Supabase service layer + TanStack query keys
  shared-utils/         INR/date formatting, phone/WhatsApp/maps links, length display
  shared-i18n/          English + Tamil resources (type-checked key parity)
  shared-constants/     Enum lists, brand colours, status tones
  business-rules/       Exact money maths (BigInt paise) + measurement conversions
supabase/
  migrations/           Schema → security (RLS, grants, storage) → workflows (RPCs)
  tests/database/       pgTAP tests for RLS isolation and financial workflows
  seed.sql              LOCAL ONLY: business row, categories, [DEMO] designs, demo logins
```

## Security model

- **RLS is enabled on every table.** Owners see their own business. Staff see only the projects they are assigned to and the enquiries assigned to them. Customers see only their own records.
- **Client writes are column-scoped.** Clients cannot write `role`, `business_id`, document numbers, stock levels or any money totals.
- **Financial tables are read-only for clients.** Quotations, invoices, payments and stock are written only by `SECURITY DEFINER` RPCs. These RPCs run with an empty `search_path`, check permissions themselves, validate input and compute totals on the server (`private.compute_totals`).
- **Ledgers are append-only.** Payments, payment adjustments, stock transactions, quotation revisions and audit logs cannot be updated or deleted. Corrections go through `record_payment_adjustment` or a stock `ADJUSTMENT`.
- **Quotation approval is versioned.** It records the customer, quotation, version, actor and timestamp. Approving a stale version is rejected.
- **New sign-ups are always `CUSTOMER`.** Any role in sign-up metadata is ignored, and only an owner can change roles (`set_user_role`).
- **Storage buckets are private** (`project-files`, `enquiry-files`, `receipts`). Policies key off `<business_id>/<project_or_enquiry_id>/…` paths, and files are served through short-lived signed URLs.
- **The service-role key is never used by the apps.** `createWoodcraftClient` refuses to start if it is given one.

## Prerequisites

- Node 20+ (tested on 24)
- pnpm 9: `corepack enable` or `npx pnpm@9.15.0`
- Docker Desktop (for local Supabase)
- Supabase CLI (`npx supabase`)

## Local development

```bash
npx pnpm@9.15.0 install
```

Start Supabase locally. It uses ports 55421–55429 so it won't clash with other projects:

```bash
npx supabase start
```

Apply the migrations and seed:

```bash
npx supabase db reset
```

Configure the web app. Use the `ANON_KEY` that `supabase start` printed:

```bash
cp apps/web/.env.example apps/web/.env.local
```

```bash
npx pnpm@9.15.0 dev:web
```

Then open http://localhost:5173.

The local seed creates these demo accounts (password `WoodCraft#2026`). They exist only in your local database:

| Role | Email |
|---|---|
| Owner | owner@demo.woodcraft.test |
| Staff | staff@demo.woodcraft.test |
| Customer | customer@demo.woodcraft.test (prefers Tamil) |

Local e-mails (sign-up confirmation, password reset) show up in Mailpit at http://127.0.0.1:55424.

## Tests

Database tests (pgTAP, 71 assertions): RLS isolation, role escalation, server-side totals, approvals, payments, the stock ledger, storage access and cross-business isolation. They expect a freshly seeded database, so reset first:

```bash
npx supabase db reset
```

```bash
npx supabase test db
```

Unit tests: money maths, measurement conversions, validation and Tamil/English key parity.

```bash
npx pnpm@9.15.0 -r test
```

Type check all packages and apps:

```bash
npx pnpm@9.15.0 -r typecheck
```

After a schema change, regenerate the shared DB types:

```bash
npx supabase gen types typescript --local > packages/shared-types/src/database.generated.ts
```

## Production setup

1. Create a Supabase project, then link it and push the migrations. **Do not** push `seed.sql`; it contains demo logins.

   ```bash
   npx supabase link --project-ref <ref>
   ```

   ```bash
   npx supabase db push
   ```

2. Create the business row once, in the SQL editor:

   ```sql
   insert into public.businesses (name, tagline, phone, whatsapp, city, state)
   values ('WoodCraft Pro', 'Crafting Spaces. Creating Excellence.', '+91…', '+91…', 'Chennai', 'Tamil Nadu')
   returning id;
   insert into public.business_settings (business_id) values ('<id from above>');
   ```

3. The owner signs up in the app as a normal user. Then promote them in the SQL editor. This is the only manual role change; after it, the owner manages roles from **Staff → Team & roles**.

   ```sql
   update public.profiles set role = 'OWNER' where email = 'owner@example.com';
   update public.customers set deleted_at = now(), profile_id = null
    where profile_id = (select id from public.profiles where email = 'owner@example.com');
   ```

4. In **Auth → URL configuration**, add your web domain to Site URL and Redirect URLs (for password reset). Phone OTP requires an SMS provider (for example Twilio) under **Auth → Providers → Phone**.

5. Web deployment (Vercel):
   - Root directory: `apps/web`
   - Install command: `cd ../.. && npx pnpm@9.15.0 install`
   - Build command: `npx pnpm@9.15.0 build`
   - Output directory: `dist`
   - Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (public anon/publishable key only), `VITE_BUSINESS_WHATSAPP`
   - `apps/web/vercel.json` provides SPA rewrites and security headers.

Never commit `.env` files. The `.gitignore` excludes them, and only `.env.example` files are tracked.

## Mobile app (Android)

The app lives in `apps/mobile`. It uses the same Supabase project and shared packages as the web app.

**What's in it:**
- Owner, staff and customer tabs.
- Camera and gallery photos, compressed before upload.
- Voice notes.
- GPS site location, captured only when the user taps the button.
- WhatsApp share, call and maps links.
- English/Tamil.

**Offline:** notes, status changes, photos, voice notes, measurements, task updates and material requests are saved to a SQLite outbox on the phone. They sync automatically when the phone is back online.
- Every queued item has a unique id, so a retry never creates a duplicate.
- Task updates are checked against the server copy. If someone else changed the task, the update is parked as a conflict instead of overwriting it.
- Queued items can be reviewed under **More → Pending uploads**.

**Build a downloadable APK (EAS cloud).** The public Supabase URL and publishable key come from `apps/mobile/eas.json`.

```bash
cd apps/mobile
```

```bash
npx eas-cli@latest build -p android --profile preview
```

The `production` profile builds an `.aab` for the Play Store. Expo stores the signing key, so updates install over the old app. To release an update, raise `android.versionCode` in `app.config.ts` and build again.

**Run on a phone during development.** Use Expo Go (SDK 58) on the same Wi-Fi network:

```bash
cd apps/mobile
```

```bash
cp .env.example .env.local
```

```bash
npx expo start
```

Push notifications are not delivered yet. Phones already register their push token, but sending needs Firebase (FCM) credentials uploaded to EAS, plus the `send-push` Edge Function (phase 6).
