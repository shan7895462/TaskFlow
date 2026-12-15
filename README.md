# TaskFlow — *Plan. Assign. Achieve.*

Intern task management app for **Android**, **iOS**, and **Web** built with React Native, Expo Router, TypeScript, SQLite (`database/server.mjs`), Supabase, Zustand, TanStack Query, React Hook Form + Zod, `react-native-gifted-charts`, and `expo-notifications`.

## Quick Start (Local SQLite Database + Demo Mode)

TaskFlow includes a built-in SQLite database (`database/taskflow.db`) powered by `database/server.mjs` (Node 24 `node:sqlite`) plus an AsyncStorage fallback:

```bash
npm install
npm run db       # Start SQLite database API on http://localhost:8083
npm run web      # Launch web app on http://localhost:8081
npm run android  # Launch on Android emulator/device
npm run ios      # Launch on iOS simulator/device (macOS)
```

### Demo Logins (password: `demo1234` or 1-click on Login screen)
- **Super Admin:** `superadmin@taskflow.app` — Bulk-create N accounts by entering names, assign tasks to all interns in 1 click, review deliverables & analytics
- **Intern:** `intern@taskflow.app` — Execute tasks, submit deliverables, manage Personal Intro & start/end dates

## Key Features
- **Start Date, End Date & Personal Intro:** Captured on Create Account and editable anytime on **Personal Intro** (`/(app)/settings`), stored in the `profiles` database table.
- **Super Admin Quick Bulk Account Creation:** In **Create Accounts → Quick Bulk by Names**, enter any list of names (one per line or comma-separated) with shared start/end dates, college, and department to create all accounts in one click.
- **Email OTP Verification:** Single-account signup collects Name, College, Phone, Start/End Dates, and Email, verifies via 6-digit OTP, and reflects the created user immediately in Super Admin.
- **1-Click Assign to All Interns:** In **Assign New Task**, select **All Interns (N)** to assign the task to every intern in one click.

## Switching to Live Supabase

1. Run `supabase/schema.sql`, `supabase/rls.sql`, and `supabase/seed.sql` in your Supabase SQL Editor.
2. In **Authentication → Email Templates**, ensure the OTP template includes `{{ .Token }}`.
3. Copy `.env.example` to `.env`, set your Supabase URL & anon key, and set `EXPO_PUBLIC_DEMO_MODE=false`.
4. Restart the Expo dev server (`npx expo start -c`).
