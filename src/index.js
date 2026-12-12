const express = require('express')
const dotenv = require('dotenv')
const mongoose = require('mongoose')
const cokieParser = require('cookie-parser')
const routes = require('./routes/route.js')
dotenv.config()

const app = express()

app.use(express.json())
app.use(cokieParser())


app.use('/api', routes)

const startBot = () => {
    try {
        mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log("MongoDB bazasiga muvaffaqiyatli ulandi");
    })
    .catch((err) => {
        console.log("Bazaga ulanishda xatolik yuz berdi:", err);
    });

    const PORT = process.env.PORT  || 5060
    app.listen(PORT, () => console.log(`Server http://localhost:${process.env.PORT}/ da ishlayabdi`))
    } catch (error) {
        console.log(error)
    }
}

startBot()

