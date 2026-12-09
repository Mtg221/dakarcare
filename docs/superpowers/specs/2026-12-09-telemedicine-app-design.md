# DakarCare — Telemedicine Appointment & Symptom App Design

**Date:** 2026-12-09  
**Course:** Mobile Development (CS 3624 — DAUST, Fall 2026)  
**Target Workspace:** `final_project_md/`

---

## 1. Intent & Why

Build a complete, demo-ready cross-platform mobile telemedicine application (**DakarCare**) as the CS 3624 Mobile Development final project. The app connects patients with doctors, manages appointment bookings end-to-end, and lets patients record basic symptom notes (including optional photo attachments) that doctors can review before and during a consultation.

The app follows the CS 3624 curriculum (Lectures 1–10 in `MobileDev/`) and uses **Supabase** (Auth, Postgres with RLS, and Storage) as the cloud backend so live Patient ↔ Doctor demos work smoothly from any device without running a local server or configuring LAN IPs.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Two-role demo flow (Patient & Doctor):**
  - Patients browse/search doctors by specialty or keyword, pick an available time slot, optionally attach a saved or quick symptom note, and book or cancel appointments.
  - Patients maintain a basic symptom journal (title, severity, onset/duration, description, optional photo) and can create, edit, or delete notes.
  - Doctors sign in to view incoming and confirmed appointments, inspect the patient's attached symptom note (and photo), add a brief consultation/follow-up note, and confirm, decline, or mark visits completed.
- **Full CS 3624 curriculum coverage:**
  - Core React Native components, `StyleSheet`, Flexbox, Light/Dark theme (L1–L2).
  - Performant lists (`FlatList`, `SectionList`) and keyboard-safe forms (`KeyboardAvoidingView`) (L3).
  - File-based Expo Router navigation: Root `Stack`, `Drawer`, role-aware `Tabs`, dynamic routes `/doctor/[id]` and `/appointment/[id]` (L4).
  - Shared state via React Context + `useReducer` (`AuthContext`, `ThemeContext`, `AppointmentsContext`, `SymptomsContext`) (L5).
  - Remote data & offline resilience: Supabase client queries with loading/error/retry states, `AsyncStorage` offline cache with last-synced banner, and `expo-secure-store` session persistence (L6).
  - Production-ready Expo config (`app.json`, `eas.json`) (L7).
  - Device APIs with permission handling: `expo-image-picker` for attaching a symptom photo (camera or library) uploaded to Supabase Storage (L8).
  - Local appointment reminder notifications via `expo-notifications` (L9).
  - Deep linking via custom scheme `dakarcare://doctor/[id]` and `dakarcare://appointment/[id]` (L10).

### Non-Goals
- Real-time WebRTC video/audio calling or live chat sockets (consultation mode `Video` / `Audio` is recorded as a booking preference, not a live media stream).
- Real payment gateway integration (consultation fees in XOF are displayed for realism only).
- Multi-clinic scheduling calendars, insurance billing, or HIPAA/clinical EHR compliance.

### Anti-Goals
- Over-engineered state libraries (no Redux/MobX/React Query — stick to course React Context + `useReducer` + custom hooks).
- Fragile native modules that break Expo Go or Expo Web previews (`expo-secure-store`, `expo-notifications`, and `expo-image-picker` degrade gracefully on Web).
- Hard-to-demo auth (provide one-tap demo credential fill on `/login` for both Demo Patient and Demo Doctor, plus standard sign-in/sign-up).
- Exposing `service_role` keys in the mobile client (client uses only `EXPO_PUBLIC_SUPABASE_URL` and the publishable/anon key, with all access enforced by Postgres RLS).

---

## 3. Constraints

- **Stack (matching `MobileDev`):**
  - Expo SDK `~58.0.23`, React `19.3.0`, React Native `0.88.1`, Expo Router `~58.0.30`, TypeScript.
  - Packages: `@supabase/supabase-js`, `@expo/vector-icons`, `@react-navigation/bottom-tabs`, `@react-navigation/drawer`, `@react-navigation/native`, `@react-native-async-storage/async-storage`, `expo-secure-store`, `expo-image`, `expo-image-picker`, `expo-notifications`, `expo-linking`, `react-native-gesture-handler`, `react-native-reanimated`, `react-native-safe-area-context`, `react-native-screens`.
- **Environment:** Configured via `.env` (`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). No local backend terminal required — just `npx expo start -c`.
- **Offline resilience:** Previously fetched doctors, appointments, and symptom notes are cached in `AsyncStorage`. If offline or network fails, cached data renders with an offline banner and last-synced timestamp.

---

## 4. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **A. Expo Router App + Supabase (Auth, Postgres + RLS, Storage)** | React Native + Expo Router client connected to Supabase via `@supabase/supabase-js`, using `expo-secure-store` for auth session storage and `AsyncStorage` for offline caching. | Requires a Supabase project and internet for writes, but eliminates local Express/LAN-IP setup, provides real cloud persistence, RLS security, and cross-device symptom photo sync via Supabase Storage. | **Selected** |
| **B. Expo Router App + Local Express REST API** | Matches `car_rental_app` with a local `backend/server.js`. | Requires two terminals and LAN IP configuration on campus Wi-Fi; no real cloud DB or RLS. | Superseded by user request for Supabase |
| **C. Local-Only App (`AsyncStorage` only)** | All data stored only on-device. | Zero backend setup, but skips remote networking and cross-device Patient ↔ Doctor sync. | Rejected |

---

## 5. User Roles & Demo Accounts

The `/login` screen includes two one-tap quick-fill pills ("Demo Patient" and "Demo Doctor") plus standard email/password inputs:

1. **Patient:** `awa.diop@patient.sn` / `Demo1234!` — Awa Diop (Dakar, Almadies)
2. **Doctor:** `dr.ndiaye@dakarcare.sn` / `Demo1234!` — Dr. Moussa Ndiaye (General Medicine, Clinique du Plateau)
3. *(Additional seeded doctors in `public.doctors` for browsing/booking: Dr. Fatou Sall — Pediatrics, Dr. Ibrahima Ba — Cardiology, Dr. Aminata Faye — Dermatology, Dr. Cheikh Diallo — General Medicine.)*

---

## 6. Navigation & Screen Map (Expo Router)

```text
app/
├── _layout.tsx                     # Root Stack + Theme, Auth, Symptoms, Appointments providers + Notification listener
├── login.tsx                       # Role quick-fill login screen
├── doctor/
│   └── [id].tsx                    # Doctor detail & booking form (deep link: dakarcare://doctor/[id])
├── appointment/
│   └── [id].tsx                    # Appointment detail, symptom note view, role actions (deep link: dakarcare://appointment/[id])
└── (drawer)/
    ├── _layout.tsx                 # Auth guard (redirects to /login if unauthenticated) + Side Drawer
    ├── settings.tsx                # Theme toggle, notification preference, account info, Sign Out
    └── (tabs)/
        ├── _layout.tsx             # Role-aware Bottom Tabs (shows Patient tabs or Doctor tabs via href: null)
        ├── index.tsx               # Patient: Doctors Directory (search, specialty chips, offline banner)
        ├── bookings.tsx            # Patient: My Appointments (SectionList: Upcoming / Past)
        ├── symptoms.tsx            # Patient: My Symptom Notes (list + modal/form to create, edit, delete with photo)
        ├── doctor-schedule.tsx     # Doctor: Incoming & Confirmed Appointments (SectionList: Pending / Confirmed / Completed)
        └── doctor-patients.tsx     # Doctor: Patient Symptom Notes linked to this doctor's visits
```

### Role-Aware Tab Visibility
Using Expo Router's `Tabs.Screen` with `href: isDoctor ? null : undefined` (and vice versa for doctor tabs) keeps all tabs cleanly inside one `(tabs)` group. On sign-in, patients land on `index` (Doctors) and doctors are redirected to `doctor-schedule` (Schedule).

---

## 7. Core Workflows & Behavior

### 7.1 Patient: Browse Doctors & Book an Appointment
1. On **Doctors**, patient searches by name/specialty/clinic or taps a specialty filter chip (`All`, `General`, `Pediatrics`, `Cardiology`, `Dermatology`). Pull-to-refresh re-fetches `doctors`.
2. Tapping a doctor opens `/doctor/[id]`, showing profile info, clinic neighborhood, fee in XOF, rating, bio, and 6–8 time slots (e.g. `Today 14:30`, `Today 16:00`, `Tomorrow 09:00`, `Tomorrow 11:00`). Slots already occupied by a `pending` or `confirmed` appointment for that doctor are visibly marked **Booked** and disabled (enforced in Postgres with a partial unique index; cancelling or declining releases the slot).
3. Patient selects a time slot, consultation mode (`Video` or `Audio`), and an optional **Symptom Note** (pick a saved note or type a quick note inline).
4. Tapping **Confirm Booking** inserts into `appointments` (storing an immutable JSONB `symptom_snapshot` of the attached note) and schedules a local reminder via `expo-notifications` if reminders are enabled.

### 7.2 Patient: Record & Manage Symptom Notes
1. On **Symptoms**, patient views saved symptom notes sorted newest-first.
2. Tapping **+ New Symptom Note** (or tapping Edit on an existing note) opens a keyboard-safe form modal (`KeyboardAvoidingView` + `ScrollView`) with:
   - Title (required), Severity (`mild` | `moderate` | `severe`), Onset/duration, Description
   - Optional photo via `expo-image-picker` (`quality: 0.5`), uploaded to the `symptom-photos` Supabase Storage bucket under `<user_id>/<note_id>.jpg`
3. Creating, editing, or deleting a note updates `symptom_notes` without mutating `appointments.symptom_snapshot` on already-booked visits.

### 7.3 Doctor: Manage Bookings & Review Symptom Notes
1. On **Schedule**, doctor sees appointments assigned to their `doctor_id` grouped into **Pending Requests**, **Confirmed**, and **Past / Completed** (`SectionList`), with pull-to-refresh.
2. Tapping an appointment opens `/appointment/[id]`, displaying patient name, slot, consultation mode, status badge, and the attached symptom note (severity badge, duration, description, photo preview if attached).
3. Doctor actions:
   - If `pending`: **Confirm Appointment** or **Decline**.
   - If `confirmed`: Enter a brief **Doctor Note / Recommendation** and tap **Mark Completed**.
4. On **Patients**, doctor sees a consolidated list of symptom snapshots from their appointments; tapping any opens `/appointment/[id]`.

### 7.4 Deep Linking & Notifications
- `app.json` configures `"scheme": "dakarcare"`.
- Tapping a local appointment reminder reads `notification.request.content.data.appointmentId` and navigates to `/appointment/[id]`.
- `/appointment/[id]` includes a "Share / Copy Link" button displaying `dakarcare://appointment/<id>` for easy Lecture 10 deep-link testing.

---

## 8. Supabase Schema, RLS & Storage

All tables live in `public` with RLS enabled and explicit policies using `TO authenticated` (never `auth.role()` and never `user_metadata` for authorization):

### Tables
- **`profiles`**: `id uuid PRIMARY KEY REFERENCES auth.users(id)`, `full_name text NOT NULL`, `email text NOT NULL`, `role text NOT NULL CHECK (role IN ('patient', 'doctor'))`, `doctor_id uuid REFERENCES doctors(id)`, `neighborhood text`, `created_at timestamptz DEFAULT now()`.
  - RLS: Authenticated users can `SELECT` their own profile (`(select auth.uid()) = id`). Role/doctor_id are managed server-side / via migration, not user-editable.
- **`doctors`**: `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `name text NOT NULL`, `specialty text NOT NULL`, `clinic text NOT NULL`, `neighborhood text NOT NULL`, `fee_xof integer NOT NULL`, `rating numeric(2,1) NOT NULL`, `experience_years integer NOT NULL`, `bio text NOT NULL`, `avatar_color text NOT NULL`, `available_slots text[] NOT NULL`.
  - RLS: Readable (`SELECT`) by `anon` and `authenticated`.
- **`symptom_notes`**: `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `patient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `title text NOT NULL`, `severity text NOT NULL CHECK (severity IN ('mild', 'moderate', 'severe'))`, `duration text NOT NULL`, `description text NOT NULL`, `photo_path text`, `created_at timestamptz DEFAULT now()`, `updated_at timestamptz DEFAULT now()`.
  - RLS: Patients can `SELECT`, `INSERT`, `UPDATE` (with `USING` + `WITH CHECK`), and `DELETE` only rows where `(select auth.uid()) = patient_id`.
- **`appointments`**: `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `doctor_id uuid NOT NULL REFERENCES doctors(id)`, `doctor_name text NOT NULL`, `doctor_specialty text NOT NULL`, `patient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `patient_name text NOT NULL`, `slot text NOT NULL`, `mode text NOT NULL CHECK (mode IN ('video', 'audio'))`, `status text NOT NULL CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'declined')) DEFAULT 'pending'`, `symptom_note_id uuid REFERENCES symptom_notes(id) ON DELETE SET NULL`, `symptom_snapshot jsonb`, `doctor_note text`, `created_at timestamptz DEFAULT now()`, `updated_at timestamptz DEFAULT now()`.
  - Partial unique index: `CREATE UNIQUE INDEX appointments_active_slot_idx ON appointments (doctor_id, slot) WHERE status IN ('pending', 'confirmed');`
  - RLS:
    - `SELECT`: Patient sees own (`patient_id = (select auth.uid())`); Doctor sees appointments matching their `profiles.doctor_id`.
    - `INSERT`: Authenticated patient inserts own (`patient_id = (select auth.uid())` and `status = 'pending'`).
    - `UPDATE`: Patient can cancel own `pending`/`confirmed` appointments (`USING` + `WITH CHECK`); Doctor can confirm/decline/complete and set `doctor_note` on appointments matching their `profiles.doctor_id` (`USING` + `WITH CHECK`).

### Storage
- Bucket **`symptom-photos`** (public read or signed URLs; let's use **authenticated read** via signed URLs or public bucket — public read with owner-scoped `INSERT`/`SELECT`/`UPDATE`/`DELETE` on `storage.objects` under folder `(storage.foldername(name))[1] = (select auth.uid())::text` keeps image rendering fast and clean in `expo-image` across both Patient and Doctor devices).

---

## 9. Left to the Builder

- Exact visual palette and typography tokens (calm medical teal/slate light & dark theme).
- Component decomposition inside `components/` (`DoctorCard`, `AppointmentCard`, `SymptomCard`, `SeverityBadge`, `StatusBadge`, `OfflineBanner`).
- `expo-secure-store` Supabase storage adapter with automatic Web fallback (`localStorage`).
- Seeded initial doctors (5), demo patient & doctor auth accounts, and 2–3 seeded appointments/symptom notes so both roles look populated immediately on first launch.
