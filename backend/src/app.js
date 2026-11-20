import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import authRoutes from './routes/authRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import appointmentRoutes from './routes/appointmentRoutes.js'
import doctorRoutes from './routes/doctorRoutes.js'

const app = express()
const allowedOrigins = (process.env.CLIENT_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('This origin is not allowed by the API CORS policy.'))
  },
  credentials: true
}))
app.use(express.json({ limit: '3mb' }))
app.use(cookieParser())

app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))
app.use('/api/auth', authRoutes)
app.use('/api/doctors', doctorRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/appointments', appointmentRoutes)
app.use((_request, response) => response.status(404).json({ message: 'API endpoint not found.' }))

app.use((error, _request, response, _next) => {
  const status = Number.isInteger(error.status) ? error.status : 500
  if (status >= 500) console.error('API request failed:', error)
  return response.status(status).json({
    message: status >= 500 ? 'An unexpected server error occurred.' : error.message
  })
})

export default app
