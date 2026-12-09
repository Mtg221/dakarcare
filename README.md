# DakarCare — Telemedicine Appointment & Symptom App

**Mobile Development Course Final Project (CS 3624 — DAUST, Fall 2026)**  
Built with **React Native**, **Expo (SDK 58)**, **Expo Router**, **TypeScript**, and **Supabase**.

---

## Overview

**DakarCare** connects patients with doctors in Dakar, manages telemedicine bookings end-to-end, and lets patients log basic symptom notes (including optional photo attachments) that doctors review before and during consultations.

### CS 3624 Curriculum Coverage
- **L1–L2 (Core Components & Styling):** Responsive Flexbox layouts, `StyleSheet`, Light & Dark themes.
- **L3 (Lists & Keyboard):** `FlatList`, `SectionList`, `KeyboardAvoidingView`, pull-to-refresh.
- **L4 (Expo Router Navigation):** Root `Stack`, Auth-guarded `Drawer`, role-aware `Tabs`, dynamic routes `/doctor/[id]` and `/appointment/[id]`.
- **L5 (State Management):** React Context + `useReducer` (`AuthContext`, `ThemeContext`, `SymptomsContext`, `AppointmentsContext`).
- **L6 (Data & Offline):** Supabase Postgres + RLS, `expo-secure-store` auth session persistence (with Web fallback), `AsyncStorage` offline caching with last-synced banner.
- **L7 (Builds):** Configured `app.json`, `eas.json`, bundle identifiers, and native permission prompts.
- **L8 (Device APIs):** `expo-image-picker` (camera & photo library permissions) uploading symptom photos to Supabase Storage.
- **L9 (Notifications):** `expo-notifications` local appointment reminders with tap-to-open navigation.
- **L10 (Deep Linking):** Custom URL scheme `dakarcare://doctor/[id]` and `dakarcare://appointment/[id]`.

---

## Demo Accounts

One-tap quick-fill pills are built right into the Login screen:

| Role | Email | Password |
|---|---|---|
| **Patient** (Awa Diop) | `awa.diop@patient.sn` | `Demo1234!` |
| **Doctor** (Dr. Moussa Ndiaye) | `dr.ndiaye@dakarcare.sn` | `Demo1234!` |

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Environment variables:**  
   Ensure `.env` contains your Supabase URL and publishable key (see `.env.example`):
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   ```
3. **Start Expo:**
   ```bash
   npx expo start -c
   ```
   Press `i` for iOS Simulator, `a` for Android Emulator, `w` for Web, or scan the QR code in Expo Go.

---

## Testing & Verification

```bash
npm test          # Runs pure domain unit tests (node --test lib/domain.test.mjs)
npm run typecheck # Runs TypeScript strict check (tsc --noEmit)
```

### Testing Deep Links (Lecture 10)
```bash
npx uri-scheme open "dakarcare://doctor/11111111-1111-4111-8111-111111111101" --ios
npx uri-scheme open "dakarcare://appointment/44444444-4444-4444-8444-444444444401" --ios
```

---

## Project Structure

```text
final_project_md/
├── app/
│   ├── _layout.tsx                 # Root Stack, Context providers & notification tap listener
│   ├── login.tsx                   # Role quick-fill sign-in screen
│   ├── doctor/[id].tsx             # Doctor profile, slot picker & booking form
│   ├── appointment/[id].tsx        # Shared detail screen (symptom note, doctor note, role actions)
│   └── (drawer)/
│       ├── _layout.tsx             # Auth guard + Side Drawer
│       ├── settings.tsx            # Dark mode, notification reminders, Sign Out
│       └── (tabs)/
│           ├── _layout.tsx         # Role-aware Bottom Tabs
│           ├── index.tsx           # Patient: Doctors directory + search & specialty filters
│           ├── bookings.tsx        # Patient: Upcoming & Past appointments
│           ├── symptoms.tsx        # Patient: Symptom journal + photo upload modal
│           ├── doctor-schedule.tsx # Doctor: Pending, Confirmed & Completed consultations
│           └── doctor-patients.tsx # Doctor: Attached patient symptom notes
├── components/                     # DoctorCard, AppointmentCard, SymptomCard, badges, OfflineBanner
├── context/                        # ThemeContext, AuthContext, SymptomsContext, AppointmentsContext
├── hooks/                          # useDoctors
├── lib/                            # types, config, domain (+ unit tests), supabase, cache, notifications
└── supabase/migrations/            # SQL schema, RLS policies, Storage bucket & seed data
```
