import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginDemoAccount } from '../context/demoAuth'

const Login = () => {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    try {
      const user = await loginDemoAccount(formData.get('email'), formData.get('password'))
      const destinations = {
        admin: '/admin/dashboard',
        doctor: '/doctor/dashboard',
        patient: '/'
      }
      navigate(destinations[user.role] || '/', { replace: true })
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className='flex min-h-[85vh] justify-center pt-4 pb-16'>
      <form onSubmit={handleSubmit} className='h-fit w-full max-w-[400px] rounded-lg border border-slate-200 bg-white px-7 py-8 shadow-[0_12px_30px_rgba(37,99,235,0.07)] sm:px-9'>
        <div className='mb-6'>
          <h1 className='text-xl font-semibold text-slate-700'>Login</h1>
          <p className='mt-1.5 text-sm text-slate-600'>Sign in to your patient, doctor, or admin account.</p>
        </div>

        <label className='mb-4 block text-sm font-medium text-slate-700' htmlFor='login-email'>
          Email
          <input className='mt-1.5 h-10 w-full rounded-sm border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100' id='login-email' name='email' type='email' autoComplete='email' required />
        </label>

        <label className='mb-5 block text-sm font-medium text-slate-700' htmlFor='login-password'>
          Password
          <input className='mt-1.5 h-10 w-full rounded-sm border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100' id='login-password' name='password' type='password' autoComplete='current-password' required />
        </label>

        <button type='submit' disabled={isSubmitting} className='min-h-11 w-full rounded-sm bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70'>
          {isSubmitting ? 'Logging in...' : 'Login'}
        </button>
        {error && <p className='mt-3 text-sm text-red-600' role='alert'>{error}</p>}

        <p className='mt-6 text-sm text-slate-600'>
          Need a patient account? <Link className='font-medium text-primary hover:underline' to='/signup'>Sign up here</Link>
        </p>
      </form>
    </main>
  )
}

export default Login