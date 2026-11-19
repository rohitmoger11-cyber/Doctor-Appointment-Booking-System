import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../assets/assets'
import { getCurrentDemoUser, updateDemoProfile } from '../context/demoAuth'

const MyProfile = () => {
  const [profile, setProfile] = useState(() => {
    const user = getCurrentDemoUser()
    return {
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '+1 123 456 7890',
      address: user?.address || '57th Cross, Richmond Circle, Church Road, London',
      gender: user?.gender || 'Male',
      birthday: user?.birthday || '2024-07-20',
      photo: user?.photo || ''
    }
  })
  const [draft, setDraft] = useState(profile)
  const [isEditing, setIsEditing] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const updateDraft = (field, value) => setDraft((current) => ({ ...current, [field]: value }))

  const startEditing = () => {
    setDraft(profile)
    setStatus('')
    setError('')
    setIsEditing(true)
  }

  const cancelEditing = () => {
    setDraft(profile)
    setError('')
    setIsEditing(false)
  }

  const saveProfile = () => {
    setIsSaving(true)
    setError('')
    try {
      const savedProfile = updateDemoProfile({
        name: draft.name.trim(),
        phone: draft.phone.trim(),
        address: draft.address.trim(),
        gender: draft.gender,
        birthday: draft.birthday,
        photo: draft.photo
      })
      setProfile((current) => ({ ...current, ...savedProfile }))
      setDraft((current) => ({ ...current, ...savedProfile }))
      setStatus('Your profile information has been saved.')
      setIsEditing(false)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file to update your photo.')
      return
    }
    if (file.size > 1024 * 1024) {
      setError('Choose an image smaller than 1 MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => updateDraft('photo', String(reader.result))
    reader.onerror = () => setError('The selected image could not be read.')
    reader.readAsDataURL(file)
  }

  if (!profile.email) {
    return (
      <main className='mx-auto flex min-h-[55vh] max-w-5xl flex-col items-center justify-center px-4 text-center'>
        <h1 className='text-2xl font-semibold text-slate-800'>Log in to view your profile</h1>
        <p className='mt-2 text-sm text-slate-600'>Your account details will appear here after you log in.</p>
        <Link className='mt-6 rounded-md bg-primary px-6 py-3 text-sm font-medium text-white hover:bg-blue-700' to='/login'>Log in</Link>
      </main>
    )
  }

  return (
    <main className='mx-auto min-h-[65vh] max-w-5xl px-1 pb-16 pt-8 sm:pt-12'>
      <section className='mx-auto max-w-4xl'>
        <div className='flex flex-wrap gap-4'>
          <img className='h-36 w-36 rounded-md object-cover sm:h-52 sm:w-52' src={draft.photo || assets.profile_pic} alt={`${draft.name} profile`} />
          <label className={`relative flex h-36 w-36 cursor-pointer items-center justify-center overflow-hidden rounded-md bg-blue-50 transition hover:bg-blue-100 sm:h-52 sm:w-52 ${!isEditing && 'pointer-events-none'}`}>
            {draft.photo ? (
              <img className='h-full w-full object-cover' src={draft.photo} alt='New profile photo preview' />
            ) : (
              <span className='flex h-16 w-16 items-center justify-center rounded-full bg-blue-100'>
                <img className='h-8 w-8 object-contain' src={assets.upload_icon} alt='' />
              </span>
            )}
            {isEditing && <span className='absolute inset-x-0 bottom-0 bg-slate-900/65 px-2 py-2 text-center text-xs font-medium text-white'>Upload photo</span>}
            <input className='sr-only' type='file' accept='image/*' onChange={handlePhotoChange} disabled={!isEditing} aria-label='Upload profile photo' />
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
                {isEditing ? <select className='border-b border-slate-300 bg-transparent py-1 text-slate-700 outline-none focus:border-primary' value={draft.gender} onChange={(event) => updateDraft('gender', event.target.value)} aria-label='Gender'><option>Male</option><option>Female</option><option>Prefer not to say</option></select> : <span className='text-slate-500'>{profile.gender}</span>}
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