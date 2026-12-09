import { useContext } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { assets } from '../../assets/assets'
import { DoctorContext } from '../../context/DoctorContextValue'
import DoctorSidebar from '../../components/DoctorSidebar'

const DoctorLayout = () => {
  const { setDToken, setDoctorData } = useContext(DoctorContext)
  const navigate = useNavigate()

  const handleLogout = () => {
    setDToken('')
    setDoctorData(null)
    navigate('/')
  }

  return (
    <div className='min-h-screen bg-[#F8F9FF]'>
      <header className='flex h-[70px] items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-8'>
        <div className='flex items-center gap-2'>
          <div className='relative h-9 w-9 shrink-0 overflow-hidden' aria-hidden='true'>
            <img src={assets.admin_logo} alt='' className='absolute left-0 top-0 h-9 w-[152px] max-w-none' />
          </div>
          <div>
            <p className='text-lg font-semibold leading-5 text-slate-900'>HealthHub</p>
            <p className='text-[9px] leading-3 text-gray-600'>Dashboard Panel</p>
          </div>
          <span className='rounded-full border border-gray-300 px-2.5 py-0.5 text-[10px] text-gray-700'>Doctor</span>
        </div>
        <button
          type='button'
          onClick={handleLogout}
          className='rounded-full bg-[#6366e8] px-7 py-2 text-xs font-medium text-white transition hover:bg-[#5558d8] focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:ring-offset-2'
        >
          Logout
        </button>
      </header>

      <div className='flex items-start'>
        <DoctorSidebar />
        <Outlet />
      </div>
    </div>
  )
}

export default DoctorLayout
