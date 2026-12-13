# DakarCare — Telemedicine Appointment & Symptom App

**Mobile Development Final Project (CS 3624 — DAUST, Fall 2026)**  
Built with **React Native**, **Expo (SDK 58)**, **Expo Router**, **TypeScript**, and **Supabase**.

---

## 1. Project Description

**DakarCare** is a cross-platform mobile telemedicine application designed for patients and doctors in Dakar. It solves the friction of scheduling remote medical consultations and sharing pre-visit clinical context:

- **Patients** browse and filter doctors by specialty, pick an available time slot (with double-booking protection), choose Video or Audio consultation mode, attach a symptom note (with optional photo), and track or cancel bookings.
- **Doctors** sign in to a dedicated portal to review incoming appointment requests, inspect each patient's attached symptom note and photo, confirm or decline visits, and record a follow-up consultation note before marking a visit completed.

---

## 2. Presentation Requirements Checklist

| Requirement | Implementation in DakarCare |
|---|---|
| **Authentication & Authorization** | Supabase Auth (`supabase.auth.signInWithPassword`) with sessions persisted in `expo-secure-store` (Web fallback to `localStorage`), auth-guarded Drawer layout, role-aware Tabs (`patient` vs `doctor`), and Postgres Row Level Security (RLS) on all tables. |
| **Backend + Database (DBaaS)** | Live **Supabase** backend: Postgres (`doctors`, `profiles`, `symptom_notes`, `appointments`, `doctor_booked_slots`, `push_tokens`), Supabase Storage (`symptom-photos` bucket), and Supabase Edge Function (`send-push-notification`). |
| **Remote Push Notifications** | `hooks/usePushNotifications.ts` registers the device's Expo Push Token (`expo-notifications` + `expo-device`) into `public.push_tokens`. When a patient books or a doctor updates a visit (or taps **Send Test Remote Push** in Settings), the Supabase Edge Function `send-push-notification` dispatches a remote push via `https://exp.host/--/api/v2/push/send`. Tapping the notification deep-links directly to `/appointment/[id]`. |
| **Device Feature** | **Camera & Photo Library** via `expo-image-picker` with runtime permission prompts, uploading symptom photos to Supabase Storage (`symptom-photos/<user_id>/<file>.jpg`). |
| **Context API & Custom Hooks** | 4 React Contexts (`ThemeContext`, `AuthContext`, `SymptomsContext` with `useReducer`, `AppointmentsContext` with `useReducer`) + 2 custom hooks (`hooks/useDoctors.ts`, `hooks/usePushNotifications.ts`). |
| **Bonus Features** | **Deep Linking** (`dakarcare://doctor/[id]` & `dakarcare://appointment/[id]`), **Offline-First Caching** (`AsyncStorage` cache + last-synced banner), **Double-Booking Protection** (Postgres partial unique index + trigger-synced slot availability), and **Light / Dark Theme**. |

---

## 3. Architecture

```mermaid
flowchart LR
  subgraph Mobile["Expo React Native App (iOS / Android / Web)"]
    UI["Expo Router Screens\n(Drawer + Role-Aware Tabs + [id] Stack)"]
    CTX["Contexts & Hooks\nAuth / Theme / Symptoms / Appointments\nuseDoctors / usePushNotifications"]
    LOCAL["On-Device Storage & APIs\nexpo-secure-store · AsyncStorage\nexpo-image-picker · expo-notifications"]
    UI --> CTX
    CTX --> LOCAL
  end

  subgraph Supabase["Supabase Backend (eu-west-1)"]
    AUTH["Supabase Auth (JWT)"]
    DB["Postgres + RLS\ndoctors · profiles · symptom_notes\nappointments · doctor_booked_slots · push_tokens"]
    ST["Supabase Storage\nsymptom-photos bucket"]
    EF["Edge Function\nsend-push-notification"]
  end

  EXPO["Expo Push Service\nexp.host/--/api/v2/push/send"]

  CTX -->|JWT Session| AUTH
  CTX -->|Typed Queries / RLS| DB
  CTX -->|Symptom Photos| ST
  CTX -->|Authenticated Invoke| EF
  EF -->|Lookup Recipient Token| DB
  EF -->|HTTPS POST| EXPO
  EXPO -->|Remote Push| LOCAL
```

### Key Architectural Decisions
- **Role-Based Authorization (RLS):** Every table in `public` has RLS enabled using `TO authenticated` and `(select auth.uid())` predicates. Patients can only read/write their own `symptom_notes` and cancel their own active `appointments`; doctors can only view and confirm/decline/complete appointments assigned to their `doctor_id`.
- **Immutable Clinical Intake Snapshots:** Booking an appointment stores a JSONB `symptom_snapshot` on the appointment row so later edits or deletions to a patient's personal journal never alter clinical history.
- **Non-PII Slot Availability:** A Postgres trigger (`private.sync_doctor_booked_slots`) maintains `public.doctor_booked_slots` with only `(doctor_id, slot)` for active `pending`/`confirmed` visits, allowing patients to see taken slots without exposing other patients' data.
- **Remote Push Flow:**
  1. On sign-in, `usePushNotifications` requests permission, creates the Android notification channel, fetches `ExponentPushToken[...]` via `Notifications.getExpoPushTokenAsync`, and upserts it into `public.push_tokens`.
  2. Creating or updating an appointment invokes the `send-push-notification` Edge Function (`verify_jwt: true`).
  3. The Edge Function verifies the caller is a participant on the appointment, looks up the other party's token, and sends the payload to `https://exp.host/--/api/v2/push/send`.
  4. Tapping the delivered notification triggers the listener in `app/_layout.tsx` and opens `/appointment/[id]`.

---

## 4. Demo Accounts

One-tap quick-fill pills are built into the Login screen:

| Role | Email | Password |
|---|---|---|
| **Patient** (Awa Diop) | `awa.diop@patient.sn` | `Demo1234!` |
| **Doctor** (Dr. Moussa Ndiaye) | `dr.ndiaye@dakarcare.sn` | `Demo1234!` |
| **Admin** (Clinic Admin) | `admin@dakarcare.sn` | `Admin1234!` |

> Patients can also register new accounts directly from the **Patient Sign Up** tab on the Login screen. Doctors can only sign in using credentials issued by the **Clinic Admin**.

---

## 5. Getting Started

1. **Install dependencies:**
   ```bash
   npm install --legacy-peer-deps
   ```
2. **Environment variables:**  
   Copy `.env.example` to `.env` and fill in your Supabase URL and publishable key:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   ```
3. **Run the app:**
   ```bash
   npx expo start -c
   ```
   Press `i` (iOS Simulator), `a` (Android Emulator), `w` (Web), or scan the QR code on a physical phone.
   > **Note for Remote Push on a physical device:** Link your Expo account with `npx eas init` so `app.json` has `extra.eas.projectId`, then run on a physical iOS/Android device (simulators do not issue remote push tokens).

---

## 6. Testing & Verification

```bash
npm test          # Pure domain unit tests (node --test lib/domain.test.mjs)
npm run typecheck # Strict TypeScript check (tsc --noEmit)
```

### Deep Link Test Commands
```bash
npx uri-scheme open "dakarcare://doctor/11111111-1111-4111-8111-111111111101" --ios
npx uri-scheme open "dakarcare://appointment/44444444-4444-4444-8444-444444444401" --ios
```

---

## 7. Project Structure

```text
final_project_md/
├── app/
│   ├── _layout.tsx                 # Root Stack, Context providers, push registration & tap listener
│   ├── login.tsx                   # Role quick-fill sign-in screen
│   ├── doctor/[id].tsx             # Doctor profile, slot picker & booking form
│   ├── appointment/[id].tsx        # Shared detail screen (symptom note, doctor note, role actions)
│   └── (drawer)/
│       ├── _layout.tsx             # Auth guard + Side Drawer
│       ├── settings.tsx            # Dark mode, remote push status & test push, Sign Out
│       └── (tabs)/
│           ├── _layout.tsx         # Role-aware Bottom Tabs
│           ├── index.tsx           # Patient: Doctors directory + search & specialty filters
│           ├── bookings.tsx        # Patient: Upcoming & Past appointments
│           ├── symptoms.tsx        # Patient: Symptom journal + photo upload modal
│           ├── doctor-schedule.tsx # Doctor: Pending, Confirmed & Completed consultations
│           └── doctor-patients.tsx # Doctor: Attached patient symptom notes
├── components/                     # DoctorCard, AppointmentCard, SymptomCard, badges, OfflineBanner
├── context/                        # ThemeContext, AuthContext, SymptomsContext, AppointmentsContext
├── hooks/                          # useDoctors, usePushNotifications
├── lib/                            # types, config, domain (+ unit tests), supabase, cache, notifications
└── supabase/
    ├── migrations/                 # SQL schema, RLS policies, Storage bucket, push_tokens & seed data
    └── functions/
        └── send-push-notification/ # Supabase Edge Function -> Expo Push Service
```
