// db.js — o ÚNICO sítio que conhece o URI. Os 3 s fazem o erro aparecer depressa quando o mongod está parado (omissão: 30 s).
// The ONLY place that knows the URI. The 3 s make the error show up fast when mongod is down (default: 30 s).
import mongoose from 'mongoose'
import { config } from './config.js'

export const connectDb = () =>
  mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 3000 })
