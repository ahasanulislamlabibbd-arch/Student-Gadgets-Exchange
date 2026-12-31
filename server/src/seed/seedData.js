require('dotenv').config();
const User = require('../models/User');
const Category = require('../models/Category');
const Gadget = require('../models/Gadget');
const ExchangeRequest = require('../models/ExchangeRequest');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Wishlist = require('../models/Wishlist');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const Report = require('../models/Report');
const { ensureGadgetAssets } = require('./svgAssets');

const CATEGORIES = [
  { name: 'Smartphones', slug: 'smartphones', icon: 'Smartphone', description: 'Unlocked phones & student-friendly flagships', sortOrder: 1 },
  { name: 'Laptops', slug: 'laptops', icon: 'Laptop', description: 'Ultrabooks, MacBooks & engineering workstations', sortOrder: 2 },
  { name: 'Tablets', slug: 'tablets', icon: 'Tablet', description: 'iPads, digital note-taking & drawing tablets', sortOrder: 3 },
  { name: 'Smartwatches', slug: 'smartwatches', icon: 'Watch', description: 'Fitness trackers & smart wearables', sortOrder: 4 },
  { name: 'Headphones', slug: 'headphones', icon: 'Headphones', description: 'Noise-cancelling headphones & earbuds', sortOrder: 5 },
  { name: 'Cameras', slug: 'cameras', icon: 'Camera', description: 'Mirrorless cameras, lenses & creator gear', sortOrder: 6 },
  { name: 'Gaming Accessories', slug: 'gaming-accessories', icon: 'Gamepad2', description: 'Controllers, headsets & handheld gear', sortOrder: 7 },
  { name: 'Computer Accessories', slug: 'computer-accessories', icon: 'Keyboard', description: 'Mechanical keyboards, mice, monitors & docks', sortOrder: 8 },
  { name: 'Other Gadgets', slug: 'other-gadgets', icon: 'Cpu', description: 'Graphing calculators, e-readers & lab electronics', sortOrder: 9 }
];

const ADMIN_SEED_USER = {
  fullName: 'Campus Admin',
  studentId: 'ADM-0001',
  email: 'admin@campusgadgethub.edu',
  university: 'Campus Gadget Hub HQ',
  department: 'Platform Trust & Safety',
  phone: '+1 (800) 555-0100',
  password: 'Admin123!',
  profilePicture: 'https://api.dicebear.com/9.x/avataaars/svg?seed=CampusAdmin',
  bio: 'Platform Administrator overseeing student verification and marketplace safety.',
  role: 'admin',
  isEmailVerified: true,
  isVerifiedStudent: true,
  status: 'active'
};

let seedInFlightPromise = null;

async function ensureDefaultAdmin() {
  const existingAdmin = await User.findOne({ email: ADMIN_SEED_USER.email });
  if (!existingAdmin) {
    try {
      return await User.create(ADMIN_SEED_USER);
    } catch (err) {
      if (err && err.code === 11000) {
        return User.findOne({ email: ADMIN_SEED_USER.email });
      }
      throw err;
    }
  }

  let changed = false;
  if (existingAdmin.role !== 'admin') {
    existingAdmin.role = 'admin';
    changed = true;
  }
  if (existingAdmin.status !== 'active') {
    existingAdmin.status = 'active';
    changed = true;
  }
  if (!existingAdmin.isEmailVerified) {
    existingAdmin.isEmailVerified = true;
    changed = true;
  }
  if (!existingAdmin.isVerifiedStudent) {
    existingAdmin.isVerifiedStudent = true;
    changed = true;
  }
  if (changed) {
    await existingAdmin.save();
  }
  return existingAdmin;
}

async function upgradeSeedGadgetImages() {
  const upgrades = [
    ['/assets/gadgets/macbook-1.svg', '/assets/gadgets/macbook-1.jpg'],
    ['/assets/gadgets/macbook-2.svg', '/assets/gadgets/macbook-2.jpg'],
    ['/assets/gadgets/iphone-1.svg', '/assets/gadgets/iphone-1.jpg'],
    ['/assets/gadgets/iphone-2.svg', '/assets/gadgets/iphone-2.jpg'],
    ['/assets/gadgets/ipad-1.svg', '/assets/gadgets/ipad-1.jpg'],
    ['/assets/gadgets/sony-1.svg', '/assets/gadgets/sony-1.jpg'],
    ['/assets/gadgets/camera-1.svg', '/assets/gadgets/camera-1.jpg'],
    ['/assets/gadgets/watch-1.svg', '/assets/gadgets/watch-1.jpg'],
    ['/assets/gadgets/gaming-1.svg', '/assets/gadgets/gaming-1.jpg'],
    ['/assets/gadgets/keyboard-1.svg', '/assets/gadgets/keyboard-1.jpg'],
    ['/assets/gadgets/ti84-1.svg', '/assets/gadgets/ti84-1.jpg'],
    ['/assets/gadgets/pixel-1.svg', '/assets/gadgets/pixel-1.jpg'],
    ['/assets/gadgets/dell-1.svg', '/assets/gadgets/dell-1.jpg']
  ];

  const gadgetsWithLegacySvg = await Gadget.find({
    images: { $regex: /^\/assets\/gadgets\/.*\.svg$/ }
  });
  for (const gadget of gadgetsWithLegacySvg) {
    let changed = false;
    gadget.images = gadget.images.map((img) => {
      const match = upgrades.find(([oldPath]) => img === oldPath);
      if (match) {
        changed = true;
        return match[1];
      }
      return img;
    });
    if (changed) {
      await gadget.save();
    }
  }
}

async function seedIfEmpty() {
  if (seedInFlightPromise) {
    return seedInFlightPromise;
  }

  seedInFlightPromise = runSeedIfEmpty().finally(() => {
    seedInFlightPromise = null;
  });
  return seedInFlightPromise;
}

async function runSeedIfEmpty() {
  ensureGadgetAssets();

  const existingCategories = await Category.countDocuments();
  if (existingCategories > 0) {
    await ensureDefaultAdmin();
    await upgradeSeedGadgetImages();
    return;
  }

  console.log('Seeding Campus Gadget Hub sample data...');
  const createdCategories = await Category.insertMany(CATEGORIES);
  const catByName = Object.fromEntries(createdCategories.map((c) => [c.name, c]));

  const users = await User.create([
    {
      fullName: 'Alex Rivera',
      studentId: 'STU-2026-1042',
      email: 'alex.rivera@stanford.edu',
      university: 'Stanford University',
      department: 'Computer Science',
      phone: '+1 (650) 555-0142',
      password: 'Student123!',
      profilePicture: 'https://api.dicebear.com/9.x/avataaars/svg?seed=AlexRivera',
      bio: 'Senior CS student trading Apple gear and mechanical keyboards on campus.',
      role: 'student',
      isEmailVerified: true,
      isVerifiedStudent: true
    },
    {
      fullName: 'Maya Lin',
      studentId: 'MIT-2026-3891',
      email: 'maya.lin@mit.edu',
      university: 'MIT',
      department: 'Electrical Engineering',
      phone: '+1 (617) 555-0188',
      password: 'Student123!',
      profilePicture: 'https://api.dicebear.com/9.x/avataaars/svg?seed=MayaLin',
      bio: 'EE grad student interested in cameras, tablets, and hardware swaps.',
      role: 'student',
      isEmailVerified: true,
      isVerifiedStudent: true
    },
    {
      fullName: 'Liam Patel',
      studentId: 'UCB-2026-7710',
      email: 'liam.patel@berkeley.edu',
      university: 'UC Berkeley',
      department: 'Media & Design',
      phone: '+1 (510) 555-0194',
      password: 'Student123!',
      profilePicture: 'https://api.dicebear.com/9.x/avataaars/svg?seed=LiamPatel',
      bio: 'Design major selling studio audio gear and donating freshman calculators.',
      role: 'student',
      isEmailVerified: true,
      isVerifiedStudent: false,
      verificationRequested: true
    }
  ]);

  const adminUser = await ensureDefaultAdmin();

  const [alex, maya, liam] = users;

  const gadgets = await Gadget.create([
    {
      title: 'MacBook Air M2 13.6" (16GB / 512GB)',
      category: catByName['Laptops']._id,
      categoryName: 'Laptops',
      brand: 'Apple',
      model: 'MacBook Air M2 (2023)',
      price: 890,
      originalPrice: 1299,
      condition: 'Like New',
      listingType: 'sell',
      description:
        'Barely used MacBook Air M2 in Space Gray. Battery health is at 97% with only 48 cycles. Includes original MagSafe charger, box, and a protective sleeve. Ideal for CS or engineering coursework.',
      images: ['/assets/gadgets/macbook-1.jpg', '/assets/gadgets/macbook-2.jpg'],
      university: 'Stanford University',
      exchangeAvailable: true,
      exchangePreference: 'Open to swapping for an iPad Pro M2 + cash difference or high-end mirrorless camera.',
      contactInfo: 'Campus meetup at Tresidder Union or message here.',
      seller: alex._id,
      isFeatured: true,
      views: 142
    },
    {
      title: 'iPhone 15 Pro 256GB – Natural Titanium',
      category: catByName['Smartphones']._id,
      categoryName: 'Smartphones',
      brand: 'Apple',
      model: 'iPhone 15 Pro',
      price: 780,
      originalPrice: 1099,
      condition: 'Like New',
      listingType: 'sell',
      description:
        'Factory unlocked iPhone 15 Pro with screen protector installed since day one. Zero scratches on frame or display. Comes with USB-C braided cable and two MagSafe cases.',
      images: ['/assets/gadgets/iphone-1.jpg', '/assets/gadgets/iphone-2.jpg'],
      university: 'MIT',
      exchangeAvailable: true,
      exchangePreference: 'Looking for MacBook Pro 14" or Sony A7 III camera.',
      contactInfo: 'MIT Student Center lobby.',
      seller: maya._id,
      isFeatured: true,
      views: 118
    },
    {
      title: 'iPad Air 5th Gen (M1) + Apple Pencil 2',
      category: catByName['Tablets']._id,
      categoryName: 'Tablets',
      brand: 'Apple',
      model: 'iPad Air M1 64GB',
      price: 440,
      originalPrice: 728,
      condition: 'Good',
      listingType: 'exchange',
      description:
        'Great digital notebook setup for lectures and PDFs. Includes Apple Pencil 2nd Gen and magnetic folio cover. Paperlike screen protector applied.',
      images: ['/assets/gadgets/ipad-1.jpg'],
      university: 'Stanford University',
      exchangeAvailable: true,
      exchangePreference: 'Prefer direct exchange for a Sony WH-1000XM5 + Keychron keyboard or camera gear.',
      contactInfo: 'Stanford Engineering Quad.',
      seller: alex._id,
      isFeatured: true,
      views: 96
    },
    {
      title: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
      category: catByName['Headphones']._id,
      categoryName: 'Headphones',
      brand: 'Sony',
      model: 'WH-1000XM5',
      price: 235,
      originalPrice: 399,
      condition: 'Like New',
      listingType: 'sell',
      description:
        'Essential library study headphones with industry-leading ANC. Used for one semester, earpads are clean and spotless. Carrying case and audio cable included.',
      images: ['/assets/gadgets/sony-1.jpg'],
      university: 'UC Berkeley',
      exchangeAvailable: true,
      exchangePreference: 'Willing to swap for Apple Watch Series 9 or mechanical keyboard.',
      contactInfo: 'Doe Library steps or Berkeley campus.',
      seller: liam._id,
      isFeatured: true,
      views: 88
    },
    {
      title: 'Canon EOS R50 Mirrorless Creator Kit',
      category: catByName['Cameras']._id,
      categoryName: 'Cameras',
      brand: 'Canon',
      model: 'EOS R50 + RF-S 18-45mm',
      price: 560,
      originalPrice: 799,
      condition: 'Like New',
      listingType: 'sell',
      description:
        '4K vlogging and campus club photography kit. Shutter count under 2,200. Includes 64GB UHS-II SD card, extra battery, and padded camera sling.',
      images: ['/assets/gadgets/camera-1.jpg'],
      university: 'MIT',
      exchangeAvailable: true,
      exchangePreference: 'Open to exchanging for an iPad Air M1/M2 or MacBook Air.',
      contactInfo: 'MIT Building 10 or campus mail.',
      seller: maya._id,
      isFeatured: true,
      views: 74
    },
    {
      title: 'Apple Watch Series 9 GPS 45mm Midnight',
      category: catByName['Smartwatches']._id,
      categoryName: 'Smartwatches',
      brand: 'Apple',
      model: 'Watch Series 9',
      price: 270,
      originalPrice: 429,
      condition: 'Good',
      listingType: 'sell',
      description:
        'Smooth watchOS performance, great for campus fitness tracking and notifications. Comes with Midnight Sport Band and braided fast charger.',
      images: ['/assets/gadgets/watch-1.jpg'],
      university: 'Stanford University',
      exchangeAvailable: true,
      exchangePreference: 'Will trade for Sony XM5 headphones or DualSense Edge.',
      contactInfo: 'Message via Campus Gadget Hub chat.',
      seller: alex._id,
      isFeatured: false,
      views: 53
    },
    {
      title: 'PlayStation DualSense Edge Wireless Controller',
      category: catByName['Gaming Accessories']._id,
      categoryName: 'Gaming Accessories',
      brand: 'Sony',
      model: 'DualSense Edge',
      price: 135,
      originalPrice: 199,
      condition: 'Like New',
      listingType: 'sell',
      description:
        'Customizable pro controller with swappable stick modules, back paddles, and hard-shell carrying case. Used gently in dorm room.',
      images: ['/assets/gadgets/gaming-1.jpg'],
      university: 'UC Berkeley',
      exchangeAvailable: true,
      exchangePreference: 'Open to swapping for a Keychron keyboard or USB-C dock.',
      contactInfo: 'Unit 2 dorms or MLK Student Union.',
      seller: liam._id,
      isFeatured: false,
      views: 49
    },
    {
      title: 'Keychron K2 Pro Wireless Mechanical Keyboard',
      category: catByName['Computer Accessories']._id,
      categoryName: 'Computer Accessories',
      brand: 'Keychron',
      model: 'K2 Pro QMK/VIA',
      price: 75,
      originalPrice: 119,
      condition: 'New',
      listingType: 'sell',
      description:
        'Brand new in box Keychron K2 Pro with tactile brown switches, PBT keycaps, and Mac/Windows support. Hot-swappable PCB.',
      images: ['/assets/gadgets/keyboard-1.jpg'],
      university: 'Stanford University',
      exchangeAvailable: true,
      exchangePreference: 'Open to swapping for Logitech MX Master 3S or gaming gear.',
      contactInfo: 'Gates Computer Science Building.',
      seller: alex._id,
      isFeatured: false,
      views: 64
    },
    {
      title: 'TI-84 Plus CE Graphing Calculator (Student Donation)',
      category: catByName['Other Gadgets']._id,
      categoryName: 'Other Gadgets',
      brand: 'Texas Instruments',
      model: 'TI-84 Plus CE',
      price: 0,
      originalPrice: 130,
      condition: 'Good',
      listingType: 'donate',
      description:
        'Graduating soon and passing this along free to a freshman taking calculus or physics! Works flawlessly and holds charge for weeks.',
      images: ['/assets/gadgets/ti84-1.jpg'],
      university: 'UC Berkeley',
      exchangeAvailable: false,
      exchangePreference: '',
      contactInfo: 'Free pickup near Sproul Plaza.',
      seller: liam._id,
      isFeatured: true,
      views: 131
    },
    {
      title: 'Google Pixel 8 128GB Unlocked',
      category: catByName['Smartphones']._id,
      categoryName: 'Smartphones',
      brand: 'Google',
      model: 'Pixel 8',
      price: 410,
      originalPrice: 699,
      condition: 'Good',
      listingType: 'sell',
      description:
        'Clean Pixel 8 with 7 years of OS updates remaining. Amazing camera and crisp 120Hz OLED display. Minor micro-wear on bottom edge only.',
      images: ['/assets/gadgets/pixel-1.jpg'],
      university: 'MIT',
      exchangeAvailable: true,
      exchangePreference: 'Trade for iPad Air or Mirrorless Lens.',
      contactInfo: 'Kendall Square meetup.',
      seller: maya._id,
      isFeatured: false,
      views: 41
    },
    {
      title: 'Dell XPS 13 OLED (i7 / 16GB / 512GB)',
      category: catByName['Laptops']._id,
      categoryName: 'Laptops',
      brand: 'Dell',
      model: 'XPS 13 9315',
      price: 720,
      originalPrice: 1249,
      condition: 'Like New',
      listingType: 'sell',
      description:
        'Ultra-thin Linux/Windows laptop for software engineering labs. Crisp OLED touch panel and thunderbolt 4 ports.',
      images: ['/assets/gadgets/dell-1.jpg'],
      university: 'UC Berkeley',
      exchangeAvailable: false,
      exchangePreference: '',
      contactInfo: 'Soda Hall lobby.',
      seller: liam._id,
      approvalStatus: 'pending',
      isFeatured: false,
      views: 12
    }
  ]);

  const [macbook, iphone, ipad, sonyXm5, canonCamera, appleWatch, dualSense, keychron, _ti84, googlePixel] = gadgets;

  // Seed Exchange Requests
  await ExchangeRequest.create([
    {
      requester: liam._id,
      owner: alex._id,
      requestedGadget: ipad._id,
      offeredGadget: sonyXm5._id,
      message: 'Hi Alex! Would you consider swapping your iPad Air M1 for my Sony WH-1000XM5 headphones? Happy to meet on campus.',
      status: 'Pending'
    },
    {
      requester: maya._id,
      owner: alex._id,
      requestedGadget: keychron._id,
      offeredGadget: googlePixel._id,
      message: 'Hey Alex, interested in trading my Google Pixel 8 (plus difference) or checking out the Keychron K2 Pro.',
      status: 'Accepted',
      responseNote: 'Yes! Let us meet at the Student Center to inspect both devices.'
    },
    {
      requester: alex._id,
      owner: liam._id,
      requestedGadget: dualSense._id,
      offeredGadget: keychron._id,
      message: 'Offering my Keychron K2 Pro for the DualSense Edge.',
      status: 'Rejected',
      responseNote: 'Sorry, already picked up a keyboard last week!'
    }
  ]);

  // Seed Conversations & Messages
  const conv1 = await Conversation.create({
    participants: [alex._id, maya._id],
    gadget: macbook._id,
    lastMessage: 'Sounds great! Does Thursday at 2 PM near the engineering quad work?',
    lastMessageAt: new Date(Date.now() - 25 * 60 * 1000),
    lastMessageSender: maya._id,
    unreadCounts: { [String(alex._id)]: 1, [String(maya._id)]: 0 }
  });

  await Message.create([
    {
      conversation: conv1._id,
      sender: alex._id,
      receiver: maya._id,
      content: 'Hi Maya! Thanks for the Canon R50 exchange offer. Are all original accessories included?',
      isRead: true,
      readAt: new Date(Date.now() - 40 * 60 * 1000)
    },
    {
      conversation: conv1._id,
      sender: maya._id,
      receiver: alex._id,
      content: 'Yes! Both batteries, charger, 64GB SD card, and the RF-S 18-45mm kit lens.',
      isRead: true,
      readAt: new Date(Date.now() - 32 * 60 * 1000)
    },
    {
      conversation: conv1._id,
      sender: maya._id,
      receiver: alex._id,
      content: 'Sounds great! Does Thursday at 2 PM near the engineering quad work?',
      isRead: false
    }
  ]);

  const conv2 = await Conversation.create({
    participants: [liam._id, alex._id],
    gadget: ipad._id,
    lastMessage: 'Just sent an exchange proposal for the iPad Air M1!',
    lastMessageAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
    lastMessageSender: liam._id,
    unreadCounts: { [String(alex._id)]: 1, [String(liam._id)]: 0 }
  });

  await Message.create([
    {
      conversation: conv2._id,
      sender: liam._id,
      receiver: alex._id,
      content: 'Just sent an exchange proposal for the iPad Air M1!',
      isRead: false
    }
  ]);

  // Seed Wishlists
  await Wishlist.create([
    { user: alex._id, gadget: iphone._id },
    { user: alex._id, gadget: canonCamera._id },
    { user: maya._id, gadget: macbook._id },
    { user: liam._id, gadget: appleWatch._id }
  ]);

  // Seed a sample Transaction
  await Transaction.create({
    buyer: alex._id,
    seller: maya._id,
    gadget: appleWatch._id,
    type: 'purchase',
    amount: 270,
    paymentMethod: 'Campus Meetup / Direct',
    meetingLocation: 'Student Union Atrium',
    notes: 'Smooth campus handoff',
    status: 'completed'
  });

  // Seed Notifications
  await Notification.create([
    {
      user: alex._id,
      type: 'exchange',
      title: 'New Exchange Request',
      message: 'Liam Patel offered "Sony WH-1000XM5" for your "iPad Air 5th Gen (M1)".',
      link: '/exchanges'
    },
    {
      user: alex._id,
      type: 'message',
      title: 'New message from Maya Lin',
      message: 'Sounds great! Does Thursday at 2 PM near the engineering quad work?',
      link: `/messages?conversationId=${conv1._id}`
    },
    {
      user: adminUser._id,
      type: 'approval',
      title: 'Listing Pending Approval',
      message: 'Liam Patel submitted "Dell XPS 13 OLED" for marketplace review.',
      link: '/admin'
    }
  ]);

  // Seed a sample Report for Admin Moderation
  await Report.create({
    reporter: maya._id,
    gadget: dualSense._id,
    reportedUser: liam._id,
    reason: 'Wrong Category / Misleading',
    details: 'Please verify whether the original box and extra back paddles are included in the photos.',
    status: 'Pending'
  });

  console.log('Seed data created successfully.');
}

if (require.main === module) {
  const { connectDB, disconnectDB } = require('../config/db');
  connectDB()
    .then(() => seedIfEmpty())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedIfEmpty, ensureDefaultAdmin };
