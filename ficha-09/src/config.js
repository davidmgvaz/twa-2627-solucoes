// config.js — tudo o que muda de máquina para máquina vem do ambiente, com um default sensato.
// Everything that changes from machine to machine comes from the environment, with a sane default.
// O .env é lido pelo próprio Node: node --env-file-if-exists=.env (Node ≥ 22.9) — sem dotenv.
// Node itself reads .env (no dotenv): see the "dev" script.
export const config = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/twa-ficha09',   // Aula 10
  env: process.env.NODE_ENV ?? 'development',
}
