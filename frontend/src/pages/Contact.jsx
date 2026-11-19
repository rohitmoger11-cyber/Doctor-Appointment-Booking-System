import React from 'react'
import { assets } from '../assets/assets'

const Contact = () => {
  return (
    <main className='mx-auto min-h-[50vh] max-w-6xl pb-12'>
      <h1 className='py-8 text-center text-2xl font-medium text-slate-600 sm:py-10 sm:text-3xl'>
        Contact <span className='font-semibold text-slate-800'>Us</span>
      </h1>

      <section className='mx-auto grid max-w-5xl items-center gap-8 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:gap-10 lg:gap-14'>
        <img
          className='aspect-square w-full object-cover object-center'
          src={assets.contact_image}
          alt='Doctor caring for a patient at a clinic'
        />

        <div className='space-y-8 text-sm leading-6 text-slate-600'>
          <section>
            <h2 className='mb-3 text-base font-semibold uppercase text-slate-700'>Our Office</h2>
            <address className='not-italic'>
              Shalom House, Beside Shalom Polyclinic,<br />
              Masthikatte, Hosanagara Taluk,<br />
              Shimoga Dist - 577425
            </address>
            <div className='mt-4 space-y-1'>
              <p>Phone: <a className='hover:text-primary' href='tel:+919483908777'>+91 9483908777</a>, <a className='hover:text-primary' href='tel:+918185200777'>08185200777</a></p>
              <p>Email: <a className='hover:text-primary' href='mailto:sudeeopdmello@gmail.com'>sudeeopdmello@gmail.com</a></p>
            </div>
          </section>

          <section>
            <h2 className='mb-3 text-base font-semibold uppercase text-slate-700'>Careers at HealthHub</h2>
            <p>Learn more about our team and job openings.</p>
            <a
              className='mt-5 inline-flex min-h-10 items-center border border-slate-400 px-5 text-xs font-medium text-slate-700 transition hover:border-primary hover:bg-primary hover:text-white'
              href='mailto:rohitmoger148@gmail.com?subject=Careers%20at%20HealthHub'
            >
              Explore jobs
            </a>
          </section>
        </div>
      </section>
    </main>
  )
}

export default Contact