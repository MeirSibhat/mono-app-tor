/**
 * populate-db.js
 * Populates MongoDB with sample Users, Products, and Orders.
 *
 * Usage:
 *   node populate-db.js
 *   MONGODB_URI=mongodb://... node populate-db.js
 *
 * Prerequisites:
 *   npm install  (mongoose and bcryptjs must be installed at root)
 */

'use strict';

const mongoose = require('mongoose');
const bcryptjs = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });
require('dotenv').config({ path: '.env' });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tor-db';

// ─── Schemas ─────────────────────────────────────────────────────────────────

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

const User    = mongoose.model('User',    userSchema);
const Product = mongoose.model('Product', productSchema);
const Order   = mongoose.model('Order',   orderSchema);

// ─── Sample Data ──────────────────────────────────────────────────────────────

const RAW_USERS = [
  {
    username:  'alice_johnson',
    email:     'alice@example.com',
    password:  'Alice@1234',
    firstName: 'Alice',
    lastName:  'Johnson',
    phone:     '+1-555-0101',
    role:      'super-admin',
    isPremium: true,
    isActive:  true,
    address:   { street: '42 Maple Street', city: 'New York', country: 'USA', zipCode: '10001' },
  },
  {
    username:  'bob_smith',
    email:     'bob@example.com',
    password:  'Bob@1234',
    firstName: 'Bob',
    lastName:  'Smith',
    phone:     '+1-555-0102',
    role:      'admin',
    isPremium: true,
    isActive:  true,
    address:   { street: '7 Oak Avenue', city: 'Los Angeles', country: 'USA', zipCode: '90001' },
  },
  {
    username:  'carol_davis',
    email:     'carol@example.com',
    password:  'Carol@1234',
    firstName: 'Carol',
    lastName:  'Davis',
    phone:     '+1-555-0103',
    role:      'user',
    isPremium: true,
    isActive:  true,
    address:   { street: '15 Pine Road', city: 'Chicago', country: 'USA', zipCode: '60601' },
  },
  {
    username:  'dan_white',
    email:     'dan@example.com',
    password:  'Dan@1234',
    firstName: 'Dan',
    lastName:  'White',
    phone:     '+1-555-0104',
    role:      'user',
    isPremium: false,
    isActive:  true,
    address:   { street: '88 Elm Street', city: 'Houston', country: 'USA', zipCode: '77001' },
  },
  {
    username:  'eva_martinez',
    email:     'eva@example.com',
    password:  'Eva@1234',
    firstName: 'Eva',
    lastName:  'Martinez',
    phone:     '+1-555-0105',
    role:      'user',
    isPremium: false,
    isActive:  false,
    address:   { street: '3 Cedar Lane', city: 'Phoenix', country: 'USA', zipCode: '85001' },
  },
];

const PRODUCTS = [
  {
    name:        'Atlantic Salmon Fillet',
    description: 'Fresh Atlantic salmon fillet, wild-caught. Rich in Omega-3. Perfect for grilling or baking.',
    category:    'Fish',
    price:       18.99,
    stock:       120,
    sku:         'FSH-SAL-001',
    isActive:    true,
    tags:        ['fish', 'seafood', 'omega-3', 'fresh'],
  },
  {
    name:        'Grass-Fed Beef Sirloin',
    description: 'Premium grass-fed beef sirloin steak, 250g. Tender, flavorful, and hormone-free.',
    category:    'Meat',
    price:       24.50,
    stock:       85,
    sku:         'MT-BSR-001',
    isActive:    true,
    tags:        ['beef', 'steak', 'grass-fed', 'premium'],
  },
  {
    name:        'Organic Whole Wheat Flour',
    description: 'Stone-ground organic whole wheat flour. Ideal for bread, pasta, and baking. 1kg bag.',
    category:    'Grains',
    price:       4.25,
    stock:       300,
    sku:         'GRN-WWF-001',
    isActive:    true,
    tags:        ['organic', 'flour', 'whole-wheat', 'baking'],
  },
  {
    name:        'Aged Cheddar Cheese',
    description: '12-month aged sharp cheddar cheese, 200g block. Bold, crumbly texture with rich flavour.',
    category:    'Dairy',
    price:       9.75,
    stock:       150,
    sku:         'DRY-CHD-001',
    isActive:    true,
    tags:        ['cheese', 'dairy', 'aged', 'cheddar'],
  },
  {
    name:        'Organic Heirloom Tomatoes',
    description: 'Mixed heirloom tomatoes grown without pesticides. Vibrant colours and exceptional taste. 500g.',
    category:    'Vegetables',
    price:       6.50,
    stock:       200,
    sku:         'VEG-TOM-001',
    isActive:    true,
    tags:        ['organic', 'tomatoes', 'heirloom', 'fresh'],
  },
  {
    name:        'Chilean Blueberries',
    description: 'Sweet and plump fresh blueberries from Chile. High in antioxidants. 250g punnet.',
    category:    'Fruits',
    price:       5.99,
    stock:       175,
    sku:         'FRT-BLB-001',
    isActive:    true,
    tags:        ['blueberries', 'antioxidants', 'fresh', 'fruit'],
  },
  {
    name:        'Cold Brew Coffee Concentrate',
    description: 'Small-batch cold brew coffee concentrate. 500ml bottle, makes 8–10 servings. Smooth, low acidity.',
    category:    'Beverages',
    price:       12.00,
    stock:       90,
    sku:         'BEV-CBC-001',
    isActive:    true,
    tags:        ['coffee', 'cold-brew', 'concentrate', 'beverage'],
  },
  {
    name:        'Mixed Nuts & Dried Fruits',
    description: 'Premium trail mix with almonds, cashews, walnuts, raisins, and cranberries. 300g resealable bag.',
    category:    'Snacks',
    price:       8.50,
    stock:       250,
    sku:         'SNK-MND-001',
    isActive:    true,
    tags:        ['nuts', 'dried-fruit', 'trail-mix', 'healthy'],
  },
];

// ─── Main ─────────────────────────────────────────────────────────────────────

async function populate() {
  console.log('🔄 Connecting to MongoDB:', MONGODB_URI);
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected\n');

  // ── Users ──────────────────────────────────────────────────────────────────
  console.log('🗑️  Clearing existing data...');
  await Order.deleteMany({});
  await Product.deleteMany({});
  await User.deleteMany({});
  console.log('   Collections cleared\n');

  console.log('👤 Inserting users...');
  const hashedUsers = await Promise.all(
    RAW_USERS.map(async (u) => ({
      ...u,
      password: await bcryptjs.hash(u.password, 10),
    }))
  );
  const insertedUsers = await User.insertMany(hashedUsers);
  insertedUsers.forEach((u) =>
    console.log(`   ✅ ${u.username} (${u.role}) — ${u.email}`)
  );

  // ── Products ───────────────────────────────────────────────────────────────
  console.log('\n📦 Inserting products...');
  const insertedProducts = await Product.insertMany(PRODUCTS);
  insertedProducts.forEach((p) =>
    console.log(`   ✅ ${p.name} [${p.sku}] — $${p.price} (stock: ${p.stock})`)
  );

  // ── Orders ─────────────────────────────────────────────────────────────────
  console.log('\n🛒 Inserting orders...');

  const [alice, bob, carol, dan] = insertedUsers;
  const [salmon, beef, flour, cheese, tomatoes, blueberries, coffee, nuts] = insertedProducts;

  const ORDERS = [
    {
      orderNumber: 'ORD-2024-0001',
      userId: alice._id,
      items: [
        { productId: salmon._id, productName: salmon.name, quantity: 2, unitPrice: salmon.price, subtotal: 2 * salmon.price },
        { productId: cheese._id, productName: cheese.name, quantity: 1, unitPrice: cheese.price, subtotal: cheese.price },
      ],
      totalAmount: parseFloat((2 * salmon.price + cheese.price).toFixed(2)),
      status: 'delivered',
      paymentMethod: 'credit_card',
      paymentStatus: 'paid',
      shippingAddress: alice.address,
      notes: 'Leave at door',
    },
    {
      orderNumber: 'ORD-2024-0002',
      userId: bob._id,
      items: [
        { productId: beef._id,    productName: beef.name,    quantity: 3, unitPrice: beef.price,    subtotal: 3 * beef.price },
        { productId: tomatoes._id,productName: tomatoes.name,quantity: 2, unitPrice: tomatoes.price,subtotal: 2 * tomatoes.price },
        { productId: flour._id,   productName: flour.name,   quantity: 1, unitPrice: flour.price,   subtotal: flour.price },
      ],
      totalAmount: parseFloat((3 * beef.price + 2 * tomatoes.price + flour.price).toFixed(2)),
      status: 'shipped',
      paymentMethod: 'paypal',
      paymentStatus: 'paid',
      shippingAddress: bob.address,
    },
    {
      orderNumber: 'ORD-2024-0003',
      userId: carol._id,
      items: [
        { productId: blueberries._id,productName: blueberries.name,quantity: 4, unitPrice: blueberries.price,subtotal: 4 * blueberries.price },
        { productId: coffee._id,     productName: coffee.name,     quantity: 2, unitPrice: coffee.price,     subtotal: 2 * coffee.price },
        { productId: nuts._id,       productName: nuts.name,       quantity: 2, unitPrice: nuts.price,       subtotal: 2 * nuts.price },
      ],
      totalAmount: parseFloat((4 * blueberries.price + 2 * coffee.price + 2 * nuts.price).toFixed(2)),
      status: 'processing',
      paymentMethod: 'debit_card',
      paymentStatus: 'paid',
      shippingAddress: carol.address,
      notes: 'Gift wrap please',
    },
    {
      orderNumber: 'ORD-2024-0004',
      userId: dan._id,
      items: [
        { productId: flour._id, productName: flour.name, quantity: 5, unitPrice: flour.price, subtotal: 5 * flour.price },
        { productId: nuts._id,  productName: nuts.name,  quantity: 1, unitPrice: nuts.price,  subtotal: nuts.price },
      ],
      totalAmount: parseFloat((5 * flour.price + nuts.price).toFixed(2)),
      status: 'pending',
      paymentMethod: 'bank_transfer',
      paymentStatus: 'unpaid',
      shippingAddress: dan.address,
    },
    {
      orderNumber: 'ORD-2024-0005',
      userId: alice._id,
      items: [
        { productId: beef._id,   productName: beef.name,   quantity: 2, unitPrice: beef.price,   subtotal: 2 * beef.price },
        { productId: coffee._id, productName: coffee.name, quantity: 3, unitPrice: coffee.price, subtotal: 3 * coffee.price },
      ],
      totalAmount: parseFloat((2 * beef.price + 3 * coffee.price).toFixed(2)),
      status: 'delivered',
      paymentMethod: 'credit_card',
      paymentStatus: 'paid',
      shippingAddress: alice.address,
    },
  ];

  const insertedOrders = await Order.insertMany(ORDERS);
  insertedOrders.forEach((o) => {
    const user = insertedUsers.find((u) => u._id.equals(o.userId));
    console.log(`   ✅ ${o.orderNumber} — ${user?.username} — $${o.totalAmount} [${o.status}]`);
  });

  // ── Summary ────────────────────────────────────────────────────────────────
  const [userCount, productCount, orderCount] = await Promise.all([
    User.countDocuments(),
    Product.countDocuments(),
    Order.countDocuments(),
  ]);

  console.log('\n─────────────────────────────────────');
  console.log('📊 Database summary:');
  console.log(`   Users:    ${userCount}`);
  console.log(`   Products: ${productCount}`);
  console.log(`   Orders:   ${orderCount}`);
  console.log('─────────────────────────────────────');
  console.log('✅ Database populated successfully!\n');

  await mongoose.disconnect();
}

populate().catch((err) => {
  console.error('❌ Failed to populate database:', err.message);
  process.exit(1);
});
