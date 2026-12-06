import { NavLink } from 'react-router-dom'
import { assets } from '../assets/assets'

const Sidebar = () => {
  const links = [
    { path: '/admin-dashboard', label: 'Dashboard', icon: assets.home_icon },
    { path: '/all-appointments', label: 'Appointments', icon: assets.appointment_icon },
    { path: '/add-doctor', label: 'Add Doctor', icon: assets.add_icon },
    { path: '/doctor-list', label: 'Doctors List', icon: assets.doctor_icon }
  ]

  return (
    <aside className='sticky top-[70px] flex h-[calc(100vh-70px)] w-[68px] shrink-0 flex-col border-r border-gray-200 bg-white px-2 py-5 md:w-60 md:px-4'>
      <p className='mb-3 hidden px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 md:block'>
        Workspace
      </p>
      <nav className='flex flex-col gap-1.5' aria-label='Admin navigation'>
        {links.map(({ path, label, icon }) => (
          <NavLink
            key={path}
            to={path}
            title={label}
            aria-label={label}
            className={({ isActive }) => (
              `group flex min-h-11 items-center justify-center gap-3 rounded-lg border-l-[3px] px-2 text-[13px] font-medium transition-colors md:justify-start md:px-3 ${
                isActive
                  ? 'border-[#5F6FFF] bg-[#F2F3FF] text-[#434dc4]'
                  : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`
            )}
          >
            <img className='h-5 w-5 shrink-0 object-contain' src={icon} alt='' />
            <span className='hidden truncate md:inline'>{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}

export default Sidebar