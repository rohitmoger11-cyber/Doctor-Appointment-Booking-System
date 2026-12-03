import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { assets } from '../assets/assets'
import { getDemoPatients } from '../context/demoAuth'
import { APPOINTMENTS_CHANGE_EVENT, getAllDemoAppointments, updateAnyDemoAppointment } from '../context/demoAppointments'
import { getCurrentDemoDoctor, logoutDemoDoctor } from '../context/demoDoctorAuth'
import { useDemoDoctors } from '../context/demoDoctors'

const doctorNavigation = [
  { to: '/doctor/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/doctor/appointments', label: 'Appointments', icon: 'calendar' },
  { to: '/doctor/profile', label: 'My Profile', icon: 'profile' }
]

const doctorIconPaths = {
  dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
  calendar: 'M7 2v4 M17 2v4 M3 9h18 M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  profile: 'M20 21a8 8 0 0 0-16 0 M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z'
}

const DoctorIcon = ({ name, className = 'h-4 w-4' }) => (
  <svg className={className} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
    <path d={doctorIconPaths[name]} />
  </svg>
)

const formatAppointmentDate = (date, time) => {
  if (!date) return time || '—'
  const parsedDate = new Date(`${date}T00:00:00`)
  if (Number.isNaN(parsedDate.getTime())) return `${date}${time ? `, ${time}` : ''}`
  return `${parsedDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}${time ? `, ${time}` : ''}`
}

const DoctorLayout = ({ doctor, onLogout, logoutError }) => (
  <div className='min-h-screen bg-[#f7f8fc] text-slate-700'>
    <header className='flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-7'>
      <Link to='/doctor/dashboard' className='flex items-center gap-2'>
        <img className='w-32 sm:w-36' src={assets.logo} alt='HealthHub' />
        <span className='rounded-full border border-slate-300 px-2 py-0.5 text-[10px] text-slate-600'>Doctor</span>
      </Link>
      <div className='flex items-center gap-3'>
        <span className='hidden text-xs text-slate-500 sm:block'>{doctor?.name}</span>
        <button type='button' onClick={onLogout} className='rounded-full bg-primary px-6 py-2 text-xs font-medium text-white transition hover:bg-blue-700'>Logout</button>
      </div>
    </header>
    {logoutError && <p role='alert' className='bg-red-50 px-4 py-2 text-center text-xs text-red-700'>{logoutError}</p>}
    <div className='sm:flex'>
      <aside className='border-b border-slate-200 bg-white sm:min-h-[calc(100vh-4rem)] sm:w-56 sm:shrink-0 sm:border-b-0 sm:border-r'>
        <nav aria-label='Doctor navigation' className='flex gap-1 overflow-x-auto p-2 sm:flex-col sm:p-3'>
          {doctorNavigation.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-md px-3 py-2.5 text-xs font-medium transition sm:text-sm ${isActive ? 'bg-blue-50 text-primary sm:border-r-2 sm:border-primary' : 'text-slate-600 hover:bg-slate-50'}`}>
              <DoctorIcon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className='min-w-0 flex-1 p-4 sm:p-6 lg:p-8'>
        <Routes>
          <Route index element={<Navigate to='/doctor/dashboard' replace />} />
          <Route path='dashboard' element={<DoctorDashboard doctor={doctor} />} />
          <Route path='appointments' element={<DoctorAppointments doctor={doctor} />} />
          <Route path='profile' element={<DoctorProfile doctor={doctor} />} />
          <Route path='*' element={<Navigate to='/doctor/dashboard' replace />} />
        </Routes>
      </main>
    </div>
    <p className='border-t border-slate-200 px-4 py-3 text-center text-[11px] text-slate-400 sm:ml-56'>Local prototype · Data is stored in this browser</p>
  </div>
)

const useDoctorAppointments = (doctorId) => {
  const [appointments, setAppointments] = useState(() => (
    getAllDemoAppointments().filter((appointment) => appointment.doctorId === doctorId)
  ))
  const [patients, setPatients] = useState(getDemoPatients)
  const refresh = useCallback(() => {
    setAppointments(getAllDemoAppointments().filter((appointment) => appointment.doctorId === doctorId))
    setPatients(getDemoPatients())
  }, [doctorId])

  useEffect(() => {
    window.addEventListener(APPOINTMENTS_CHANGE_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(APPOINTMENTS_CHANGE_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [refresh])

  return { appointments, patients, loading: false, error: '', refresh }
}

const PageTitle = ({ title, subtitle }) => (
  <div className='mb-5'>
    <h1 className='text-base font-semibold text-slate-700'>{title}</h1>
    {subtitle && <p className='mt-1 text-xs text-slate-500'>{subtitle}</p>}
  </div>
)

const StatCard = ({ title, value, icon, detail }) => (
  <article className='flex min-w-[145px] items-center gap-3 rounded-md border border-slate-200 bg-white p-4'>
    <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary'>
      <DoctorIcon name={icon} className='h-5 w-5' />
    </span>
    <div>
      <p className='text-xl font-semibold text-slate-800'>{value}</p>
      <p className='text-xs text-slate-500'>{title}</p>
      {detail && <p className='mt-0.5 text-[10px] text-slate-400'>{detail}</p>}
    </div>
  </article>
)

const getPatientName = (appointment, patients) => (
  appointment.patientName
  || patients.find((patient) => patient.email === appointment.patientEmail)?.name
  || appointment.patientEmail?.split('@')[0]
  || 'Patient'
)

const getAppointmentStatus = (appointment) => appointment.status || 'pending'

const statusClassNames = {
  pending: 'bg-amber-50 text-amber-700',
  confirmed: 'bg-blue-50 text-blue-700',
  completed: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700'
}

const DoctorAppointmentTable = ({ appointments, patients, onStatusChange }) => {
  if (!appointments.length) {
    return <p className='p-8 text-center text-sm text-slate-500'>No appointments are assigned to your account yet.</p>
  }

  return (
    <div className='overflow-x-auto'>
      <table className='w-full min-w-[760px] border-collapse text-left text-xs'>
        <thead className='bg-slate-50 text-slate-600'>
          <tr>
            <th className='px-4 py-3 font-medium'>Patient</th>
            <th className='px-4 py-3 font-medium'>Date &amp; Time</th>
            <th className='px-4 py-3 font-medium'>Fee</th>
            <th className='px-4 py-3 font-medium'>Payment</th>
            <th className='px-4 py-3 font-medium'>Status</th>
            <th className='px-4 py-3 font-medium'>Action</th>
          </tr>
        </thead>
        <tbody className='divide-y divide-slate-100'>
          {appointments.map((appointment) => {
            const patient = patients.find((item) => item.email === appointment.patientEmail)
            const status = getAppointmentStatus(appointment)
            return (
              <tr key={`${appointment.patientEmail}-${appointment.id}`} className='hover:bg-slate-50/70'>
                <td className='px-4 py-3'>
                  <div className='flex items-center gap-2'>
                    <img src={patient?.photo || assets.profile_pic} alt='' className='h-8 w-8 rounded-full bg-blue-50 object-cover' />
                    <div>
                      <p className='font-medium text-slate-700'>{getPatientName(appointment, patients)}</p>
                      <p className='text-[10px] text-slate-400'>{appointment.patientEmail}</p>
                    </div>
                  </div>
                </td>
                <td className='whitespace-nowrap px-4 py-3'>{formatAppointmentDate(appointment.date, appointment.time)}</td>
                <td className='px-4 py-3'>${appointment.fee ?? '—'}</td>
                <td className='px-4 py-3 capitalize'>{appointment.paymentStatus || 'unpaid'}</td>
                <td className='px-4 py-3'>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-medium capitalize ${statusClassNames[status] || statusClassNames.pending}`}>{status}</span>
                </td>
                <td className='px-4 py-3'>
                  {status === 'completed' || status === 'cancelled' ? (
                    <span className='text-slate-400'>—</span>
                  ) : (
                    <div className='flex gap-2'>
                      {status !== 'confirmed' && <button type='button' onClick={() => onStatusChange(appointment, 'confirmed')} className='rounded border border-blue-200 px-2.5 py-1.5 text-[10px] font-medium text-blue-700 hover:bg-blue-50'>Confirm</button>}
                      <button type='button' onClick={() => onStatusChange(appointment, 'completed')} className='rounded border border-slate-300 px-2.5 py-1.5 text-[10px] font-medium text-slate-600 hover:bg-slate-50'>Complete</button>
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

const useUpdateAppointmentStatus = (refreshAppointments) => {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const updateStatus = async (appointment, status) => {
    setMessage('')
    setError('')
    try {
      updateAnyDemoAppointment(appointment.patientEmail, appointment.id, { status })
      refreshAppointments()
      setMessage(`Appointment ${status === 'confirmed' ? 'confirmed' : 'marked completed'} in this browser.`)
    } catch (updateError) {
      setError(updateError.message)
    }
  }

  return { message, error, updateStatus }
}

const DoctorDashboard = ({ doctor }) => {
  const { appointments, patients, loading, error: loadError, refresh } = useDoctorAppointments(doctor?._id)
  const { message, error, updateStatus } = useUpdateAppointmentStatus(refresh)
  const upcoming = appointments.filter((appointment) => appointment.date >= new Date().toISOString().slice(0, 10) && getAppointmentStatus(appointment) !== 'completed' && getAppointmentStatus(appointment) !== 'cancelled')
  const uniquePatients = new Set(appointments.map((appointment) => appointment.patientEmail)).size
  const earnings = appointments.reduce((total, appointment) => (
    appointment.paymentStatus === 'paid' ? total + Number(appointment.fee || 0) : total
  ), 0)

  return (
    <section>
      <PageTitle title={`Welcome, ${doctor?.name || 'Doctor'}`} subtitle='Here is a summary of your practice.' />
      {loadError && <p role='alert' className='mb-3 text-sm text-red-600'>{loadError}</p>}
      {loading && <p className='mb-3 text-sm text-slate-500'>Loading appointments…</p>}
      <div className='flex flex-wrap gap-3'>
        <StatCard title='Total appointments' value={appointments.length} icon='calendar' />
        <StatCard title='Upcoming' value={upcoming.length} icon='dashboard' />
        <StatCard title='Patients' value={uniquePatients} icon='profile' />
        <StatCard title='Paid earnings' value={`$${earnings}`} icon='dashboard' detail='Demo payment total' />
      </div>
      <section className='mt-5 max-w-5xl overflow-hidden rounded-md border border-slate-200 bg-white'>
        <div className='flex items-center justify-between border-b border-slate-200 px-4 py-3'>
          <h2 className='text-sm font-medium text-slate-700'>Recent appointments</h2>
          <Link to='/doctor/appointments' className='text-xs font-medium text-primary hover:underline'>View all</Link>
        </div>
        <DoctorAppointmentTable appointments={appointments.slice(0, 5)} patients={patients} onStatusChange={updateStatus} />
      </section>
      {message && <p role='status' className='mt-3 text-sm text-emerald-700'>{message}</p>}
      {error && <p role='alert' className='mt-3 text-sm text-red-600'>{error}</p>}
    </section>
  )
}

const DoctorAppointments = ({ doctor }) => {
  const { appointments, patients, loading, error: loadError, refresh } = useDoctorAppointments(doctor?._id)
  const { message, error, updateStatus } = useUpdateAppointmentStatus(refresh)
  const [filter, setFilter] = useState('all')
  const visibleAppointments = appointments.filter((appointment) => (
    filter === 'all' || getAppointmentStatus(appointment) === filter
  ))

  return (
    <section>
      <PageTitle title='My Appointments' subtitle={`${appointments.length} appointment${appointments.length === 1 ? '' : 's'} assigned to your account`} />
      {loadError && <p role='alert' className='mb-3 text-sm text-red-600'>{loadError}</p>}
      {loading && <p className='mb-3 text-sm text-slate-500'>Loading appointments…</p>}
      <div className='mb-4 flex flex-wrap gap-2' aria-label='Filter appointments'>
        {['all', 'pending', 'confirmed', 'completed'].map((status) => (
          <button key={status} type='button' onClick={() => setFilter(status)} aria-pressed={filter === status} className={`rounded-full border px-4 py-2 text-xs capitalize transition ${filter === status ? 'border-primary bg-primary text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-primary'}`}>
            {status}
          </button>
        ))}
      </div>
      <div className='overflow-hidden rounded-md border border-slate-200 bg-white'>
        <DoctorAppointmentTable appointments={visibleAppointments} patients={patients} onStatusChange={updateStatus} />
      </div>
      {message && <p role='status' className='mt-3 text-sm text-emerald-700'>{message}</p>}
      {error && <p role='alert' className='mt-3 text-sm text-red-600'>{error}</p>}
    </section>
  )
}

const DoctorProfile = ({ doctor }) => (
  <section className='max-w-3xl'>
    <PageTitle title='My Profile' subtitle='Your public doctor profile and account details.' />
    {doctor ? (
      <article className='overflow-hidden rounded-md border border-slate-200 bg-white sm:flex'>
        <div className='flex min-h-64 items-end justify-center bg-[#e9edff] sm:w-64 sm:shrink-0'>
          <img src={doctor.image} alt={doctor.name} className='h-64 w-full object-contain object-bottom' />
        </div>
        <div className='flex-1 p-5 sm:p-7'>
          <h2 className='text-xl font-semibold text-slate-800'>{doctor.name}</h2>
          <p className='mt-1 text-sm text-slate-600'>{doctor.degree} · {doctor.speciality}</p>
          <span className='mt-3 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700'>{doctor.experience} experience</span>
          <dl className='mt-6 space-y-4 text-sm'>
            <div><dt className='text-xs text-slate-400'>Portal email</dt><dd className='mt-1 text-slate-700'>{doctor.email}</dd></div>
            <div><dt className='text-xs text-slate-400'>Appointment fee</dt><dd className='mt-1 text-slate-700'>${doctor.fees}</dd></div>
            <div><dt className='text-xs text-slate-400'>Address</dt><dd className='mt-1 text-slate-700'>{doctor.address?.line1}<br />{doctor.address?.line2}</dd></div>
            <div><dt className='text-xs text-slate-400'>About</dt><dd className='mt-1 leading-6 text-slate-600'>{doctor.about}</dd></div>
          </dl>
        </div>
      </article>
    ) : <p className='rounded-md border border-slate-200 bg-white p-6 text-sm text-slate-600'>The linked doctor profile could not be found.</p>}
    <p className='mt-4 text-xs leading-5 text-slate-500'>Your administrator manages your account and public doctor profile.</p>
  </section>
)

const DoctorPanel = () => {
  const [session, setSession] = useState(getCurrentDemoDoctor)
  const navigate = useNavigate()
  const location = useLocation()
  const { doctors } = useDemoDoctors()
  const doctor = doctors.find((item) => item._id === session?.doctorId)
  const [logoutError, setLogoutError] = useState('')

  if (!session) {
    return <Navigate to='/login' replace />
  }

  if (location.pathname === '/doctor/login') {
    return <Navigate to='/doctor/dashboard' replace />
  }

  const handleLogout = async () => {
    setLogoutError('')
    try {
      await logoutDemoDoctor()
      setSession(null)
      navigate('/doctor', { replace: true })
    } catch (error) {
      setLogoutError(error.message)
    }
  }

  return <DoctorLayout doctor={doctor} onLogout={handleLogout} logoutError={logoutError} />
}

export default DoctorPanel
