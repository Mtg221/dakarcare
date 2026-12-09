-- DakarCare Telemedicine Schema, RLS Policies, Storage Bucket & Seed Data

create extension if not exists pgcrypto;

-- 1. Doctors directory
create table if not exists public.doctors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  specialty text not null,
  clinic text not null,
  neighborhood text not null,
  fee_xof integer not null check (fee_xof > 0),
  rating numeric(2,1) not null default 4.8,
  experience_years integer not null default 5,
  bio text not null,
  avatar_color text not null default '#0D9488',
  available_slots text[] not null default '{}'::text[],
  created_at timestamptz not null default now()
);

alter table public.doctors enable row level security;
grant select on public.doctors to anon, authenticated;

create policy "Doctors are readable by everyone"
  on public.doctors
  for select
  to anon, authenticated
  using (true);

-- 2. User profiles (maps auth.users to patient or doctor role)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role text not null check (role in ('patient', 'doctor')),
  doctor_id uuid references public.doctors(id) on delete set null,
  neighborhood text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
grant select on public.profiles to authenticated;

create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- 3. Patient symptom notes
create table if not exists public.symptom_notes (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  severity text not null check (severity in ('mild', 'moderate', 'severe')),
  duration text not null,
  description text not null,
  photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists symptom_notes_patient_idx on public.symptom_notes (patient_id, created_at desc);

alter table public.symptom_notes enable row level security;
grant select, insert, update, delete on public.symptom_notes to authenticated;

create policy "Patients can view own symptom notes"
  on public.symptom_notes
  for select
  to authenticated
  using ((select auth.uid()) = patient_id);

create policy "Patients can create own symptom notes"
  on public.symptom_notes
  for insert
  to authenticated
  with check ((select auth.uid()) = patient_id);

create policy "Patients can update own symptom notes"
  on public.symptom_notes
  for update
  to authenticated
  using ((select auth.uid()) = patient_id)
  with check ((select auth.uid()) = patient_id);

create policy "Patients can delete own symptom notes"
  on public.symptom_notes
  for delete
  to authenticated
  using ((select auth.uid()) = patient_id);

-- 4. Appointments
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  doctor_name text not null,
  doctor_specialty text not null,
  patient_id uuid not null references auth.users(id) on delete cascade,
  patient_name text not null,
  slot text not null,
  mode text not null check (mode in ('video', 'audio')),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled', 'declined')),
  symptom_note_id uuid references public.symptom_notes(id) on delete set null,
  symptom_snapshot jsonb,
  doctor_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists appointments_active_slot_idx
  on public.appointments (doctor_id, slot)
  where status in ('pending', 'confirmed');

create index if not exists appointments_patient_idx on public.appointments (patient_id, created_at desc);
create index if not exists appointments_doctor_idx on public.appointments (doctor_id, created_at desc);

alter table public.appointments enable row level security;
grant select, insert, update on public.appointments to authenticated;

create policy "Participants can view their appointments"
  on public.appointments
  for select
  to authenticated
  using (
    patient_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'doctor'
        and p.doctor_id = appointments.doctor_id
    )
  );

create policy "Patients can create pending appointments"
  on public.appointments
  for insert
  to authenticated
  with check (
    patient_id = (select auth.uid())
    and status = 'pending'
  );

create policy "Patients can cancel their active appointments"
  on public.appointments
  for update
  to authenticated
  using (
    patient_id = (select auth.uid())
    and status in ('pending', 'confirmed')
  )
  with check (
    patient_id = (select auth.uid())
    and status = 'cancelled'
  );

create policy "Doctors can update their assigned appointments"
  on public.appointments
  for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'doctor'
        and p.doctor_id = appointments.doctor_id
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'doctor'
        and p.doctor_id = appointments.doctor_id
    )
    and status in ('confirmed', 'declined', 'completed')
  );

-- 5. Non-PII booked slots projection (allows patients to see taken slots without seeing other patients' data)
create table if not exists public.doctor_booked_slots (
  appointment_id uuid primary key references public.appointments(id) on delete cascade,
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  slot text not null
);

alter table public.doctor_booked_slots enable row level security;
grant select on public.doctor_booked_slots to authenticated;

create policy "Authenticated users can read active booked slots"
  on public.doctor_booked_slots
  for select
  to authenticated
  using (true);

create schema if not exists private;

create or replace function private.sync_doctor_booked_slots()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (tg_op = 'DELETE') then
    delete from public.doctor_booked_slots where appointment_id = old.id;
    return old;
  end if;

  if (new.status in ('pending', 'confirmed')) then
    insert into public.doctor_booked_slots (appointment_id, doctor_id, slot)
    values (new.id, new.doctor_id, new.slot)
    on conflict (appointment_id) do update
      set doctor_id = excluded.doctor_id,
          slot = excluded.slot;
  else
    delete from public.doctor_booked_slots where appointment_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_doctor_booked_slots on public.appointments;
create trigger trg_sync_doctor_booked_slots
  after insert or update or delete on public.appointments
  for each row execute function private.sync_doctor_booked_slots();

-- 6. Storage bucket for symptom photos
insert into storage.buckets (id, name, public)
values ('symptom-photos', 'symptom-photos', true)
on conflict (id) do nothing;

create policy "Symptom photos are readable"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'symptom-photos');

create policy "Patients can upload own symptom photos"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'symptom-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Patients can update own symptom photos"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'symptom-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'symptom-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Patients can delete own symptom photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'symptom-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 7. Seed 5 Dakar doctors
insert into public.doctors (id, name, specialty, clinic, neighborhood, fee_xof, rating, experience_years, bio, avatar_color, available_slots)
values
  (
    '11111111-1111-4111-8111-111111111101',
    'Dr. Moussa Ndiaye',
    'General Medicine',
    'Clinique du Plateau',
    'Plateau, Dakar',
    15000,
    4.9,
    11,
    'Family and internal medicine physician focusing on preventive care, fever workups, chronic condition follow-ups, and bilingual FR/EN teleconsultations.',
    '#0D9488',
    array['Today 14:30', 'Today 16:00', 'Today 17:30', 'Tomorrow 09:00', 'Tomorrow 11:00', 'Tomorrow 15:00']
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Dr. Fatou Sall',
    'Pediatrics',
    'Centre Médical Almadies',
    'Almadies, Dakar',
    20000,
    4.9,
    9,
    'Pediatrician specializing in infant wellness, childhood respiratory symptoms, nutrition guidance, and parent telehealth consultations.',
    '#0284C7',
    array['Today 15:00', 'Today 16:30', 'Tomorrow 08:30', 'Tomorrow 10:30', 'Tomorrow 14:00', 'Tomorrow 16:00']
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Dr. Ibrahima Ba',
    'Cardiology',
    'Institut Cardiaque Fann',
    'Fann, Dakar',
    25000,
    4.8,
    14,
    'Consultant cardiologist managing hypertension, palpitations, chest discomfort triage, and long-term cardiovascular risk monitoring.',
    '#7C3AED',
    array['Today 15:30', 'Tomorrow 09:30', 'Tomorrow 11:30', 'Tomorrow 14:30', 'Thu 10:00', 'Thu 15:00']
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Dr. Aminata Faye',
    'Dermatology',
    'Cabinet Dermato Mermoz',
    'Mermoz, Dakar',
    20000,
    4.8,
    8,
    'Dermatologist experienced in teledermatology photo reviews for rashes, eczema, allergic reactions, and skin infections.',
    '#DB2777',
    array['Today 14:00', 'Today 17:00', 'Tomorrow 09:00', 'Tomorrow 10:30', 'Tomorrow 16:00', 'Thu 11:00']
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Dr. Cheikh Diallo',
    'General Medicine',
    'Polyclinique Saly Santé',
    'Saly / Somone',
    12000,
    4.7,
    6,
    'General practitioner serving students and families around Somone and Dakar with rapid symptom triage and follow-up care.',
    '#059669',
    array['Today 13:30', 'Today 15:00', 'Today 18:00', 'Tomorrow 08:00', 'Tomorrow 10:00', 'Tomorrow 14:30']
  )
on conflict (id) do nothing;
