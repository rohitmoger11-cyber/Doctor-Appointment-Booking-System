import { Link } from 'react-router-dom'
import { useDemoDoctors } from '../context/demoDoctors'

const TopDoctors = () => {
  const { doctors, error } = useDemoDoctors()

  return (
    <section id='doctors' className='mx-auto max-w-5xl text-center'>
      <h2 className='text-2xl font-semibold text-slate-800 sm:text-3xl'>Top Doctors to Book</h2>
      <p className='mx-auto mt-3 max-w-md text-xs leading-5 text-slate-500'>Simply browse through our extensive list of trusted doctors.</p>
      {error && <p role='alert' className='mt-2 text-xs text-amber-700'>{error} Showing the built-in doctor list.</p>}
      <div className='mt-8 grid grid-cols-2 gap-3 text-left sm:grid-cols-3 sm:gap-4 lg:grid-cols-5'>
        {doctors.slice(0, 10).map((doctor) => (
          <Link to={`/appointment/${doctor._id}`} className='overflow-hidden rounded-md border border-blue-100 bg-white transition hover:-translate-y-1 hover:shadow-md' key={doctor._id}>
            <div className='flex h-40 items-end justify-center bg-[#e9edff] sm:h-44'>
              <img className='h-full w-full object-contain' src={doctor.image} alt={doctor.name} />
            </div>
            <div className='p-3'>
              <p className='flex items-center gap-1 text-[10px] text-emerald-500'><span className='h-1.5 w-1.5 rounded-full bg-emerald-500' /> Available</p>
              <h3 className='mt-1 truncate text-xs font-medium text-slate-800'>{doctor.name}</h3>
              <p className='text-[10px] text-slate-500'>{doctor.speciality}</p>
            </div>
          </Link>
        ))}
      </div>
      <Link to='/doctors' className='mt-8 inline-flex rounded-full bg-blue-50 px-10 py-3 text-xs text-slate-600 transition hover:bg-blue-100'>More</Link>
    </section>
  )
}

export default TopDoctors
