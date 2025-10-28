require('dotenv').config();
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const session = require('express-session');
const flash = require('connect-flash');
const passport = require('passport');
const cookieParser = require('cookie-parser');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// connect (optional if not set)
if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(()=> console.log('MongoDB connected'))
    .catch(err => console.error('Mongo connection error', err));
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || 'devsecret',
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());
app.use(passport.session());
app.use(flash());
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// locals
app.use((req, res, next) => {
  res.locals.CASHAPP_TAG = process.env.CASHAPP_TAG || '$CustomBloomCreations';
  res.locals.DEPOSIT_AMOUNT = Number(process.env.DEPOSIT_AMOUNT || 25);
  res.locals.ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'CustomBloomCreations@gmail.com';
  next();
});

// routes
app.get('/', (req, res) => {
  res.render('home', {
    deliveryAreas: [
      "East St. Louis","Madison","Granite City","Venice","select St. Louis areas",
      "Fairview Heights","Belleville","Collinsville","Edwardsville","Caseyville","O'Fallon"
    ],
    turnaround: process.env.TURNAROUND_TEXT || '3-5 business days'
  });
});

app.get('/order', (req, res) => {
  res.render('order', {
    depositAmount: Number(process.env.DEPOSIT_AMOUNT || 25),
    cashTag: process.env.CASHAPP_TAG || '$CustomBloomCreations',
    deliveryDefault: Number(process.env.DELIVERY_DEFAULT_FEE || 25)
  });
});

app.post('/order', (req, res) => {
  // simple demo: in full app this would save to DB and handle uploads
  console.log('Order received', req.body);
  res.redirect('/thankyou');
});

app.get('/contact', (req, res) => {
  res.render('contact');
});

app.post('/contact', (req, res) => {
  // send email if SMTP configured (optional)
  const nodemailer = require('nodemailer');
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: false,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
    const { name, email, message } = req.body;
    transporter.sendMail({
      from: process.env.SMTP_USER,
      to: process.env.ADMIN_EMAIL,
      subject: `Contact form: ${name} <${email}>`,
      text: message
    }).catch(err => console.error('Mailer error', err));
  }
  res.redirect('/thankyou');
});

app.get('/thankyou', (req, res) => {
  res.render('thankyou', { email: process.env.ADMIN_EMAIL || 'CustomBloomCreations@gmail.com' });
});

app.listen(PORT, () => console.log('Server running on port', PORT));
