import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterDoctors,
  getBookedSlotsForDoctor,
  groupPatientAppointments,
  groupDoctorAppointments,
  isDoubleBookingError,
  formatXof,
  buildDeepLink,
} from './domain.ts';

const sampleDoctors = [
  {
    id: 'doc-1',
    name: 'Dr. Moussa Ndiaye',
    specialty: 'General Medicine',
    clinic: 'Clinique du Plateau',
    neighborhood: 'Plateau, Dakar',
    fee_xof: 15000,
    rating: 4.9,
    experience_years: 11,
    bio: 'General practitioner',
    avatar_color: '#0D9488',
    available_slots: ['Today 14:30', 'Tomorrow 09:00'],
  },
  {
    id: 'doc-2',
    name: 'Dr. Ibrahima Ba',
    specialty: 'Cardiology',
    clinic: 'Institut Cardiaque Fann',
    neighborhood: 'Fann, Dakar',
    fee_xof: 25000,
    rating: 4.8,
    experience_years: 14,
    bio: 'Cardiologist',
    avatar_color: '#7C3AED',
    available_slots: ['Today 15:30'],
  },
];

test('filterDoctors matches query case-insensitively and filters by specialty', () => {
  assert.equal(filterDoctors(sampleDoctors, '', 'All').length, 2);
  assert.equal(filterDoctors(sampleDoctors, 'plateau', 'All').length, 1);
  assert.equal(filterDoctors(sampleDoctors, 'fann', 'Cardiology').length, 1);
  assert.equal(filterDoctors(sampleDoctors, 'moussa', 'Cardiology').length, 0);
});

test('getBookedSlotsForDoctor returns only active pending/confirmed slots for that doctor', () => {
  const appointments = [
    { doctor_id: 'doc-1', slot: 'Today 14:30', status: 'pending' },
    { doctor_id: 'doc-1', slot: 'Tomorrow 09:00', status: 'confirmed' },
    { doctor_id: 'doc-1', slot: 'Today 16:00', status: 'cancelled' },
    { doctor_id: 'doc-1', slot: 'Today 17:30', status: 'declined' },
    { doctor_id: 'doc-1', slot: 'Tomorrow 11:00', status: 'completed' },
    { doctor_id: 'doc-2', slot: 'Today 15:30', status: 'confirmed' },
  ];
  const booked = getBookedSlotsForDoctor(appointments, 'doc-1');
  assert.deepEqual([...booked].sort(), ['Today 14:30', 'Tomorrow 09:00']);
});

test('groupPatientAppointments separates upcoming and past visits', () => {
  const sections = groupPatientAppointments([
    { id: '1', status: 'pending' },
    { id: '2', status: 'confirmed' },
    { id: '3', status: 'completed' },
    { id: '4', status: 'cancelled' },
  ]);
  assert.equal(sections.length, 2);
  assert.equal(sections[0].title, 'Upcoming');
  assert.equal(sections[0].data.length, 2);
  assert.equal(sections[1].title, 'Past');
  assert.equal(sections[1].data.length, 2);
});

test('groupDoctorAppointments groups into Pending Requests, Confirmed, and Completed & Closed', () => {
  const sections = groupDoctorAppointments([
    { id: '1', status: 'pending' },
    { id: '2', status: 'confirmed' },
    { id: '3', status: 'completed' },
    { id: '4', status: 'declined' },
  ]);
  assert.deepEqual(
    sections.map((s) => [s.title, s.data.length]),
    [
      ['Pending Requests', 1],
      ['Confirmed', 1],
      ['Completed & Closed', 2],
    ]
  );
});

test('isDoubleBookingError detects Postgres unique violation 23505', () => {
  assert.equal(isDoubleBookingError({ code: '23505' }), true);
  assert.equal(isDoubleBookingError({ message: 'duplicate key value violates unique constraint "appointments_active_slot_idx"' }), true);
  assert.equal(isDoubleBookingError({ code: '42501', message: 'permission denied' }), false);
  assert.equal(isDoubleBookingError(null), false);
});

test('formatXof and buildDeepLink format values cleanly', () => {
  assert.equal(formatXof(15000), '15 000 XOF');
  assert.equal(buildDeepLink('appointment', 'abc-123'), 'dakarcare://appointment/abc-123');
  assert.equal(buildDeepLink('doctor', 'doc-1'), 'dakarcare://doctor/doc-1');
});
