'use strict';

/**
 * seed-full.js — Full database seed with realistic data
 * Usage: node seed-full.js
 */

const mongoose = require('mongoose');
const bcryptjs = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });
require('dotenv').config({ path: '.env' });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tor-db';

// ─── Schemas ──────────────────────────────────────────────────────────────────

const userSchema = new mongoose.Schema(
  {
    username:  { type: String, required: true, unique: true, trim: true },
    email:     { type: String, required: true, unique: true, lowercase: true },
    password:  { type: String, required: true },
    firstName: { type: String, required: true },
    lastName:  { type: String, required: true },
    phone:     String,
    role:      { type: String, enum: ['user', 'admin', 'super-admin'], default: 'user' },
    isPremium: { type: Boolean, default: false },
    isActive:  { type: Boolean, default: true },
    address: {
      street:  String,
      city:    String,
      country: String,
      zipCode: String,
    },
  },
  { timestamps: true }
);

const roleSchema = new mongoose.Schema(
  {
    name:        { type: String, enum: ['user', 'admin', 'super-admin'], required: true, unique: true },
    permissions: { type: [String], default: [] },
    description: String,
  },
  { timestamps: true }
);

const permissionSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, unique: true },
    description: String,
    resource:    { type: String, required: true },
    action:      { type: String, required: true, enum: ['read', 'write', 'delete', 'manage'] },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true },
    description: { type: String, required: true },
    category:    { type: String, required: true, enum: ['Fish','Meat','Grains','Dairy','Vegetables','Fruits','Beverages','Snacks'] },
    price:       { type: Number, required: true, min: 0 },
    stock:       { type: Number, required: true, min: 0 },
    sku:         { type: String, required: true, unique: true, uppercase: true },
    isActive:    { type: Boolean, default: true },
    tags:        { type: [String], default: [] },
  },
  { timestamps: true }
);

const orderItemSchema = new mongoose.Schema(
  {
    productId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    quantity:    { type: Number, required: true, min: 1 },
    unitPrice:   { type: Number, required: true, min: 0 },
    subtotal:    { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber:  { type: String, required: true, unique: true, uppercase: true },
    userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items:        { type: [orderItemSchema], required: true },
    totalAmount:  { type: Number, required: true, min: 0 },
    status:       { type: String, enum: ['pending','processing','shipped','delivered','cancelled'], default: 'pending' },
    paymentMethod:{ type: String, enum: ['credit_card','debit_card','paypal','bank_transfer','cash'], required: true },
    paymentStatus:{ type: String, enum: ['unpaid','paid','refunded'], default: 'unpaid' },
    shippingAddress: {
      street:  { type: String, required: true },
      city:    { type: String, required: true },
      country: { type: String, required: true },
      zipCode: { type: String, required: true },
    },
    notes: String,
  },
  { timestamps: true }
);

const User       = mongoose.model('User',       userSchema);
const Role       = mongoose.model('Role',       roleSchema);
const Permission = mongoose.model('Permission', permissionSchema);
const Product    = mongoose.model('Product',    productSchema);
const Order      = mongoose.model('Order',      orderSchema);

// ─── Data ─────────────────────────────────────────────────────────────────────

const PERMISSIONS_DATA = [
  { name: 'read:profile',     description: 'View own profile',          resource: 'profile',   action: 'read'   },
  { name: 'write:profile',    description: 'Edit own profile',          resource: 'profile',   action: 'write'  },
  { name: 'read:public',      description: 'View public content',       resource: 'public',    action: 'read'   },
  { name: 'read:users',       description: 'View all users',            resource: 'users',     action: 'read'   },
  { name: 'write:users',      description: 'Create / edit users',       resource: 'users',     action: 'write'  },
  { name: 'delete:users',     description: 'Delete users',              resource: 'users',     action: 'delete' },
  { name: 'access:admin',     description: 'Access admin dashboard',    resource: 'admin',     action: 'read'   },
  { name: 'read:orders',      description: 'View all orders',           resource: 'orders',    action: 'read'   },
  { name: 'write:orders',     description: 'Create / edit orders',      resource: 'orders',    action: 'write'  },
  { name: 'delete:orders',    description: 'Delete orders',             resource: 'orders',    action: 'delete' },
  { name: 'read:products',    description: 'View all products',         resource: 'products',  action: 'read'   },
  { name: 'write:products',   description: 'Create / edit products',    resource: 'products',  action: 'write'  },
  { name: 'delete:products',  description: 'Delete products',           resource: 'products',  action: 'delete' },
  { name: 'read:all',         description: 'View everything',           resource: '*',         action: 'read'   },
  { name: 'write:all',        description: 'Edit everything',           resource: '*',         action: 'write'  },
  { name: 'delete:all',       description: 'Delete everything',         resource: '*',         action: 'delete' },
  { name: 'manage:roles',     description: 'Manage roles & permissions',resource: 'roles',     action: 'manage' },
  { name: 'access:super-admin',description: 'Access super-admin panel', resource: 'super-admin',action: 'read'  },
];

const ROLES_DATA = [
  {
    name: 'user',
    description: 'Regular user with basic access',
    permissions: ['read:profile', 'write:profile', 'read:public', 'read:products'],
  },
  {
    name: 'admin',
    description: 'Administrator with user and content management access',
    permissions: [
      'read:profile', 'write:profile', 'read:public',
      'read:users', 'write:users', 'delete:users',
      'access:admin', 'read:orders', 'write:orders',
      'read:products', 'write:products',
    ],
  },
  {
    name: 'super-admin',
    description: 'Full system access',
    permissions: ['read:all', 'write:all', 'delete:all', 'manage:roles', 'access:super-admin', 'access:admin'],
  },
];

const RAW_USERS = [
  // Super admins
  { username: 'alice_johnson',  email: 'alice@example.com',   password: 'Admin@1234',  firstName: 'Alice',   lastName: 'Johnson',   phone: '+972-50-1001001', role: 'super-admin', isPremium: true,  isActive: true,  address: { street: 'Rothschild Blvd 1',  city: 'Tel Aviv',    country: 'Israel', zipCode: '6688101' } },
  // Admins
  { username: 'bob_smith',      email: 'bob@example.com',     password: 'Admin@1234',  firstName: 'Bob',     lastName: 'Smith',     phone: '+972-50-1002002', role: 'admin',       isPremium: true,  isActive: true,  address: { street: 'Dizengoff 50',       city: 'Tel Aviv',    country: 'Israel', zipCode: '6433220' } },
  { username: 'yael_cohen',     email: 'yael@example.com',    password: 'Admin@1234',  firstName: 'Yael',    lastName: 'Cohen',     phone: '+972-52-2003003', role: 'admin',       isPremium: true,  isActive: true,  address: { street: 'Ben Yehuda 22',      city: 'Jerusalem',   country: 'Israel', zipCode: '9423010' } },
  // Regular users
  { username: 'dan_levy',       email: 'dan@example.com',     password: 'User@1234',   firstName: 'Dan',     lastName: 'Levy',      phone: '+972-54-3004004', role: 'user',        isPremium: true,  isActive: true,  address: { street: 'Herzl 15',           city: 'Haifa',       country: 'Israel', zipCode: '3303388' } },
  { username: 'maya_shapiro',   email: 'maya@example.com',    password: 'User@1234',   firstName: 'Maya',    lastName: 'Shapiro',   phone: '+972-50-4005005', role: 'user',        isPremium: true,  isActive: true,  address: { street: 'HaNassi 100',        city: 'Haifa',       country: 'Israel', zipCode: '3460808' } },
  { username: 'noam_bar',       email: 'noam@example.com',    password: 'User@1234',   firstName: 'Noam',    lastName: 'Bar',       phone: '+972-52-5006006', role: 'user',        isPremium: false, isActive: true,  address: { street: 'Jabotinsky 7',       city: 'Ramat Gan',   country: 'Israel', zipCode: '5252003' } },
  { username: 'lihi_mizrahi',   email: 'lihi@example.com',    password: 'User@1234',   firstName: 'Lihi',    lastName: 'Mizrahi',   phone: '+972-54-6007007', role: 'user',        isPremium: false, isActive: true,  address: { street: 'Weizmann 3',         city: 'Rehovot',     country: 'Israel', zipCode: '7610001' } },
  { username: 'oren_katz',      email: 'oren@example.com',    password: 'User@1234',   firstName: 'Oren',    lastName: 'Katz',      phone: '+972-50-7008008', role: 'user',        isPremium: true,  isActive: true,  address: { street: 'Begin 30',           city: 'Beer Sheva',  country: 'Israel', zipCode: '8469208' } },
  { username: 'shira_friedman', email: 'shira@example.com',   password: 'User@1234',   firstName: 'Shira',   lastName: 'Friedman',  phone: '+972-52-8009009', role: 'user',        isPremium: false, isActive: true,  address: { street: 'HaAtzmaut 45',       city: 'Netanya',     country: 'Israel', zipCode: '4244403' } },
  { username: 'itay_levi',      email: 'itay@example.com',    password: 'User@1234',   firstName: 'Itay',    lastName: 'Levi',      phone: '+972-54-9010010', role: 'user',        isPremium: false, isActive: true,  address: { street: 'Sokolov 12',         city: 'Petah Tikva', country: 'Israel', zipCode: '4951615' } },
  { username: 'tali_rosenberg', email: 'tali@example.com',    password: 'User@1234',   firstName: 'Tali',    lastName: 'Rosenberg', phone: '+972-50-1011011', role: 'user',        isPremium: true,  isActive: true,  address: { street: 'Yitzhak Rabin 5',    city: 'Rishon LeZion',country: 'Israel', zipCode: '7526413' } },
  { username: 'amit_peretz',    email: 'amit@example.com',    password: 'User@1234',   firstName: 'Amit',    lastName: 'Peretz',    phone: '+972-52-1212012', role: 'user',        isPremium: false, isActive: true,  address: { street: 'HaHistadrut 8',      city: 'Ashdod',      country: 'Israel', zipCode: '7760420' } },
  { username: 'noa_stern',      email: 'noa@example.com',     password: 'User@1234',   firstName: 'Noa',     lastName: 'Stern',     phone: '+972-54-1313013', role: 'user',        isPremium: false, isActive: false, address: { street: 'Kaplanski 4',        city: 'Eilat',       country: 'Israel', zipCode: '8851308' } },
  { username: 'eyal_ben_david', email: 'eyal@example.com',    password: 'User@1234',   firstName: 'Eyal',    lastName: 'Ben David', phone: '+972-50-1414014', role: 'user',        isPremium: true,  isActive: true,  address: { street: 'Trumpeldor 11',      city: 'Tel Aviv',    country: 'Israel', zipCode: '6341902' } },
  { username: 'roni_avraham',   email: 'roni@example.com',    password: 'User@1234',   firstName: 'Roni',    lastName: 'Avraham',   phone: '+972-52-1515015', role: 'user',        isPremium: false, isActive: true,  address: { street: 'Gordon 9',           city: 'Tel Aviv',    country: 'Israel', zipCode: '6358323' } },
  { username: 'gal_nachum',     email: 'gal@example.com',     password: 'User@1234',   firstName: 'Gal',     lastName: 'Nachum',    phone: '+972-54-1616016', role: 'user',        isPremium: false, isActive: true,  address: { street: 'Bialik 20',          city: 'Givatayim',   country: 'Israel', zipCode: '5340132' } },
  { username: 'dana_halevi',    email: 'dana@example.com',    password: 'User@1234',   firstName: 'Dana',    lastName: 'HaLevi',    phone: '+972-50-1717017', role: 'user',        isPremium: true,  isActive: true,  address: { street: 'Namir 66',           city: 'Tel Aviv',    country: 'Israel', zipCode: '6291040' } },
  { username: 'ron_deutsch',    email: 'ron@example.com',     password: 'User@1234',   firstName: 'Ron',     lastName: 'Deutsch',   phone: '+972-52-1818018', role: 'user',        isPremium: false, isActive: false, address: { street: 'Neve Shaanan 3',     city: 'Haifa',       country: 'Israel', zipCode: '3352514' } },
  { username: 'michal_simon',   email: 'michal@example.com',  password: 'User@1234',   firstName: 'Michal',  lastName: 'Simon',     phone: '+972-54-1919019', role: 'user',        isPremium: true,  isActive: true,  address: { street: 'HaYarkon 200',       city: 'Tel Aviv',    country: 'Israel', zipCode: '6340402' } },
  { username: 'yuval_klein',    email: 'yuval@example.com',   password: 'User@1234',   firstName: 'Yuval',   lastName: 'Klein',     phone: '+972-50-2020020', role: 'user',        isPremium: false, isActive: true,  address: { street: 'Ahad HaAm 17',      city: 'Tel Aviv',    country: 'Israel', zipCode: '6525228' } },
];

const PRODUCTS = [
  // Fish
  { name: 'Atlantic Salmon Fillet',    description: 'Fresh Atlantic salmon fillet, wild-caught. Rich in Omega-3. 300g.',           category: 'Fish',       price: 18.99, stock: 120, sku: 'FSH-SAL-001', isActive: true, tags: ['fish','seafood','omega-3','fresh'] },
  { name: 'Sea Bass Whole',            description: 'Fresh whole sea bass, Mediterranean catch. Great for grilling. 500g.',         category: 'Fish',       price: 22.50, stock: 80,  sku: 'FSH-SBS-002', isActive: true, tags: ['fish','sea-bass','grilling','fresh'] },
  { name: 'Tuna Steak',               description: 'Sushi-grade yellowfin tuna steak. 200g vacuum-packed.',                        category: 'Fish',       price: 16.75, stock: 60,  sku: 'FSH-TUN-003', isActive: true, tags: ['tuna','sushi-grade','premium'] },
  // Meat
  { name: 'Grass-Fed Beef Sirloin',   description: 'Premium grass-fed beef sirloin steak, 250g. Tender and hormone-free.',         category: 'Meat',       price: 24.50, stock: 85,  sku: 'MT-BSR-001',  isActive: true, tags: ['beef','steak','grass-fed','premium'] },
  { name: 'Lamb Chops',               description: 'New Zealand lamb chops, 4-pack (~600g). Perfect for BBQ.',                    category: 'Meat',       price: 29.99, stock: 50,  sku: 'MT-LMB-002',  isActive: true, tags: ['lamb','bbq','premium','new-zealand'] },
  { name: 'Chicken Breast Free Range',description: 'Organic free-range chicken breast fillets, 500g. Lean and tender.',            category: 'Meat',       price: 12.99, stock: 200, sku: 'MT-CHK-003',  isActive: true, tags: ['chicken','organic','free-range','lean'] },
  { name: 'Turkey Mince',             description: 'Lean turkey mince, 400g. Great for burgers and pasta sauces.',                category: 'Meat',       price: 10.50, stock: 150, sku: 'MT-TKY-004',  isActive: true, tags: ['turkey','mince','lean','healthy'] },
  // Grains
  { name: 'Organic Whole Wheat Flour',description: 'Stone-ground organic whole wheat flour. 1kg bag. Ideal for baking.',           category: 'Grains',     price: 4.25,  stock: 300, sku: 'GRN-WWF-001', isActive: true, tags: ['organic','flour','whole-wheat','baking'] },
  { name: 'Quinoa Tri-Color',         description: 'Organic tri-color quinoa, 500g. Complete protein, gluten-free.',               category: 'Grains',     price: 7.50,  stock: 180, sku: 'GRN-QUN-002', isActive: true, tags: ['quinoa','organic','gluten-free','protein'] },
  { name: 'Brown Rice Long Grain',    description: 'Whole grain long-grain brown rice, 1kg. Nutty flavor, high fiber.',            category: 'Grains',     price: 3.99,  stock: 400, sku: 'GRN-RCE-003', isActive: true, tags: ['rice','whole-grain','high-fiber'] },
  // Dairy
  { name: 'Aged Cheddar Cheese',      description: '12-month aged sharp cheddar cheese, 200g block. Bold crumbly texture.',       category: 'Dairy',      price: 9.75,  stock: 150, sku: 'DRY-CHD-001', isActive: true, tags: ['cheese','dairy','aged','cheddar'] },
  { name: 'Greek Yogurt Full Fat',    description: 'Authentic strained Greek yogurt, 500g. Creamy and protein-rich.',             category: 'Dairy',      price: 5.50,  stock: 200, sku: 'DRY-YGT-002', isActive: true, tags: ['yogurt','greek','protein','probiotic'] },
  { name: 'Organic Whole Milk',       description: 'Organic whole milk from pasture-raised cows, 1L. Fresh delivered daily.',     category: 'Dairy',      price: 3.25,  stock: 500, sku: 'DRY-MLK-003', isActive: true, tags: ['milk','organic','whole','fresh'] },
  { name: 'Ricotta Cheese',           description: 'Fresh Italian-style ricotta cheese, 250g. Light and creamy.',                 category: 'Dairy',      price: 6.00,  stock: 90,  sku: 'DRY-RCT-004', isActive: true, tags: ['ricotta','cheese','italian','fresh'] },
  // Vegetables
  { name: 'Organic Heirloom Tomatoes',description: 'Mixed heirloom tomatoes grown without pesticides. Vibrant, 500g.',            category: 'Vegetables', price: 6.50,  stock: 200, sku: 'VEG-TOM-001', isActive: true, tags: ['organic','tomatoes','heirloom','fresh'] },
  { name: 'Baby Spinach',             description: 'Tender organic baby spinach leaves, 200g. Pre-washed, ready to eat.',         category: 'Vegetables', price: 4.00,  stock: 300, sku: 'VEG-SPN-002', isActive: true, tags: ['spinach','organic','salad','iron'] },
  { name: 'Sweet Bell Peppers Mix',   description: 'Mixed red, yellow, and orange bell peppers, 500g. Crisp and sweet.',          category: 'Vegetables', price: 5.75,  stock: 180, sku: 'VEG-PPR-003', isActive: true, tags: ['peppers','colorful','vitamin-c','fresh'] },
  { name: 'Broccoli Head',            description: 'Large organic broccoli head ~500g. Rich in vitamins and antioxidants.',       category: 'Vegetables', price: 3.50,  stock: 250, sku: 'VEG-BRC-004', isActive: true, tags: ['broccoli','organic','healthy','cruciferous'] },
  // Fruits
  { name: 'Chilean Blueberries',      description: 'Sweet fresh blueberries from Chile. High in antioxidants. 250g punnet.',      category: 'Fruits',     price: 5.99,  stock: 175, sku: 'FRT-BLB-001', isActive: true, tags: ['blueberries','antioxidants','fresh','fruit'] },
  { name: 'Organic Strawberries',     description: 'Organic strawberries, 300g punnet. Sweet, juicy, and fragrant.',             category: 'Fruits',     price: 6.25,  stock: 140, sku: 'FRT-STR-002', isActive: true, tags: ['strawberries','organic','sweet','fresh'] },
  { name: 'Medjool Dates',            description: 'Premium Medjool dates from Jordan Valley, 500g. Naturally sweet.',           category: 'Fruits',     price: 11.50, stock: 120, sku: 'FRT-DTS-003', isActive: true, tags: ['dates','medjool','premium','natural'] },
  { name: 'Avocado Hass',             description: 'Ready-to-eat Hass avocados, pack of 3. Creamy and nutritious.',              category: 'Fruits',     price: 7.00,  stock: 220, sku: 'FRT-AVC-004', isActive: true, tags: ['avocado','hass','ready-to-eat','healthy'] },
  // Beverages
  { name: 'Cold Brew Coffee Conc.',   description: 'Small-batch cold brew concentrate, 500ml. Makes 8–10 servings.',             category: 'Beverages',  price: 12.00, stock: 90,  sku: 'BEV-CBC-001', isActive: true, tags: ['coffee','cold-brew','concentrate'] },
  { name: 'Fresh Orange Juice',       description: 'Freshly squeezed orange juice, not from concentrate. 1L carton.',            category: 'Beverages',  price: 5.50,  stock: 160, sku: 'BEV-OJC-002', isActive: true, tags: ['orange-juice','fresh','vitamin-c','natural'] },
  { name: 'Kombucha Ginger Lemon',    description: 'Naturally fermented kombucha with ginger and lemon. 330ml bottle.',          category: 'Beverages',  price: 4.75,  stock: 200, sku: 'BEV-KMB-003', isActive: true, tags: ['kombucha','fermented','probiotic','ginger'] },
  // Snacks
  { name: 'Mixed Nuts & Dried Fruits',description: 'Premium trail mix: almonds, cashews, walnuts, raisins, cranberries. 300g.',  category: 'Snacks',     price: 8.50,  stock: 250, sku: 'SNK-MND-001', isActive: true, tags: ['nuts','dried-fruit','trail-mix','healthy'] },
  { name: 'Dark Chocolate 85%',       description: 'Single-origin dark chocolate 85% cacao. 100g bar. Antioxidant-rich.',        category: 'Snacks',     price: 5.25,  stock: 300, sku: 'SNK-DCH-002', isActive: true, tags: ['chocolate','dark','85%','antioxidants'] },
  { name: 'Rice Cakes Sea Salt',      description: 'Light and crispy brown rice cakes with sea salt. 130g pack, 10 cakes.',      category: 'Snacks',     price: 3.50,  stock: 350, sku: 'SNK-RCK-003', isActive: true, tags: ['rice-cakes','gluten-free','low-cal','snack'] },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function orderNum(n) { return `ORD-2025-${String(n).padStart(4, '0')}`; }

const STATUSES   = ['pending','processing','shipped','delivered','delivered','delivered','cancelled'];
const PAY_METHODS= ['credit_card','credit_card','debit_card','paypal','bank_transfer','cash'];
const PAY_STATUS = { delivered: 'paid', shipped: 'paid', processing: 'paid', pending: 'unpaid', cancelled: 'refunded' };

function buildOrder(n, user, products) {
  const numItems = randInt(1, 4);
  const shuffled = [...products].sort(() => 0.5 - Math.random()).slice(0, numItems);
  const items = shuffled.map(p => {
    const qty = randInt(1, 5);
    return {
      productId:   p._id,
      productName: p.name,
      quantity:    qty,
      unitPrice:   p.price,
      subtotal:    parseFloat((qty * p.price).toFixed(2)),
    };
  });
  const total     = parseFloat(items.reduce((s, i) => s + i.subtotal, 0).toFixed(2));
  const status    = pick(STATUSES);
  const payMethod = pick(PAY_METHODS);
  return {
    orderNumber:  orderNum(n),
    userId:       user._id,
    items,
    totalAmount:  total,
    status,
    paymentMethod: payMethod,
    paymentStatus: PAY_STATUS[status],
    shippingAddress: user.address,
  };
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function seed() {
  console.log('🔄 Connecting to MongoDB:', MONGODB_URI);
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected\n');

  // Clear all collections
  console.log('🗑️  Clearing existing data...');
  await Promise.all([
    Order.deleteMany({}),
    Product.deleteMany({}),
    User.deleteMany({}),
    Role.deleteMany({}),
    Permission.deleteMany({}),
  ]);
  console.log('   All collections cleared\n');

  // Permissions
  console.log('🔑 Inserting permissions...');
  await Permission.insertMany(PERMISSIONS_DATA);
  console.log(`   ✅ ${PERMISSIONS_DATA.length} permissions inserted\n`);

  // Roles
  console.log('🎭 Inserting roles...');
  await Role.insertMany(ROLES_DATA);
  ROLES_DATA.forEach(r => console.log(`   ✅ ${r.name} (${r.permissions.length} permissions)`));

  // Users
  console.log('\n👤 Inserting users...');
  const hashed = await Promise.all(
    RAW_USERS.map(async u => ({ ...u, password: await bcryptjs.hash(u.password, 10) }))
  );
  const users = await User.insertMany(hashed);
  users.forEach(u => console.log(`   ✅ ${u.username.padEnd(20)} role: ${u.role.padEnd(12)} premium: ${u.isPremium}`));

  // Products
  console.log('\n📦 Inserting products...');
  const products = await Product.insertMany(PRODUCTS);
  products.forEach(p => console.log(`   ✅ [${p.sku}] ${p.name.padEnd(30)} $${p.price}`));

  // Orders — 60 orders spread across active users
  console.log('\n🛒 Inserting orders...');
  const activeUsers = users.filter(u => u.isActive);
  const ordersData = [];
  for (let i = 1; i <= 60; i++) {
    ordersData.push(buildOrder(i, activeUsers[i % activeUsers.length], products));
  }
  const orders = await Order.insertMany(ordersData);
  const statusCounts = orders.reduce((acc, o) => { acc[o.status] = (acc[o.status] || 0) + 1; return acc; }, {});
  console.log(`   ✅ ${orders.length} orders created`);
  Object.entries(statusCounts).forEach(([s, c]) => console.log(`      ${s}: ${c}`));

  // Summary
  const [uC, pC, oC, rC, permC] = await Promise.all([
    User.countDocuments(), Product.countDocuments(), Order.countDocuments(),
    Role.countDocuments(), Permission.countDocuments(),
  ]);

  console.log('\n─────────────────────────────────────');
  console.log('📊 Database summary:');
  console.log(`   Users:       ${uC}  (1 super-admin, 2 admins, ${uC - 3} regular users)`);
  console.log(`   Products:    ${pC}  across 8 categories`);
  console.log(`   Orders:      ${oC}`);
  console.log(`   Roles:       ${rC}`);
  console.log(`   Permissions: ${permC}`);
  console.log('─────────────────────────────────────');
  console.log('\n🔐 Login credentials:');
  console.log('   super-admin : alice@example.com    / Admin@1234');
  console.log('   admin       : bob@example.com      / Admin@1234');
  console.log('   admin       : yael@example.com     / Admin@1234');
  console.log('   user        : dan@example.com      / User@1234');
  console.log('─────────────────────────────────────');
  console.log('✅ Database seeded successfully!\n');

  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
