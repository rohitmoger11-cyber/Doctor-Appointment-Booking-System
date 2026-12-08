import { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../../assets/assets'
import { AdminContext } from '../../context/AdminContextValue'

const formatAppointmentDateTime = (date, time) => {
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
  const birthdayHasPassed = (
    today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate())
  )
  if (!birthdayHasPassed) age -= 1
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

const AllAppointment = () => {
  const { aToken, backendUrl } = useContext(AdminContext)
  const [appointments, setAppointments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [cancellingIds, setCancellingIds] = useState([])
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const fetchAppointments = async () => {
      try {
        const { data } = await axios.post(
          `${backendUrl}/api/admin/all-appointments`,
          {},
          { headers: { atoken: aToken }, signal: controller.signal }
        )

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

    fetchAppointments()
    return () => controller.abort()
  }, [aToken, backendUrl, reloadCount])

  const handleCancelAppointment = async (appointment) => {
    if (appointment.canclelled || cancellingIds.includes(appointment._id)) return

    setCancellingIds((ids) => [...ids, appointment._id])
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/admin/cancel-appointment`,
        { appointmentId: appointment._id },
        { headers: { atoken: aToken } }
      )
      if (!data.success) {
        throw new Error(data.message || 'Unable to cancel appointment.')
      }

      setAppointments((currentAppointments) => currentAppointments.map((item) => (
        item._id === appointment._id ? { ...item, canclelled: true } : item
      )))
      toast.success('Appointment cancelled')
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Unable to cancel appointment.')
    } finally {
      setCancellingIds((ids) => ids.filter((id) => id !== appointment._id))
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
          <button type='button' onClick={() => {
            setErrorMessage('')
            setIsLoading(true)
            setReloadCount((count) => count + 1)
          }} className='mt-3 rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-white'>
            Try again
          </button>
        </div>
      ) : appointments.length === 0 ? (
        <p className='py-6 text-sm text-slate-500'>There are no appointments yet.</p>
      ) : (
        <div className='overflow-x-auto border border-slate-200 bg-white'>
          <table className='w-full min-w-[860px] border-collapse text-left text-xs'>
            <thead className='bg-white text-[11px] font-medium text-slate-800'>
              <tr className='h-9 border-b border-slate-200'>
                <th scope='col' className='w-12 px-4 font-medium'>#</th>
                <th scope='col' className='min-w-48 px-3 font-medium'>Patient</th>
                <th scope='col' className='w-16 px-3 font-medium'>Age</th>
                <th scope='col' className='min-w-52 px-3 font-medium'>Date &amp; Time</th>
                <th scope='col' className='min-w-52 px-3 font-medium'>Doctor</th>
                <th scope='col' className='w-24 px-3 font-medium'>Fees</th>
                <th scope='col' className='w-20 px-3 text-center font-medium'>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appointment, index) => {
                const patient = appointment.userData || {}
                const doctor = appointment.docData || {}
                const isCancelled = Boolean(appointment.canclelled)
                const patientName = patient.name || 'Patient'
                const doctorName = doctor.name ? `Dr. ${doctor.name}` : 'Doctor'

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
                    <td className='px-3 text-slate-600'>{getPatientAge(patient.dob)}</td>
                    <td className='px-3 whitespace-nowrap text-slate-600'>
                      {formatAppointmentDateTime(appointment.slotDate, appointment.slotTime)}
                    </td>
                    <td className='px-3'>
                      <div className='flex min-w-0 items-center gap-2'>
                        <img
                          src={doctor.image || assets.doctor_icon}
                          alt=''
                          className='h-7 w-7 shrink-0 rounded-full bg-[#f6f8ff] object-cover'
                        />
                        <span className='truncate text-slate-700'>{doctorName}</span>
                      </div>
                    </td>
                    <td className='px-3 whitespace-nowrap text-slate-700'>{formatFee(appointment.amount)}</td>
                    <td className='px-3 text-center'>
                      {isCancelled ? (
                        <span className='text-[10px] text-slate-400'>Cancelled</span>
                      ) : (
                        <button
                          type='button'
                          onClick={() => handleCancelAppointment(appointment)}
                          disabled={cancellingIds.includes(appointment._id)}
                          aria-label={`Cancel appointment for ${patientName}`}
                          title={appointment.payment ? 'Cancel appointment (no refund will be issued)' : 'Cancel appointment'}
                          className='inline-flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-50'
                        >
                          <img src={assets.cancel_icon} alt='' className='h-8 w-8' />
                        </button>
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

export default AllAppointment
