import { Link, useParams } from 'react-router-dom'
import { specialityData } from '../assets/assets'
import { useDoctors } from '../context/useDoctors'

const Doctors = () => {
  const { speciality } = useParams()
  const { doctors, isLoading, error } = useDoctors()
  const filteredDoctors = speciality
    ? doctors.filter((doctor) => doctor.speciality.toLowerCase() === speciality.trim().toLowerCase())
    : doctors

  return (
    <main className='mx-auto min-h-[50vh] max-w-6xl pb-12'>
      <div className='grid gap-6 md:grid-cols-[190px_minmax(0,1fr)] md:gap-5'>
        <aside className='min-w-0'>
          <h1 className='mb-4 text-sm text-slate-600'>Browse through the doctors specialist.</h1>
          <nav aria-label='Filter doctors by speciality' className='flex w-full min-w-0 max-w-full gap-2 overflow-x-auto pb-2 md:flex-col md:overflow-visible'>
            <Link
              to='/doctors'
              aria-current={!speciality ? 'page' : undefined}
              className={`shrink-0 rounded-md border px-3 py-2 text-xs transition md:w-full ${!speciality ? 'border-blue-100 bg-blue-100 text-slate-800' : 'border-slate-300 text-slate-600 hover:bg-blue-50'}`}
            >
              All doctors
            </Link>
            {specialityData.map((item) => {
              const isSelected = speciality?.toLowerCase() === item.speciality.toLowerCase()

              return (
                <Link
                  to={`/doctors/${item.speciality}`}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`shrink-0 rounded-md border px-3 py-2 text-xs transition md:w-full ${isSelected ? 'border-blue-100 bg-blue-100 text-slate-800' : 'border-slate-300 text-slate-600 hover:bg-blue-50'}`}
                  key={item.speciality}
                >
                  {item.speciality}
                </Link>
              )
            })}
          </nav>
        </aside>

        {isLoading ? (
          <p className='text-sm text-slate-500' role='status'>Loading doctors...</p>
        ) : error ? (
          <p role='alert' className='text-sm text-red-600'>{error}</p>
        ) : filteredDoctors.length > 0 ? (
          <div className='grid grid-cols-2 content-start gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4'>
            {filteredDoctors.map((doctor) => (
              <Link to={`/appointment/${doctor._id}`} className='overflow-hidden rounded-md border border-blue-100 bg-white transition hover:-translate-y-1 hover:shadow-md' key={doctor._id}>
                <div className='flex h-40 items-end justify-center bg-[#e9edff] sm:h-44'>
                  <img className='h-full w-full object-contain' src={doctor.image} alt={doctor.name} />
                </div>
                <div className='p-3'>
                  <p className={`flex items-center gap-1 text-[10px] ${doctor.available ? 'text-emerald-500' : 'text-slate-400'}`}><span className={`h-1.5 w-1.5 rounded-full ${doctor.available ? 'bg-emerald-500' : 'bg-slate-400'}`} /> {doctor.available ? 'Available' : 'Unavailable'}</p>
                  <h2 className='mt-1 truncate text-xs font-medium text-slate-800'>{doctor.name}</h2>
                  <p className='text-[10px] text-slate-500'>{doctor.speciality}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className='rounded-md bg-slate-50 p-5 text-sm text-slate-600'>No doctors are currently listed for this speciality.</p>
        )}
      </div>
    </main>
  )
}

export default Doctors