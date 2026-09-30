import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../assets/assets'

const Banner = () => {
  return (
    <section className='mx-auto mt-20 flex max-w-5xl overflow-hidden rounded-lg bg-primary px-8 pt-8 sm:px-12 sm:pt-10 md:mt-24 md:items-end'>
      <div className='flex-1 pb-8 sm:pb-10'>
        <h2 className='text-2xl font-semibold leading-tight text-white sm:text-3xl'>Book Appointment<br />With 100+ Trusted Doctors</h2>
        <Link to='/login' className='mt-6 inline-flex rounded-full bg-white px-5 py-3 text-xs text-slate-700'>Create account</Link>
      </div>
      <div className='hidden w-2/5 items-end justify-end sm:flex'>
        <img className='max-h-64 object-contain object-bottom' src={assets.appointment_img} alt='Doctor ready to help' />
      </div>
    </section>
  )
}

export default Banner
