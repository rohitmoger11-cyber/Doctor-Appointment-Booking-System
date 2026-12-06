import { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { assets } from '../assets/assets'
import { AdminContext } from '../context/AdminContextValue'

const Navbar = () => {
  const { aToken, setAToken } = useContext(AdminContext)
  const navigate = useNavigate()

  const logout = () => {
    setAToken('')
    if (aToken) localStorage.removeItem('aToken')
    navigate('/')
  }

  return (
    <header className='flex h-[70px] items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-10'>
      <div className='flex items-center gap-2'>
        <div className='relative h-9 w-9 shrink-0 overflow-hidden' aria-hidden='true'>
          <img
            src={assets.admin_logo}
            alt=''
            className='absolute left-0 top-0 h-9 w-[152px] max-w-none'
          />
        </div>
        <div className='flex items-center gap-2'>
          <div>
            <p className='text-lg font-semibold leading-5 text-slate-900'>HealthHub</p>
            <p className='text-[9px] leading-3 text-gray-600'>Dashboard Panel</p>
          </div>
          <span className='rounded-full border border-gray-400 px-2.5 py-0.5 text-[10px] text-gray-700'>Admin</span>
        </div>
      </div>
      <button
        type='button'
        onClick={logout}
        className='rounded-full bg-[#6366e8] px-7 py-2 text-xs font-medium text-white transition hover:bg-[#5558d8] focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:ring-offset-2'
      >
        Logout
      </button>
    </header>
  )

};

export default Navbar;
