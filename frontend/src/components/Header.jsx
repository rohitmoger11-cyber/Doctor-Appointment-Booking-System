import React from 'react'
import { assets } from '../assets/assets'

const Header = () => {
  return (
        <section className='relative flex min-h-[420px] overflow-hidden rounded-lg px-6 sm:px-10 md:min-h-[440px] md:px-14 lg:px-16'>
                <img className='absolute inset-0 h-full w-full object-cover object-center' src={assets.hospital_img} alt='HealthHub clinic exterior' />
                <div className='absolute inset-0 bg-gradient-to-r from-slate-950/60 via-slate-950/25 to-transparent' aria-hidden='true' />
                <div className='relative z-10 flex min-h-[420px] w-full flex-col justify-center gap-5 py-12 md:min-h-[440px] md:max-w-[54%] md:gap-6 md:py-16'>
            <h1 className='max-w-xl text-3xl font-semibold leading-[1.08] tracking-tight text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)] sm:text-4xl lg:text-[44px]'>
                Book Appointment <br /> With Trusted Doctors
            </h1>
            <div className='flex items-center gap-3'>
                <img className='w-24 sm:w-28' src={assets.group_profiles} alt='Patients who use HealthHub' />
                <p className='max-w-xs text-xs leading-5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]'>
                    Simply browse through our extensive list of trusted doctors, schedule your appointment hassle-free.
                </p>
            </div>
            <a className='inline-flex w-fit items-center gap-3 rounded-full bg-white px-5 py-3 text-xs font-medium text-slate-700 transition hover:bg-blue-50' href='#doctors'>
                Book appointment
                <img className='w-3' src={assets.arrow_icon} alt='' />
            </a>
        </div>
    </section>
  )
}

export default Header