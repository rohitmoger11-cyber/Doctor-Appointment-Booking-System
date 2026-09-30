import React from 'react'
import { Link } from 'react-router-dom'
import { specialityData } from '../assets/assets'

const SpecialityMenu = () => {
  return (
    <section className='mx-auto max-w-3xl py-16 text-center sm:py-20'>
      <h2 className='text-2xl font-semibold text-slate-800 sm:text-3xl'>Find by Speciality</h2>
      <p className='mx-auto mt-3 max-w-md text-xs leading-5 text-slate-500'>Simply browse through our extensive list of trusted doctors, schedule your appointment hassle-free.</p>
      <div className='mt-8 grid grid-cols-3 gap-x-3 gap-y-7 sm:flex sm:justify-center sm:gap-6'>
        {specialityData.map((item) => (
          <Link to={`/doctors/${item.speciality}`} className='group flex min-w-0 flex-col items-center gap-2' key={item.speciality}>
            <span className='flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 transition group-hover:-translate-y-1 sm:h-20 sm:w-20'>
              <img className='h-full w-full rounded-full object-contain' src={item.image} alt={item.speciality} />
            </span>
            <span className='text-center text-[10px] leading-4 text-slate-600 sm:text-xs'>{item.speciality}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export default SpecialityMenu
