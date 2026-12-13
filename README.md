# Budgtr

A mobile-first personal finance app built with **Expo** and **Supabase**. Budgtr helps you track income and expenses, plan monthly budgets, set savings goals, and understand your spending at a glance.

## Features

- **Authentication** — custom username + 4-digit passkey login with onboarding and account setup.
- **Dashboard** — live balance, monthly income/expense summaries, and recent transactions.
- **Transactions** — add income and expenses, browse history, and search/filter activity.
- **Budgets** — set monthly limits per category and track spend in real time.
- **Savings goals** — create goals, contribute, and monitor progress.
- **Analysis** — visual breakdown of spending by category.
- **Profile** — view and edit account details, change your passkey, and deactivate your account.
- **Offline handling** — app-wide offline gate powered by `@react-native-community/netinfo`.

## Tech stack

- [Expo SDK 54](https://docs.expo.dev/versions/v54.0.0/) + [Expo Router](https://docs.expo.dev/router/introduction/) (file-based routing, typed routes)
- React Native 0.81 / React 19 / TypeScript
- [Supabase](https://supabase.com/) (`@supabase/supabase-js`) for the database
- `expo-crypto` for passkey hashing, `expo-secure-store` + AsyncStorage for session persistence
- Inter fonts via `@expo-google-fonts/inter`

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Create a `.env` file in the project root:

```bash
EXPO_PUBLIC_SUPABASE_URL=your-supabase-url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_SUPABASE_DATABASE_URL=your-postgres-connection-string
```

Only variables prefixed with `EXPO_PUBLIC_` are exposed to the client. The anon key is safe to ship; the database URL and any passwords are for local tooling only and must never be committed.

### 3. Set up the database

Budgtr uses these tables under the `bgtr_` prefix:

`bgtr_users`, `bgtr_accounts`, `bgtr_categories`, `bgtr_transactions`, `bgtr_budgets`, `bgtr_savings_goals`, `bgtr_savings_contributions`, `bgtr_investments`.

Account balances are calculated (not stored) by the `bgtr_account_balances` view. Apply [`supabase/migrations/20261213000000_add_accounts.sql`](supabase/migrations/20261213000000_add_accounts.sql) to create accounts, link existing transactions, and backfill a "Main Account" per user. Then apply [`supabase/migrations/20261213001000_add_dashboard_account.sql`](supabase/migrations/20261213001000_add_dashboard_account.sql) to store each user's dashboard account preference.

Row Level Security is enabled on all of them. The policies in [`security/rls-policies.sql`](security/rls-policies.sql) must be applied for the anon-key client to read and write data.

### 4. Start the app

```bash
npx expo start
```

Then open the app in Expo Go, an emulator/simulator, or a development build.

## Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run android` | Run the native Android build |
| `npm run ios` | Run the native iOS build |
| `npm run web` | Start the web target |
| `npm run lint` | Lint with Expo's ESLint config |

## Project structure

```
app/                 Expo Router screens (tabs, auth, onboarding, profile)
components/          Reusable UI (text, buttons, cards, toasts, list items)
constants/           Theme tokens (colors, spacing, radii, shadows)
context/             AuthContext — session load/save, sign in/out
data/                Shared TypeScript types
lib/                 Supabase client
security/            Passkey hashing helpers + RLS policies
styles/              Screen-level StyleSheets
```

## Authentication notes

Budgtr does not use Supabase Auth. Accounts live in `bgtr_users` with a `username`, `email`, `passkey`, `salt`, and `status`. Passkeys are stored as `sha256("<pin>:<salt>")` using `expo-crypto`, with a random per-user salt. Legacy unsalted rows are still accepted at login and are upgraded to salted hashes over time. Inactive (`status = "inactive"`) accounts cannot sign in.

Because access is performed with the anon key, Row Level Security policies are the primary data boundary. Review `security/rls-policies.sql` before deploying to production.

## Learn more

- [Expo documentation](https://docs.expo.dev/)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- [Supabase documentation](https://supabase.com/docs)
