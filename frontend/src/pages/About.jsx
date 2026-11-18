import React from 'react'
import { assets } from '../assets/assets'

const About = () => {
  return (
    <main className='mx-auto max-w-6xl pb-12'>
      <h1 className='py-8 text-center text-2xl font-medium text-slate-600 sm:py-10 sm:text-3xl'>
        About <span className='font-semibold text-slate-800'>Us</span>
      </h1>

      <section className='grid items-center gap-8 md:grid-cols-[minmax(280px,0.8fr)_1.6fr] md:gap-12'>
        <img
          className='aspect-[4/4.4] w-full object-cover object-center sm:aspect-square md:aspect-[4/4.6]'
          src={assets.about_image}
          alt='Two HealthHub doctors in a clinic'
        />
        <div className='space-y-6 text-sm leading-7 text-slate-600 sm:text-base'>
          <p>
            Welcome to HealthHub, your trusted partner in managing your healthcare needs conveniently and efficiently. We understand the challenges people face when scheduling doctor appointments and managing their health.
          </p>
          <p>
            HealthHub is committed to excellence in healthcare technology. We continually improve our platform to make finding trusted doctors and arranging care simple. Whether you are booking your first appointment or managing ongoing care, we are here to support you every step of the way.
          </p>
          <h2 className='pt-1 text-base font-semibold text-slate-700'>Our Vision</h2>
          <p>
            Our vision is to create a seamless healthcare experience for every user. We aim to bring patients and healthcare providers closer, making it easier to access the right care when it is needed.
          </p>
        </div>
      </section>

      <section className='mt-14 sm:mt-20'>
        <h2 className='text-lg font-medium text-slate-600 sm:text-xl'>Why <span className='font-semibold text-slate-800'>Choose Us</span></h2>
        <div className='mt-6 grid border border-slate-300 sm:grid-cols-3 sm:divide-x sm:divide-slate-300'>
          <article className='px-6 py-7 sm:px-8 sm:py-10'>
            <h3 className='text-sm font-semibold uppercase text-slate-800'>Efficiency</h3>
            <p className='mt-5 text-sm leading-6 text-slate-600'>Streamlined appointment scheduling that fits into your busy lifestyle.</p>
          </article>
          <article className='border-t border-slate-300 px-6 py-7 sm:border-t-0 sm:px-8 sm:py-10'>
            <h3 className='text-sm font-semibold uppercase text-slate-800'>Convenience</h3>
            <p className='mt-5 text-sm leading-6 text-slate-600'>Access to a network of trusted healthcare professionals in your area.</p>
          </article>
          <article className='border-t border-slate-300 px-6 py-7 sm:border-t-0 sm:px-8 sm:py-10'>
            <h3 className='text-sm font-semibold uppercase text-slate-800'>Personalization</h3>
            <p className='mt-5 text-sm leading-6 text-slate-600'>Thoughtful recommendations and reminders to help you stay on top of your health.</p>
          </article>
        </div>
      </section>
    </main>
  )
}

export default About