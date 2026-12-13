-- Security hardening migration (from defensive cybersecurity audit)

-- 1. Make symptom-photos bucket private with 5MB limit and image MIME allowlist
update storage.buckets
set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'symptom-photos';

drop policy if exists "Symptom photos are readable" on storage.objects;
create policy "Authorized users can read symptom photos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'symptom-photos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or private.is_admin()
      or exists (
        select 1
        from public.appointments a
        join public.profiles p on p.id = (select auth.uid())
        where p.role = 'doctor'
          and p.doctor_id = a.doctor_id
          and a.patient_id::text = (storage.foldername(name))[1]
      )
    )
  );

-- 2. Column-level integrity & state-transition guards on appointments
create or replace function private.guard_appointment_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doc record;
  v_pat record;
  v_note_owner uuid;
begin
  select name, specialty, available_slots into v_doc
  from public.doctors where id = new.doctor_id;
  if not found then
    raise exception 'Selected doctor does not exist.';
  end if;

  if not (new.slot = any(v_doc.available_slots)) then
    raise exception 'Selected time slot is not offered by this doctor.';
  end if;

  select full_name into v_pat from public.profiles where id = new.patient_id;
  if found then
    new.patient_name := v_pat.full_name;
  end if;

  if new.symptom_note_id is not null then
    select patient_id into v_note_owner
    from public.symptom_notes where id = new.symptom_note_id;
    if v_note_owner is distinct from new.patient_id then
      raise exception 'Invalid symptom note reference.';
    end if;
  end if;

  new.doctor_name := v_doc.name;
  new.doctor_specialty := v_doc.specialty;
  new.doctor_note := null;
  new.status := 'pending';
  return new;
end;
$$;

drop trigger if exists trg_guard_appointment_insert on public.appointments;
create trigger trg_guard_appointment_insert
  before insert on public.appointments
  for each row execute function private.guard_appointment_insert();

create or replace function private.guard_appointment_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Immutable clinical & booking identity columns
  if new.doctor_id is distinct from old.doctor_id
     or new.patient_id is distinct from old.patient_id
     or new.doctor_name is distinct from old.doctor_name
     or new.doctor_specialty is distinct from old.doctor_specialty
     or new.patient_name is distinct from old.patient_name
     or new.slot is distinct from old.slot
     or new.mode is distinct from old.mode
     or new.symptom_note_id is distinct from old.symptom_note_id
     or new.symptom_snapshot is distinct from old.symptom_snapshot then
    raise exception 'Cannot modify immutable appointment fields.';
  end if;

  -- Enforce valid status state machine
  if old.status = 'pending' and new.status not in ('confirmed', 'declined', 'cancelled') then
    raise exception 'Invalid status transition from pending.';
  elsif old.status = 'confirmed' and new.status not in ('completed', 'cancelled') then
    raise exception 'Invalid status transition from confirmed.';
  elsif old.status in ('completed', 'cancelled', 'declined') and new.status is distinct from old.status then
    raise exception 'Closed appointments cannot change status.';
  end if;

  -- Patients cancelling cannot alter doctor_note
  if new.status = 'cancelled' and new.doctor_note is distinct from old.doctor_note then
    raise exception 'Patients cannot modify doctor notes.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_appointment_update on public.appointments;
create trigger trg_guard_appointment_update
  before update on public.appointments
  for each row execute function private.guard_appointment_update();

-- 3. Validate Expo push token format
alter table public.push_tokens drop constraint if exists push_tokens_format_check;
alter table public.push_tokens
  add constraint push_tokens_format_check
  check (token ~ '^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{1,128}\]$');

-- 4. Explicit least-privilege grants on private schema functions
revoke all on schema private from public;
grant usage on schema private to authenticated;
revoke all on function private.sync_doctor_booked_slots() from public;
revoke all on function private.guard_appointment_insert() from public;
revoke all on function private.guard_appointment_update() from public;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;
