import React from 'react'
import { assets } from '../assets/assets'

const Header = () => {
  return (
    <section className='relative flex min-h-[420px] flex-col overflow-hidden rounded-lg bg-primary px-6 sm:px-10 md:min-h-[440px] md:flex-row md:px-14 lg:px-16'>
        <div className='relative z-10 flex flex-1 flex-col justify-center gap-5 py-12 md:gap-6 md:py-16'>
            <h1 className='max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[52px]'>
                Book Appointment <br /> With Trusted Doctors
            </h1>
            <div className='flex items-center gap-3'>
                <img className='w-24 sm:w-28' src={assets.group_profiles} alt='Patients who use HealthHub' />
                <p className='max-w-xs text-xs leading-5 text-white/90'>
                    Simply browse through our extensive list of trusted doctors, schedule your appointment hassle-free.
                </p>
            </div>
            <a className='inline-flex w-fit items-center gap-3 rounded-full bg-white px-5 py-3 text-xs font-medium text-slate-700 transition hover:bg-blue-50' href='#doctors'>
                Book appointment
                <img className='w-3' src={assets.arrow_icon} alt='' />
            </a>
        </div>
        <div className='relative mt-auto flex flex-1 items-end justify-center md:justify-end'>
            <img className='w-[85%] max-w-[440px] object-contain object-bottom sm:w-[70%] md:w-full md:max-w-[500px]' src={assets.header_img} alt='Trusted HealthHub doctors' />
                </div>
        </section>
  )
}

export default Header