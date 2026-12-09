import { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../../assets/assets'
import { DoctorContext } from '../../context/DoctorContextValue'

const formatAppointmentDate = (date, time) => {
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

const formatEarnings = (amount, currency) => {
  const value = Number(amount)
  if (!Number.isFinite(value)) return '—'
  const currencyCode = String(currency || 'INR').toUpperCase()
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currencyCode,
    maximumFractionDigits: 2
  }).format(value)
}

const getAppointmentStatus = (appointment) => {
  if (appointment.canclelled) return 'Cancelled'
  if (appointment.isCompleted) return 'Completed'
  return 'Pending'
}

const DoctorDashboard = () => {
  const { dToken, backendUrl } = useContext(DoctorContext)
  const [dashboardData, setDashboardData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const loadDashboard = async () => {
      try {
        const { data } = await axios.get(`${backendUrl}/api/doctor/dashboard`, {
          headers: { dtoken: dToken },
          signal: controller.signal
        })
        if (
          !data.success ||
          !data.dashData ||
          !Array.isArray(data.dashData.latestAppointments)
        ) {
          throw new Error(data.message || 'Unable to load dashboard data.')
        }

        setDashboardData(data.dashData)
        setErrorMessage('')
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
  }, [backendUrl, dToken, reloadCount])

  const stats = dashboardData ? [
    { label: 'Total Earnings', value: formatEarnings(dashboardData.earnings, dashboardData.currency), icon: assets.earning_icon },
    { label: 'Appointments', value: dashboardData.appointments, icon: assets.appointments_icon },
    { label: 'Patients', value: dashboardData.patients, icon: assets.patients_icon }
  ] : []

  return (
    <main className='min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-9'>
      <h1 className='mb-5 text-lg font-semibold text-slate-800'>Dashboard</h1>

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
          <section className='grid w-full gap-4 sm:grid-cols-2 xl:grid-cols-3' aria-label='Dashboard summary'>
            {stats.map((stat) => (
              <article className='flex min-h-[104px] items-center gap-4 border border-slate-200 bg-white px-4 py-4' key={stat.label}>
                <span className='flex h-14 w-14 shrink-0 items-center justify-center rounded bg-[#f2f3ff]'>
                  <img className='h-9 w-9 object-contain' src={stat.icon} alt='' />
                </span>
                <div className='min-w-0'>
                  <p className='truncate text-lg font-semibold leading-6 text-slate-800'>{stat.value}</p>
                  <h2 className='text-sm leading-5 text-slate-500'>{stat.label}</h2>
                </div>
              </article>
            ))}
          </section>

          <section className='mt-7 w-full overflow-hidden border border-slate-200 bg-white' aria-labelledby='latest-appointments-title'>
            <h2 id='latest-appointments-title' className='flex min-h-[58px] items-center gap-2 border-b border-slate-200 px-4 text-sm font-semibold text-slate-800'>
              <img className='h-5 w-5 object-contain' src={assets.appointment_icon} alt='' />
              Latest Bookings
            </h2>

            {dashboardData.latestAppointments.length === 0 ? (
              <p className='px-4 py-7 text-sm text-slate-500'>There are no appointments yet.</p>
            ) : (
              <ul className='divide-y divide-slate-100'>
                {dashboardData.latestAppointments.map((appointment) => {
                  const patient = appointment.userData || {}
                  const patientName = patient.name || 'Patient'
                  const status = getAppointmentStatus(appointment)

                  return (
                    <li className='flex min-h-[76px] items-center gap-3 px-4 py-3 sm:px-5' key={appointment._id}>
                      <img
                        src={patient.image || assets.patient_icon}
                        alt=''
                        className='h-11 w-11 shrink-0 rounded-full bg-slate-100 object-cover'
                      />
                      <div className='min-w-0 flex-1'>
                        <p className='truncate text-sm font-medium leading-5 text-slate-800'>{patientName}</p>
                        <p className='mt-0.5 text-xs leading-4 text-slate-500'>
                          {formatAppointmentDate(appointment.slotDate, appointment.slotTime)}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium sm:text-xs ${
                        status === 'Cancelled'
                          ? 'bg-red-50 text-red-600'
                          : status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                      }`}>
                        {status}
                      </span>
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

export default DoctorDashboard
