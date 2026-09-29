import React from 'react'
import { useState } from 'react'
import {assets} from '../assets/assets'
import { NavLink , useNavigate } from 'react-router-dom'

const Navbar = () => {

    const navigate= useNavigate();

    const [showMenu, setShowMenu] = useState(false)
    const [token, setToken] = useState(true)

  return (
    <div className='flex items-center justify-between text-sm py-4 mb-5 border-b border-b-gray-400'>
        <img className='w-44 cursor-pointer' src={assets.logo}/>
        <ul className='hidden md:flex item-start gap-5 font-medium'>
            <NavLink to="/">
                <li className='py-1'>HOME</li>
                <hr className='border-none outline-none h-0.5 bg-primary w-3/5 m-auto hidden'/>
            </NavLink>
            <NavLink to="/doctors">
                <li className='py-1'>ALL DOCTORS</li>
                <hr className='border-none outline-none h-0.5 bg-primary w-3/5 m-auto hidden'/>
            </NavLink>
            <NavLink to="/about">
                <li className='py-1'>ABOUT</li>
                <hr className='border-none outline-none h-0.5 bg-primary w-3/5 m-auto hidden'/>
            </NavLink>
            <NavLink to="/contact">
                <li className='py-1'>CONTACT</li>
                <hr className='border-none outline-none h-0.5 bg-primary w-3/5 m-auto hidden'/>
            </NavLink>
        </ul>
        <div className='flex items-center gap-4'>
            {
            token
                ?<div className='relative'>
                    <button
                        type='button'
                        onClick={() => setShowMenu((open) => !open)}
                        aria-label='Toggle account menu'
                        aria-expanded={showMenu}
                        className='flex items-center gap-2 cursor-pointer'
                    >
                        <img className='w-9 rounded-full' src={assets.profile_pic} alt='' />
                        <img className='w-2.5' src={assets.dropdown_icon} alt='' />
                    </button>
                    <div className={`${showMenu ? 'block' : 'hidden'} absolute right-0 top-full z-50 pt-2`}>
                        <div className='min-w-48 bg-stone-100 rounded flex flex-col gap-1 p-2 shadow-md'>
                            <button type='button' onClick={() => { navigate('/My-Profile'); setShowMenu(false) }} className='w-full rounded px-2 py-2 text-left hover:bg-white'>My Profile</button>
                            <button type='button' onClick={() => { navigate('/My-Appointment'); setShowMenu(false) }} className='w-full rounded px-2 py-2 text-left hover:bg-white'>My Appointment</button>
                            <button type='button' onClick={() => { setToken(false); setShowMenu(false) }} className='w-full rounded px-2 py-2 text-left hover:bg-white'>Logout</button>
                        </div>
                        </div>
                    </div>

                :<button onClick={()=>navigate('/login')} className='bg-primary text-white px-8 py-3 rounded-full font-light hidden md:block'>Create account</button>
            }
        </div>
    </div>
  )
}

export default Navbar