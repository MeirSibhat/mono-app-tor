'use strict';
/**
 * seed-business.js — Seeds businesses, workers, services, availability & appointments
 * Usage: node seed-business.js
 */

const mongoose = require('mongoose');
const bcryptjs  = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });
require('dotenv').config({ path: '.env' });

const URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tor-db';

// ─── Schemas ──────────────────────────────────────────────────────────────────

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email:    { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role:     { type: String, enum: ['user','admin','super-admin','customer'], default: 'user' },
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business' },
  firstName: String, lastName: String, phone: String, yearsExperience: Number,
  isPremium: { type: Boolean, default: false },
  isActive:  { type: Boolean, default: true },
}, { timestamps: true });

const businessSchema = new mongoose.Schema({
  name: String, description: String, category: String,
  slug: { type: String, unique: true, sparse: true },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  address: { street: String, city: String, country: String, zipCode: String },
  phone: String,
  workingHours: [{
    dayOfWeek: Number, open: String, close: String, isOpen: Boolean, _id: false,
  }],
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const serviceSchema = new mongoose.Schema({
  name: String, description: String,
  businessId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Business' },
  basePrice:    Number,
  baseDuration: Number,
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const workerServiceSchema = new mongoose.Schema({
  workerId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  serviceId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business' },
  price: Number, duration: Number, isActive: { type: Boolean, default: true },
}, { timestamps: true });

const availabilitySchema = new mongoose.Schema({
  workerId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  businessId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Business' },
  date:        Date,   // specific calendar date (midnight UTC)
  startTime:   String,
  endTime:     String,
  isAvailable: { type: Boolean, default: true },
}, { timestamps: true });

const appointmentSchema = new mongoose.Schema({
  customerId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  workerId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  serviceId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
  businessId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Business' },
  date: Date, startTime: String, endTime: String,
  status: { type: String, enum: ['pending','confirmed','completed','cancelled'], default: 'pending' },
  totalPrice: Number, notes: String,
}, { timestamps: true });

const User         = mongoose.model('User',         userSchema);
const Business     = mongoose.model('Business',     businessSchema);
const Service      = mongoose.model('Service',      serviceSchema);
const WorkerService= mongoose.model('WorkerService',workerServiceSchema);
const Availability = mongoose.model('Availability', availabilitySchema);
const Appointment  = mongoose.model('Appointment',  appointmentSchema);

// ─── Helpers ──────────────────────────────────────────────────────────────────

const hash = (pw) => bcryptjs.hash(pw, 10);
const addMinutes = (time, mins) => {
  const [h, m] = time.split(':').map(Number);
  const d = new Date(0, 0, 0, h, m + mins);
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
};
const dateOffset = (daysAgo, hour, min=0) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, min, 0, 0);
  return d;
};

const WORK_DAYS = [0,1,2,3,4,5,6].map(day => ({
  dayOfWeek: day, open: '09:00', close: '20:00', isOpen: day !== 0, // closed Sunday
}));

// ─── Main ─────────────────────────────────────────────────────────────────────

async function seed() {
  console.log('🔄 Connecting:', URI);
  await mongoose.connect(URI);
  console.log('✅ Connected\n');

  // Clear business-related collections only (keep base users)
  await Promise.all([
    Appointment.deleteMany({}),
    WorkerService.deleteMany({}),
    Availability.deleteMany({}),
    Service.deleteMany({}),
    Business.deleteMany({}),
  ]);
  // Remove workers and customers from previous seeds
  await User.deleteMany({ role: { $in: ['customer'] } });
  await User.deleteMany({ businessId: { $exists: true, $ne: null } });

  console.log('🗑️  Business collections cleared\n');

  // ── Admins (use existing bob & yael, or create if missing) ────────────────
  let adminBarber = await User.findOne({ email: 'bob@example.com' });
  let adminBistro  = await User.findOne({ email: 'yael@example.com' });

  if (!adminBarber) {
    adminBarber = await User.create({
      username: 'bob_smith', email: 'bob@example.com',
      password: await hash('Admin@1234'), role: 'admin',
      firstName: 'Bob', lastName: 'Smith', isPremium: true, isActive: true,
    });
  }
  if (!adminBistro) {
    adminBistro = await User.create({
      username: 'yael_cohen', email: 'yael@example.com',
      password: await hash('Admin@1234'), role: 'admin',
      firstName: 'יעל', lastName: 'כהן', isPremium: true, isActive: true,
    });
  }

  // ── Business 1: Barber ────────────────────────────────────────────────────
  console.log('✂️  Creating Barber Business...');
  const barber = await Business.create({
    name: 'מספרת ליאור', description: 'מספרה מקצועית במרכז תל אביב',
    category: 'מספרה', slug: 'barber-lior', adminId: adminBarber._id,
    address: { street: 'דיזנגוף 50', city: 'תל אביב', country: 'ישראל', zipCode: '6433220' },
    phone: '03-1234567', workingHours: WORK_DAYS, isActive: true,
  });
  await User.findByIdAndUpdate(adminBarber._id, { businessId: barber._id });

  // Workers for barber
  const barberWorkers = await User.insertMany([
    { username: 'lior_senior',  email: 'lior@barber.com',  password: await hash('Worker@1234'), role: 'user', businessId: barber._id, firstName: 'ליאור',  lastName: 'כץ',     phone: '050-1111111', yearsExperience: 10, isActive: true },
    { username: 'moshe_mid',    email: 'moshe@barber.com', password: await hash('Worker@1234'), role: 'user', businessId: barber._id, firstName: 'משה',   lastName: 'לוי',    phone: '050-2222222', yearsExperience: 5,  isActive: true },
    { username: 'yossi_junior', email: 'yossi@barber.com', password: await hash('Worker@1234'), role: 'user', businessId: barber._id, firstName: 'יוסי',  lastName: 'אברהם',  phone: '050-3333333', yearsExperience: 1,  isActive: true },
  ]);

  // Services for barber
  const [barberCut, barberBeard] = await Service.insertMany([
    { name: 'תספורת',      description: 'תספורת מלאה כולל שטיפה וסידור', businessId: barber._id, basePrice: 100, baseDuration: 30, isActive: true },
    { name: 'גילוח זקן',  description: 'גילוח ועיצוב זקן מקצועי',        businessId: barber._id, basePrice: 60,  baseDuration: 20, isActive: true },
  ]);

  // WorkerService — different price per worker
  const [lior, moshe, yossi] = barberWorkers;
  await WorkerService.insertMany([
    { workerId: lior._id,  serviceId: barberCut._id,   businessId: barber._id, price: 200, duration: 30 },
    { workerId: lior._id,  serviceId: barberBeard._id,  businessId: barber._id, price: 100, duration: 20 },
    { workerId: moshe._id, serviceId: barberCut._id,   businessId: barber._id, price: 120, duration: 35 },
    { workerId: moshe._id, serviceId: barberBeard._id,  businessId: barber._id, price: 70,  duration: 25 },
    { workerId: yossi._id, serviceId: barberCut._id,   businessId: barber._id, price: 50,  duration: 40 },
    { workerId: yossi._id, serviceId: barberBeard._id,  businessId: barber._id, price: 40,  duration: 30 },
  ]);

  // Availability — date-specific for next 14 days
  // lior: Mon-Sat 09:00-19:00 for 14 days
  // moshe: Mon-Fri 10:00-18:00 for 7 days only (week 2 & 3 will use business default)
  // yossi: no records → always uses business default
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const utcDay = (d) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));

  const liorAvail = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(now); d.setDate(d.getDate() + i);
    if (d.getDay() === 0) continue; // skip Sunday (barbershop closed)
    liorAvail.push({ workerId: lior._id, businessId: barber._id, date: utcDay(d), startTime: '09:00', endTime: '19:00', isAvailable: true });
  }
  if (liorAvail.length) await Availability.insertMany(liorAvail);

  const mosheAvail = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now); d.setDate(d.getDate() + i);
    const dow = d.getDay();
    if (dow === 0 || dow === 6) continue; // skip Sun+Sat
    mosheAvail.push({ workerId: moshe._id, businessId: barber._id, date: utcDay(d), startTime: '10:00', endTime: '18:00', isAvailable: true });
  }
  if (mosheAvail.length) await Availability.insertMany(mosheAvail);

  console.log(`   ✅ ${barber.name} — 3 עובדים, 2 שירותים`);

  // ── Business 2: Bistro ────────────────────────────────────────────────────
  console.log('\n🍽️  Creating Bistro Business...');
  const bistro = await Business.create({
    name: 'ביסטרו אורן', description: 'ביסטרו איכותי עם טיפולי יופי',
    category: 'ביסטרו', slug: 'bistro-oren', adminId: adminBistro._id,
    address: { street: 'בן יהודה 22', city: 'ירושלים', country: 'ישראל', zipCode: '9423010' },
    phone: '02-7654321', workingHours: WORK_DAYS, isActive: true,
  });
  await User.findByIdAndUpdate(adminBistro._id, { businessId: bistro._id });

  const bistroWorkers = await User.insertMany([
    { username: 'rina_senior',  email: 'rina@bistro.com',  password: await hash('Worker@1234'), role: 'user', businessId: bistro._id, firstName: 'רינה',  lastName: 'גולד',   phone: '052-4444444', yearsExperience: 8, isActive: true },
    { username: 'tamar_junior', email: 'tamar@bistro.com', password: await hash('Worker@1234'), role: 'user', businessId: bistro._id, firstName: 'תמר',   lastName: 'שפירו',  phone: '052-5555555', yearsExperience: 2, isActive: true },
  ]);

  const [bistroFacial, bistroPedi] = await Service.insertMany([
    { name: 'טיפול פנים',     description: 'ניקוי וטיפול פנים מקצועי',  businessId: bistro._id, basePrice: 250, baseDuration: 60, isActive: true },
    { name: 'פדיקור',         description: 'טיפול מלא בכפות הרגליים',   businessId: bistro._id, basePrice: 150, baseDuration: 45, isActive: true },
  ]);

  const [rina, tamar] = bistroWorkers;
  await WorkerService.insertMany([
    { workerId: rina._id,  serviceId: bistroFacial._id, businessId: bistro._id, price: 350, duration: 60 },
    { workerId: rina._id,  serviceId: bistroPedi._id,   businessId: bistro._id, price: 180, duration: 45 },
    { workerId: tamar._id, serviceId: bistroFacial._id, businessId: bistro._id, price: 200, duration: 70 },
    { workerId: tamar._id, serviceId: bistroPedi._id,   businessId: bistro._id, price: 120, duration: 50 },
  ]);

  // rina: Mon-Sat 10:00-20:00 for 14 days; tamar: no records → business default
  const rinaAvail = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(now); d.setDate(d.getDate() + i);
    if (d.getDay() === 0) continue; // closed Sunday
    rinaAvail.push({ workerId: rina._id, businessId: bistro._id, date: utcDay(d), startTime: '10:00', endTime: '20:00', isAvailable: true });
  }
  if (rinaAvail.length) await Availability.insertMany(rinaAvail);

  console.log(`   ✅ ${bistro.name} — 2 עובדים, 2 שירותים`);

  // ── Customers ─────────────────────────────────────────────────────────────
  console.log('\n👥 Creating customers...');
  const customers = await User.insertMany([
    { username: 'customer_david',  email: 'david@client.com',  password: await hash('Client@1234'), role: 'customer', firstName: 'דוד',   lastName: 'לוי',    phone: '054-6661111', isActive: true },
    { username: 'customer_sara',   email: 'sara@client.com',   password: await hash('Client@1234'), role: 'customer', firstName: 'שרה',   lastName: 'כהן',    phone: '054-6662222', isActive: true },
    { username: 'customer_eli',    email: 'eli@client.com',    password: await hash('Client@1234'), role: 'customer', firstName: 'אלי',   lastName: 'גרוס',   phone: '054-6663333', isActive: true },
    { username: 'customer_nili',   email: 'nili@client.com',   password: await hash('Client@1234'), role: 'customer', firstName: 'ניל',   lastName: 'פרץ',    phone: '054-6664444', isActive: true },
    { username: 'customer_rami',   email: 'rami@client.com',   password: await hash('Client@1234'), role: 'customer', firstName: 'רמי',   lastName: 'שלום',   phone: '054-6665555', isActive: true },
  ]);
  console.log(`   ✅ ${customers.length} לקוחות נוצרו`);

  // ── Appointments ──────────────────────────────────────────────────────────
  console.log('\n📅 Creating appointments...');

  const [david, sara, eli, nili, rami] = customers;

  const appts = [
    // Barber appointments
    { customerId: david._id, workerId: lior._id,  serviceId: barberCut._id,   businessId: barber._id, date: dateOffset(5,10),  startTime: '10:00', endTime: addMinutes('10:00',30), status: 'completed', totalPrice: 200 },
    { customerId: sara._id,  workerId: lior._id,  serviceId: barberBeard._id, businessId: barber._id, date: dateOffset(3,11),  startTime: '11:00', endTime: addMinutes('11:00',20), status: 'completed', totalPrice: 100 },
    { customerId: eli._id,   workerId: moshe._id, serviceId: barberCut._id,   businessId: barber._id, date: dateOffset(2,14),  startTime: '14:00', endTime: addMinutes('14:00',35), status: 'confirmed', totalPrice: 120 },
    { customerId: rami._id,  workerId: yossi._id, serviceId: barberCut._id,   businessId: barber._id, date: dateOffset(1,9),   startTime: '09:00', endTime: addMinutes('09:00',40), status: 'confirmed', totalPrice: 50  },
    { customerId: david._id, workerId: moshe._id, serviceId: barberBeard._id, businessId: barber._id, date: dateOffset(-1,10), startTime: '10:00', endTime: addMinutes('10:00',25), status: 'pending',   totalPrice: 70  },
    { customerId: eli._id,   workerId: lior._id,  serviceId: barberCut._id,   businessId: barber._id, date: dateOffset(-2,15), startTime: '15:00', endTime: addMinutes('15:00',30), status: 'pending',   totalPrice: 200 },

    // Bistro appointments
    { customerId: nili._id,  workerId: rina._id,  serviceId: bistroFacial._id, businessId: bistro._id, date: dateOffset(4,11),  startTime: '11:00', endTime: addMinutes('11:00',60), status: 'completed', totalPrice: 350 },
    { customerId: sara._id,  workerId: tamar._id, serviceId: bistroPedi._id,   businessId: bistro._id, date: dateOffset(2,13),  startTime: '13:00', endTime: addMinutes('13:00',50), status: 'completed', totalPrice: 120 },
    { customerId: rami._id,  workerId: rina._id,  serviceId: bistroPedi._id,   businessId: bistro._id, date: dateOffset(1,16),  startTime: '16:00', endTime: addMinutes('16:00',45), status: 'confirmed', totalPrice: 180 },
    { customerId: nili._id,  workerId: tamar._id, serviceId: bistroFacial._id, businessId: bistro._id, date: dateOffset(-1,12), startTime: '12:00', endTime: addMinutes('12:00',70), status: 'pending',   totalPrice: 200 },
    { customerId: david._id, workerId: rina._id,  serviceId: bistroFacial._id, businessId: bistro._id, date: dateOffset(-3,10), startTime: '10:00', endTime: addMinutes('10:00',60), status: 'pending',   totalPrice: 350 },
  ];

  await Appointment.insertMany(appts);

  const statusCounts = appts.reduce((a,o) => { a[o.status]=(a[o.status]||0)+1; return a; }, {});
  console.log(`   ✅ ${appts.length} הזמנות`);
  Object.entries(statusCounts).forEach(([s,c]) => console.log(`      ${s}: ${c}`));

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n─────────────────────────────────────');
  console.log('📊 Business seed summary:');
  console.log(`   עסקים:    2 (מספרת ליאור, ביסטרו אורן)`);
  console.log(`   עובדים:   5 (3 במספרה, 2 בביסטרו)`);
  console.log(`   שירותים:  4 (2 לכל עסק)`);
  console.log(`   לקוחות:   ${customers.length}`);
  console.log(`   הזמנות:   ${appts.length}`);
  console.log('\n🔐 Login credentials:');
  console.log('   Admin מספרה  : bob@example.com    / Admin@1234');
  console.log('   Admin ביסטרו : yael@example.com   / Admin@1234');
  console.log('   עובד ותיק   : lior@barber.com    / Worker@1234');
  console.log('   לקוח        : david@client.com   / Client@1234');
  console.log('─────────────────────────────────────');
  console.log('✅ Done!\n');

  await mongoose.disconnect();
}

seed().catch(err => { console.error('❌', err.message); process.exit(1); });
