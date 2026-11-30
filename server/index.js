import app from './app.js'

const PORT = process.env.API_PORT || 5000
const HOST = process.env.API_HOST || '127.0.0.1'

app.listen(Number(PORT), HOST, () => {
  console.log(`Crazy Tours Travel API running at http://${HOST}:${PORT}`)
})
