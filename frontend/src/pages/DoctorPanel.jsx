import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { assets } from '../assets/assets'
import { getAllDemoAppointments, updateAnyDemoAppointment } from '../context/demoAppointments'
import { getDemoPatients } from '../context/demoAuth'
import { getCurrentDemoDoctor, loginDemoDoctor, logoutDemoDoctor } from '../context/demoDoctorAuth'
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

const DoctorLogin = ({ onLogin }) => {
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')
    const formData = new FormData(event.currentTarget)
    try {
      loginDemoDoctor(formData.get('email'), formData.get('password'))
      onLogin()
    } catch (loginError) {
      setError(loginError.message)
    }
  }

  return (
    <main className='flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10'>
      <section className='w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9'>
        <Link to='/' className='inline-flex items-center gap-2'>
          <img className='w-36' src={assets.logo} alt='HealthHub' />
          <span className='rounded-full border border-slate-300 px-2 py-0.5 text-[10px] text-slate-600'>Doctor</span>
        </Link>
        <h1 className='mt-8 text-2xl font-semibold text-slate-800'>Doctor portal</h1>
        <p className='mt-2 text-sm text-slate-500'>Sign in to manage your appointments and profile.</p>
        <form className='mt-7 space-y-4' onSubmit={handleSubmit}>
          <label className='block text-sm font-medium text-slate-700' htmlFor='doctor-login-email'>
            Email
            <input id='doctor-login-email' name='email' type='email' autoComplete='username' required className='mt-1.5 h-11 w-full rounded-md border border-slate-300 px-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-blue-100' />
          </label>
          <label className='block text-sm font-medium text-slate-700' htmlFor='doctor-login-password'>
            Password
            <span className='relative mt-1.5 block'>
              <input id='doctor-login-password' name='password' type={showPassword ? 'text' : 'password'} autoComplete='current-password' required className='h-11 w-full rounded-md border border-slate-300 px-3 pr-11 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-blue-100' />
              <button type='button' onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className='absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 hover:text-slate-700'>
                {showPassword ? (
                  <svg className='h-5 w-5' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' aria-hidden='true'><path d='M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z' /><circle cx='12' cy='12' r='3' /></svg>
                ) : (
                  <svg className='h-5 w-5' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' aria-hidden='true'><path d='M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a14.8 14.8 0 0 1-3 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 4-.8' /></svg>
                )}
              </button>
            </span>
          </label>
          <button type='submit' className='min-h-11 w-full rounded-md bg-primary px-4 text-sm font-medium text-white transition hover:bg-blue-700'>Login</button>
          {error && <p role='alert' className='text-sm text-red-600'>{error}</p>}
        </form>
        <div className='mt-5 rounded-md bg-blue-50 p-3 text-xs leading-5 text-slate-600'>
          Demo login: <span className='font-medium'>doctor@gmail.com</span> / <span className='font-medium'>doctor</span>
        </div>
        <p className='mt-4 text-xs leading-5 text-amber-700'>Demo only: this login is checked in the browser and is not secure. Replace it with backend authentication before deployment.</p>
        <Link to='/login' className='mt-6 inline-flex text-sm font-medium text-primary hover:underline'>← Back to patient login</Link>
      </section>
    </main>
  )
}

const DoctorLayout = ({ doctor, onLogout }) => (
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
    <p className='border-t border-slate-200 px-4 py-3 text-center text-[11px] text-slate-400 sm:ml-56'>Demo doctor portal · Data is stored only in this browser</p>
  </div>
)

const useDoctorAppointments = (doctorId) => {
  const [allAppointments, setAllAppointments] = useState(getAllDemoAppointments)
  const [patients, setPatients] = useState(getDemoPatients)

  useEffect(() => {
    const refreshAppointments = () => setAllAppointments(getAllDemoAppointments())
    const refreshPatients = () => setPatients(getDemoPatients())
    const refreshStorage = () => {
      refreshAppointments()
      refreshPatients()
    }

    window.addEventListener('healthhub:appointments-change', refreshAppointments)
    window.addEventListener('healthhub:auth-change', refreshPatients)
    window.addEventListener('storage', refreshStorage)
    return () => {
      window.removeEventListener('healthhub:appointments-change', refreshAppointments)
      window.removeEventListener('healthhub:auth-change', refreshPatients)
      window.removeEventListener('storage', refreshStorage)
    }
  }, [])

  return {
    appointments: allAppointments.filter((appointment) => appointment.doctorId === doctorId),
    patients
  }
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
  patients.find((patient) => patient.email === appointment.patientEmail)?.name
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

const useUpdateAppointmentStatus = () => {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const updateStatus = (appointment, status) => {
    setMessage('')
    setError('')
    try {
      updateAnyDemoAppointment(appointment.patientEmail, appointment.id, { status })
      setMessage(`Appointment ${status}.`)
    } catch (updateError) {
      setError(updateError.message)
    }
  }

  return { message, error, updateStatus }
}

const DoctorDashboard = ({ doctor }) => {
  const { appointments, patients } = useDoctorAppointments(doctor?._id)
  const { message, error, updateStatus } = useUpdateAppointmentStatus()
  const upcoming = appointments.filter((appointment) => appointment.date >= new Date().toISOString().slice(0, 10) && getAppointmentStatus(appointment) !== 'completed' && getAppointmentStatus(appointment) !== 'cancelled')
  const uniquePatients = new Set(appointments.map((appointment) => appointment.patientEmail)).size
  const earnings = appointments.reduce((total, appointment) => (
    appointment.paymentStatus === 'paid' ? total + Number(appointment.fee || 0) : total
  ), 0)

  return (
    <section>
      <PageTitle title={`Welcome, ${doctor?.name || 'Doctor'}`} subtitle='Here is a summary of your practice.' />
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
  const { appointments, patients } = useDoctorAppointments(doctor?._id)
  const { message, error, updateStatus } = useUpdateAppointmentStatus()
  const [filter, setFilter] = useState('all')
  const visibleAppointments = appointments.filter((appointment) => (
    filter === 'all' || getAppointmentStatus(appointment) === filter
  ))

  return (
    <section>
      <PageTitle title='My Appointments' subtitle={`${appointments.length} appointment${appointments.length === 1 ? '' : 's'} assigned to your account`} />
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
    <PageTitle title='My Profile' subtitle='Your public doctor profile and demo account details.' />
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
            <div><dt className='text-xs text-slate-400'>Portal email</dt><dd className='mt-1 text-slate-700'>doctor@gmail.com</dd></div>
            <div><dt className='text-xs text-slate-400'>Appointment fee</dt><dd className='mt-1 text-slate-700'>${doctor.fees}</dd></div>
            <div><dt className='text-xs text-slate-400'>Address</dt><dd className='mt-1 text-slate-700'>{doctor.address?.line1}<br />{doctor.address?.line2}</dd></div>
            <div><dt className='text-xs text-slate-400'>About</dt><dd className='mt-1 leading-6 text-slate-600'>{doctor.about}</dd></div>
          </dl>
        </div>
      </article>
    ) : <p className='rounded-md border border-slate-200 bg-white p-6 text-sm text-slate-600'>The linked doctor profile could not be found.</p>}
    <p className='mt-4 text-xs leading-5 text-amber-700'>Profile editing and secure doctor accounts will be available after backend authentication is connected.</p>
  </section>
)

const DoctorPanel = () => {
  const [session, setSession] = useState(getCurrentDemoDoctor)
  const navigate = useNavigate()
  const location = useLocation()
  const doctors = useDemoDoctors()
  const doctor = doctors.find((item) => item._id === session?.doctorId)

  if (!session) {
    return <DoctorLogin onLogin={() => { setSession(getCurrentDemoDoctor()); navigate('/doctor/dashboard', { replace: true }) }} />
  }

  if (location.pathname === '/doctor/login') {
    return <Navigate to='/doctor/dashboard' replace />
  }

  const handleLogout = () => {
    logoutDemoDoctor()
    setSession(null)
    navigate('/doctor', { replace: true })
  }

  return <DoctorLayout doctor={doctor} onLogout={handleLogout} />
}

export default DoctorPanel
