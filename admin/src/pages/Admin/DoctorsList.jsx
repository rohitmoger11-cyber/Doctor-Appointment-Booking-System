import { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../../assets/assets'
import { AdminContext } from '../../context/AdminContextValue'

const DoctorsList = () => {
  const { aToken, backendUrl } = useContext(AdminContext)
  const [doctors, setDoctors] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [updatingDoctorIds, setUpdatingDoctorIds] = useState([])

  useEffect(() => {
    const controller = new AbortController()

    const fetchDoctors = async () => {
      try {
        const { data } = await axios.post(
          `${backendUrl}/api/admin/all-doctors`,
          {},
          { headers: { atoken: aToken }, signal: controller.signal }
        )

        if (!data.success || !Array.isArray(data.doctors)) {
          throw new Error(data.message || 'Unable to load doctors.')
        }

        setDoctors(data.doctors)
      } catch (error) {
        if (!controller.signal.aborted) {
          const message = error.response?.data?.message || error.message || 'Unable to load doctors.'
          setErrorMessage(message)
          toast.error(message)
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    fetchDoctors()
    return () => controller.abort()
  }, [aToken, backendUrl])

  const handleAvailabilityChange = async (doctor) => {
    if (updatingDoctorIds.includes(doctor._id)) return

    setUpdatingDoctorIds((ids) => [...ids, doctor._id])
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/admin/change-availability`,
        { docId: doctor._id },
        { headers: { atoken: aToken } }
      )

      if (!data.success) {
        throw new Error(data.message || 'Unable to change doctor availability.')
      }

      setDoctors((currentDoctors) =>
        currentDoctors.map((currentDoctor) =>
          currentDoctor._id === doctor._id
            ? { ...currentDoctor, avilable: !currentDoctor.avilable }
            : currentDoctor
        )
      )
      toast.success('Availability Changed')
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Unable to change doctor availability.'
      toast.error(message)
    } finally {
      setUpdatingDoctorIds((ids) => ids.filter((id) => id !== doctor._id))
    }
  }

  return (
    <main className='min-w-0 flex-1 px-4 py-7 sm:px-7 lg:px-9'>
      <h1 className='mb-4 text-sm font-semibold text-slate-700'>All Doctors</h1>

      {isLoading ? (
        <p className='text-sm text-slate-500' role='status'>Loading doctors...</p>
      ) : errorMessage ? (
        <p className='text-sm text-red-600' role='alert'>{errorMessage}</p>
      ) : doctors.length === 0 ? (
        <p className='text-sm text-slate-500'>No doctors have been added yet.</p>
      ) : (
        <ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'>
          {doctors.map((doctor) => (
            <li
              key={doctor._id || doctor.email}
              className='overflow-hidden rounded-md border border-[#dce3ff] bg-white transition hover:-translate-y-0.5 hover:shadow-md'
            >
              <img
                src={doctor.image || assets.doctor_icon}
                alt={doctor.name ? `Dr. ${doctor.name}` : 'Doctor'}
                className='aspect-square w-full bg-[#eef1ff] object-cover'
                loading='lazy'
              />
              <div className='border-t border-[#e5e9f8] px-2.5 py-2'>
                <h2 className='truncate text-xs font-semibold text-slate-800'>{doctor.name}</h2>
                <p className='mt-0.5 truncate text-[10px] text-slate-500'>{doctor.speciality}</p>
                <label className='mt-2 flex w-fit cursor-pointer items-center gap-1.5 text-[10px] text-slate-600'>
                  <input
                    type='checkbox'
                    checked={Boolean(doctor.avilable)}
                    disabled={updatingDoctorIds.includes(doctor._id)}
                    onChange={() => handleAvailabilityChange(doctor)}
                    className='accent-indigo-600 disabled:cursor-wait'
                  />
                  Available
                </label>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default DoctorsList
