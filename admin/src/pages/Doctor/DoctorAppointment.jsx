import { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../../assets/assets'
import { DoctorContext } from '../../context/DoctorContextValue'

const formatDateTime = (date, time) => {
  const dateValue = String(date || '')
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
    ? new Date(`${dateValue}T00:00:00`)
    : /^\d{10,13}$/.test(dateValue)
      ? new Date(Number(dateValue))
      : new Date(dateValue)
  if (!dateValue || Number.isNaN(parsedDate.getTime())) return 'Date unavailable'

  const formattedDate = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(parsedDate)
  const formattedTime = String(time || '').replace(/\b(am|pm)\b/i, (period) => period.toUpperCase())
  return formattedTime ? `${formattedDate}, ${formattedTime}` : formattedDate
}

const getPatientAge = (dob) => {
  if (!dob || dob === 'Not Selected') return '—'
  const birthDate = new Date(`${dob}T00:00:00`)
  if (Number.isNaN(birthDate.getTime())) return '—'

  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  if (
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())
  ) {
    age -= 1
  }
  return age >= 0 ? age : '—'
}

const formatFee = (fee) => {
  const amount = Number(fee)
  if (!Number.isFinite(amount)) return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(amount)
}

const DoctorAppointment = () => {
  const { dToken, backendUrl } = useContext(DoctorContext)
  const [appointments, setAppointments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [workingAppointmentIds, setWorkingAppointmentIds] = useState([])
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const loadAppointments = async () => {
      try {
        const { data } = await axios.get(`${backendUrl}/api/doctor/appointments`, {
          headers: { dtoken: dToken },
          signal: controller.signal
        })

        if (!data.success || !Array.isArray(data.appointments)) {
          throw new Error(data.message || 'Unable to load appointments.')
        }

        setAppointments(data.appointments)
      } catch (error) {
        if (!controller.signal.aborted) {
          const message = error.response?.data?.message || error.message || 'Unable to load appointments.'
          setErrorMessage(message)
          toast.error(message)
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    loadAppointments()
    return () => controller.abort()
  }, [backendUrl, dToken, reloadCount])

  const updateAppointment = async (appointment, action) => {
    if (workingAppointmentIds.includes(appointment._id)) return

    setWorkingAppointmentIds((ids) => [...ids, appointment._id])
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/doctor/${action}-appointment`,
        { appointmentId: appointment._id },
        { headers: { dtoken: dToken } }
      )
      if (!data.success) {
        throw new Error(data.message || `Unable to ${action} appointment.`)
      }

      setAppointments((currentAppointments) => currentAppointments.map((item) => (
        item._id === appointment._id
          ? { ...item, canclelled: action === 'cancel', isCompleted: action === 'complete' }
          : item
      )))
      toast.success(action === 'cancel' ? 'Appointment cancelled' : 'Appointment Completed')
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || `Unable to ${action} appointment.`)
    } finally {
      setWorkingAppointmentIds((ids) => ids.filter((id) => id !== appointment._id))
    }
  }

  return (
    <main className='min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-9'>
      <h1 className='mb-4 text-sm font-semibold text-slate-700'>All Appointments</h1>

      {isLoading ? (
        <p className='py-6 text-sm text-slate-500' role='status'>Loading appointments...</p>
      ) : errorMessage && appointments.length === 0 ? (
        <div className='py-6'>
          <p className='text-sm text-red-600' role='alert'>{errorMessage}</p>
          <button
            type='button'
            onClick={() => {
              setErrorMessage('')
              setIsLoading(true)
              setReloadCount((count) => count + 1)
            }}
            className='mt-3 rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-white'
          >
            Try again
          </button>
        </div>
      ) : appointments.length === 0 ? (
        <p className='py-6 text-sm text-slate-500'>There are no appointments yet.</p>
      ) : (
        <div className='overflow-x-auto border border-slate-200 bg-white'>
          <table className='w-full min-w-[760px] border-collapse text-left text-xs'>
            <thead className='bg-white text-[11px] text-slate-800'>
              <tr className='h-9 border-b border-slate-200'>
                <th scope='col' className='w-12 px-4 font-medium'>#</th>
                <th scope='col' className='min-w-44 px-3 font-medium'>Patient</th>
                <th scope='col' className='w-24 px-3 font-medium'>Payment</th>
                <th scope='col' className='w-16 px-3 font-medium'>Age</th>
                <th scope='col' className='min-w-52 px-3 font-medium'>Date &amp; Time</th>
                <th scope='col' className='w-24 px-3 font-medium'>Fees</th>
                <th scope='col' className='w-24 px-3 text-center font-medium'>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appointment, index) => {
                const patient = appointment.userData || {}
                const patientName = patient.name || 'Patient'
                const isWorking = workingAppointmentIds.includes(appointment._id)
                const isFinished = appointment.canclelled || appointment.isCompleted

                return (
                  <tr className='h-[54px] border-b border-slate-200 last:border-b-0' key={appointment._id}>
                    <td className='px-4 text-slate-600'>{index + 1}</td>
                    <td className='px-3'>
                      <div className='flex min-w-0 items-center gap-2'>
                        <img
                          src={patient.image || assets.patient_icon}
                          alt=''
                          className='h-7 w-7 shrink-0 rounded-full bg-slate-100 object-cover'
                        />
                        <span className='truncate text-slate-700'>{patientName}</span>
                      </div>
                    </td>
                    <td className='px-3'>
                      <span className={`rounded-full border px-2 py-0.5 text-[9px] ${appointment.payment ? 'border-emerald-200 text-emerald-700' : 'border-slate-300 text-slate-600'}`}>
                        {appointment.payment ? 'PAID' : 'UNPAID'}
                      </span>
                    </td>
                    <td className='px-3 text-slate-600'>{getPatientAge(patient.dob)}</td>
                    <td className='px-3 whitespace-nowrap text-slate-600'>
                      {formatDateTime(appointment.slotDate, appointment.slotTime)}
                    </td>
                    <td className='px-3 whitespace-nowrap text-slate-700'>{formatFee(appointment.amount)}</td>
                    <td className='px-3'>
                      {isFinished ? (
                        <span className={`block text-center text-[10px] ${appointment.canclelled ? 'text-slate-400' : 'text-emerald-700'}`}>
                          {appointment.canclelled ? 'Cancelled' : 'Completed'}
                        </span>
                      ) : (
                        <div className='flex items-center justify-center gap-1'>
                          <button
                            type='button'
                            onClick={() => updateAppointment(appointment, 'cancel')}
                            disabled={isWorking}
                            aria-label={`Cancel appointment for ${patientName}`}
                            title='Cancel appointment'
                            className='rounded-full transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-50'
                          >
                            <img src={assets.cancel_icon} alt='' className='h-8 w-8 object-contain' />
                          </button>
                          <button
                            type='button'
                            onClick={() => updateAppointment(appointment, 'complete')}
                            disabled={isWorking}
                            aria-label={`Mark appointment for ${patientName} as completed`}
                            title='Mark as completed'
                            className='rounded-full transition hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-50'
                          >
                            <img src={assets.tick_icon} alt='' className='h-8 w-8 object-contain' />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default DoctorAppointment
