import { useEffect, useState } from 'react'
import {assets} from '../assets/assets'
import { NavLink , useNavigate } from 'react-router-dom'
import { AUTH_CHANGE_EVENT, getCurrentDemoUser, logoutDemoAccount } from '../context/demoAuth'

const Navbar = () => {

    const navigate= useNavigate();

    const [showAccountMenu, setShowAccountMenu] = useState(false)
    const [showNavMenu, setShowNavMenu] = useState(false)
    const [user, setUser] = useState(getCurrentDemoUser)
    const [logoutError, setLogoutError] = useState('')
    const token = Boolean(user)

    const handleLogout = async () => {
        setLogoutError('')
        try {
            await logoutDemoAccount()
            setShowAccountMenu(false)
            setShowNavMenu(false)
            navigate('/')
        } catch (error) {
            setLogoutError(error.message)
        }
    }

    useEffect(() => {
        const syncUser = () => setUser(getCurrentDemoUser())
        window.addEventListener(AUTH_CHANGE_EVENT, syncUser)
        window.addEventListener('storage', syncUser)
        return () => {
            window.removeEventListener(AUTH_CHANGE_EVENT, syncUser)
            window.removeEventListener('storage', syncUser)
        }
    }, [])

  return (
    <div className='relative mb-5 flex items-center justify-between border-b border-b-gray-200 py-4 text-sm'>
        <img className='w-36 cursor-pointer sm:w-44' src={assets.logo} alt='HealthHub' onClick={() => navigate('/')} />
        <ul className='hidden items-start gap-5 font-medium md:flex'>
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
        <div className='flex items-center gap-3'>
            {
            token
                ?<div className='relative'>
                    <button
                        type='button'
                        onClick={() => setShowAccountMenu((open) => !open)}
                        aria-label='Toggle account menu'
                        aria-expanded={showAccountMenu}
                        className='flex items-center gap-2 cursor-pointer'
                    >
                        <img key={user?.photo || 'default-profile-photo'} className='w-9 rounded-full' src={user?.photo || assets.profile_pic} alt='' />
                        <img className='w-2.5' src={assets.dropdown_icon} alt='' />
                    </button>
                    <div className={`${showAccountMenu ? 'block' : 'hidden'} absolute right-0 top-full z-50 pt-2`}>
                        <div className='min-w-48 bg-stone-100 rounded flex flex-col gap-1 p-2 shadow-md'>
                            <button type='button' onClick={() => { navigate('/My-Profile'); setShowAccountMenu(false) }} className='w-full rounded px-2 py-2 text-left hover:bg-white'>My Profile</button>
                            <button type='button' onClick={() => { navigate('/My-Appointment'); setShowAccountMenu(false) }} className='w-full rounded px-2 py-2 text-left hover:bg-white'>My Appointment</button>
                            <button type='button' onClick={handleLogout} className='w-full rounded px-2 py-2 text-left hover:bg-white'>Logout</button>
                            {logoutError && <p role='alert' className='px-2 py-1 text-xs text-red-600'>{logoutError}</p>}
                        </div>
                        </div>
                    </div>

                :<button onClick={()=>navigate('/signup')} className='hidden rounded-full bg-primary px-7 py-3 text-xs font-medium text-white transition hover:bg-blue-700 md:block'>Create account</button>
            }
            <button type='button' className='block md:hidden' onClick={() => setShowNavMenu((open) => !open)} aria-label='Toggle navigation menu' aria-expanded={showNavMenu}>
                <img className='w-6' src={showNavMenu ? assets.cross_icon : assets.menu_icon} alt='' />
            </button>
        </div>
        {showNavMenu && <div className='absolute right-0 top-full z-50 mt-2 flex w-48 flex-col gap-1 rounded-lg bg-white p-2 text-sm shadow-lg ring-1 ring-slate-100 md:hidden'>
            <NavLink className='rounded px-3 py-2 hover:bg-blue-50' to='/' onClick={() => setShowNavMenu(false)}>Home</NavLink>
            <NavLink className='rounded px-3 py-2 hover:bg-blue-50' to='/doctors' onClick={() => setShowNavMenu(false)}>All doctors</NavLink>
            <NavLink className='rounded px-3 py-2 hover:bg-blue-50' to='/about' onClick={() => setShowNavMenu(false)}>About</NavLink>
            <NavLink className='rounded px-3 py-2 hover:bg-blue-50' to='/contact' onClick={() => setShowNavMenu(false)}>Contact</NavLink>
            {!token && <button type='button' onClick={() => navigate('/signup')} className='mt-1 rounded bg-primary px-3 py-2 text-left text-white'>Create account</button>}
        </div>}
    </div>
  )
}

export default Navbar