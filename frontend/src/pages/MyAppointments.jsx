import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCurrentDemoUser } from '../context/demoAuth'
import { APPOINTMENTS_CHANGE_EVENT, cancelDemoAppointment, getDemoAppointments, updateDemoAppointment } from '../context/demoAppointments'

const MyAppointments = () => {
  const user = getCurrentDemoUser()
  const [appointments, setAppointments] = useState(() => user ? getDemoAppointments(user.email) : [])
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!user) return undefined

    const refreshAppointments = (event) => {
      if (!event.detail || event.detail.email === user.email) {
        setAppointments(getDemoAppointments(user.email))
      }
    }

    window.addEventListener(APPOINTMENTS_CHANGE_EVENT, refreshAppointments)
    return () => window.removeEventListener(APPOINTMENTS_CHANGE_EVENT, refreshAppointments)
  }, [user?.email])

  const handleCancel = (id) => {
    setAppointments(cancelDemoAppointment(id))
    setStatus('Appointment cancelled.')
  }

  const handlePayment = (id) => {
    setAppointments(updateDemoAppointment(id, { paymentStatus: 'paid' }))
    setStatus('Demo payment marked as paid. Connect a payment provider to process real payments.')
  }

  return (
    <main className='mx-auto min-h-[65vh] max-w-6xl pb-16 pt-8 sm:pt-12'>
      <h1 className='border-b border-slate-300 pb-4 text-2xl font-semibold text-slate-700 sm:text-3xl'>My Appointments</h1>

      {!user ? (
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
              </div>

              <div className='flex flex-col gap-3 sm:items-stretch'>
                {appointment.paymentStatus === 'paid' ? (
                  <button type='button' disabled className='min-h-11 rounded-sm bg-primary px-5 text-sm font-medium text-white opacity-75'>Paid</button>
                ) : (
                  <button type='button' onClick={() => handlePayment(appointment.id)} className='min-h-11 rounded-sm bg-primary px-5 text-sm font-medium text-white transition hover:bg-blue-700'>Pay here (${appointment.fee})</button>
                )}
                <button type='button' onClick={() => handleCancel(appointment.id)} className='min-h-11 rounded-sm border border-slate-300 px-5 text-sm text-slate-600 transition hover:border-red-400 hover:text-red-600'>Cancel appointment</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {status && <p className='mt-4 text-sm text-slate-600' role='status'>{status}</p>}
    </main>
  )
}

export default MyAppointments