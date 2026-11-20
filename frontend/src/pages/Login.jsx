import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginDemoAdmin } from '../context/demoAdminAuth'
import { loginDemoAccount } from '../context/demoAuth'
import { loginDemoDoctor } from '../context/demoDoctorAuth'

const Login = () => {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    try {
      const enteredEmail = String(formData.get('email') || '')
      const normalizedEmail = enteredEmail.trim().toLowerCase()
      const email = normalizedEmail === 'admin@gamil.com' ? 'admin@gmail.com' : enteredEmail
      const password = String(formData.get('password') || '')

      if (email !== enteredEmail) setEmail(email)

      if (email.trim().toLowerCase() === 'admin@gmail.com') {
        loginDemoAdmin(email, password)
        navigate('/admin/dashboard', { replace: true })
        return
      }

      if (email.trim().toLowerCase() === 'doctor@gmail.com') {
        loginDemoDoctor(email, password)
        navigate('/doctor/dashboard', { replace: true })
        return
      }

      await loginDemoAccount(email, password)
      navigate('/', { replace: true })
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
          <p className='mt-1.5 text-sm text-slate-600'>Please login to book appointment</p>
        </div>

        <label className='mb-4 block text-sm font-medium text-slate-700' htmlFor='login-email'>
          Email
          <input className='mt-1.5 h-10 w-full rounded-sm border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100' id='login-email' name='email' type='email' autoComplete='email' value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>

        <label className='mb-5 block text-sm font-medium text-slate-700' htmlFor='login-password'>
          Password
          <span className='relative mt-1.5 block'>
            <input className='h-10 w-full rounded-sm border border-slate-300 px-3 pr-11 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100' id='login-password' name='password' type={showPassword ? 'text' : 'password'} autoComplete='current-password' required />
            <button
              type='button'
              onClick={() => setShowPassword((visible) => !visible)}
              className='absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 hover:text-slate-700'
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              <svg className='h-5 w-5' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                {showPassword
                  ? <><path d='M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z' /><circle cx='12' cy='12' r='3' /></>
                  : <><path d='M3 3l18 18' /><path d='M10.6 10.6a2 2 0 0 0 2.8 2.8' /><path d='M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a14.8 14.8 0 0 1-3 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 4-.8' /></>}
              </svg>
            </button>
          </span>
        </label>

        <button type='submit' disabled={isSubmitting} className='min-h-11 w-full rounded-sm bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70'>
          {isSubmitting ? 'Logging in...' : 'Login'}
        </button>
        {error && <p className='mt-3 text-sm text-red-600' role='alert'>{error}</p>}

        <p className='mt-6 text-sm text-slate-600'>
          Don't have an account? <Link className='font-medium text-primary hover:underline' to='/signup'>Sign up here</Link>
        </p>
      </form>
    </main>
  )
}

export default Login