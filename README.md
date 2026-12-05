<p align="center">
  <img src="public/assets/sharehub-logo.png" alt="ShareHub logo" width="210" />
</p>

<h1 align="center">ShareHub</h1>

<p align="center"><strong>Share Today • Use Tomorrow • Save Together</strong></p>

<p align="center">
  A neighbourhood-first marketplace for renting useful things from people nearby.
</p>

<p align="center">
  <a href="https://www.figma.com/design/hgRjamquBBZwtn8LFwgW19/ShareHub-Marketplace-UI">Figma design</a>
  · <a href="https://share.google/yIWUP9ETf5rzoKFkr">Avalahalli area</a>
</p>

## Website preview

The site keeps the original ShareHub branding and adapts to mobile and desktop screens. Visitors can read about ShareHub before signing in; marketplace listings and their details require an authenticated account.

| Homepage — desktop | Homepage — mobile |
|:--:|:--:|
| ![ShareHub homepage at desktop width](docs/images/sharehub-homepage.png) | ![ShareHub homepage at mobile width](docs/images/sharehub-homepage-mobile.png) |

| About ShareHub — desktop | About ShareHub — mobile |
|:--:|:--:|
| ![ShareHub founder and project story on desktop](docs/images/sharehub-about.png) | ![ShareHub founder and project story on mobile](docs/images/sharehub-about-mobile.png) |

## About the project

ShareHub is a peer-to-peer rental marketplace. An owner can list an item they are not using; a signed-in neighbour can discover it, review its daily rent and security deposit, and contact the owner through ShareHub messaging.

The idea behind ShareHub is straightforward: useful things often sit unused while someone nearby may need them temporarily. ShareHub aims to make local sharing easier, make listing costs clear, and help useful items stay in use longer.

### Founder

ShareHub is a student project created by **Thushar K S**, a **third-semester Computer Science and Engineering student at BMSIT College**. The project is being developed around local community sharing and practical access to everyday items.

The founder and project story is available on the website's `/about` page. The shared location link above points to the **Avalahalli area** in Google Maps.

## Features

- Supabase email registration, verification, sign-in, password recovery, and persistent sessions.
- Marketplace categories, listing search, location and price filters, sorting, and pagination.
- Listing creation and editing with up to five JPEG, PNG, or WebP photographs.
- Owner controls for pausing, reactivating, and deleting listings.
- Listing details with daily rent, security deposit, approximate location, and owner information.
- Authenticated inbox and real-time conversations between listing owners and interested users.
- Owner dashboard, listing management, private profile editing, and signed-in owner profiles.
- Responsive mobile and desktop navigation, with loading, error, and empty states.
- Row Level Security for listings, images, profiles, conversations, and messages.

The eight reference categories are Electronics & Gadgets; Tools & Equipment; Books & Study Materials; Sports & Fitness; Outdoor & Camping; Home & Kitchen; Events & Party Equipment; and Other Items.

## Visual assets

- `public/assets/sharehub-logo.png` is the original ShareHub logo supplied for this project.
- `public/assets/thushar-ks.jpg` is the founder portrait supplied for the About page.
- The community photograph at `public/assets/sharehub-welcome.jpg` is sourced from Unsplash and is used under the [Unsplash License](https://unsplash.com/license).
- The screenshots in `docs/images/` are captures of the current local website at desktop and mobile viewport sizes.

## Phase 1 scope

ShareHub displays listing information and lets users contact one another. It does **not** process payments or implement checkout, booking confirmation, deposit collection or refunds, damage deductions, or completed rental transactions. The app does not claim bookings, earnings, ratings, or reviews.

## Technology

- React 19, TypeScript, Vite 8
- Tailwind CSS 4, React Router 7, Lucide React
- Supabase Auth, PostgreSQL, Storage, and Realtime
- Vitest, React Testing Library, and Playwright
- Vercel-compatible static SPA configuration

## Run locally

### Requirements

Install Node.js and npm versions compatible with the Vite 8 project.

### Setup

1. Clone the repository and install packages:

   ```sh
   git clone https://github.com/thusharks1234-byte/ShareHub.git
   cd ShareHub
   npm install
   ```

2. Create a `.env.local` file in the project root. Use the Supabase URL and browser-safe publishable key from your own Supabase project:

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   ```

   The app also supports the legacy `VITE_SUPABASE_ANON_KEY` variable. Never put a Supabase service-role key or secret key in a `VITE_` variable or commit an environment file.

3. Start the development server:

   ```sh
   npm run dev
   ```

   Vite serves the app at `http://localhost:5173` by default.

## Supabase configuration

The frontend uses a typed Supabase client in `src/lib/supabase/client.ts`. Marketplace and account data access is organized in `src/services/`. Database schema changes are versioned in `supabase/migrations/`; the category seed file contains reference categories, not sample marketplace users or listings.

Before using a separate Supabase project:

1. Apply the migrations in `supabase/migrations/` using the Supabase CLI against the intended project.
2. Configure the `listing-images` Storage bucket as **private**, with a 5 MB maximum file size and `image/jpeg`, `image/png`, and `image/webp` allowed.
3. Keep the bucket policies from the migrations enabled. The app uses short-lived signed URLs for listing photographs; the bucket should not be made public.
4. Configure Auth redirect URLs for the local app and deployed site. Local callbacks use `http://localhost:5173/auth/callback` for registration verification and `http://localhost:5173/reset-password` for password recovery. Add the matching paths for your production domain.

The marketplace is intended to show listings to signed-in users. The RLS policies require authentication for listing and listing-image metadata reads, while categories remain public reference data. Conversation and message access is limited to authenticated participants.

Run the read-only public-client connectivity and anonymous-access check with:

```sh
npm run verify:supabase
```

It checks that the configured project URL matches the local Supabase project reference, that categories are available, and that anonymous listing and listing-image metadata reads return no rows. It does not use a service-role key or modify database records.

More detail about image constraints, ownership policies, and upload behaviour is in [supabase/STORAGE_SETUP.md](supabase/STORAGE_SETUP.md).

## Routes

### Administrator console

- Open `/admin/login` and authenticate through Supabase Auth. ShareHub never stores the administrator password separately.
- The private admin allowlist and row-level policies are defined in `supabase/migrations/20261205150000_sharehub_admin_console.sql`.
- Apply the migration to the configured Supabase project before using the console. It grants the configured Auth identity listing visibility and status controls, plus category management.
- Admin access does not expose member passwords or private conversations.

| Route | Access |
|---|---|
| `/` | Public welcome page; authenticated users see the marketplace |
| `/about` | Public project and founder information |
| `/login`, `/register` | Authentication |
| `/forgot-password`, `/reset-password` | Password recovery |
| `/auth/callback` | Email verification callback |
| `/admin/login`, `/admin` | Supabase-authenticated administrator console (requires the admin migration) |
| `/listings/:listingId`, `/profiles/:profileId` | Signed-in marketplace pages |
| `/dashboard`, `/profile`, `/my-listings` | Signed-in account pages |
| `/inbox`, `/inbox/:conversationId` | Signed-in messaging |
| `/listings/new`, `/my-listings/:listingId/edit` | Signed-in listing management |

`vercel.json` provides the SPA rewrite needed for direct navigation to application routes.

To prepare a Vercel project, import this GitHub repository, use `npm run build` as the build command and `dist` as the output directory, and add `VITE_SUPABASE_URL` plus `VITE_SUPABASE_PUBLISHABLE_KEY` in the Vercel project environment. Add the deployed site's `/auth/callback` and `/reset-password` URLs to the Supabase Auth redirect allowlist. Do not deploy with a service-role or secret key in frontend environment variables.

## Install ShareHub as an app

The site includes a web app manifest configured with standalone display mode and square app icons made from the original ShareHub logo. On Android, open the deployed site directly in Chrome, choose **Install app** or **Add to Home screen** from the browser menu, then launch ShareHub from the new home screen icon. Standalone mode hides Chrome's address and tab bars after installation; opening the link in a regular tab or another app's in-app browser will still show that browser's controls.

## Quality checks

```sh
npm run lint          # ESLint
npm run build         # TypeScript project checks and production build
npm test              # Vitest and React Testing Library
npm run test:e2e      # Playwright browser checks
npm run verify:supabase # Supabase URL and anonymous-read checks
```

The Playwright suite covers signed-out navigation, empty states, authentication routes, protected-route redirects, and responsive layouts. It checks 360, 390, 430, 768, 1024, 1280, 1440, and 1920 pixel viewport widths. End-to-end tests do not create persistent production users or listings. Real email verification, authenticated listing uploads, and two-account messaging should be tested with accounts you control.

## Repository layout

```text
src/
  auth/            Session state, route protection, and validation
  components/      Shared navigation, cards, forms, and UI states
  lib/supabase/    Supabase client and session storage
  pages/           Marketplace, account, messaging, and auth routes
  services/        Typed Supabase data and storage operations
  types/            Database TypeScript types
supabase/
  migrations/      Versioned database policies and schema
  tests/           Database verification checks
docs/images/       README screenshots from the local application
public/assets/     Original ShareHub logo and website imagery
```

The original ShareHub logo is preserved at `public/assets/sharehub-logo.png`. The welcome photograph is credited in the website footer of the hero image. Personal project references and workflow documents in `references/` are excluded from Git.
