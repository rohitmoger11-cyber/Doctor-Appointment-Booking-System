import { useContext, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../../assets/assets'
import { AdminContext } from '../../context/AdminContextValue'

const specialities = [
  'General physician',
  'Gynecologist',
  'Dermatologist',
  'Pediatricians',
  'Neurologist',
  'Gastroenterologist'
]

const experienceOptions = ['1 Year', '2 Years', '3 Years', '4 Years', '5 Years', 'More than 5 Years']

const fieldClassName = 'mt-1.5 h-9 w-full rounded border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#5F6FFF] focus:ring-2 focus:ring-indigo-100'
const labelClassName = 'block text-xs font-medium text-slate-600'

const AddDoctor = () => {
  const { aToken, backendUrl } = useContext(AdminContext)
  const [name, setName] = useState('')
  const [speciality, setSpeciality] = useState('')
  const [email, setEmail] = useState('')
  const [degree, setDegree] = useState('')
  const [password, setPassword] = useState('')
  const [addressLine1, setAddressLine1] = useState('')
  const [experience, setExperience] = useState('')
  const [addressLine2, setAddressLine2] = useState('')
  const [fees, setFees] = useState('')
  const [about, setAbout] = useState('')
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const imagePreviewUrl = useRef('')

  useEffect(() => {
    return () => {
      if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current)
    }
  }, [])

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] || null
    if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current)
    imagePreviewUrl.current = file ? URL.createObjectURL(file) : ''
    setImage(file)
    setImagePreview(imagePreviewUrl.current)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!image) {
      toast.error('Please select a doctor photo.')
      return
    }

    setIsSubmitting(true)
    const form = event.currentTarget
    const formData = new FormData()
    formData.append('name', name)
    formData.append('email', email)
    formData.append('password', password)
    formData.append('speciality', speciality)
    formData.append('degree', degree)
    formData.append('experience', experience)
    formData.append('about', about)
    formData.append('fees', fees)
    formData.append('address', JSON.stringify(
      [addressLine1, addressLine2]
        .filter((line) => typeof line === 'string' && line.trim())
        .join(', ')
    ))
    formData.append('image', image)

    try {
      const { data } = await axios.post(
        `${backendUrl}/api/admin/add-doctor`,
        formData,
        { headers: { atoken: aToken } }
      )

      if (!data.success) {
        throw new Error(data.message || 'Unable to add doctor.')
      }

      form.reset()
      setName('')
      setSpeciality('')
      setEmail('')
      setDegree('')
      setPassword('')
      setAddressLine1('')
      setExperience('')
      setAddressLine2('')
      setFees('')
      setAbout('')
      if (imagePreviewUrl.current) URL.revokeObjectURL(imagePreviewUrl.current)
      imagePreviewUrl.current = ''
      setImage(null)
      setImagePreview('')
      toast.success(data.message || 'Doctor added successfully.')
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Unable to connect to the server.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className='min-w-0 flex-1 px-4 py-7 sm:px-7 lg:px-9'>
      <h1 className='mb-4 text-sm font-semibold text-slate-700'>Add Doctor</h1>

      <form
        onSubmit={handleSubmit}
        className='w-full max-w-[760px] rounded-md border border-slate-200 bg-white p-4 sm:p-6'
      >
        <label htmlFor='doctor-image' className='mb-5 flex w-fit cursor-pointer items-center gap-3'>
          <img
            src={imagePreview || assets.upload_area}
            alt={image ? 'Selected doctor photo preview' : 'Upload doctor photo'}
            className='h-[54px] w-[54px] rounded-full object-cover'
          />
          <span className='max-w-[100px] text-xs leading-4 text-slate-500'>
            Upload doctor
            <br />
            picture
          </span>
          <input
            id='doctor-image'
            name='image'
            type='file'
            accept='image/jpeg,image/png,image/webp'
            className='sr-only'
            onChange={handleImageChange}
          />
        </label>

        <div className='grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2'>
          <label className={labelClassName} htmlFor='doctor-name'>
            Doctor name
            <input id='doctor-name' name='name' type='text' placeholder='Name' value={name} onChange={(event) => setName(event.target.value)} className={fieldClassName} required />
          </label>

          <label className={labelClassName} htmlFor='doctor-speciality'>
            Speciality
            <select id='doctor-speciality' name='speciality' value={speciality} onChange={(event) => setSpeciality(event.target.value)} className={fieldClassName} required>
              <option value='' disabled>Select speciality</option>
              {specialities.map((speciality) => (
                <option key={speciality} value={speciality}>{speciality}</option>
              ))}
            </select>
          </label>

          <label className={labelClassName} htmlFor='doctor-email'>
            Doctor Email
            <input id='doctor-email' name='email' type='email' autoComplete='email' placeholder='Your email' value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClassName} required />
          </label>

          <label className={labelClassName} htmlFor='doctor-degree'>
            Education
            <input id='doctor-degree' name='degree' type='text' placeholder='Education' value={degree} onChange={(event) => setDegree(event.target.value)} className={fieldClassName} required />
          </label>

          <label className={labelClassName} htmlFor='doctor-password'>
            Doctor Password
            <input id='doctor-password' name='password' type='password' autoComplete='new-password' placeholder='Password (at least 8 characters)' minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className={fieldClassName} required />
          </label>

          <label className={labelClassName} htmlFor='doctor-address-line-1'>
            Address
            <input id='doctor-address-line-1' name='addressLine1' type='text' placeholder='Address 1' value={addressLine1} onChange={(event) => setAddressLine1(event.target.value)} className={fieldClassName} required />
          </label>

          <label className={labelClassName} htmlFor='doctor-experience'>
            Experience
            <select id='doctor-experience' name='experience' value={experience} onChange={(event) => setExperience(event.target.value)} className={fieldClassName} required>
              <option value='' disabled>Select experience</option>
              {experienceOptions.map((experience) => (
                <option key={experience} value={experience}>{experience}</option>
              ))}
            </select>
          </label>

          <label className={`${labelClassName} sm:mt-0`} htmlFor='doctor-address-line-2'>
            <span className='sr-only'>Address line 2</span>
            <input id='doctor-address-line-2' name='addressLine2' type='text' aria-label='Address line 2' placeholder='Address 2 (optional)' value={addressLine2} onChange={(event) => setAddressLine2(event.target.value)} className={fieldClassName} />
          </label>

          <label className={labelClassName} htmlFor='doctor-fees'>
            Fees
            <input id='doctor-fees' name='fees' type='number' min='0' step='1' placeholder='Your fees' value={fees} onChange={(event) => setFees(event.target.value)} className={fieldClassName} required />
          </label>
        </div>

        <label className={`${labelClassName} mt-4`} htmlFor='doctor-about'>
          About me
          <textarea
            id='doctor-about'
            name='about'
            placeholder='Write about yourself'
            rows={4}
            value={about}
            onChange={(event) => setAbout(event.target.value)}
            className='mt-1.5 w-full resize-y rounded border border-slate-300 px-3 py-2 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#5F6FFF] focus:ring-2 focus:ring-indigo-100'
            required
          />
        </label>

        <button
          type='submit'
          disabled={isSubmitting}
          className='mt-3 min-w-24 rounded-full bg-[#6366e8] px-5 py-2 text-xs font-medium text-white transition hover:bg-[#5558d8] disabled:cursor-wait disabled:opacity-60'
        >
          {isSubmitting ? 'Adding...' : 'Add doctor'}
        </button>
      </form>
    </main>
  )
}

export default AddDoctor
