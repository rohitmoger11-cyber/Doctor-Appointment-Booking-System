import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import { getCurrentDemoUser, getPatientToken } from '../context/demoAuth'
import { APPOINTMENTS_CHANGE_EVENT, cancelDemoAppointment, getDemoAppointments, updateDemoAppointment } from '../context/demoAppointments'

const backendUrl = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000').replace(/\/+$/, '')

const formatAppointmentDate = (date) => {
  const dateValue = String(date ?? '')
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
    ? new Date(`${dateValue}T00:00:00`)
    : /^\d{10,13}$/.test(dateValue)
      ? new Date(Number(dateValue))
      : new Date(dateValue)
  if (!dateValue || Number.isNaN(parsedDate.getTime())) return 'Date unavailable'

  const parts = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).formatToParts(parsedDate)
  const day = parts.find((part) => part.type === 'day')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  const year = parts.find((part) => part.type === 'year')?.value
  return `${day}, ${month}, ${year}`
}

const mapBackendAppointment = (appointment) => {
  let doctorAddress = appointment.docData?.address || {}
  if (typeof doctorAddress === 'string') {
    try {
      doctorAddress = JSON.parse(doctorAddress)
    } catch {
      doctorAddress = { line1: doctorAddress, line2: '' }
    }
  }

  return {
    id: appointment._id,
    doctorId: appointment.docId,
    doctorImage: appointment.docData?.image || '',
    doctorName: appointment.docData?.name || 'Doctor',
    speciality: appointment.docData?.speciality || '',
    doctorAddress,
    appointmentDate: appointment.slotDate || appointment.date,
    time: appointment.slotTime,
    fee: appointment.amount,
    status: appointment.isCompleted ? 'completed' : 'pending',
    paymentStatus: appointment.payment ? 'paid' : 'unpaid',
    isBackend: true
  }
}

const groupAppointmentsByDoctorAndDate = (appointments) => {
  const groups = new Map()

  for (const appointment of appointments) {
    const doctorKey = appointment.doctorId || appointment.doctorName
    const appointmentDate = appointment.appointmentDate || appointment.date
    const groupKey = `${doctorKey}:${appointmentDate}`
    const group = groups.get(groupKey)

    if (group) {
      group.slots.push(appointment)
    } else {
      groups.set(groupKey, { ...appointment, appointmentDate, groupKey, slots: [appointment] })
    }
  }

  return Array.from(groups.values())
}

const MyAppointments = () => {
  const user = getCurrentDemoUser()
  const userEmail = user?.email
  const userRole = user?.role
  const patientToken = getPatientToken()
  const [appointments, setAppointments] = useState(() => (
    user && user.role !== 'doctor' && user.role !== 'admin'
      ? getDemoAppointments(user.email)
      : []
  ))
  const [isLoading, setIsLoading] = useState(() => user?.authSource === 'backend')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (user?.authSource !== 'backend' || !patientToken) return

    const controller = new AbortController()
    const loadAppointments = async () => {
      try {
        const { data } = await axios.get(`${backendUrl}/api/user/my-appointments`, {
          headers: { token: patientToken },
          signal: controller.signal
        })

        if (!data.success || !Array.isArray(data.appointments)) {
          throw new Error(data.message || 'Unable to load your appointments.')
        }

        setAppointments(data.appointments.map(mapBackendAppointment))
      } catch (loadError) {
        if (!controller.signal.aborted) {
          const message = loadError.response?.data?.message || loadError.message || 'Unable to load your appointments.'
          setError(message)
          toast.error(message)
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    loadAppointments()
    return () => controller.abort()
  }, [patientToken, user?.authSource])

  const refreshAppointments = useCallback(() => {
    if (user?.authSource === 'backend') return
    if (!userEmail || userRole === 'doctor' || userRole === 'admin') {
      setAppointments([])
      return
    }

    setAppointments(getDemoAppointments(userEmail))
  }, [user?.authSource, userEmail, userRole])

  useEffect(() => {
    const handleLocalChange = (event) => {
      if (event.detail && event.detail.email !== userEmail) return
      refreshAppointments()
    }

    window.addEventListener(APPOINTMENTS_CHANGE_EVENT, handleLocalChange)
    window.addEventListener('storage', handleLocalChange)
    return () => {
      window.removeEventListener(APPOINTMENTS_CHANGE_EVENT, handleLocalChange)
      window.removeEventListener('storage', handleLocalChange)
    }
  }, [refreshAppointments, userEmail])

  const handleCancel = async (appointment) => {
    setStatus('')
    setError('')
    try {
      setAppointments(cancelDemoAppointment(appointment.id))
      setStatus('Appointment cancelled.')
    } catch (cancelError) {
      setError(cancelError.message)
    }
  }

  const handlePayment = (appointment) => {
    setAppointments(updateDemoAppointment(appointment.id, { paymentStatus: 'paid' }))
    setStatus('Demo payment marked as paid. Connect a payment provider to process real payments.')
  }
  const appointmentGroups = groupAppointmentsByDoctorAndDate(appointments)

  return (
    <main className='mx-auto min-h-[65vh] max-w-6xl pb-16 pt-8 sm:pt-12'>
      <h1 className='border-b border-slate-300 pb-4 text-2xl font-semibold text-slate-700 sm:pb-5 sm:text-3xl'>My Appointments</h1>

      {!user || user.role === 'doctor' || user.role === 'admin' ? (
        <div className='py-16 text-center'>
          <p className='text-slate-600'>Log in to view and manage your appointments.</p>
          <Link className='mt-5 inline-flex rounded-full bg-primary px-7 py-3 text-sm font-medium text-white hover:bg-blue-700' to='/login'>Log in</Link>
        </div>
      ) : isLoading ? (
        <p className='py-16 text-center text-slate-600' role='status'>Loading your appointments...</p>
      ) : error && appointments.length === 0 ? (
        <p className='py-16 text-center text-sm text-red-600' role='alert'>{error}</p>
      ) : appointments.length === 0 ? (
        <div className='py-16 text-center'>
          <p className='text-slate-600'>You don’t have any appointments yet.</p>
          <Link className='mt-5 inline-flex rounded-full bg-primary px-7 py-3 text-sm font-medium text-white hover:bg-blue-700' to='/doctors'>Browse doctors</Link>
        </div>
      ) : (
        <div>
          {appointmentGroups.map((appointment) => (
            <article className='grid gap-5 border-b border-slate-300 py-5 sm:grid-cols-[176px_minmax(0,1fr)_176px] sm:items-center sm:gap-5 sm:py-6 lg:grid-cols-[256px_minmax(0,1fr)_220px] lg:gap-6 lg:py-7' key={appointment.groupKey}>
              <img className='h-40 w-36 rounded-sm bg-blue-50 object-contain sm:h-48 sm:w-44 lg:h-72 lg:w-64' src={appointment.doctorImage} alt={appointment.doctorName} />

              <div className='min-w-0 text-sm text-slate-600 sm:text-base'>
                <h2 className='text-lg font-semibold text-slate-800 sm:text-xl'>{appointment.doctorName}</h2>
                <p className='mt-1 text-slate-600'>{appointment.speciality}</p>
                <h3 className='mt-4 font-medium text-slate-700'>Address:</h3>
                <p className='mt-1 max-w-md text-slate-600'>
                  {appointment.doctorAddress?.line1}<br />
                  {appointment.doctorAddress?.line2}
                </p>
                <p className='mt-3'>
                  <span className='font-medium text-slate-700'>Date:</span>{' '}
                  {formatAppointmentDate(appointment.appointmentDate || appointment.date)}
                </p>
                <div className='mt-3 flex flex-wrap items-center gap-2' aria-label='Booked appointment slots'>
                  <span className='font-medium text-slate-700'>Slots:</span>
                  {appointment.slots.map((slot) => (
                    <span className='rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-600' key={slot.id}>
                      {slot.time}
                    </span>
                  ))}
                </div>
              </div>

              <div className='flex flex-col gap-3 sm:items-stretch'>
                {appointment.slots.map((slot) => (
                  <div className='flex flex-col gap-2 border-b border-slate-200 pb-3 last:border-0 last:pb-0' key={slot.id}>
                    <p className='text-xs font-medium text-slate-600'>{slot.time}</p>
                    {slot.paymentStatus === 'paid' ? (
                      <button type='button' disabled className='min-h-11 rounded-sm bg-primary px-5 text-sm font-medium text-white disabled:cursor-default'>
                        Paid
                      </button>
                    ) : slot.isBackend ? (
                      <button type='button' disabled title='Online payment is not available yet' className='min-h-11 rounded-sm bg-primary px-5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-70'>
                        Pay here
                      </button>
                    ) : (
                      <button type='button' onClick={() => handlePayment(slot)} className='min-h-11 rounded-sm bg-primary px-5 text-sm font-medium text-white transition hover:bg-blue-700'>
                        Pay here (${slot.fee})
                      </button>
                    )}
                    {slot.isBackend ? (
                      <button type='button' disabled title='Appointment cancellation is not available yet' className='min-h-11 rounded-sm border border-slate-300 px-5 text-sm text-slate-600 disabled:cursor-not-allowed disabled:opacity-70'>
                        Cancel appointment
                      </button>
                    ) : (
                      <button type='button' onClick={() => handleCancel(slot)} className='min-h-11 rounded-sm border border-slate-300 px-5 text-sm text-slate-600 transition hover:border-red-400 hover:text-red-600'>
                        Cancel appointment
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {status && <p className='mt-4 text-sm text-slate-600' role='status'>{status}</p>}
      {error && <p className='mt-4 text-sm text-red-600' role='alert'>{error}</p>}
    </main>
  )
}

export default MyAppointments