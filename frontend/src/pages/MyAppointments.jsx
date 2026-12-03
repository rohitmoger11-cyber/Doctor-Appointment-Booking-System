import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCurrentDemoUser } from '../context/demoAuth'
import { APPOINTMENTS_CHANGE_EVENT, cancelDemoAppointment, getDemoAppointments, updateDemoAppointment } from '../context/demoAppointments'

const MyAppointments = () => {
  const user = getCurrentDemoUser()
  const userEmail = user?.email
  const userRole = user?.role
  const [appointments, setAppointments] = useState(() => (
    user && user.role !== 'doctor' && user.role !== 'admin'
      ? getDemoAppointments(user.email)
      : []
  ))
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const refreshAppointments = useCallback(() => {
    if (!userEmail || userRole === 'doctor' || userRole === 'admin') {
      setAppointments([])
      return
    }

    setAppointments(getDemoAppointments(userEmail))
  }, [userEmail, userRole])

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

  return (
    <main className='mx-auto min-h-[65vh] max-w-6xl pb-16 pt-8 sm:pt-12'>
      <h1 className='border-b border-slate-300 pb-4 text-2xl font-semibold text-slate-700 sm:text-3xl'>My Appointments</h1>

      {!user || user.role === 'doctor' || user.role === 'admin' ? (
        <div className='py-16 text-center'>
          <p className='text-slate-600'>Log in to view and manage your appointments.</p>
          <Link className='mt-5 inline-flex rounded-full bg-primary px-7 py-3 text-sm font-medium text-white hover:bg-blue-700' to='/login'>Log in</Link>
        </div>
      ) : appointments.length === 0 ? (
        <div className='py-16 text-center'>
          <p className='text-slate-600'>You don’t have any appointments yet.</p>
          <Link className='mt-5 inline-flex rounded-full bg-primary px-7 py-3 text-sm font-medium text-white hover:bg-blue-700' to='/doctors'>Browse doctors</Link>
        </div>
      ) : (
        <div>
          {appointments.map((appointment) => (
            <article className='grid gap-5 border-b border-slate-300 py-6 sm:grid-cols-[144px_minmax(0,1fr)_220px] sm:items-center sm:gap-6 sm:py-8' key={appointment.id}>
              <img className='h-40 w-36 rounded-sm bg-blue-50 object-contain sm:h-44 sm:w-36' src={appointment.doctorImage} alt={appointment.doctorName} />

              <div className='min-w-0 text-sm text-slate-600 sm:text-base'>
                <h2 className='text-lg font-semibold text-slate-800 sm:text-xl'>{appointment.doctorName}</h2>
                <p className='mt-1 text-slate-600'>{appointment.speciality}</p>
                <h3 className='mt-4 font-medium text-slate-700'>Address:</h3>
                <p className='mt-1 max-w-md text-slate-600'>
                  {appointment.doctorAddress?.line1}<br />
                  {appointment.doctorAddress?.line2}
                </p>
                <p className='mt-3'><span className='font-medium text-slate-700'>Date &amp; Time:</span> {new Date(`${appointment.date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} | {appointment.time}</p>
                <p className='mt-2 capitalize'><span className='font-medium text-slate-700'>Status:</span> {appointment.status || 'pending'}</p>
              </div>

              <div className='flex flex-col gap-3 sm:items-stretch'>
                {appointment.paymentStatus === 'paid' ? (
                  <button type='button' disabled className='min-h-11 rounded-sm bg-primary px-5 text-sm font-medium text-white opacity-75'>Paid</button>
                ) : (
                  <button type='button' onClick={() => handlePayment(appointment)} className='min-h-11 rounded-sm bg-primary px-5 text-sm font-medium text-white transition hover:bg-blue-700'>Pay here (${appointment.fee})</button>
                )}
                <button type='button' onClick={() => handleCancel(appointment)} className='min-h-11 rounded-sm border border-slate-300 px-5 text-sm text-slate-600 transition hover:border-red-400 hover:text-red-600'>Cancel appointment</button>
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