<p align="center">
  <img src="public/assets/sharehub-logo.png" alt="ShareHub logo" width="190" />
</p>

<h1 align="center">ShareHub</h1>

<p align="center"><strong>Share Today • Use Tomorrow • Save Together</strong></p>

<p align="center">A neighbourhood-first marketplace for discovering useful things to rent from people nearby.</p>

<p align="center">
  <a href="https://share-hub-tks.vercel.app/">Visit ShareHub</a>
  · <a href="https://github.com/thusharks1234-byte/ShareHub">Source code</a>
</p>

## A closer look

ShareHub keeps its original blue, green, and navy identity across mobile and desktop. Visitors can learn about the project before signing in; marketplace listings and account features are available after authentication.

| Homepage · desktop | Homepage · mobile |
|:--:|:--:|
| ![ShareHub homepage on desktop](docs/images/sharehub-homepage.png) | ![ShareHub homepage on mobile](docs/images/sharehub-homepage-mobile.png) |

| About · desktop | About · mobile |
|:--:|:--:|
| ![ShareHub About page on desktop](docs/images/sharehub-about.png) | ![ShareHub About page on mobile](docs/images/sharehub-about-mobile.png) |

## About ShareHub

ShareHub is a peer-to-peer rental marketplace. Owners can list items they are not using. Signed-in neighbours can browse available listings, see the daily rental price and security deposit, and message the owner.

Useful items often sit idle while someone nearby needs them temporarily. ShareHub was started to make local sharing easier, show rental costs clearly, and help everyday things stay in use longer.

The project was created by **Thushar K S**, a third-semester Computer Science and Engineering student at **BMSIT College**. Read the project story on the public [About ShareHub page](https://share-hub-tks.vercel.app/about). The project location is in the [Avalahalli area](https://share.google/yIWUP9ETf5rzoKFkr).

## What you can do

- Create an account with Supabase Auth, verify email, sign in, and recover a password.
- Browse categories and search listings by item or location; sort by price or recency and move through paginated results.
- Create and edit a listing with up to five JPEG, PNG, or WebP photographs, each up to 5 MB.
- Pause, reactivate, and delete listings you own.
- View listing details including photographs, daily rent, security deposit, approximate location, and owner profile.
- Message listing owners through authenticated conversations with realtime updates.
- Send a rental request with dates; owners can accept or decline. Accepted requests show the agreed period and calculated rental amount, and listing availability reflects accepted rental dates.
- Manage your profile, listings, and conversations from the account area.
- Use responsive layouts and install ShareHub as a web app on supported devices.

ShareHub does not process payments, collect or refund deposits, confirm a checkout, or record completed rental transactions. Rental requests and cost calculations are coordination information only.

## Technology

- React 19, TypeScript, and Vite 8
- Tailwind CSS 4, React Router 7, and Lucide React
- Supabase Auth, PostgreSQL, Storage, and Realtime
- Vitest, React Testing Library, and Playwright
- Vercel-compatible single-page application routing

## Run locally

### Requirements

Install a Node.js and npm release compatible with this Vite 8 project.

### Setup

```sh
git clone https://github.com/thusharks1234-byte/ShareHub.git
cd ShareHub
npm install
```

Create `.env.local` in the project root and add the Supabase project URL and browser-safe publishable key:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

`VITE_SUPABASE_ANON_KEY` is also supported for existing setups. Never put a service-role or secret key in a `VITE_` variable, and do not commit environment files.

Start the development server:

```sh
npm run dev
```

Vite uses `http://localhost:5173` by default.

## Supabase setup

The reusable client is in `src/lib/supabase/client.ts`; typed database operations live in `src/services/`. Schema changes are versioned in `supabase/migrations/`.

For a new Supabase project:

1. Review and apply the migrations in `supabase/migrations/` to the intended project.
2. Create the `listing-images` bucket as **private**, set its file size limit to 5 MB, and allow JPEG, PNG, and WebP.
3. Keep the Storage policies in place. ShareHub serves listing photos with signed URLs; the bucket should not be public.
4. Add local and deployed `/auth/callback` and `/reset-password` URLs to Supabase Auth's redirect allowlist.
5. Apply any optional migration documented for the admin console only if administrator access is required.

The application relies on Row Level Security for account, listing, image, conversation, and message access. Listing and listing-image records are intended for signed-in users; category reference data can be read publicly. Do not use a service-role key in the browser.

Run the read-only configuration check with:

```sh
npm run verify:supabase
```

This checks the configured project reference, category access, and anonymous listing metadata visibility. It does not modify database records. See [`supabase/STORAGE_SETUP.md`](supabase/STORAGE_SETUP.md) for image storage details.

## Routes

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Welcome page; authenticated marketplace home |
| `/about` | Public | ShareHub and founder story |
| `/login`, `/register` | Public | Sign in and account creation |
| `/forgot-password`, `/reset-password` | Public | Password recovery |
| `/auth/callback` | Public | Auth verification callback |
| `/admin/login`, `/admin` | Admin | Admin sign-in and marketplace controls; requires configured admin migration |
| `/listings/:listingId`, `/profiles/:profileId` | Signed-in | Listing and owner details |
| `/dashboard`, `/profile`, `/my-listings` | Signed-in | Account and listing management |
| `/inbox`, `/inbox/:conversationId` | Signed-in | Messaging and rental requests |
| `/listings/new`, `/my-listings/:listingId/edit` | Signed-in | Create or edit a listing |

`vercel.json` supplies the SPA rewrite for direct route navigation. For Vercel, use `npm run build` and `dist`, then add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the project environment. Add production auth redirect URLs in Supabase.

## Install ShareHub

ShareHub includes a web app manifest and app icons. On Android, open the deployed site in Chrome, select **Install app** or **Add to Home screen**, then launch it from the home screen for the installed app experience. A normal browser tab or an in-app browser continues to show its browser controls.

## Quality checks

```sh
npm run lint
npm run build
npm test
npm run test:e2e
npm run verify:supabase
```

The Playwright suite checks responsive layouts at 360, 390, 430, 768, 1024, 1280, 1440, and 1920 pixels, plus signed-out navigation and protected routes. It does not create persistent production data. Test email delivery, authenticated image uploads, and two-account messaging with accounts and a Supabase project you control.

## Project structure

```text
src/
  auth/             Session state, route protection, validation
  components/       Shared navigation, cards, forms, and UI states
  lib/supabase/     Supabase client and session storage
  pages/            Marketplace, account, messaging, and auth routes
  services/         Typed database and storage operations
  types/            Database TypeScript types
supabase/
  migrations/       Versioned schema and policy changes
  tests/            Database verification checks
docs/images/        README screenshots
public/assets/      ShareHub logo and website imagery
```

The original logo is preserved at `public/assets/sharehub-logo.png`. The community hero image is credited on the website and is sourced from Unsplash under the [Unsplash License](https://unsplash.com/license). Personal project reference documents are kept out of the public source repository.
