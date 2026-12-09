import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AdminContext } from '../context/AdminContextValue'
import { DoctorContext } from '../context/DoctorContextValue'
import { toast } from 'react-toastify'

const Login = () => {
  const navigate = useNavigate()
  const [role, setRole] = useState('admin')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isAdmin = role === 'admin'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { setAToken, backendUrl: adminBackendUrl } = useContext(AdminContext)
  const { setDToken, setDoctorData, backendUrl: doctorBackendUrl } = useContext(DoctorContext)
  const backendUrl = isAdmin ? adminBackendUrl : doctorBackendUrl

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setIsSubmitting(true)
    try {
      const endpoint = isAdmin ? 'admin' : 'doctor'
      const response = await fetch(`${backendUrl}/api/${endpoint}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (response.ok && data.success && data.token) {
        if (isAdmin) {
          setDToken('')
          setDoctorData(null)
          setAToken(data.token)
          navigate('/admin-dashboard')
        } else {
          if (!data.doctor) {
            throw new Error('Doctor login response did not include a doctor profile.')
          }
          setAToken('')
          setDToken(data.token)
          setDoctorData(data.doctor)
          navigate('/doctor-dashboard')
        }
      } else {
        const errorMessage = data.message || 'Login failed. Please check your credentials.'
        setMessage(errorMessage)
        toast.error(errorMessage)
      }
    } catch (error) {
      console.error('Error during login:', error)
      const errorMessage = error.message || 'Unable to connect to the server. Please try again.'
      setMessage(errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  const switchRole = (event) => {
    event.preventDefault()
    setRole((currentRole) => currentRole === 'admin' ? 'doctor' : 'admin')
    setMessage('')
  }

  return (
    <main className='grid min-h-screen place-items-center bg-white px-4 py-8'>
      <form
        onSubmit={handleSubmit}
        className='w-full max-w-[320px] rounded-lg border border-gray-200 bg-white px-6 py-6 shadow-[0_8px_18px_rgba(0,0,0,0.12)]'
      >
        <h1 className='mb-3 text-center text-xl font-medium text-slate-700'>
          {isAdmin ? 'Admin Login' : 'Doctor Login'}
        </h1>

        <label htmlFor='login-email' className='mb-3 block text-xs text-gray-700'>
          Email
          <input onChange={(e) => setEmail(e.target.value)} value={email}
            id='login-email'
            name='email'
            type='email'
            autoComplete='username'
            required
            className='mt-1 h-8 w-full rounded-sm border border-gray-300 px-2 text-sm text-gray-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
          />
        </label>

        <label htmlFor='login-password' className='mb-2 block text-xs text-gray-700'>
          Password
          <input
            onChange={(e) => setPassword(e.target.value)} value={password}
            id='login-password'
            name='password'
            type='password'
            autoComplete='current-password'
            required
            className='mt-1 h-8 w-full rounded-sm border border-gray-300 px-2 text-sm text-gray-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
          />
        </label>

        <button
          type='submit'
          disabled={isSubmitting}
          className='mt-1 h-[34px] w-full rounded-md bg-[#6366e8] text-sm font-medium text-white transition hover:bg-[#5558d8] focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:ring-offset-2 disabled:cursor-wait disabled:opacity-70'
        >
          {isSubmitting ? 'Signing in...' : 'Login'}
        </button>

        {message && <p className='mt-3 text-xs text-red-600' role='alert'>{message}</p>}

        <p className='mt-3 text-xs text-gray-700'>
          {isAdmin ? 'Doctor' : 'Admin'} login?{' '}
          <button type='button' onClick={switchRole} className='underline underline-offset-2 hover:text-indigo-600'>
            Click here
          </button>
        </p>
      </form>
    </main>
  )
}

export default Login
