-- Allow ON DELETE SET NULL on appointments.symptom_note_id when a patient deletes a symptom note
-- while keeping symptom_snapshot and all other clinical fields strictly immutable.

create or replace function private.guard_appointment_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.doctor_id is distinct from old.doctor_id
     or new.patient_id is distinct from old.patient_id
     or new.doctor_name is distinct from old.doctor_name
     or new.doctor_specialty is distinct from old.doctor_specialty
     or new.patient_name is distinct from old.patient_name
     or new.slot is distinct from old.slot
     or new.mode is distinct from old.mode
     or (new.symptom_note_id is not null and new.symptom_note_id is distinct from old.symptom_note_id)
     or new.symptom_snapshot is distinct from old.symptom_snapshot then
    raise exception 'Cannot modify immutable appointment fields.';
  end if;

  if old.status = 'pending' and new.status not in ('confirmed', 'declined', 'cancelled') then
    raise exception 'Invalid status transition from pending.';
  elsif old.status = 'confirmed' and new.status not in ('completed', 'cancelled') then
    raise exception 'Invalid status transition from confirmed.';
  elsif old.status in ('completed', 'cancelled', 'declined') and new.status is distinct from old.status then
    raise exception 'Closed appointments cannot change status.';
  end if;

  if new.status = 'cancelled' and new.doctor_note is distinct from old.doctor_note then
    raise exception 'Patients cannot modify doctor notes.';
  end if;

  return new;
end;
$$;

revoke all on function private.guard_appointment_update() from public;
