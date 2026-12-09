# DakarCare Telemedicine App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **DakarCare**, a cross-platform React Native + Expo Router + Supabase telemedicine app supporting both Patient and Doctor roles for browsing doctors, managing appointments, and recording/reviewing symptom notes with photo attachments.

**Architecture:** Expo SDK 58 + Expo Router (Root Stack → Auth-guarded Drawer → Role-aware Tabs + dynamic `/doctor/[id]` and `/appointment/[id]` routes) backed by a dedicated Supabase project (`dakarcare` in `eu-west-1`) using Supabase Auth (`expo-secure-store` session adapter with Web fallback), Postgres tables with Row Level Security, and a `symptom-photos` Storage bucket. React Context + `useReducer` manages shared state with `AsyncStorage` offline caching, `expo-image-picker` captures symptom photos, `expo-notifications` schedules local appointment reminders, and custom scheme `dakarcare://` enables deep linking.

**Tech Stack:** React Native `0.88.1`, React `19.3.0`, Expo `~58.0.23`, Expo Router `~58.0.30`, TypeScript, `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `expo-secure-store`, `expo-image`, `expo-image-picker`, `expo-notifications`, `expo-linking`, `@expo/vector-icons`, `@react-navigation/drawer`, `@react-navigation/bottom-tabs`.

**Spec:** `docs/superpowers/specs/2026-12-09-telemedicine-app-design.md`

## Global Constraints

- Match DAUST CS 3624 (`MobileDev`) stack: Expo SDK `~58.0.23`, React `19.3.0`, React Native `0.88.1`, Expo Router `~58.0.30`, TypeScript.
- State management uses React Context + `useReducer` + custom hooks (no Redux, MobX, or React Query).
- Native modules (`expo-secure-store`, `expo-notifications`, `expo-image-picker`) must degrade gracefully on Web (`Platform.OS === 'web'`).
- Never expose Supabase `service_role` keys in client code; client reads only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- All `public` tables have RLS enabled using `TO authenticated` (never deprecated `auth.role()` or `user_metadata`), and `UPDATE` policies include both `USING` and `WITH CHECK`.
- Custom URL scheme is `dakarcare` (`dakarcare://doctor/[id]` and `dakarcare://appointment/[id]`).
- Demo accounts: Patient `awa.diop@patient.sn` / `Demo1234!` and Doctor `dr.ndiaye@dakarcare.sn` / `Demo1234!`.

## Review Focus

1. **Double-booking race / duplicate slot submission:** Booking a `(doctor_id, slot)` that already has a `pending` or `confirmed` appointment must be blocked by Postgres (`23505` unique violation) and surfaced as a clear user-facing message (tested in Task 1 & Task 2).
2. **Web fallback for native storage & notifications:** Running on `Platform.OS === 'web'` must never crash when reading/writing auth sessions (`expo-secure-store`) or scheduling reminders (`expo-notifications`) (tested in Task 2 & Task 3).
3. **Offline cache fallback:** When Supabase is unreachable or offline, previously cached doctors, appointments, and symptom notes load from `AsyncStorage` with `isOffline: true` and `lastSyncedAt` (tested in Task 2 & Task 3).
4. **Immutable symptom snapshot on edit/delete:** Editing or deleting a patient's symptom note must not alter `appointments.symptom_snapshot` on existing bookings (tested in Task 1 & Task 3).
5. **Cross-role authorization (RLS):** A patient cannot read or modify another patient's symptom notes or confirm their own appointment; a doctor cannot modify another doctor's appointments (verified via SQL/advisors in Task 1).

---

### Task 1: Project Scaffolding & Supabase Provisioning

**Files:**
- Create: `package.json`, `app.json`, `eas.json`, `tsconfig.json`, `.gitignore`, `.env.example`, `.env` (gitignored), `supabase/migrations/20261209000001_init_dakarcare.sql`

**Interfaces:**
- Produces:
  - Live Supabase project `dakarcare` (`eu-west-1`) with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` written to `.env`
  - Tables: `public.doctors`, `public.profiles`, `public.symptom_notes`, `public.appointments` + `appointments_active_slot_idx`
  - Storage bucket: `symptom-photos` with folder-scoped RLS policies
  - Seeded 5 Dakar doctors, 2 demo Auth users (`awa.diop@patient.sn`, `dr.ndiaye@dakarcare.sn`), 2 symptom notes, 2 appointments

- [ ] **Step 1: Initialize git repo and Expo project config files**
  Create `package.json` (pinned to `car_rental_app` SDK 58 versions + `@supabase/supabase-js`, `expo-image-picker`, `expo-notifications`, `expo-constants`), `app.json` (`name: "DakarCare"`, `slug: "dakarcare"`, `scheme: "dakarcare"`, `bundleIdentifier: "sn.daust.dakarcare"`, `package: "sn.daust.dakarcare"`, plugins `expo-router`, `expo-secure-store`, `expo-image-picker`, `expo-notifications`), `eas.json`, `tsconfig.json`, `.gitignore` (ignoring `.env`, `node_modules`, `.expo`), and `.env.example`.
- [ ] **Step 2: Install dependencies**
  Run: `npm install`
  Expected: `node_modules` installed with exit code 0.
- [ ] **Step 3: Provision Supabase project `dakarcare`**
  Call `supabase_mcp:create_project` (`name: "dakarcare"`, `organization_id: "dtsthdzobfiypjgvxtbg"`, `region: "eu-west-1"`), wait until `ACTIVE_HEALTHY`, then fetch URL (`get_project_url`) and publishable key (`get_publishable_keys`) and write `.env`.
- [ ] **Step 4: Apply schema, RLS policies, storage bucket, and seed migration**
  Write `supabase/migrations/20261209000001_init_dakarcare.sql` and apply via `supabase_mcp:apply_migration`:
  - `doctors`, `profiles`, `symptom_notes`, `appointments` with `appointments_active_slot_idx` (`WHERE status IN ('pending', 'confirmed')`)
  - Explicit RLS policies (`TO authenticated` / `TO anon` for doctors; `USING` + `WITH CHECK` on all `UPDATE` policies; patient cancel-only vs doctor confirm/decline/complete)
  - Storage bucket `symptom-photos` (`public: true`) with `SELECT`, `INSERT`, `UPDATE`, `DELETE` policies scoped to `(storage.foldername(name))[1] = (select auth.uid())::text`
  - Seed 5 doctors, demo patient & doctor Auth users (via `auth.users` / `auth.identities` or Supabase Auth API) + `profiles` + 2 symptom notes + 2 appointments (1 `pending`, 1 `confirmed`)
- [ ] **Step 5: Verify schema, unique constraint, and security advisors**
  Run `supabase_mcp:execute_sql` to verify row counts (`doctors = 5`, `profiles = 2`, `symptom_notes = 2`, `appointments = 2`) and run `supabase_mcp:get_advisors` (`type: "security"`).
  Expected: All seeded rows present; zero critical RLS errors.
- [ ] **Step 6: Commit**
  `git add . && git commit -m "chore: scaffold Expo app and Supabase schema"`

---

### Task 2: Domain Types, Pure Logic, Supabase Client & Offline Cache + Unit Tests

**Files:**
- Create: `lib/types.ts`, `lib/config.ts`, `lib/domain.ts`, `lib/supabase.ts`, `lib/cache.ts`, `lib/domain.test.mjs`

**Interfaces:**
- Produces:
  - `lib/types.ts`: `UserRole`, `UserProfile`, `Doctor`, `SymptomSeverity`, `SymptomNote`, `ConsultationMode`, `AppointmentStatus`, `Appointment`, `ThemeMode`, `ThemeColors`
  - `lib/config.ts`: `SUPABASE_URL`, `SUPABASE_KEY`, `STORAGE_KEYS`, `DEMO_ACCOUNTS`, `SPECIALTIES`, `formatXof(amount: number): string`, `buildDeepLink(kind: 'doctor' | 'appointment', id: string): string`
  - `lib/domain.ts`: `filterDoctors(doctors, query, specialty)`, `getBookedSlotsForDoctor(appointments, doctorId)`, `groupPatientAppointments(appointments)`, `groupDoctorAppointments(appointments)`, `isDoubleBookingError(error)`
  - `lib/supabase.ts`: `supabase` client configured with `secureStorageAdapter` (`expo-secure-store` on native, `localStorage` on Web)
  - `lib/cache.ts`: `saveCache<T>(key, data)`, `loadCache<T>(key)` returning `{ data: T; syncedAt: string } | null`, `formatSyncedTime(iso)`

- [ ] **Step 1: Write failing unit tests in `lib/domain.test.mjs`**
  Use Node's built-in `node:test` and `node:assert/strict` to assert:
  - `filterDoctors` matches name, specialty, clinic, neighborhood case-insensitively and respects specialty chip (`All` vs `Cardiology`)
  - `getBookedSlotsForDoctor` marks `pending` and `confirmed` slots as booked, and releases `cancelled`, `declined`, and `completed` slots
  - `groupPatientAppointments` splits `pending`/`confirmed` into `Upcoming` and others into `Past`
  - `groupDoctorAppointments` splits into `Pending Requests`, `Confirmed`, and `Completed & Closed`
  - `isDoubleBookingError` returns `true` for Postgres error code `'23505'` and `false` otherwise
  - `formatXof(15000)` returns `'15 000 XOF'` and `buildDeepLink('appointment', 'abc')` returns `'dakarcare://appointment/abc'`
- [ ] **Step 2: Run test to verify it fails**
  Run: `node --test lib/domain.test.mjs`
  Expected: FAIL (module not found).
- [ ] **Step 3: Implement `lib/types.ts`, `lib/config.ts`, `lib/domain.ts`, `lib/supabase.ts`, `lib/cache.ts`**
  Keep `lib/domain.ts` pure (no React Native imports) so Node tests run directly; export `lib/domain.js` or run with `node --experimental-strip-types --test lib/domain.test.ts` (Node 22+ supports `--experimental-strip-types` — verify Node version first and pick `.test.ts` if supported).
- [ ] **Step 4: Run tests and TypeScript check**
  Run: `node --test lib/domain.test.mjs` (or `.ts`) and `npx tsc --noEmit`
  Expected: All tests PASS, 0 TS errors.
- [ ] **Step 5: Commit**
  `git add lib/ && git commit -m "feat: add core types, domain helpers, Supabase client, and offline cache"`

---

### Task 3: Contexts, Reducers, Doctors Hook & Notifications Helper

**Files:**
- Create: `context/ThemeContext.tsx`, `context/AuthContext.tsx`, `context/SymptomsContext.tsx`, `context/AppointmentsContext.tsx`, `hooks/useDoctors.ts`, `lib/notifications.ts`

**Interfaces:**
- Consumes: `lib/types.ts`, `lib/config.ts`, `lib/supabase.ts`, `lib/cache.ts`, `lib/domain.ts`
- Produces:
  - `ThemeProvider`, `useTheme()` → `{ mode, isDark, colors, toggleTheme, notificationsEnabled, setNotificationsEnabled }`
  - `AuthProvider`, `useAuth()` → `{ user, session, loading, signIn(email, password), signOut() }`
  - `SymptomsProvider`, `useSymptoms()` → `{ notes, loading, error, isOffline, lastSyncedAt, refresh, createNote(input), updateNote(id, input), deleteNote(id) }`
  - `AppointmentsProvider`, `useAppointments()` → `{ appointments, loading, error, isOffline, lastSyncedAt, refresh, createAppointment(input), cancelAppointment(id), updateAppointmentStatus(id, status, doctorNote?) }`
  - `useDoctors()` → `{ doctors, filteredDoctors, query, setQuery, specialty, setSpecialty, loading, error, isOffline, lastSyncedAt, refresh }`
  - `lib/notifications.ts`: `requestNotificationPermissions()`, `scheduleAppointmentReminder(appointment, delaySeconds?)` (Web-safe no-op returning `null`)

- [ ] **Step 1: Implement `lib/notifications.ts` and `context/ThemeContext.tsx`**
  Calm medical teal (`#0D9488` / `#14B8A6`) + slate palette for Light and Dark modes, persisted in `AsyncStorage` alongside `notificationsEnabled`.
- [ ] **Step 2: Implement `context/AuthContext.tsx`**
  Restores Supabase session on mount, subscribes to `onAuthStateChange`, loads `profiles` row (cached in `AsyncStorage` for offline fallback), exposes `signIn` and `signOut`.
- [ ] **Step 3: Implement `context/SymptomsContext.tsx` with `useReducer`**
  Supports `LOAD_START`, `LOAD_SUCCESS`, `LOAD_OFFLINE`, `LOAD_ERROR`, `UPSERT_NOTE`, `REMOVE_NOTE`. Uploads optional photo URI to `symptom-photos/<user_id>/<note_id>.jpg` via `fetch(uri).then(r => r.arrayBuffer())` + `supabase.storage.from('symptom-photos').upload(..., { contentType: 'image/jpeg', upsert: true })` and stores public URL/path.
- [ ] **Step 4: Implement `context/AppointmentsContext.tsx` with `useReducer` and `hooks/useDoctors.ts`**
  Handles `23505` double-booking errors with a clear message (`"This time slot was just booked. Please pick another slot."`), caches lists in `AsyncStorage`, supports pull-to-refresh and retry.
- [ ] **Step 5: Verify TypeScript compiles cleanly**
  Run: `npx tsc --noEmit`
  Expected: Exit code 0.
- [ ] **Step 6: Commit**
  `git add context/ hooks/ lib/notifications.ts && git commit -m "feat: add contexts, reducers, doctors hook, and notifications helper"`

---

### Task 4: Reusable UI Components

**Files:**
- Create: `components/OfflineBanner.tsx`, `components/StatusBadge.tsx`, `components/SeverityBadge.tsx`, `components/DoctorCard.tsx`, `components/AppointmentCard.tsx`, `components/SymptomCard.tsx`

**Interfaces:**
- Consumes: `lib/types.ts`, `lib/config.ts`, `context/ThemeContext.tsx`
- Produces: Pure presentational themed components with accessible touch targets and clear visual hierarchy.

- [ ] **Step 1: Implement `OfflineBanner.tsx`, `StatusBadge.tsx`, `SeverityBadge.tsx`**
- [ ] **Step 2: Implement `DoctorCard.tsx`, `AppointmentCard.tsx`, `SymptomCard.tsx`**
- [ ] **Step 3: Verify TypeScript compiles cleanly**
  Run: `npx tsc --noEmit`
  Expected: Exit code 0.
- [ ] **Step 4: Commit**
  `git add components/ && git commit -m "feat: add reusable telemedicine UI components"`

---

### Task 5: Navigation Shell, Login & Settings Screens

**Files:**
- Create: `app/_layout.tsx`, `app/login.tsx`, `app/(drawer)/_layout.tsx`, `app/(drawer)/settings.tsx`, `app/(drawer)/(tabs)/_layout.tsx`

**Interfaces:**
- Consumes: All contexts from Task 3, `expo-router`, `expo-notifications`, `DEMO_ACCOUNTS` from `lib/config.ts`
- Produces: Complete navigation shell with auth guard, role-aware tabs, notification tap deep-link handler, and theme/reminder settings.

- [ ] **Step 1: Implement `app/_layout.tsx`**
  Wraps `GestureHandlerRootView`, `SafeAreaProvider`, `ThemeProvider`, `AuthProvider`, `SymptomsProvider`, `AppointmentsProvider`, registers `Notifications.addNotificationResponseReceivedListener` (guarded for non-web) to navigate to `/appointment/[id]`, and defines Root Stack screens (`(drawer)`, `login`, `doctor/[id]`, `appointment/[id]`).
- [ ] **Step 2: Implement `app/login.tsx`**
  Branded DakarCare header, two one-tap quick-fill pills (**Demo Patient — Awa Diop** and **Demo Doctor — Dr. Moussa Ndiaye**), email/password `TextInput`s inside `KeyboardAvoidingView`, error banner, and Sign In button.
- [ ] **Step 3: Implement `app/(drawer)/_layout.tsx`, `app/(drawer)/settings.tsx`, and `app/(drawer)/(tabs)/_layout.tsx`**
  Drawer redirects unauthenticated users to `/login`. Tabs layout hides doctor tabs for patients (`href: null`) and patient tabs for doctors (`href: null`), and redirects doctors landing on `index` to `doctor-schedule`. Settings includes Dark Mode toggle, Appointment Reminders toggle, account/role card, and Sign Out.
- [ ] **Step 4: Verify TypeScript compiles cleanly**
  Run: `npx tsc --noEmit`
  Expected: Exit code 0.
- [ ] **Step 5: Commit**
  `git add app/_layout.tsx app/login.tsx app/\(drawer\)/ && git commit -m "feat: add navigation shell, role-aware tabs, login, and settings"`

---

### Task 6: Patient Screens (Doctors Directory, Doctor Booking, Bookings, Symptoms)

**Files:**
- Create: `app/(drawer)/(tabs)/index.tsx`, `app/doctor/[id].tsx`, `app/(drawer)/(tabs)/bookings.tsx`, `app/(drawer)/(tabs)/symptoms.tsx`

**Interfaces:**
- Consumes: `useDoctors`, `useAppointments`, `useSymptoms`, `useAuth`, `useTheme`, `components/*`, `lib/notifications.ts`, `expo-image-picker`
- Produces: Full patient workflow (search doctors → book slot with optional symptom note & local reminder → view/cancel bookings → create/edit/delete symptom notes with photo upload).

- [ ] **Step 1: Implement `app/(drawer)/(tabs)/index.tsx`**
  Search bar, horizontal specialty filter chips (`All`, `General Medicine`, `Pediatrics`, `Cardiology`, `Dermatology`), `OfflineBanner`, `FlatList` of `DoctorCard`s with pull-to-refresh, loading/error/retry states.
- [ ] **Step 2: Implement `app/doctor/[id].tsx`**
  Doctor profile card, fee in XOF, bio, slot grid marking active booked slots as disabled **Booked**, Video/Audio mode toggle, optional symptom note attachment (pick an existing saved symptom note OR toggle "Quick inline symptom note"), Confirm Booking CTA → creates appointment, schedules 5-second demo local notification reminder if enabled, and navigates to `/appointment/[id]`.
- [ ] **Step 3: Implement `app/(drawer)/(tabs)/bookings.tsx`**
  `SectionList` (`Upcoming`, `Past`) using `groupPatientAppointments`, pull-to-refresh, `OfflineBanner`, empty state with shortcut to Doctors tab.
- [ ] **Step 4: Implement `app/(drawer)/(tabs)/symptoms.tsx`**
  `FlatList` of `SymptomCard`s + "+ New Symptom Note" button opening a keyboard-safe modal (`Modal` + `KeyboardAvoidingView` + `ScrollView`) supporting create & edit, severity selector (`mild`/`moderate`/`severe`), duration, description, and optional photo via `expo-image-picker` (camera or photo library with permission check), plus delete with confirmation alert.
- [ ] **Step 5: Verify TypeScript compiles cleanly**
  Run: `npx tsc --noEmit`
  Expected: Exit code 0.
- [ ] **Step 6: Commit**
  `git add app/\(drawer\)/\(tabs\)/index.tsx app/doctor/ app/\(drawer\)/\(tabs\)/bookings.tsx app/\(drawer\)/\(tabs\)/symptoms.tsx && git commit -m "feat: add patient directory, booking, appointments, and symptom screens"`

---

### Task 7: Doctor Screens, Shared Appointment Detail, README & Final Verification

**Files:**
- Create: `app/(drawer)/(tabs)/doctor-schedule.tsx`, `app/(drawer)/(tabs)/doctor-patients.tsx`, `app/appointment/[id].tsx`, `README.md`

**Interfaces:**
- Consumes: `useAppointments`, `useAuth`, `useTheme`, `components/*`, `lib/config.ts`, `lib/notifications.ts`
- Produces: Doctor workflow (incoming requests, patient symptom review, confirm/decline/complete + follow-up note), shared deep-linked `/appointment/[id]` screen, and project README.

- [ ] **Step 1: Implement `app/(drawer)/(tabs)/doctor-schedule.tsx` and `app/(drawer)/(tabs)/doctor-patients.tsx`**
  Doctor Schedule uses `SectionList` (`Pending Requests`, `Confirmed`, `Completed & Closed`) with pull-to-refresh and summary counters. Doctor Patients lists appointments that include a `symptom_snapshot`, tapping any opens `/appointment/[id]`.
- [ ] **Step 2: Implement `app/appointment/[id].tsx`**
  Displays doctor & patient details, slot, Video/Audio mode, `StatusBadge`, attached `symptom_snapshot` (title, `SeverityBadge`, duration, description, `expo-image` photo preview), and `doctor_note` (if present).
  - Patient actions: **Cancel Appointment** (if `pending`/`confirmed`, with confirmation), **Test Reminder Notification**, and **Share Deep Link** (`Share.share` with `dakarcare://appointment/<id>`).
  - Doctor actions: **Confirm** / **Decline** (if `pending`), multiline `doctor_note` input + **Mark Completed** (if `confirmed`).
- [ ] **Step 3: Write `README.md`**
  Document features, CS 3624 lecture mapping (L1–L10), demo credentials, Supabase setup, running instructions (`npx expo start -c`), and deep-link test commands (`npx uri-scheme open dakarcare://appointment/<id> --ios`).
- [ ] **Step 4: Run full verification suite**
  1. `npx tsc --noEmit` → 0 errors
  2. `node --test lib/domain.test.mjs` → all tests pass
  3. `npx expo export --platform web` → clean production bundle build with 0 errors
  4. `supabase_mcp:get_advisors` (`type: "security"`) → verify RLS & security clean
  5. `git status` → clean working tree (and `.env` is NOT tracked)
- [ ] **Step 5: Commit**
  `git add . && git commit -m "feat: add doctor screens, shared appointment detail, and README"`
