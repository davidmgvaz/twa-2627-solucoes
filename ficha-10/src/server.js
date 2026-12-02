// server.js — primeiro a base de dados, depois a porta. A app vive em app.js (testável sem porta).
// The database first, then the port. The app lives in app.js (testable without a port).
import mongoose from 'mongoose'
import { app } from './app.js'
import { config } from './config.js'
import { connectDb } from './db.js'

await connectDb()
console.log('MongoDB:', mongoose.connection.name)
app.listen(config.port, () => console.log(`http://localhost:${config.port} (${config.env})`))
