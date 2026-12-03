import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createDemoAccount, hasDemoAdminAccount } from '../context/demoAuth'

const SignUp = () => {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [role, setRole] = useState('patient')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    try {
      const user = await createDemoAccount(formData.get('name'), formData.get('email'), formData.get('password'), { role })
      navigate(user.role === 'admin' ? '/admin/dashboard' : '/', { replace: true })
    } catch (signupError) {
      setError(signupError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className='flex min-h-[85vh] justify-center pt-4 pb-16'>
      <form onSubmit={handleSubmit} className='h-fit w-full max-w-[400px] rounded-lg border border-slate-200 bg-white px-7 py-8 shadow-[0_12px_30px_rgba(37,99,235,0.07)] sm:px-9'>
        <div className='mb-6'>
          <h1 className='text-xl font-semibold text-slate-700'>Create Account</h1>
          <p className='mt-1.5 text-sm text-slate-600'>Please sign up to book appointment</p>
        </div>

        <label className='mb-4 block text-sm font-medium text-slate-700' htmlFor='signup-role'>
          Account type
          <select id='signup-role' value={role} onChange={(event) => setRole(event.target.value)} className='mt-1.5 h-10 w-full rounded-sm border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100'>
            <option value='patient'>Patient</option>
            {!hasDemoAdminAccount() && <option value='admin'>Set up local administrator</option>}
          </select>
        </label>

        <label className='mb-4 block text-sm font-medium text-slate-700' htmlFor='signup-name'>
          Full Name
          <input className='mt-1.5 h-10 w-full rounded-sm border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100' id='signup-name' name='name' type='text' autoComplete='name' placeholder='Enter your full name' required />
        </label>

        <label className='mb-4 block text-sm font-medium text-slate-700' htmlFor='signup-email'>
          Email
          <input className='mt-1.5 h-10 w-full rounded-sm border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100' id='signup-email' name='email' type='email' autoComplete='email' placeholder='Enter your email' required />
        </label>

        <label className='mb-5 block text-sm font-medium text-slate-700' htmlFor='signup-password'>
          Password
          <input className='mt-1.5 h-10 w-full rounded-sm border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100' id='signup-password' name='password' type='password' autoComplete='new-password' placeholder='Create a password' minLength={8} required />
        </label>

        <button type='submit' disabled={isSubmitting} className='min-h-11 w-full rounded-sm bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70'>
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </button>
        <p className='mt-3 text-xs leading-5 text-amber-700'>Local prototype only: accounts and data stay in this browser and are not secure or shared with other devices.</p>
        {error && <p className='mt-3 text-sm text-red-600' role='alert'>{error}</p>}

        <p className='mt-6 text-sm text-slate-600'>
          Already have an account? <Link className='font-medium text-primary hover:underline' to='/login'>Login here</Link>
        </p>
      </form>
    </main>
  )
}

export default SignUp