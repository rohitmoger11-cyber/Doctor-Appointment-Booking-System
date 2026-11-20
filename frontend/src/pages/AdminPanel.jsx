import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { assets, specialityData } from '../assets/assets'
import { cancelAnyDemoAppointment, getAllDemoAppointments } from '../context/demoAppointments'
import { getDemoPatients } from '../context/demoAuth'
import { addDemoDoctor, removeDemoDoctor, useDemoDoctors } from '../context/demoDoctors'
import { isDemoAdminAuthenticated, loginDemoAdmin, logoutDemoAdmin } from '../context/demoAdminAuth'

const navigation = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/admin/appointments', label: 'Appointments', icon: 'calendar' },
  { to: '/admin/add-doctor', label: 'Add Doctor', icon: 'add' },
  { to: '/admin/doctors', label: 'Doctors List', icon: 'doctors' },
  { to: '/admin/patients', label: 'Patients', icon: 'patients' }
]

const iconPaths = {
  dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
  calendar: 'M7 2v4 M17 2v4 M3 9h18 M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  add: 'M12 5v14 M5 12h14 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  doctors: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M20 8v6 M17 11h6',
  patients: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M20 8v6 M17 11h6'
}

const Icon = ({ name, className = 'h-4 w-4' }) => (
  <svg className={className} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
    <path d={iconPaths[name]} />
  </svg>
)

const formatDateTime = (date, time) => {
  if (!date) return time || '—'
  const parsedDate = new Date(`${date}T00:00:00`)
  if (Number.isNaN(parsedDate.getTime())) return `${date}${time ? `, ${time}` : ''}`
  const formattedDate = parsedDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  return `${formattedDate}${time ? `, ${time}` : ''}`
}

const calculateAge = (birthday) => {
  if (!birthday) return '—'
  const birthDate = new Date(`${birthday}T00:00:00`)
  if (Number.isNaN(birthDate.getTime())) return '—'
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  if (today.getMonth() < birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())) age -= 1
  return age >= 0 ? age : '—'
}

const patientName = (appointment, patients) => (
  patients.find((patient) => patient.email === appointment.patientEmail)?.name
  || appointment.patientEmail?.split('@')[0]
  || 'Patient'
)

const AdminLogin = ({ onLogin }) => {
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    const formData = new FormData(event.currentTarget)

    try {
      loginDemoAdmin(formData.get('email'), formData.get('password'))
      onLogin()
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className='flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10'>
      <section className='w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9'>
        <Link to='/' className='inline-flex items-center gap-2'>
          <img className='w-36' src={assets.logo} alt='HealthHub' />
          <span className='rounded-full border border-slate-300 px-2 py-0.5 text-[10px] text-slate-600'>Admin</span>
        </Link>
        <h1 className='mt-8 text-2xl font-semibold text-slate-800'>Admin login</h1>
        <p className='mt-2 text-sm text-slate-500'>Sign in to manage doctors and appointments.</p>

        <form className='mt-7 space-y-4' onSubmit={handleSubmit}>
          <label className='block text-sm font-medium text-slate-700' htmlFor='admin-email'>
            Email
            <input id='admin-email' name='email' type='email' autoComplete='username' required className='mt-1.5 h-11 w-full rounded-md border border-slate-300 px-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-blue-100' />
          </label>
          <label className='block text-sm font-medium text-slate-700' htmlFor='admin-password'>
            Password
            <input id='admin-password' name='password' type='password' autoComplete='current-password' required className='mt-1.5 h-11 w-full rounded-md border border-slate-300 px-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-blue-100' />
          </label>
          <button type='submit' disabled={submitting} className='min-h-11 w-full rounded-md bg-primary px-4 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60'>
            {submitting ? 'Signing in…' : 'Login'}
          </button>
          {error && <p className='text-sm text-red-600' role='alert'>{error}</p>}
        </form>

        <div className='mt-5 rounded-md bg-blue-50 p-3 text-xs leading-5 text-slate-600'>
          Demo login: <span className='font-medium'>admin@gmail.com</span> / <span className='font-medium'>admin</span>
        </div>
        <p className='mt-4 text-xs leading-5 text-amber-700'>
          Demo only: this login is checked in the browser and is not secure. Replace it with backend authentication before deployment.
        </p>
        <Link to='/' className='mt-6 inline-flex text-sm font-medium text-primary hover:underline'>← Back to HealthHub</Link>
      </section>
    </main>
  )
}

const AdminLayout = ({ onLogout }) => (
  <div className='min-h-screen bg-[#f7f8fc] text-slate-700'>
    <header className='flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-7'>
      <Link to='/admin/dashboard' className='flex items-center gap-2'>
        <img className='w-32 sm:w-36' src={assets.logo} alt='HealthHub' />
        <span className='rounded-full border border-slate-300 px-2 py-0.5 text-[10px] text-slate-600'>Admin</span>
      </Link>
      <button type='button' onClick={onLogout} className='rounded-full bg-primary px-6 py-2 text-xs font-medium text-white transition hover:bg-blue-700'>
        Logout
      </button>
    </header>

    <div className='sm:flex'>
      <aside className='border-b border-slate-200 bg-white sm:min-h-[calc(100vh-4rem)] sm:w-56 sm:shrink-0 sm:border-b-0 sm:border-r'>
        <nav aria-label='Admin navigation' className='flex gap-1 overflow-x-auto p-2 sm:flex-col sm:gap-1 sm:p-3'>
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-md px-3 py-2.5 text-xs font-medium transition sm:text-sm ${isActive ? 'bg-blue-50 text-primary sm:border-r-2 sm:border-primary sm:bg-blue-50' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <Icon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className='min-w-0 flex-1 p-4 sm:p-6 lg:p-8'>
        <Routes>
          <Route index element={<Navigate to='/admin/dashboard' replace />} />
          <Route path='dashboard' element={<AdminDashboard />} />
          <Route path='appointments' element={<AdminAppointments />} />
          <Route path='add-doctor' element={<AddDoctor />} />
          <Route path='doctors' element={<AdminDoctors />} />
          <Route path='patients' element={<AdminPatients />} />
          <Route path='*' element={<Navigate to='/admin/dashboard' replace />} />
        </Routes>
      </main>
    </div>
    <p className='border-t border-slate-200 px-4 py-3 text-center text-[11px] text-slate-400 sm:ml-56'>
      Demo admin panel · Data is stored only in this browser
    </p>
  </div>
)

const useAdminData = () => {
  const [appointments, setAppointments] = useState(getAllDemoAppointments)
  const [patients, setPatients] = useState(getDemoPatients)

  useEffect(() => {
    const refreshAppointments = () => setAppointments(getAllDemoAppointments())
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

  return { appointments, patients, setAppointments }
}

const StatCard = ({ label, value, icon }) => (
  <article className='flex min-w-0 items-center gap-3 rounded-md border border-slate-200 bg-white p-4 sm:min-w-44'>
    <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary'>
      <Icon name={icon} className='h-5 w-5' />
    </span>
    <div>
      <p className='text-xl font-semibold text-slate-800'>{value}</p>
      <p className='text-xs text-slate-500'>{label}</p>
    </div>
  </article>
)

const PageTitle = ({ children }) => <h1 className='mb-5 text-base font-semibold text-slate-700'>{children}</h1>

const AppointmentRows = ({ appointments, patients, onCancel, compact = false }) => {
  if (!appointments.length) {
    return <p className='p-6 text-center text-sm text-slate-500'>No appointments yet. New demo bookings will appear here.</p>
  }

  if (compact) {
    return (
      <ul className='divide-y divide-slate-100'>
        {appointments.map((appointment) => (
          <li key={`${appointment.patientEmail}-${appointment.id}`} className='flex items-center gap-3 px-4 py-3'>
            <img className='h-9 w-9 rounded-full bg-blue-50 object-cover' src={patients.find((patient) => patient.email === appointment.patientEmail)?.photo || assets.profile_pic} alt='' />
            <div className='min-w-0 flex-1'>
              <p className='truncate text-xs font-medium text-slate-700'>{patientName(appointment, patients)}</p>
              <p className='text-[11px] text-slate-500'>Booking on {formatDateTime(appointment.date, appointment.time)}</p>
            </div>
            <button type='button' onClick={() => onCancel(appointment)} aria-label={`Cancel appointment for ${patientName(appointment, patients)}`} className='flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-50 text-sm text-red-400 hover:bg-red-100'>×</button>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className='overflow-x-auto'>
      <table className='w-full min-w-[790px] border-collapse text-left text-xs'>
        <thead className='bg-slate-50 text-slate-600'>
          <tr>
            <th className='px-4 py-3 font-medium'>#</th>
            <th className='px-4 py-3 font-medium'>Patient</th>
            <th className='px-4 py-3 font-medium'>Department</th>
            <th className='px-4 py-3 font-medium'>Age</th>
            <th className='px-4 py-3 font-medium'>Date &amp; Time</th>
            <th className='px-4 py-3 font-medium'>Doctor</th>
            <th className='px-4 py-3 font-medium'>Fees</th>
            <th className='px-4 py-3 font-medium'><span className='sr-only'>Actions</span></th>
          </tr>
        </thead>
        <tbody className='divide-y divide-slate-100'>
          {appointments.map((appointment, index) => {
            const patient = patients.find((item) => item.email === appointment.patientEmail)
            return (
              <tr key={`${appointment.patientEmail}-${appointment.id}`} className='hover:bg-slate-50/70'>
                <td className='px-4 py-3 text-slate-500'>{index + 1}</td>
                <td className='px-4 py-3'>
                  <div className='flex items-center gap-2'>
                    <img className='h-8 w-8 rounded-full bg-blue-50 object-cover' src={patient?.photo || assets.profile_pic} alt='' />
                    <span className='whitespace-nowrap font-medium text-slate-700'>{patientName(appointment, patients)}</span>
                  </div>
                </td>
                <td className='px-4 py-3'>{appointment.speciality || '—'}</td>
                <td className='px-4 py-3'>{calculateAge(patient?.birthday)}</td>
                <td className='whitespace-nowrap px-4 py-3'>{formatDateTime(appointment.date, appointment.time)}</td>
                <td className='px-4 py-3'>
                  <div className='flex items-center gap-2 whitespace-nowrap'>
                    <img className='h-7 w-7 rounded-full bg-blue-50 object-cover' src={appointment.doctorImage || assets.profile_pic} alt='' />
                    {appointment.doctorName || 'Doctor'}
                  </div>
                </td>
                <td className='px-4 py-3'>${appointment.fee ?? '—'}</td>
                <td className='px-4 py-3'>
                  <button type='button' onClick={() => onCancel(appointment)} aria-label={`Cancel appointment for ${patientName(appointment, patients)}`} className='flex h-7 w-7 items-center justify-center rounded-full bg-red-50 text-sm text-red-400 hover:bg-red-100'>×</button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

const AdminDashboard = () => {
  const doctorList = useDemoDoctors()
  const { appointments, patients, setAppointments } = useAdminData()
  const [error, setError] = useState('')

  const cancelAppointment = (appointment) => {
    setError('')
    try {
      cancelAnyDemoAppointment(appointment.patientEmail, appointment.id)
      setAppointments(getAllDemoAppointments())
    } catch (cancelError) {
      setError(cancelError.message)
    }
  }

  return (
    <section>
      <PageTitle>Dashboard</PageTitle>
      <div className='flex flex-wrap gap-3'>
        <StatCard label='Doctors' value={doctorList.length} icon='doctors' />
        <StatCard label='Appointments' value={appointments.length} icon='calendar' />
        <StatCard label='Patients' value={patients.length} icon='patients' />
      </div>
      <section className='mt-5 max-w-3xl overflow-hidden rounded-md border border-slate-200 bg-white'>
        <h2 className='flex items-center gap-2 border-b border-slate-200 px-4 py-3 text-sm font-medium text-slate-700'>
          <Icon name='calendar' className='h-4 w-4 text-primary' />
          Latest Appointments
        </h2>
        <AppointmentRows appointments={appointments.slice(0, 5)} patients={patients} onCancel={cancelAppointment} compact />
      </section>
      {error && <p role='alert' className='mt-3 text-sm text-red-600'>{error}</p>}
    </section>
  )
}

const AdminAppointments = () => {
  const { appointments, patients, setAppointments } = useAdminData()
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const cancelAppointment = (appointment) => {
    setStatus('')
    setError('')
    try {
      cancelAnyDemoAppointment(appointment.patientEmail, appointment.id)
      setAppointments(getAllDemoAppointments())
      setStatus('Appointment cancelled.')
    } catch (cancelError) {
      setError(cancelError.message)
    }
  }

  return (
    <section>
      <PageTitle>All Appointments</PageTitle>
      <div className='min-h-72 overflow-hidden rounded-md border border-slate-200 bg-white'>
        <AppointmentRows appointments={appointments} patients={patients} onCancel={cancelAppointment} />
      </div>
      {status && <p role='status' className='mt-3 text-sm text-emerald-700'>{status}</p>}
      {error && <p role='alert' className='mt-3 text-sm text-red-600'>{error}</p>}
    </section>
  )
}

const FormField = ({ label, htmlFor, children, className = '' }) => (
  <label className={`block text-xs font-medium text-slate-600 ${className}`} htmlFor={htmlFor}>
    {label}
    {children}
  </label>
)

const inputClass = 'mt-1.5 h-10 w-full rounded-sm border border-slate-300 px-3 text-xs font-normal text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-blue-100'

const AddDoctor = () => {
  const [image, setImage] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleImageChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file for the doctor picture.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Choose an image smaller than 2 MB for this browser demo.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => setImage(typeof reader.result === 'string' ? reader.result : '')
    reader.onerror = () => setError('The selected image could not be read.')
    reader.readAsDataURL(file)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setStatus('')
    const formData = new FormData(event.currentTarget)

    try {
      addDemoDoctor({
        name: `Dr. ${String(formData.get('name')).trim()}`,
        email: String(formData.get('email')).trim(),
        image: image || assets.profile_pic,
        speciality: String(formData.get('speciality')),
        degree: String(formData.get('degree')).trim(),
        experience: String(formData.get('experience')),
        fees: Number(formData.get('fees')),
        about: String(formData.get('about')).trim(),
        address: {
          line1: String(formData.get('address1')).trim(),
          line2: String(formData.get('address2')).trim()
        }
      })
      event.currentTarget.reset()
      setImage('')
      setStatus('Doctor added to the demo directory.')
    } catch (saveError) {
      setError(saveError.message || 'The doctor could not be saved in this browser.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section>
      <PageTitle>Add Doctor</PageTitle>
      <form onSubmit={handleSubmit} className='max-w-3xl rounded-md border border-slate-200 bg-white p-5 sm:p-7'>
        <div className='mb-5 flex items-center gap-3'>
          <label htmlFor='doctor-image' className='flex h-14 w-14 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-slate-100 text-slate-400' title='Upload doctor picture'>
            {image ? <img src={image} alt='Doctor preview' className='h-full w-full object-cover' /> : <Icon name='doctors' className='h-6 w-6' />}
          </label>
          <div>
            <label htmlFor='doctor-image' className='cursor-pointer text-xs font-medium text-slate-600'>Upload doctor picture</label>
            <p className='mt-1 text-[11px] text-slate-400'>PNG or JPG, up to 2 MB</p>
            <input id='doctor-image' type='file' accept='image/*' onChange={handleImageChange} className='sr-only' />
          </div>
        </div>

        <div className='grid gap-x-5 gap-y-4 sm:grid-cols-2'>
          <FormField label='Doctor name' htmlFor='doctor-name'>
            <input id='doctor-name' name='name' required maxLength={70} placeholder='Name' className={inputClass} />
          </FormField>
          <FormField label='Speciality' htmlFor='doctor-speciality'>
            <select id='doctor-speciality' name='speciality' required defaultValue={specialityData[0].speciality} className={inputClass}>
              {specialityData.map((item) => <option key={item.speciality}>{item.speciality}</option>)}
            </select>
          </FormField>
          <FormField label='Doctor email' htmlFor='doctor-email'>
            <input id='doctor-email' name='email' type='email' required placeholder='Email' className={inputClass} />
          </FormField>
          <FormField label='Education' htmlFor='doctor-degree'>
            <input id='doctor-degree' name='degree' required placeholder='e.g. MBBS, MD' className={inputClass} />
          </FormField>
          <FormField label='Experience' htmlFor='doctor-experience'>
            <select id='doctor-experience' name='experience' required defaultValue='1 Year' className={inputClass}>
              {['1 Year', '2 Years', '3 Years', '4 Years', '5 Years', '10+ Years'].map((experience) => <option key={experience}>{experience}</option>)}
            </select>
          </FormField>
          <FormField label='Fees ($)' htmlFor='doctor-fees'>
            <input id='doctor-fees' name='fees' type='number' min='0' step='1' required placeholder='Appointment fee' className={inputClass} />
          </FormField>
          <FormField label='Address line 1' htmlFor='doctor-address1'>
            <input id='doctor-address1' name='address1' required placeholder='Address 1' className={inputClass} />
          </FormField>
          <FormField label='Address line 2' htmlFor='doctor-address2'>
            <input id='doctor-address2' name='address2' required placeholder='Address 2' className={inputClass} />
          </FormField>
        </div>
        <FormField label='About doctor' htmlFor='doctor-about' className='mt-4'>
          <textarea id='doctor-about' name='about' required rows={4} maxLength={1000} placeholder='Write about the doctor' className='mt-1.5 w-full resize-y rounded-sm border border-slate-300 p-3 text-xs font-normal text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-blue-100' />
        </FormField>
        <p className='mt-3 text-[11px] leading-5 text-amber-700'>Demo mode: doctor details are saved in this browser only. Account passwords are not collected or stored.</p>
        <button type='submit' disabled={submitting} className='mt-5 min-h-10 rounded-full bg-primary px-7 text-xs font-medium text-white transition hover:bg-blue-700 disabled:opacity-60'>
          {submitting ? 'Adding…' : 'Add doctor'}
        </button>
        {status && <p role='status' className='mt-3 text-sm text-emerald-700'>{status}</p>}
        {error && <p role='alert' className='mt-3 text-sm text-red-600'>{error}</p>}
      </form>
    </section>
  )
}

const AdminDoctors = () => {
  const doctorList = useDemoDoctors()
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  const handleRemove = (doctor) => {
    setError('')
    setStatus('')
    try {
      removeDemoDoctor(doctor._id)
      setStatus(`${doctor.name} removed from the demo directory.`)
    } catch (removeError) {
      setError(removeError.message)
    }
  }

  return (
    <section>
      <PageTitle>All Doctors ({doctorList.length})</PageTitle>
      {status && <p role='status' className='mb-3 text-sm text-emerald-700'>{status}</p>}
      {error && <p role='alert' className='mb-3 text-sm text-red-600'>{error}</p>}
      <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'>
        {doctorList.map((doctor) => (
          <article key={doctor._id} className='overflow-hidden rounded-md border border-blue-100 bg-white'>
            <div className='flex h-36 items-end justify-center bg-[#e9edff] sm:h-40'>
              <img src={doctor.image} alt={doctor.name} className='h-full w-full object-contain' />
            </div>
            <div className='p-3'>
              <h2 className='truncate text-xs font-medium text-slate-800'>{doctor.name}</h2>
              <p className='truncate text-[11px] text-slate-500'>{doctor.speciality}</p>
              <p className='mt-1 text-[11px] text-slate-500'>${doctor.fees} · {doctor.experience}</p>
              {doctor.isDemoAdded && (
                <button type='button' onClick={() => handleRemove(doctor)} className='mt-2 text-xs font-medium text-red-600 hover:underline'>
                  Remove doctor
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

const AdminPatients = () => {
  const [patients, setPatients] = useState(getDemoPatients)

  useEffect(() => {
    const refresh = () => setPatients(getDemoPatients())
    window.addEventListener('healthhub:auth-change', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('healthhub:auth-change', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  return (
    <section>
      <PageTitle>Patients ({patients.length})</PageTitle>
      <div className='overflow-x-auto rounded-md border border-slate-200 bg-white'>
        {patients.length ? (
          <table className='w-full min-w-[620px] border-collapse text-left text-xs'>
            <thead className='bg-slate-50 text-slate-600'>
              <tr>
                <th className='px-4 py-3 font-medium'>Patient</th>
                <th className='px-4 py-3 font-medium'>Email</th>
                <th className='px-4 py-3 font-medium'>Age</th>
                <th className='px-4 py-3 font-medium'>Phone</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-slate-100'>
              {patients.map((patient) => (
                <tr key={patient.email}>
                  <td className='px-4 py-3'>
                    <div className='flex items-center gap-2'>
                      <img src={patient.photo || assets.profile_pic} alt='' className='h-8 w-8 rounded-full bg-blue-50 object-cover' />
                      <span className='font-medium text-slate-700'>{patient.name || 'Patient'}</span>
                    </div>
                  </td>
                  <td className='px-4 py-3'>{patient.email}</td>
                  <td className='px-4 py-3'>{calculateAge(patient.birthday)}</td>
                  <td className='px-4 py-3'>{patient.phone || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className='p-6 text-sm text-slate-500'>No demo patient accounts yet.</p>}
      </div>
      <p className='mt-3 text-xs text-slate-400'>Patient account data is read from this browser’s demo accounts.</p>
    </section>
  )
}

const AdminPanel = () => {
  const [authenticated, setAuthenticated] = useState(isDemoAdminAuthenticated)
  const navigate = useNavigate()
  const location = useLocation()

  if (!authenticated) {
    return <AdminLogin onLogin={() => { setAuthenticated(true); navigate('/admin/dashboard', { replace: true }) }} />
  }

  if (location.pathname === '/admin/login') {
    return <Navigate to='/admin/dashboard' replace />
  }

  const handleLogout = () => {
    logoutDemoAdmin()
    setAuthenticated(false)
    navigate('/admin', { replace: true })
  }

  return <AdminLayout onLogout={handleLogout} />
}

export default AdminPanel
