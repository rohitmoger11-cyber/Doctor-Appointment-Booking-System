import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../assets/assets'

const Footer = () => {
  return (
    <footer className='mx-auto mt-20 max-w-5xl border-t border-slate-100 pt-10 text-xs text-slate-500'>
      <div className='grid gap-8 sm:grid-cols-[2fr_1fr_1fr]'>
        <div><img className='w-36' src={assets.logo} alt='HealthHub' /><p className='mt-5 max-w-sm leading-5'>Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s.</p></div>
        <div><h3 className='font-semibold text-slate-700'>Company</h3><div className='mt-4 flex flex-col gap-2'><Link to='/'>Home</Link><Link to='/about'>About us</Link><Link to='/contact'>Contact us</Link><span>Privacy policy</span></div></div>
        <div><h3 className='font-semibold text-slate-700'>Get in touch</h3><div className='mt-4 flex flex-col gap-2'><span>+91 7204943384</span><span>rohitmerger148@gmail.com</span></div></div>
      </div>
      <p className='mt-8 border-t border-slate-200 py-5 text-center text-[10px]'>Copyright © 2026 RohitMoger - All Right Reserved.</p>
    </footer>
  )
}

export default Footer
