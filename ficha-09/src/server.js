// server.js — a única coisa que este ficheiro faz é abrir a porta. A app vive em app.js (testável sem porta).
// The only thing this file does is open the port. The app lives in app.js (testable without a port).
import { app } from './app.js'
import { config } from './config.js'

app.listen(config.port, () => console.log(`http://localhost:${config.port} (${config.env})`))
