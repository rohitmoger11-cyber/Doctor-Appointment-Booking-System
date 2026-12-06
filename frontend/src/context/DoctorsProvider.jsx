import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import { DoctorsContext } from './DoctorsContext'

const backendUrl = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000').replace(/\/+$/, '')

export const DoctorsProvider = ({ children }) => {
  const [doctors, setDoctors] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    const fetchDoctors = async () => {
      try {
        const { data } = await axios.get(`${backendUrl}/api/doctor/list`, {
          signal: controller.signal
        })

        if (!data.success || !Array.isArray(data.doctors)) {
          throw new Error(data.message || 'Unable to load doctors.')
        }

        setDoctors(data.doctors)
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError.response?.data?.message || requestError.message || 'Unable to load doctors.')
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    fetchDoctors()
    return () => controller.abort()
  }, [])

  const value = useMemo(() => ({ doctors, isLoading, error }), [doctors, isLoading, error])
  return <DoctorsContext.Provider value={value}>{children}</DoctorsContext.Provider>
}
