import { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../../assets/assets'
import { DoctorContext } from '../../context/DoctorContextValue'

const editableFields = [
  { name: 'name', label: 'Name', type: 'text' },
  { name: 'degree', label: 'Degree', type: 'text' },
  { name: 'speciality', label: 'Speciality', type: 'text' },
  { name: 'experience', label: 'Experience', type: 'text' },
  { name: 'about', label: 'About', type: 'textarea' },
  { name: 'fees', label: 'Appointment fee', type: 'number' },
  { name: 'address', label: 'Address', type: 'textarea' }
]

const getDoctorName = (name) => {
  if (!name) return 'Doctor'
  return /^dr\.?\s/i.test(name) ? name : `Dr. ${name}`
}

const getAddressLines = (address) => {
  if (Array.isArray(address)) return address.filter(Boolean).map(String)
  if (address && typeof address === 'object') {
    return Object.values(address).filter(Boolean).map(String)
  }
  if (typeof address !== 'string') return []
  return address.split(',').map((line) => line.trim()).filter(Boolean)
}

const formatFee = (fee, currency) => {
  const amount = Number(fee)
  if (!Number.isFinite(amount)) return 'Not set'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: String(currency || 'INR').toUpperCase(),
    maximumFractionDigits: 2
  }).format(amount)
}

const DoctorProfile = () => {
  const { dToken, backendUrl, doctorData, setDoctorData } = useContext(DoctorContext)
  const [currency, setCurrency] = useState('INR')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadCount, setReloadCount] = useState(0)
  const [formData, setFormData] = useState(null)
  const doctorName = getDoctorName(doctorData?.name)

  useEffect(() => {
    const controller = new AbortController()
    const loadProfile = async () => {
      try {
        const { data } = await axios.get(`${backendUrl}/api/doctor/profile`, {
          headers: { dtoken: dToken },
          signal: controller.signal
        })
        if (!data.success || !data.doctor) {
          throw new Error(data.message || 'Unable to load doctor profile.')
        }

        setDoctorData(data.doctor)
        setCurrency(data.currency || 'INR')
        setErrorMessage('')
      } catch (error) {
        if (!controller.signal.aborted) {
          const message = error.response?.data?.message || error.message || 'Unable to load doctor profile.'
          setErrorMessage(message)
          toast.error(message)
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    loadProfile()
    return () => controller.abort()
  }, [backendUrl, dToken, reloadCount, setDoctorData])

  const startEditing = () => {
    setFormData({
      name: doctorData.name || '',
      degree: doctorData.degree || '',
      speciality: doctorData.speciality || '',
      experience: doctorData.experience || '',
      about: doctorData.about || '',
      fees: doctorData.fees ?? '',
      address: getAddressLines(doctorData.address).join(', '),
      avilable: doctorData.avilable !== false
    })
    setIsEditing(true)
  }

  const handleFieldChange = (event) => {
    const { name, value } = event.target
    setFormData((currentData) => ({ ...currentData, [name]: value }))
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (isSaving) return

    setIsSaving(true)
    try {
      const { data } = await axios.patch(
        `${backendUrl}/api/doctor/profile`,
        { profile: { ...formData, fees: Number(formData.fees) } },
        { headers: { dtoken: dToken } }
      )
      if (!data.success || !data.doctor) {
        throw new Error(data.message || 'Unable to update doctor profile.')
      }

      setDoctorData(data.doctor)
      setFormData(null)
      setIsEditing(false)
      toast.success(data.message || 'Profile Updated')
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Unable to update doctor profile.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setFormData(null)
    setIsEditing(false)
  }

  if (isLoading) {
    return (
      <main className='min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-9'>
        <p className='py-6 text-sm text-slate-500' role='status'>Loading profile...</p>
      </main>
    )
  }

  if (errorMessage && !doctorData) {
    return (
      <main className='min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-9'>
        <p className='text-sm text-red-600' role='alert'>{errorMessage}</p>
        <button
          type='button'
          onClick={() => {
            setErrorMessage('')
            setIsLoading(true)
            setReloadCount((count) => count + 1)
          }}
          className='mt-3 rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-white'
        >
          Try again
        </button>
      </main>
    )
  }

  const addressLines = getAddressLines(doctorData?.address)

  return (
    <main className='min-w-0 flex-1 px-4 py-5 sm:px-7 sm:py-6 lg:px-4'>
      <div className='w-full max-w-[640px]'>
        <img
          src={doctorData?.image || assets.doctor_icon}
          alt={doctorName}
          className='h-[180px] w-[180px] rounded-md bg-[#7777e8] object-cover sm:h-[212px] sm:w-[212px]'
        />

        <section className='mt-4 border border-slate-200 bg-white px-5 py-5 sm:px-7 sm:py-6'>
          {isEditing && formData ? (
            <form onSubmit={handleSave}>
              <div className='grid gap-x-5 gap-y-3 sm:grid-cols-2'>
                {editableFields.map((field) => (
                  <label
                    className={`block text-xs font-medium text-slate-700 ${field.type === 'textarea' ? 'sm:col-span-2' : ''}`}
                    htmlFor={`doctor-profile-${field.name}`}
                    key={field.name}
                  >
                    {field.label}
                    {field.type === 'textarea' ? (
                      <textarea
                        id={`doctor-profile-${field.name}`}
                        name={field.name}
                        value={formData[field.name]}
                        onChange={handleFieldChange}
                        required
                        rows={field.name === 'about' ? 4 : 2}
                        className='mt-1 block w-full resize-y rounded border border-slate-300 px-3 py-2 text-sm font-normal text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
                      />
                    ) : (
                      <input
                        id={`doctor-profile-${field.name}`}
                        name={field.name}
                        type={field.type}
                        value={formData[field.name]}
                        onChange={handleFieldChange}
                        required
                        min={field.type === 'number' ? '0' : undefined}
                        step={field.type === 'number' ? '0.01' : undefined}
                        className='mt-1 block h-9 w-full rounded border border-slate-300 px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
                      />
                    )}
                  </label>
                ))}
              </div>

              <label className='mt-4 inline-flex cursor-pointer items-center gap-2 text-sm text-slate-800'>
                <input
                  type='checkbox'
                  checked={formData.avilable}
                  onChange={(event) => setFormData((currentData) => ({
                    ...currentData,
                    avilable: event.target.checked
                  }))}
                  className='h-4 w-4 accent-[#5f62d8]'
                />
                Available for appointments
              </label>

              <div className='mt-5 flex flex-wrap gap-2'>
                <button
                  type='submit'
                  disabled={isSaving}
                  className='rounded-full bg-[#6366e8] px-5 py-2 text-xs font-medium text-white transition hover:bg-[#5558d8] disabled:cursor-wait disabled:opacity-60'
                >
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
                <button
                  type='button'
                  onClick={handleCancel}
                  disabled={isSaving}
                  className='rounded-full border border-slate-300 px-5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60'
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <h1 className='text-[22px] font-medium leading-7 text-slate-900'>{doctorName}</h1>
              <div className='mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-800 sm:text-sm'>
                <span>{[doctorData?.degree, doctorData?.speciality].filter(Boolean).join(' - ') || 'Doctor'}</span>
                {doctorData?.experience && (
                  <span className='rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600'>
                    {doctorData.experience}
                  </span>
                )}
              </div>

              <div className='mt-4'>
                <h2 className='text-xs font-medium text-slate-800'>About:</h2>
                <p className='mt-1 whitespace-pre-line text-xs leading-[1.55] text-slate-700'>
                  {doctorData?.about || 'No profile description provided.'}
                </p>
              </div>

              <p className='mt-4 text-sm text-slate-800'>
                <span className='font-medium'>Appointment fee:</span>{' '}
                {formatFee(doctorData?.fees, currency)}
              </p>

              <div className='mt-2 flex items-start gap-2 text-sm text-slate-800'>
                <span className='shrink-0 font-medium'>Address:</span>
                <span className='whitespace-pre-line'>
                  {addressLines.length ? addressLines.join('\n') : 'Not provided'}
                </span>
              </div>

              <label className='mt-4 inline-flex items-center gap-1.5 text-sm text-slate-800'>
                <input
                  type='checkbox'
                  checked={doctorData?.avilable !== false}
                  readOnly
                  tabIndex={-1}
                  aria-label={doctorData?.avilable === false ? 'Unavailable for appointments' : 'Available for appointments'}
                  className='h-3.5 w-3.5 accent-[#5f62d8]'
                />
                {doctorData?.avilable === false ? 'Unavailable' : 'Available'}
              </label>

              <div>
                <button
                  type='button'
                  onClick={startEditing}
                  className='mt-4 rounded-full border border-slate-400 px-4 py-1.5 text-xs text-slate-800 transition hover:border-[#6366e8] hover:text-[#5558d8]'
                >
                  Edit
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  )
}

export default DoctorProfile
