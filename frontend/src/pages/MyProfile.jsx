import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../assets/assets'
import { getPatientToken, updateDemoProfile } from '../context/demoAuth'

const backendUrl = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000').replace(/\/+$/, '')

const profileFromApi = (user) => ({
  name: user.name || '',
  email: user.email || '',
  phone: user.phone || '',
  address: typeof user.address === 'string'
    ? user.address
    : [user.address?.line1, user.address?.line2].filter(Boolean).join(', '),
  gender: user.gender || 'Not Selected',
  birthday: user.dob && user.dob !== 'Not Selected' ? user.dob : '',
  photo: user.image || ''
})

const syncSessionProfile = (profile) => {
  updateDemoProfile({
    name: profile.name,
    photo: profile.photo,
    phone: profile.phone,
    address: profile.address,
    gender: profile.gender,
    birthday: profile.birthday
  })
}

const MyProfile = () => {
  const [profile, setProfile] = useState(null)
  const [draft, setDraft] = useState(null)
  const [selectedImage, setSelectedImage] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(() => Boolean(getPatientToken()))

  useEffect(() => {
    const token = getPatientToken()
    if (!token) return

    const controller = new AbortController()
    const loadProfile = async () => {
      try {
        const { data } = await axios.get(`${backendUrl}/api/user/get-profile`, {
          headers: { token },
          signal: controller.signal
        })
        if (!data.success || !data.user) {
          throw new Error(data.message || 'Unable to load your profile.')
        }

        const loadedProfile = profileFromApi(data.user)
        syncSessionProfile(loadedProfile)
        setProfile(loadedProfile)
        setDraft(loadedProfile)
      } catch (loadError) {
        if (!controller.signal.aborted) {
          const message = loadError.response?.data?.message || loadError.message || 'Unable to load your profile.'
          setError(message)
          toast.error(message)
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    loadProfile()
    return () => controller.abort()
  }, [])

  const updateDraft = (field, value) => setDraft((current) => ({ ...current, [field]: value }))

  const startEditing = () => {
    setDraft(profile)
    setSelectedImage(null)
    setStatus('')
    setError('')
    setIsEditing(true)
  }

  const cancelEditing = () => {
    setDraft(profile)
    setSelectedImage(null)
    setError('')
    setIsEditing(false)
  }

  const saveProfile = async () => {
    if (!draft.name.trim() || !draft.phone.trim() || !draft.address.trim() || !draft.birthday || !draft.gender || draft.gender === 'Not Selected') {
      const message = 'Please complete all profile fields before saving.'
      setError(message)
      toast.error(message)
      return
    }

    setIsSaving(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('name', draft.name.trim())
      formData.append('phone', draft.phone.trim())
      formData.append('address', JSON.stringify({ line1: draft.address.trim(), line2: '' }))
      formData.append('dob', draft.birthday)
      formData.append('gender', draft.gender)
      if (selectedImage) formData.append('image', selectedImage)

      const { data } = await axios.post(`${backendUrl}/api/user/update-profile`, formData, {
        headers: { token: getPatientToken() }
      })

      if (!data.success || !data.user) {
        throw new Error(data.message || 'Unable to update your profile.')
      }

      const savedProfile = profileFromApi(data.user)
      syncSessionProfile(savedProfile)
      setProfile(savedProfile)
      setDraft(savedProfile)
      setSelectedImage(null)
      setStatus('Your profile information has been saved.')
      setIsEditing(false)
      toast.success(data.message || 'Profile updated successfully.')
    } catch (saveError) {
      const message = saveError.response?.data?.message || saveError.message || 'Unable to update your profile.'
      setError(message)
      toast.error(message)
    } finally {
      setIsSaving(false)
    }
  }

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      const message = 'Choose a JPG, PNG, or WebP image to update your photo.'
      setError(message)
      toast.error(message)
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      const message = 'Choose an image no larger than 5 MB.'
      setError(message)
      toast.error(message)
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      updateDraft('photo', String(reader.result))
      setSelectedImage(file)
      setError('')
    }
    reader.onerror = () => {
      const message = 'The selected image could not be read.'
      setError(message)
      toast.error(message)
    }
    reader.readAsDataURL(file)
  }

  if (isLoading) {
    return (
      <main className='mx-auto flex min-h-[55vh] max-w-5xl items-center justify-center px-4 text-center'>
        <p className='text-sm text-slate-600' role='status'>Loading your profile...</p>
      </main>
    )
  }

  if (!profile) {
    return (
      <main className='mx-auto flex min-h-[55vh] max-w-5xl flex-col items-center justify-center px-4 text-center'>
        <h1 className='text-2xl font-semibold text-slate-800'>{getPatientToken() ? 'Could not load your profile' : 'Log in to view your profile'}</h1>
        <p className='mt-2 text-sm text-slate-600'>{error || 'Your account details will appear here after you log in.'}</p>
        <Link className='mt-6 rounded-md bg-primary px-6 py-3 text-sm font-medium text-white hover:bg-blue-700' to='/login'>Log in</Link>
      </main>
    )
  }

  return (
    <main className='mx-auto min-h-[65vh] max-w-5xl px-1 pb-16 pt-8 sm:pt-12'>
      <section className='mx-auto max-w-4xl'>
        <div className='flex flex-wrap gap-4'>
          <label className={`relative block h-36 w-36 overflow-hidden rounded-md sm:h-52 sm:w-52 ${isEditing ? 'cursor-pointer' : 'cursor-default'}`}>
            <img className='h-full w-full object-cover' src={draft.photo || assets.profile_pic} alt={`${draft.name} profile`} />
            {isEditing && <span className='absolute inset-x-0 bottom-0 bg-slate-900/65 px-2 py-2 text-center text-xs font-medium text-white'>Change photo</span>}
            <input className='sr-only' type='file' accept='image/jpeg,image/png,image/webp' onChange={handlePhotoChange} disabled={!isEditing} aria-label='Upload profile photo' />
          </label>
        </div>

        {isEditing ? (
          <input className='mt-6 w-full max-w-xl border-b border-slate-400 pb-3 text-2xl font-semibold text-slate-800 outline-none focus:border-primary sm:text-3xl' value={draft.name} onChange={(event) => updateDraft('name', event.target.value)} aria-label='Full name' />
        ) : (
          <h1 className='mt-6 border-b border-slate-400 pb-3 text-2xl font-semibold text-slate-800 sm:text-3xl'>{profile.name}</h1>
        )}

        <div className='mt-6 space-y-8 text-sm sm:text-base'>
          <section>
            <h2 className='mb-5 text-sm font-medium uppercase text-slate-500 underline underline-offset-4'>Contact Information</h2>
            <dl className='grid gap-y-4 sm:grid-cols-[190px_minmax(0,1fr)]'>
              <dt className='text-slate-600'>Email id:</dt>
              <dd className='break-words font-medium text-blue-500'>{profile.email}</dd>

              <dt className='text-slate-600'>Phone:</dt>
              <dd>
                {isEditing ? <input className='w-full max-w-sm border-b border-slate-300 py-1 text-slate-700 outline-none focus:border-primary' value={draft.phone} onChange={(event) => updateDraft('phone', event.target.value)} aria-label='Phone' /> : <span className='text-blue-500'>{profile.phone}</span>}
              </dd>

              <dt className='text-slate-600'>Address:</dt>
              <dd>
                {isEditing ? <textarea className='w-full max-w-lg resize-y border-b border-slate-300 py-1 text-slate-700 outline-none focus:border-primary' value={draft.address} onChange={(event) => updateDraft('address', event.target.value)} rows={2} aria-label='Address' /> : <span className='text-slate-500'>{profile.address}</span>}
              </dd>
            </dl>
          </section>

          <section>
            <h2 className='mb-5 text-sm font-medium uppercase text-slate-500 underline underline-offset-4'>Basic Information</h2>
            <dl className='grid gap-y-4 sm:grid-cols-[190px_minmax(0,1fr)]'>
              <dt className='text-slate-600'>Gender:</dt>
              <dd>
                {isEditing ? <select className='border-b border-slate-300 bg-transparent py-1 text-slate-700 outline-none focus:border-primary' value={draft.gender} onChange={(event) => updateDraft('gender', event.target.value)} aria-label='Gender'><option value='Not Selected'>Select gender</option><option>Male</option><option>Female</option><option>Prefer not to say</option></select> : <span className='text-slate-500'>{profile.gender}</span>}
              </dd>

              <dt className='text-slate-600'>Birthday:</dt>
              <dd>
                {isEditing ? <input className='border-b border-slate-300 py-1 text-slate-700 outline-none focus:border-primary' type='date' value={draft.birthday} onChange={(event) => updateDraft('birthday', event.target.value)} aria-label='Birthday' /> : <span className='text-slate-500'>{new Date(`${profile.birthday}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>}
              </dd>
            </dl>
          </section>
        </div>

        <div className='mt-8 flex flex-wrap gap-3'>
          {isEditing ? (
            <button type='button' onClick={cancelEditing} className='min-h-11 rounded-full border border-primary px-7 text-sm font-medium text-slate-600 transition hover:bg-slate-50'>Cancel</button>
          ) : (
            <button type='button' onClick={startEditing} className='min-h-11 rounded-full border border-primary px-7 text-sm font-medium text-slate-600 transition hover:bg-blue-50'>Edit</button>
          )}
          <button type='button' onClick={saveProfile} disabled={!isEditing || isSaving} className='min-h-11 rounded-full border border-primary px-7 text-sm font-medium text-slate-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50'>
            {isSaving ? 'Saving...' : 'Save information'}
          </button>
        </div>
        {error && <p className='mt-4 text-sm text-red-600' role='alert'>{error}</p>}
        {status && <p className='mt-4 text-sm text-emerald-700' role='status'>{status}</p>}
      </section>
    </main>
  )
}

export default MyProfile