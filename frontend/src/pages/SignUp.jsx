import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import {
  requestPatientRegistrationOtp,
  resendPatientRegistrationOtp,
  verifyPatientRegistrationOtp
} from '../context/demoAuth'

const SignUp = () => {
  const navigate = useNavigate()
  const [stage, setStage] = useState('details')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [resendIn, setResendIn] = useState(0)

  useEffect(() => {
    if (resendIn <= 0) return undefined
    const timer = window.setTimeout(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [resendIn])

  const handleRequestCode = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const result = await requestPatientRegistrationOtp(name, email, password)
      setStage('verification')
      setResendIn(result.retryAfterSeconds || 60)
      toast.success(result.message || 'Verification code sent.')
    } catch (requestError) {
      setError(requestError.message)
      if (requestError.retryAfterSeconds) setResendIn(requestError.retryAfterSeconds)
      toast.error(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleVerifyCode = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await verifyPatientRegistrationOtp(email, otp)
      toast.success('Account created successfully.')
      navigate('/', { replace: true })
    } catch (verificationError) {
      setError(verificationError.message)
      toast.error(verificationError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendCode = async () => {
    if (isResending || resendIn > 0) return
    setError('')
    setIsResending(true)

    try {
      const result = await resendPatientRegistrationOtp(email)
      setOtp('')
      setResendIn(result.retryAfterSeconds || 60)
      toast.success(result.message || 'A new verification code was sent.')
    } catch (resendError) {
      setError(resendError.message)
      if (resendError.retryAfterSeconds) setResendIn(resendError.retryAfterSeconds)
      toast.error(resendError.message)
    } finally {
      setIsResending(false)
    }
  }

  const startOver = () => {
    setStage('details')
    setOtp('')
    setError('')
  }

  return (
    <main className='flex min-h-[85vh] justify-center pt-4 pb-16'>
      {stage === 'details' ? (
        <form onSubmit={handleRequestCode} className='h-fit w-full max-w-[400px] rounded-lg border border-slate-200 bg-white px-7 py-8 shadow-[0_12px_30px_rgba(37,99,235,0.07)] sm:px-9'>
          <div className='mb-6'>
            <h1 className='text-xl font-semibold text-slate-700'>Create Account</h1>
            <p className='mt-1.5 text-sm text-slate-600'>Please sign up to book appointment</p>
          </div>

          <label className='mb-4 block text-sm font-medium text-slate-700' htmlFor='signup-name'>
            Full Name
            <input
              className='mt-1.5 h-10 w-full rounded-sm border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100'
              id='signup-name'
              name='name'
              type='text'
              autoComplete='name'
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </label>

          <label className='mb-4 block text-sm font-medium text-slate-700' htmlFor='signup-email'>
            Email
            <input
              className='mt-1.5 h-10 w-full rounded-sm border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100'
              id='signup-email'
              name='email'
              type='email'
              autoComplete='email'
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label className='mb-5 block text-sm font-medium text-slate-700' htmlFor='signup-password'>
            Password
            <input
              className='mt-1.5 h-10 w-full rounded-sm border border-slate-300 px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100'
              id='signup-password'
              name='password'
              type='password'
              autoComplete='new-password'
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          <button type='submit' disabled={isSubmitting} className='min-h-11 w-full rounded-sm bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70'>
            {isSubmitting ? 'Sending code...' : 'Continue with email'}
          </button>
          {error && <p className='mt-3 text-sm text-red-600' role='alert'>{error}</p>}

          <p className='mt-6 text-sm text-slate-600'>
            Already have an account? <Link className='font-medium text-primary hover:underline' to='/login'>Login here</Link>
          </p>
        </form>
      ) : (
        <form onSubmit={handleVerifyCode} className='h-fit w-full max-w-[400px] rounded-lg border border-slate-200 bg-white px-7 py-8 shadow-[0_12px_30px_rgba(37,99,235,0.07)] sm:px-9'>
          <div className='mb-6'>
            <h1 className='text-xl font-semibold text-slate-700'>Verify your email</h1>
            <p className='mt-1.5 text-sm leading-5 text-slate-600'>
              Enter the 6-digit code sent to <span className='font-medium text-slate-700'>{email}</span>.
              The code is valid for 10 minutes.
            </p>
          </div>

          <label className='mb-5 block text-sm font-medium text-slate-700' htmlFor='signup-otp'>
            Verification code
            <input
              className='mt-1.5 h-11 w-full rounded-sm border border-slate-300 px-3 text-center text-lg tracking-[0.35em] text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-blue-100'
              id='signup-otp'
              name='otp'
              type='text'
              inputMode='numeric'
              autoComplete='one-time-code'
              pattern='[0-9]{6}'
              maxLength={6}
              value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
              aria-describedby='signup-otp-help'
              required
            />
            <span id='signup-otp-help' className='mt-1.5 block text-xs font-normal text-slate-500'>
              Do not share this code with anyone.
            </span>
          </label>

          <button type='submit' disabled={isSubmitting || otp.length !== 6} className='min-h-11 w-full rounded-sm bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70'>
            {isSubmitting ? 'Verifying...' : 'Verify and create account'}
          </button>
          {error && <p className='mt-3 text-sm text-red-600' role='alert'>{error}</p>}

          <div className='mt-5 flex items-center justify-between gap-3 text-sm'>
            <button type='button' onClick={startOver} className='text-slate-600 underline underline-offset-2 hover:text-primary'>
              Change details
            </button>
            <button
              type='button'
              onClick={handleResendCode}
              disabled={isResending || resendIn > 0}
              className='font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline'
            >
              {isResending ? 'Sending...' : resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
            </button>
          </div>
        </form>
      )}
    </main>
  )
}

export default SignUp
