
NEXO is a French-first, responsive social messaging app built with React, TypeScript, Vite and Supabase. This first MVP includes email sign-up/sign-in, member discovery, friend requests, private direct conversations and live message updates.

## Run locally

1. Install Node.js 20.19+ and npm.
2. Create a free project in the [Supabase dashboard](https://supabase.com/dashboard).
3. In Supabase, open **SQL Editor**, paste in [`supabase/schema.sql`](./supabase/schema.sql), then run it. This creates the tables, signup profile trigger, direct-message function, and row-level security rules.
4. In Supabase, open **Project Settings → API Keys** (or **Data API**), and copy the project URL and the public `anon`/publishable key.
5. Copy `.env.example` to `.env.local` and replace its example values:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
   ```

   These are browser-side public settings. Never put a `service_role` or secret key in this file or in the browser app.

6. In the project folder run:

   ```bash
   npm install
   npm run dev
   ```

7. Open the local URL printed by Vite, create an account, and confirm the email if Supabase asks you to.
8. Create a second test account (for example in a private browser window), send a friend request, accept it, and try a conversation.

## Publish on GitHub Pages

The repository includes a GitHub Actions workflow that builds and publishes the site whenever changes are pushed to `main`. The public URL for this repository is `https://brawlcoltdina-oss.github.io/Nexo/`.

1. In GitHub, open the repository **Settings → Pages**.
2. Under **Build and deployment**, choose **GitHub Actions** as the source.
3. If you want the live site to connect to Supabase, open **Settings → Secrets and variables → Actions → Variables** and add:
   - `VITE_SUPABASE_URL`: the Supabase project URL.
   - `VITE_SUPABASE_ANON_KEY`: the public anon/publishable key.
4. Push your changes to the `main` branch. In the repository **Actions** tab, wait for **Deploy NEXO to GitHub Pages** to finish successfully.
5. Open `https://brawlcoltdina-oss.github.io/Nexo/`.

The Supabase anon/publishable key is intended for browser apps; never add a `service_role` or secret key. The site source is public, so secure database access with the RLS policies in `supabase/schema.sql`.

## Supabase notes

- The SQL schema turns on Row Level Security (RLS). Members can discover registered profiles, but only conversation members can read its messages.
- If you already installed the schema, run [`supabase/migrations/20261205200539_friend_requests.sql`](./supabase/migrations/20261205200539_friend_requests.sql) in the Supabase SQL Editor to enable friend requests and let someone retry after a declined request. New projects should run [`supabase/schema.sql`](./supabase/schema.sql) as usual.
- Direct messages require an accepted friend request. The `create_direct_conversation` database function enforces that rule.
- The schema enables Realtime for `messages`. If the Supabase SQL editor says the table is already in the `supabase_realtime` publication, remove the final `alter publication ... add table` statement and run the rest of the script.
- To test sign-up without a confirmation email, open **Authentication → Providers → Email** in Supabase and turn off email confirmation for your development project. Re-enable it before a public launch.
- Supabase has a free plan, not an unlimited lifetime guarantee: quotas, inactivity pausing, backups, email limits, and production needs can change. Check the current [pricing and limits](https://supabase.com/pricing) before launch.

## Current MVP boundaries

This version intentionally starts with accounts, friend requests and one-to-one text chat. It does not yet include image uploads, group chats, public posts, notifications, blocking/reporting, account recovery screens, or moderation tools. Add privacy controls, moderation, rate limits, and a user data deletion flow before inviting the public.

## Commands

- `npm run dev` — local development
- `npm run build` — TypeScript check and production build
- `npm run lint` — lint source files
- `npm run preview` — preview the production build
