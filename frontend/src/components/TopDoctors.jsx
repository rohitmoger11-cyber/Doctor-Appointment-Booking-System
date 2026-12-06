import { Link } from 'react-router-dom'
import { useDoctors } from '../context/useDoctors'

const TopDoctors = () => {
  const { doctors, isLoading, error } = useDoctors()

  return (
    <section id='doctors' className='mx-auto max-w-5xl text-center'>
      <h2 className='text-2xl font-semibold text-slate-800 sm:text-3xl'>Top Doctors to Book</h2>
      <p className='mx-auto mt-3 max-w-md text-xs leading-5 text-slate-500'>Simply browse through our extensive list of trusted doctors.</p>
      {isLoading ? (
        <p className='mt-8 text-sm text-slate-500' role='status'>Loading doctors...</p>
      ) : error ? (
        <p className='mt-8 text-sm text-red-600' role='alert'>{error}</p>
      ) : doctors.length === 0 ? (
        <p className='mt-8 text-sm text-slate-500'>No doctors are currently listed.</p>
      ) : (
      <div className='mt-8 grid grid-cols-2 gap-3 text-left sm:grid-cols-3 sm:gap-4 lg:grid-cols-5'>
        {doctors.slice(0, 10).map((doctor) => (
          <Link to={`/appointment/${doctor._id}`} className='overflow-hidden rounded-md border border-blue-100 bg-white transition hover:-translate-y-1 hover:shadow-md' key={doctor._id}>
            <div className='flex h-40 items-end justify-center bg-[#e9edff] sm:h-44'>
              <img className='h-full w-full object-contain' src={doctor.image} alt={doctor.name} />
            </div>
            <div className='p-3'>
              <p className={`flex items-center gap-1 text-[10px] ${doctor.available ? 'text-emerald-500' : 'text-slate-400'}`}><span className={`h-1.5 w-1.5 rounded-full ${doctor.available ? 'bg-emerald-500' : 'bg-slate-400'}`} /> {doctor.available ? 'Available' : 'Unavailable'}</p>
              <h3 className='mt-1 truncate text-xs font-medium text-slate-800'>{doctor.name}</h3>
              <p className='text-[10px] text-slate-500'>{doctor.speciality}</p>
            </div>
          </Link>
        ))}
      </div>
      )}
      <Link to='/doctors' className='mt-8 inline-flex rounded-full bg-blue-50 px-10 py-3 text-xs text-slate-600 transition hover:bg-blue-100'>More</Link>
    </section>
  )
}

export default TopDoctors
