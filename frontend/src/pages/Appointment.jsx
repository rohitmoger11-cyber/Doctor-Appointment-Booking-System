import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../assets/assets'
import { getPatientToken } from '../context/demoAuth'
import { useDoctors } from '../context/useDoctors'

const backendUrl = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000').replace(/\/+$/, '')

const Appointment = () => {
  const { docId } = useParams()
  const navigate = useNavigate()
  const { doctors, isLoading, error: doctorsError } = useDoctors()
  const doctor = doctors.find((item) => item._id === docId)
  const relatedDoctors = doctors.filter((item) => item._id !== docId).slice(0, 5)
  const [selectedDay, setSelectedDay] = useState(0)
  const [selectedTime, setSelectedTime] = useState('9:00 am')
  const [bookingMessage, setBookingMessage] = useState('')
  const [bookedSlot, setBookedSlot] = useState('')
  const [isBooking, setIsBooking] = useState(false)

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() + index)
    return date
  })
  const timeSlots = ['8:00 am', '8:30 am', '9:00 am', '9:30 am', '10:00 am', '10:30 am', '11:00 am', '11:30 am']
  const selectedDate = days[selectedDay]
  const selectedDateKey = [selectedDate.getFullYear(), String(selectedDate.getMonth() + 1).padStart(2, '0'), String(selectedDate.getDate()).padStart(2, '0')].join('-')
  const currentSlotKey = `${doctor?._id}:${selectedDateKey}:${selectedTime}`
  const isCurrentSlotBooked = bookedSlot === currentSlotKey

  const handleBooking = async () => {
    const token = getPatientToken()
    if (!token) {
      toast.warn('Login to book appointment')
      navigate('/signup')
      return
    }

    setIsBooking(true)
    setBookingMessage('')
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/user/book-appointment`,
        { docId: doctor._id, slotDate: selectedDateKey, slotTime: selectedTime },
        { headers: { token } }
      )

      if (!data.success) {
        throw new Error(data.message || 'Unable to book this appointment.')
      }

      setBookedSlot(currentSlotKey)
      setBookingMessage(data.message || 'Appointment booked successfully.')
      toast.success(data.message || 'Appointment booked successfully.')
      navigate('/My-Appointment')
    } catch (bookingError) {
      const message = bookingError.response?.data?.message || bookingError.message || 'Unable to book this appointment.'
      setBookingMessage(message)
      toast.error(message)
    } finally {
      setIsBooking(false)
    }
  }

  if (isLoading) {
    return (
      <main className='mx-auto max-w-5xl py-20 text-center'>
        <p className='text-sm text-slate-500' role='status'>Loading doctor details...</p>
      </main>
    )
  }

  if (!doctor) {
    return (
      <main className='mx-auto max-w-5xl py-20 text-center'>
        <h1 className='text-2xl font-semibold text-slate-800'>{doctorsError ? 'Could not load this doctor' : 'Doctor not found'}</h1>
        {doctorsError && <p role='alert' className='mt-3 text-sm text-red-600'>{doctorsError}</p>}
        <Link className='mt-5 inline-flex text-sm text-primary underline' to='/doctors'>Browse doctors</Link>
      </main>
    )
  }

  return (
    <main className='mx-auto max-w-6xl pb-12'>
      <section className='grid gap-4 md:grid-cols-[minmax(230px,310px)_minmax(0,1fr)]'>
        <div className='flex aspect-[4/4.2] max-h-[390px] items-end justify-center overflow-hidden rounded-lg bg-primary md:aspect-auto md:max-h-none md:min-h-[350px]'>
          <img className='h-full w-full object-contain object-bottom' src={doctor.image} alt={doctor.name} />
        </div>

        <div className='rounded-lg border border-slate-300 p-5 sm:p-8'>
          <div className='flex flex-wrap items-center gap-2'>
            <h1 className='text-2xl font-semibold text-slate-800 sm:text-3xl'>{doctor.name}</h1>
            <img className='h-5 w-5' src={assets.verified_icon} alt='Verified doctor' />
          </div>
          <div className='mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600 sm:text-base'>
            <span>{doctor.degree} - {doctor.speciality}</span>
            <span className='rounded-full border border-slate-400 px-3 py-1 text-xs'>{doctor.experience}</span>
          </div>

          <h2 className='mt-5 flex items-center gap-2 text-sm font-semibold text-slate-800'>
            About
            <img className='h-4 w-4' src={assets.info_icon} alt='' />
          </h2>
          <p className='mt-2 max-w-4xl text-sm leading-6 text-slate-600'>{doctor.about}</p>
          <p className={`mt-3 text-sm font-medium ${doctor.available ? 'text-emerald-600' : 'text-red-600'}`}>
            {doctor.available ? 'Available for appointments' : 'Not currently accepting appointments'}
          </p>
          <p className='mt-5 text-base text-slate-600'>Appointment fee: <span className='font-semibold text-slate-800'>${doctor.fees}</span></p>
        </div>
      </section>

      <section className='mt-9 md:ml-[calc(310px+1rem)] md:max-w-4xl'>
        <h2 className='text-lg font-semibold text-slate-700'>Booking slots</h2>

        <div className='mt-5 flex snap-x snap-mandatory touch-pan-x gap-3 overflow-x-auto overscroll-x-contain pb-3' aria-label='Choose appointment day'>
          {days.map((date, index) => (
            <button
              type='button'
              key={date.toISOString()}
              aria-pressed={selectedDay === index}
              onClick={() => {
                if (selectedDay !== index) {
                  setSelectedDay(index)
                  setBookingMessage('')
                }
              }}
              className={`flex h-[106px] w-[72px] shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-full border text-sm transition ${selectedDay === index ? 'border-primary bg-primary text-white shadow-md shadow-blue-200' : 'border-slate-300 bg-white text-slate-600 hover:border-primary'}`}
            >
              <span className='font-medium'>{date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}</span>
              <span className='text-lg'>{date.getDate()}</span>
            </button>
          ))}
        </div>

        <div className='mt-3 flex snap-x snap-mandatory touch-pan-x gap-2.5 overflow-x-auto overscroll-x-contain pb-3' aria-label='Choose appointment time'>
          {timeSlots.map((time) => (
            <button
              type='button'
              key={time}
              aria-pressed={selectedTime === time}
              onClick={() => {
                if (selectedTime !== time) {
                  setSelectedTime(time)
                  setBookingMessage('')
                }
              }}
              className={`shrink-0 snap-start rounded-full border px-4 py-2 text-xs transition sm:px-5 sm:text-sm ${selectedTime === time ? 'border-primary bg-primary text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-primary'}`}
            >
              {time}
            </button>
          ))}
        </div>

        <button
          type='button'
          onClick={handleBooking}
          disabled={isCurrentSlotBooked || isBooking || !doctor.available}
          className='mt-6 min-h-12 w-full rounded-full bg-primary px-8 py-3 text-sm font-medium text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto sm:min-w-[280px]'
        >
          {isBooking ? 'Booking...' : isCurrentSlotBooked ? 'Appointment booked' : doctor.available ? 'Book an appointment' : 'Unavailable'}
        </button>
        {bookingMessage && <p className={`mt-3 text-sm ${isCurrentSlotBooked ? 'text-emerald-700' : 'text-slate-600'}`} role='status'>{bookingMessage} {!getPatientToken() && <Link className='font-medium text-primary underline' to='/login'>Log in</Link>}</p>}
      </section>

      <section className='mt-20 text-center sm:mt-24'>
        <h2 className='text-2xl font-semibold text-slate-800 sm:text-3xl'>Related Doctors</h2>
        <p className='mx-auto mt-3 max-w-md text-xs leading-5 text-slate-500'>Simply browse through our extensive list of trusted doctors.</p>
        <div className='mt-8 grid grid-cols-2 gap-3 text-left sm:grid-cols-3 sm:gap-4 lg:grid-cols-5'>
          {relatedDoctors.map((relatedDoctor) => (
            <Link to={`/appointment/${relatedDoctor._id}`} className='overflow-hidden rounded-md border border-blue-100 bg-white transition hover:-translate-y-1 hover:shadow-md' key={relatedDoctor._id}>
              <div className='flex h-40 items-end justify-center bg-[#e9edff] sm:h-44'>
                <img className='h-full w-full object-contain' src={relatedDoctor.image} alt={relatedDoctor.name} />
              </div>
              <div className='p-3'>
                <p className={`flex items-center gap-1 text-[10px] ${relatedDoctor.available ? 'text-emerald-500' : 'text-slate-400'}`}><span className={`h-1.5 w-1.5 rounded-full ${relatedDoctor.available ? 'bg-emerald-500' : 'bg-slate-400'}`} /> {relatedDoctor.available ? 'Available' : 'Unavailable'}</p>
                <h3 className='mt-1 truncate text-xs font-medium text-slate-800'>{relatedDoctor.name}</h3>
                <p className='text-[10px] text-slate-500'>{relatedDoctor.speciality}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}

export default Appointment