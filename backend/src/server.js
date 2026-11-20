import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'

const requiredEnvironment = ['MONGODB_URI', 'JWT_SECRET', 'OTP_HASH_SECRET']
const missingEnvironment = requiredEnvironment.filter((key) => !process.env[key])
const templateValues = requiredEnvironment.filter((key) => (
  /replace-with|<username>|<password>|<cluster-host>/i.test(process.env[key] || '')
))

if (missingEnvironment.length || templateValues.length) {
  const invalidValues = [...missingEnvironment, ...templateValues.filter((key) => !missingEnvironment.includes(key))]
  throw new Error(`Configure these backend/.env values before starting the API: ${invalidValues.join(', ')}.`)
}
if (process.env.JWT_SECRET.length < 32 || process.env.OTP_HASH_SECRET.length < 32) {
  throw new Error('JWT_SECRET and OTP_HASH_SECRET must each be at least 32 characters.')
}

const port = Number(process.env.PORT || 4000)
await mongoose.connect(process.env.MONGODB_URI)
app.listen(port, () => {
  console.log(`HealthHub API listening on port ${port}`)
})
