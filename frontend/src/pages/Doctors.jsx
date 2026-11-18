import React from 'react'
import { Link, useParams } from 'react-router-dom'
import { doctors } from '../assets/assets'

const Doctors = () => {
  const { speciality } = useParams()
  const filteredDoctors = speciality
    ? doctors.filter((doctor) => doctor.speciality.toLowerCase() === speciality.trim().toLowerCase())
    : doctors

  return (
    <main className='mx-auto min-h-[50vh] max-w-6xl pb-12'>
      <h1 className='text-lg font-medium text-slate-700 sm:text-xl'>
        {speciality ? `Doctors specializing in ${speciality}` : 'All Doctors'}
      </h1>
      <p className='mt-2 text-sm text-slate-500'>Browse our trusted doctors and choose one to book an appointment.</p>

      {filteredDoctors.length > 0 ? (
        <div className='mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5'>
          {filteredDoctors.map((doctor) => (
            <Link to={`/appointment/${doctor._id}`} className='overflow-hidden rounded-md border border-blue-100 bg-white transition hover:-translate-y-1 hover:shadow-md' key={doctor._id}>
              <div className='flex h-40 items-end justify-center bg-[#e9edff] sm:h-44'>
                <img className='h-full w-full object-contain' src={doctor.image} alt={doctor.name} />
              </div>
              <div className='p-3'>
                <p className='flex items-center gap-1 text-[10px] text-emerald-500'><span className='h-1.5 w-1.5 rounded-full bg-emerald-500' /> Available</p>
                <h2 className='mt-1 truncate text-xs font-medium text-slate-800'>{doctor.name}</h2>
                <p className='text-[10px] text-slate-500'>{doctor.speciality}</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className='mt-10 rounded-md bg-slate-50 p-5 text-sm text-slate-600'>No doctors are currently listed for this speciality.</p>
      )}
    </main>
  )
}

export default Doctors