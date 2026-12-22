const express = require('express')
const path = require('path')
const dotenv = require('dotenv')
const mongoose = require('mongoose')
const cokieParser = require('cookie-parser')
const routes = require('./routes/route.js')
const notFound = require('./middlewares/notFound.js')
const errorHandler = require('./middlewares/errorHandler.js')
const { startTelegramBot } = require('./bot/bot.js')
dotenv.config()

const app = express()

app.use((req, res, next) => {
    const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://localhost:5174').split(',').map(o => o.trim())
    const origin = req.headers.origin
    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin)
        res.setHeader('Access-Control-Allow-Credentials', 'true')
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS')
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    }
    if (req.method === 'OPTIONS') {
        return res.sendStatus(204)
    }
    next()
})

app.use(express.json())
app.use(cokieParser())
app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || 'uploads')))

app.use('/api', routes)
app.use(notFound)
app.use(errorHandler)

const startBot = () => {
    try {
        mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log("MongoDB bazasiga muvaffaqiyatli ulandi");
        const bot = startTelegramBot()
        if (bot) console.log("🤖 Bot ishga tushdi")
    })
    .catch((err) => {
        console.log("Bazaga ulanishda xatolik yuz berdi:", err);
    });

    const PORT = process.env.PORT  || 5060
    app.listen(PORT, () => console.log(`Server http://localhost:${PORT}/ da ishlayabdi`))
    } catch (error) {
        console.log(error)
    }
}

startBot()