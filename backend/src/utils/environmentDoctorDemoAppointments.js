export const createEnvironmentDoctorDemoAppointments = ({ doctorId, doctorName = 'Doctor', now = new Date() }) => {
  const firstDate = new Date(now)
  firstDate.setUTCHours(0, 0, 0, 0)
  firstDate.setUTCDate(firstDate.getUTCDate() + 1)

  const secondDate = new Date(firstDate)
  secondDate.setUTCDate(secondDate.getUTCDate() + 2)

  return [
    {
      id: 'demo-appointment-1',
      doctorId,
      doctorName,
      doctorImage: '',
      speciality: 'General physician',
      doctorAddress: { line1: 'Demo clinic', line2: 'Sample data only' },
      patientName: 'Alex Sample',
      patientEmail: 'alex.sample@example.test',
      date: firstDate.toISOString().slice(0, 10),
      time: '9:00 am',
      fee: 50,
      paymentStatus: 'unpaid',
      status: 'pending',
      isDemo: true
    },
    {
      id: 'demo-appointment-2',
      doctorId,
      doctorName,
      doctorImage: '',
      speciality: 'General physician',
      doctorAddress: { line1: 'Demo clinic', line2: 'Sample data only' },
      patientName: 'Casey Example',
      patientEmail: 'casey.example@example.test',
      date: secondDate.toISOString().slice(0, 10),
      time: '10:30 am',
      fee: 50,
      paymentStatus: 'paid',
      status: 'confirmed',
      isDemo: true
    }
  ]
}
