import { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../../assets/assets'
import { AdminContext } from '../../context/AdminContextValue'

const getDoctorName = (name) => {
  if (!name) return 'Doctor'
  return /^dr\.?\s/i.test(name) ? name : `Dr. ${name}`
}

const formatAppointmentDate = (date) => {
  const dateValue = String(date || '')
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
    ? new Date(`${dateValue}T00:00:00`)
    : /^\d{10,13}$/.test(dateValue)
      ? new Date(Number(dateValue))
      : new Date(dateValue)
  if (!dateValue || Number.isNaN(parsedDate.getTime())) return 'Date unavailable'

  const day = parsedDate.getDate()
  const ordinal = day % 100 >= 11 && day % 100 <= 13
    ? 'th'
    : ({ 1: 'st', 2: 'nd', 3: 'rd' }[day % 10] || 'th')
  const monthAndYear = new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric'
  }).format(parsedDate)
  return `${day}${ordinal} ${monthAndYear}`
}

const Dashboard = () => {
  const { aToken, backendUrl } = useContext(AdminContext)
  const [dashboardData, setDashboardData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [cancellingIds, setCancellingIds] = useState([])
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const loadDashboard = async () => {
      try {
        const { data } = await axios.post(
          `${backendUrl}/api/admin/dashboard`,
          {},
          { headers: { atoken: aToken }, signal: controller.signal }
        )
        if (!data.success || !data.dashData || !Array.isArray(data.dashData.latestAppointments)) {
          throw new Error(data.message || 'Unable to load dashboard data.')
        }

        setDashboardData(data.dashData)
      } catch (error) {
        if (!controller.signal.aborted) {
          const message = error.response?.data?.message || error.message || 'Unable to load dashboard data.'
          setErrorMessage(message)
          toast.error(message)
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    loadDashboard()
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

      setDashboardData((currentData) => ({
        ...currentData,
        appointments: Math.max(0, currentData.appointments - 1),
        latestAppointments: currentData.latestAppointments.filter((item) => item._id !== appointment._id)
      }))
      toast.success('Appointment cancelled')
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Unable to cancel appointment.')
    } finally {
      setCancellingIds((ids) => ids.filter((id) => id !== appointment._id))
    }
  }

  const stats = dashboardData ? [
    { label: 'Doctors', value: dashboardData.doctors, icon: assets.doctor_icon },
    { label: 'Appointments', value: dashboardData.appointments, icon: assets.appointments_icon },
    { label: 'Patients', value: dashboardData.patients, icon: assets.patients_icon }
  ] : []

  return (
    <main className='min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-9'>
      {isLoading ? (
        <p className='py-6 text-sm text-slate-500' role='status'>Loading dashboard...</p>
      ) : errorMessage && !dashboardData ? (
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
      ) : dashboardData && (
        <>
          <section className='admin-dashboard-summary grid w-full gap-4' aria-label='Dashboard summary'>
            {stats.map((stat) => (
              <article className='flex min-h-[92px] items-center gap-3 border border-slate-200 bg-white px-3 py-2.5' key={stat.label}>
                <span className='flex h-12 w-12 shrink-0 items-center justify-center rounded bg-[#f2f3ff]'>
                  <img className='h-8 w-8 object-contain' src={stat.icon} alt='' />
                </span>
                <div className='min-w-0'>
                  <p className='text-base font-semibold leading-5 text-slate-800'>{stat.value}</p>
                  <h2 className='text-[11px] leading-4 text-slate-500'>{stat.label}</h2>
                </div>
              </article>
            ))}
          </section>

          <section className='admin-dashboard-latest mt-6 w-full overflow-hidden border border-slate-200 bg-white' aria-labelledby='latest-appointments-title'>
            <h1 id='latest-appointments-title' className='flex h-[58px] items-center gap-2 border-b border-slate-200 px-4 text-xs font-semibold text-slate-800'>
              <img className='h-5 w-5 object-contain' src={assets.appointment_icon} alt='' />
              Latest Appointment
            </h1>

            {dashboardData.latestAppointments.length === 0 ? (
              <p className='px-4 py-6 text-xs text-slate-500'>There are no active appointments.</p>
            ) : (
              <ul className='divide-y divide-slate-100'>
                {dashboardData.latestAppointments.map((appointment) => {
                  const patient = appointment.userData || {}
                  const doctorName = getDoctorName(appointment.docData?.name)
                  const isCancelling = cancellingIds.includes(appointment._id)

                  return (
                    <li className='flex min-h-[66px] items-center gap-2.5 px-4 py-2' key={appointment._id}>
                      <img
                        src={patient.image || assets.patient_icon}
                        alt=''
                        className='h-10 w-10 shrink-0 rounded-full bg-slate-100 object-cover'
                      />
                      <div className='min-w-0 flex-1'>
                        <p className='truncate text-[11px] font-medium leading-4 text-slate-800'>{doctorName}</p>
                        <p className='truncate text-[10px] leading-4 text-slate-500'>
                          Booking on {formatAppointmentDate(appointment.slotDate)}
                        </p>
                      </div>
                      <button
                        type='button'
                        onClick={() => handleCancelAppointment(appointment)}
                        disabled={isCancelling}
                        aria-label={`Cancel appointment with ${doctorName}`}
                        title={appointment.payment ? 'Cancel appointment (no refund will be issued)' : 'Cancel appointment'}
                        className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-50'
                      >
                        <img src={assets.cancel_icon} alt='' className='h-9 w-9 object-contain' />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  )
}

export default Dashboard
