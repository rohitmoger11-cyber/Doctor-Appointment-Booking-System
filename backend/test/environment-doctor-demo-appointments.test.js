import assert from 'node:assert/strict'
import test from 'node:test'
import { createEnvironmentDoctorDemoAppointments } from '../src/utils/environmentDoctorDemoAppointments.js'

test('creates future sample appointments isolated to the environment doctor', () => {
  const now = new Date('2030-01-10T12:00:00.000Z')
  const appointments = createEnvironmentDoctorDemoAppointments({
    doctorId: 'environment-doctor',
    doctorName: 'Demo Doctor',
    now
  })

  assert.equal(appointments.length, 2)
  assert.ok(appointments.every((appointment) => appointment.isDemo))
  assert.ok(appointments.every((appointment) => appointment.doctorId === 'environment-doctor'))
  assert.ok(appointments.every((appointment) => appointment.date > '2030-01-10'))
  assert.ok(appointments.every((appointment) => appointment.patientEmail.endsWith('.test')))
})
