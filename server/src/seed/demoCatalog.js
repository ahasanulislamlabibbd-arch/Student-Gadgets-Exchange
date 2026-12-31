const crypto = require('crypto');
const path = require('path');
const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { getJwtSecret, signToken } = require('../middleware/auth');
const { applyStandardMiddleware, attachErrorHandler } = require('../app');

const ALLOWED_AVATAR_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_AVATAR_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const demoUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_AVATAR_EXTENSIONS.has(ext) || !ALLOWED_AVATAR_MIMES.has(file.mimetype)) {
      return cb(new Error('Only JPG, JPEG, PNG, and WEBP image files are allowed.'));
    }
    cb(null, true);
  }
});

const CATEGORIES = [
  { _id: 'demo-cat-smartphones', name: 'Smartphones', slug: 'smartphones', icon: 'Smartphone', description: 'Unlocked phones & student-friendly flagships', sortOrder: 1, isActive: true },
  { _id: 'demo-cat-laptops', name: 'Laptops', slug: 'laptops', icon: 'Laptop', description: 'Ultrabooks, MacBooks & engineering workstations', sortOrder: 2, isActive: true },
  { _id: 'demo-cat-tablets', name: 'Tablets', slug: 'tablets', icon: 'Tablet', description: 'iPads, digital note-taking & drawing tablets', sortOrder: 3, isActive: true },
  { _id: 'demo-cat-smartwatches', name: 'Smartwatches', slug: 'smartwatches', icon: 'Watch', description: 'Fitness trackers & smart wearables', sortOrder: 4, isActive: true },
  { _id: 'demo-cat-headphones', name: 'Headphones', slug: 'headphones', icon: 'Headphones', description: 'Noise-cancelling headphones & earbuds', sortOrder: 5, isActive: true },
  { _id: 'demo-cat-cameras', name: 'Cameras', slug: 'cameras', icon: 'Camera', description: 'Mirrorless cameras, lenses & creator gear', sortOrder: 6, isActive: true },
  { _id: 'demo-cat-gaming', name: 'Gaming Accessories', slug: 'gaming-accessories', icon: 'Gamepad2', description: 'Controllers, headsets & handheld gear', sortOrder: 7, isActive: true },
  { _id: 'demo-cat-accessories', name: 'Computer Accessories', slug: 'computer-accessories', icon: 'Keyboard', description: 'Mechanical keyboards, mice, monitors & docks', sortOrder: 8, isActive: true },
  { _id: 'demo-cat-other', name: 'Other Gadgets', slug: 'other-gadgets', icon: 'Cpu', description: 'Graphing calculators, e-readers & lab electronics', sortOrder: 9, isActive: true }
];

const DEMO_USERS = [
  {
    _id: 'demo-user-alex',
    fullName: 'Alex Rivera',
    studentId: 'STU-2026-1042',
    email: 'alex.rivera@stanford.edu',
    university: 'Stanford University',
    department: 'Computer Science',
    phone: '+1 (650) 555-0142',
    profilePicture: 'https://api.dicebear.com/9.x/avataaars/svg?seed=AlexRivera',
    bio: 'Senior CS student trading Apple gear and mechanical keyboards on campus.',
    role: 'student',
    status: 'active',
    isEmailVerified: true,
    isVerifiedStudent: true,
    verificationRequested: false,
    demoPassword: 'Student123!',
    createdAt: '2026-09-01T00:00:00.000Z'
  },
  {
    _id: 'demo-user-maya',
    fullName: 'Maya Lin',
    studentId: 'MIT-2026-3891',
    email: 'maya.lin@mit.edu',
    university: 'MIT',
    department: 'Electrical Engineering',
    phone: '+1 (617) 555-0188',
    profilePicture: 'https://api.dicebear.com/9.x/avataaars/svg?seed=MayaLin',
    bio: 'EE grad student interested in cameras, tablets, and hardware swaps.',
    role: 'student',
    status: 'active',
    isEmailVerified: true,
    isVerifiedStudent: true,
    verificationRequested: false,
    demoPassword: 'Student123!',
    createdAt: '2026-09-02T00:00:00.000Z'
  },
  {
    _id: 'demo-user-liam',
    fullName: 'Liam Patel',
    studentId: 'UCB-2026-7710',
    email: 'liam.patel@berkeley.edu',
    university: 'UC Berkeley',
    department: 'Media & Design',
    phone: '+1 (510) 555-0194',
    profilePicture: 'https://api.dicebear.com/9.x/avataaars/svg?seed=LiamPatel',
    bio: 'Design major selling studio audio gear and donating freshman calculators.',
    role: 'student',
    status: 'active',
    isEmailVerified: true,
    isVerifiedStudent: false,
    verificationRequested: true,
    demoPassword: 'Student123!',
    createdAt: '2026-09-03T00:00:00.000Z'
  },
  {
    _id: 'demo-user-admin',
    fullName: 'Campus Admin',
    studentId: 'ADM-0001',
    email: 'admin@campusgadgethub.edu',
    university: 'Campus Gadget Hub HQ',
    department: 'Platform Trust & Safety',
    phone: '+1 (800) 555-0100',
    profilePicture: 'https://api.dicebear.com/9.x/avataaars/svg?seed=CampusAdmin',
    bio: 'Platform Administrator overseeing student verification and marketplace safety.',
    role: 'admin',
    status: 'active',
    isEmailVerified: true,
    isVerifiedStudent: true,
    verificationRequested: false,
    demoPassword: 'Admin123!',
    createdAt: '2026-09-01T00:00:00.000Z'
  }
];

function toPublicUser(user) {
  const {
    demoPassword: _secret,
    emailVerificationCode: _code,
    resetPasswordToken: _resetToken,
    resetPasswordExpires: _resetExp,
    ...safeUser
  } = user;
  return safeUser;
}

function generateSixDigitCode() {
  return String(crypto.randomInt(100000, 999999));
}

function createCodeDigest(email, code) {
  return crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${String(email).trim().toLowerCase()}:${String(code).trim()}`)
    .digest('hex');
}

function extractBearerPayload(req) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
}

const DEMO_SELLERS = {
  alex: toPublicUser(DEMO_USERS[0]),
  maya: toPublicUser(DEMO_USERS[1]),
  liam: toPublicUser(DEMO_USERS[2]),
  admin: toPublicUser(DEMO_USERS[3])
};

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.name, c]));

const DEMO_GADGETS = [
  {
    _id: 'demo-gadget-macbook',
    title: 'MacBook Air M2 13.6" (16GB / 512GB)',
    category: CATEGORY_MAP['Laptops'],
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
    seller: DEMO_SELLERS.alex,
    approvalStatus: 'approved',
    status: 'available',
    isFeatured: true,
    views: 142,
    createdAt: '2026-12-20T12:00:00.000Z'
  },
  {
    _id: 'demo-gadget-iphone',
    title: 'iPhone 15 Pro 256GB – Natural Titanium',
    category: CATEGORY_MAP['Smartphones'],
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
    seller: DEMO_SELLERS.maya,
    approvalStatus: 'approved',
    status: 'available',
    isFeatured: true,
    views: 118,
    createdAt: '2026-12-19T12:00:00.000Z'
  },
  {
    _id: 'demo-gadget-ipad',
    title: 'iPad Air 5th Gen (M1) + Apple Pencil 2',
    category: CATEGORY_MAP['Tablets'],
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
    seller: DEMO_SELLERS.alex,
    approvalStatus: 'approved',
    status: 'available',
    isFeatured: true,
    views: 96,
    createdAt: '2026-12-18T12:00:00.000Z'
  },
  {
    _id: 'demo-gadget-sony',
    title: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
    category: CATEGORY_MAP['Headphones'],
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
    seller: DEMO_SELLERS.liam,
    approvalStatus: 'approved',
    status: 'available',
    isFeatured: true,
    views: 88,
    createdAt: '2026-12-17T12:00:00.000Z'
  },
  {
    _id: 'demo-gadget-camera',
    title: 'Canon EOS R50 Mirrorless Creator Kit',
    category: CATEGORY_MAP['Cameras'],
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
    seller: DEMO_SELLERS.maya,
    approvalStatus: 'approved',
    status: 'available',
    isFeatured: true,
    views: 74,
    createdAt: '2026-12-16T12:00:00.000Z'
  },
  {
    _id: 'demo-gadget-watch',
    title: 'Apple Watch Series 9 GPS 45mm Midnight',
    category: CATEGORY_MAP['Smartwatches'],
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
    seller: DEMO_SELLERS.alex,
    approvalStatus: 'approved',
    status: 'available',
    isFeatured: false,
    views: 53,
    createdAt: '2026-12-15T12:00:00.000Z'
  },
  {
    _id: 'demo-gadget-gaming',
    title: 'PlayStation DualSense Edge Wireless Controller',
    category: CATEGORY_MAP['Gaming Accessories'],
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
    seller: DEMO_SELLERS.liam,
    approvalStatus: 'approved',
    status: 'available',
    isFeatured: false,
    views: 49,
    createdAt: '2026-12-14T12:00:00.000Z'
  },
  {
    _id: 'demo-gadget-keyboard',
    title: 'Keychron K2 Pro Wireless Mechanical Keyboard',
    category: CATEGORY_MAP['Computer Accessories'],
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
    seller: DEMO_SELLERS.alex,
    approvalStatus: 'approved',
    status: 'available',
    isFeatured: false,
    views: 64,
    createdAt: '2026-12-13T12:00:00.000Z'
  },
  {
    _id: 'demo-gadget-ti84',
    title: 'TI-84 Plus CE Graphing Calculator (Student Donation)',
    category: CATEGORY_MAP['Other Gadgets'],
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
    seller: DEMO_SELLERS.liam,
    approvalStatus: 'approved',
    status: 'available',
    isFeatured: true,
    views: 131,
    createdAt: '2026-12-12T12:00:00.000Z'
  },
  {
    _id: 'demo-gadget-pixel',
    title: 'Google Pixel 8 128GB Unlocked',
    category: CATEGORY_MAP['Smartphones'],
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
    seller: DEMO_SELLERS.maya,
    approvalStatus: 'approved',
    status: 'available',
    isFeatured: false,
    views: 41,
    createdAt: '2026-12-11T12:00:00.000Z'
  }
];

const DEMO_PENDING_DELL = {
  _id: 'demo-gadget-dell',
  title: 'Dell XPS 13 OLED (i7 / 16GB / 512GB)',
  category: CATEGORY_MAP['Laptops'],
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
  seller: DEMO_SELLERS.liam,
  approvalStatus: 'pending',
  status: 'available',
  isFeatured: false,
  views: 12,
  createdAt: '2026-12-21T12:00:00.000Z'
};

const ALL_DEMO_GADGETS = [...DEMO_GADGETS, DEMO_PENDING_DELL];

const DEMO_EXCHANGES = [
  {
    _id: 'demo-ex-1',
    requester: DEMO_SELLERS.liam,
    owner: DEMO_SELLERS.alex,
    requestedGadget: DEMO_GADGETS[2],
    offeredGadget: DEMO_GADGETS[3],
    message: 'Hi Alex! Would you consider swapping your iPad Air M1 for my Sony WH-1000XM5 headphones? Happy to meet on campus.',
    status: 'Pending',
    createdAt: '2026-12-28T10:00:00.000Z'
  },
  {
    _id: 'demo-ex-2',
    requester: DEMO_SELLERS.maya,
    owner: DEMO_SELLERS.alex,
    requestedGadget: DEMO_GADGETS[7],
    offeredGadget: DEMO_GADGETS[9],
    message: 'Hey Alex, interested in trading my Google Pixel 8 (plus difference) or checking out the Keychron K2 Pro.',
    responseNote: 'Yes! Let us meet at the Student Center to inspect both devices.',
    status: 'Accepted',
    createdAt: '2026-12-27T10:00:00.000Z'
  },
  {
    _id: 'demo-ex-3',
    requester: DEMO_SELLERS.alex,
    owner: DEMO_SELLERS.liam,
    requestedGadget: DEMO_GADGETS[6],
    offeredGadget: DEMO_GADGETS[7],
    message: 'Offering my Keychron K2 Pro for the DualSense Edge.',
    responseNote: 'Sorry, already picked up a keyboard last week!',
    status: 'Rejected',
    createdAt: '2026-12-25T10:00:00.000Z'
  }
];

const DEMO_TRANSACTIONS = [
  {
    _id: 'demo-tx-1',
    buyer: DEMO_SELLERS.alex,
    seller: DEMO_SELLERS.maya,
    gadget: DEMO_GADGETS[5],
    type: 'purchase',
    amount: 270,
    paymentMethod: 'Campus Meetup / Direct',
    meetingLocation: 'Student Union Atrium',
    notes: 'Smooth campus handoff',
    status: 'completed',
    createdAt: '2026-12-26T15:00:00.000Z'
  }
];

const DEMO_REPORTS = [
  {
    _id: 'demo-report-1',
    reporter: DEMO_SELLERS.maya,
    gadget: DEMO_GADGETS[6],
    reportedUser: DEMO_SELLERS.liam,
    reason: 'Wrong Category / Misleading',
    details: 'Please verify whether the original box and extra back paddles are included in the photos.',
    status: 'Pending',
    createdAt: '2026-12-28T09:00:00.000Z'
  }
];

const DEMO_NOTIFICATIONS_BY_USER = {
  'demo-user-alex': [
    {
      _id: 'demo-notif-1',
      user: 'demo-user-alex',
      type: 'exchange',
      title: 'New Exchange Request',
      message: 'Liam Patel offered "Sony WH-1000XM5" for your "iPad Air 5th Gen (M1)".',
      link: '/exchanges',
      isRead: false,
      createdAt: '2026-12-28T10:05:00.000Z'
    },
    {
      _id: 'demo-notif-2',
      user: 'demo-user-alex',
      type: 'message',
      title: 'New message from Maya Lin',
      message: 'Sounds great! Does Thursday at 2 PM near the engineering quad work?',
      link: '/messages?conversationId=demo-conv-1',
      isRead: false,
      createdAt: '2026-12-28T11:30:00.000Z'
    }
  ],
  'demo-user-admin': [
    {
      _id: 'demo-notif-admin-1',
      user: 'demo-user-admin',
      type: 'approval',
      title: 'Listing Pending Approval',
      message: 'Liam Patel submitted "Dell XPS 13 OLED" for marketplace review.',
      link: '/admin',
      isRead: false,
      createdAt: '2026-12-28T12:00:00.000Z'
    }
  ]
};

const DEMO_WISHLIST_BY_USER = {
  'demo-user-alex': [DEMO_GADGETS[1], DEMO_GADGETS[4]],
  'demo-user-maya': [DEMO_GADGETS[0]],
  'demo-user-liam': [DEMO_GADGETS[5]],
  'demo-user-admin': []
};

const DEMO_CONVERSATIONS = [
  {
    _id: 'demo-conv-1',
    participants: [DEMO_SELLERS.alex, DEMO_SELLERS.maya],
    gadget: DEMO_GADGETS[0],
    lastMessage: 'Sounds great! Does Thursday at 2 PM near the engineering quad work?',
    lastMessageAt: '2026-12-28T11:30:00.000Z',
    unreadCounts: { 'demo-user-alex': 1, 'demo-user-maya': 0 },
    messages: [
      {
        _id: 'demo-msg-1',
        conversation: 'demo-conv-1',
        sender: DEMO_SELLERS.alex,
        receiver: DEMO_SELLERS.maya,
        content: 'Hi Maya! Thanks for the Canon R50 exchange offer. Are all original accessories included?',
        isRead: true,
        createdAt: '2026-12-28T11:10:00.000Z'
      },
      {
        _id: 'demo-msg-2',
        conversation: 'demo-conv-1',
        sender: DEMO_SELLERS.maya,
        receiver: DEMO_SELLERS.alex,
        content: 'Yes! Both batteries, charger, 64GB SD card, and the RF-S 18-45mm kit lens.',
        isRead: true,
        createdAt: '2026-12-28T11:18:00.000Z'
      },
      {
        _id: 'demo-msg-3',
        conversation: 'demo-conv-1',
        sender: DEMO_SELLERS.maya,
        receiver: DEMO_SELLERS.alex,
        content: 'Sounds great! Does Thursday at 2 PM near the engineering quad work?',
        isRead: false,
        createdAt: '2026-12-28T11:30:00.000Z'
      }
    ]
  },
  {
    _id: 'demo-conv-2',
    participants: [DEMO_SELLERS.liam, DEMO_SELLERS.alex],
    gadget: DEMO_GADGETS[2],
    lastMessage: 'Just sent an exchange proposal for the iPad Air M1!',
    lastMessageAt: '2026-12-28T09:00:00.000Z',
    unreadCounts: { 'demo-user-alex': 1, 'demo-user-liam': 0 },
    messages: [
      {
        _id: 'demo-msg-4',
        conversation: 'demo-conv-2',
        sender: DEMO_SELLERS.liam,
        receiver: DEMO_SELLERS.alex,
        content: 'Just sent an exchange proposal for the iPad Air M1!',
        isRead: false,
        createdAt: '2026-12-28T09:00:00.000Z'
      }
    ]
  }
];

function getDemoCategories() {
  return CATEGORIES.map((cat) => ({
    ...cat,
    gadgetCount: DEMO_GADGETS.filter((g) => g.category._id === cat._id).length
  }));
}

function listDemoGadgets(query = {}) {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    condition,
    university,
    listingType,
    exchangeAvailable,
    featured,
    sort = 'newest',
    page = 1,
    limit = 24
  } = query;

  let items = DEMO_GADGETS.slice();

  if (search && String(search).trim()) {
    const term = String(search).trim().toLowerCase();
    items = items.filter((g) =>
      [g.title, g.brand, g.model, g.description, g.categoryName]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(term))
    );
  }

  if (category && category !== 'all') {
    const catLower = String(category).trim().toLowerCase();
    items = items.filter(
      (g) => g.category._id === category || g.categoryName.toLowerCase() === catLower
    );
  }

  if (minPrice !== undefined && minPrice !== '') {
    items = items.filter((g) => g.price >= Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    items = items.filter((g) => g.price <= Number(maxPrice));
  }
  if (condition && condition !== 'all') {
    items = items.filter((g) => g.condition === condition);
  }
  if (university && university !== 'all') {
    const uniLower = String(university).trim().toLowerCase();
    items = items.filter((g) => g.university.toLowerCase().includes(uniLower));
  }
  if (listingType && listingType !== 'all') {
    items = items.filter((g) => g.listingType === listingType);
  }
  if (exchangeAvailable === 'true') {
    items = items.filter((g) => g.exchangeAvailable);
  }
  if (featured === 'true') {
    items = items.filter((g) => g.isFeatured);
  }

  if (sort === 'price_asc') items.sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') items.sort((a, b) => b.price - a.price);
  else if (sort === 'popular') items.sort((a, b) => b.views - a.views);
  else if (sort === 'oldest') items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  else items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(60, Math.max(1, Number(limit) || 24));
  const total = items.length;
  const start = (pageNum - 1) * limitNum;

  return {
    gadgets: items.slice(start, start + limitNum),
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum)
    },
    demoMode: true
  };
}

function getDemoGadgetById(id) {
  const gadget = DEMO_GADGETS.find((g) => g._id === id);
  if (!gadget) return null;
  const related = DEMO_GADGETS.filter(
    (g) => g._id !== gadget._id && g.category._id === gadget.category._id
  ).slice(0, 4);
  return { gadget, related, demoMode: true };
}

function requireDemoAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Administrator access required.' });
  }
  next();
}

function buildStudentDashboard(user, notificationsByUser = DEMO_NOTIFICATIONS_BY_USER) {
  const userId = user._id;
  const myGadgets = ALL_DEMO_GADGETS.filter((g) => g.seller._id === userId);
  const exchanges = DEMO_EXCHANGES.filter(
    (e) => e.requester._id === userId || e.owner._id === userId
  );
  const wishlistItems = (DEMO_WISHLIST_BY_USER[userId] || []).length;
  const transactions = DEMO_TRANSACTIONS.filter(
    (t) => t.buyer._id === userId || t.seller._id === userId
  );
  const recentActivities = notificationsByUser[userId] || [];

  const totalListings = myGadgets.length;
  const activeListings = myGadgets.filter((g) => g.status === 'available').length;
  const soldGadgets = myGadgets.filter((g) => ['sold', 'exchanged', 'donated'].includes(g.status)).length;
  const exchangeRequests = exchanges.length;
  const pendingRequests = exchanges.filter(
    (e) => e.status === 'Pending' && e.owner._id === userId
  ).length;

  const categoryCount = {};
  for (const g of myGadgets) {
    categoryCount[g.categoryName] = (categoryCount[g.categoryName] || 0) + 1;
  }
  const categoryChart = Object.entries(categoryCount).map(([name, value]) => ({ name, value }));

  const statusBreakdown = [
    { name: 'Available', count: activeListings },
    { name: 'Reserved', count: 0 },
    { name: 'Sold', count: soldGadgets },
    { name: 'Exchanged', count: 0 },
    { name: 'Donated', count: myGadgets.filter((g) => g.listingType === 'donate').length }
  ];

  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const activitySeries = months.map((month, idx) => ({
    month,
    listings: idx === months.length - 1 ? totalListings : Math.max(1, Math.floor((totalListings + idx) / 2)),
    views:
      idx === months.length - 1
        ? myGadgets.reduce((acc, g) => acc + (g.views || 0), 0)
        : (idx + 2) * 18,
    exchanges: idx === months.length - 1 ? exchangeRequests : Math.max(0, (idx + 1) % 3)
  }));

  const totalRevenue = transactions
    .filter((t) => t.seller._id === userId && t.type === 'purchase')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  return {
    stats: {
      totalListings,
      activeListings,
      soldGadgets,
      exchangeRequests,
      pendingRequests,
      wishlistItems,
      totalRevenue
    },
    charts: { categoryChart, statusBreakdown, activitySeries },
    expiringListings: [],
    recentActivities,
    demoMode: true
  };
}

function createDemoApp() {
  const app = express();
  applyStandardMiddleware(app);

  const users = DEMO_USERS.map((u) => ({ ...u }));
  const notificationsByUser = Object.fromEntries(
    Object.entries(DEMO_NOTIFICATIONS_BY_USER).map(([k, list]) => [k, list.map((n) => ({ ...n }))])
  );

  function signSessionToken(user, extraClaims = {}) {
    const isBuiltIn = DEMO_USERS.some((u) => u._id === user._id);
    const publicUser = toPublicUser(user);
    if (isBuiltIn && Object.keys(extraClaims).length === 0) {
      return signToken(publicUser._id);
    }
    return signToken(publicUser._id, { ...extraClaims, demoUser: publicUser });
  }

  function protectDemo(req, res, next) {
    const decoded = extractBearerPayload(req);
    if (!decoded) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }
    const found =
      users.find((u) => u._id === decoded.id) ||
      (decoded.demoUser && decoded.demoUser._id === decoded.id ? decoded.demoUser : null);
    if (!found) {
      return res.status(401).json({ message: 'Account no longer exists.' });
    }
    if (found.status === 'blocked' || found.status === 'suspended') {
      return res.status(403).json({
        message: `Your account is currently ${found.status}. Please contact campus support.`
      });
    }
    req.user = toPublicUser(found);
    req.demoTokenPayload = decoded;
    next();
  }

  function pushNotification(userId, payload) {
    if (!notificationsByUser[userId]) {
      notificationsByUser[userId] = [];
    }
    notificationsByUser[userId].unshift({
      _id: `demo-notif-${crypto.randomUUID()}`,
      user: userId,
      isRead: false,
      createdAt: new Date().toISOString(),
      ...payload
    });
  }

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'Campus Gadget Hub API',
      databaseConfigured: false,
      demoMode: true,
      timestamp: new Date().toISOString()
    });
  });

  app.post('/api/auth/register', demoUpload.single('profilePicture'), (req, res) => {
    const {
      fullName,
      studentId,
      email,
      university,
      department,
      phone,
      password,
      profilePicture: profilePictureBody
    } = req.body || {};

    if (!fullName || !studentId || !email || !university || !department || !phone || !password) {
      return res.status(400).json({ message: 'All registration fields are required.' });
    }
    const trimmedName = String(fullName).trim();
    const trimmedStudentId = String(studentId).trim();
    const normalizedEmail = String(email).trim().toLowerCase();

    if (trimmedName.length < 2) {
      return res.status(400).json({ message: 'Full name must be at least 2 characters.' });
    }
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid university email address' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existing = users.find(
      (u) => u.email.toLowerCase() === normalizedEmail || u.studentId === trimmedStudentId
    );
    if (existing) {
      return res.status(409).json({
        message:
          existing.email.toLowerCase() === normalizedEmail
            ? 'An account with this university email already exists.'
            : 'An account with this Student ID already exists.'
      });
    }

    const fallbackAvatar = `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(trimmedName)}`;
    const bodyPicture =
      typeof profilePictureBody === 'string' && profilePictureBody.trim().length <= 512
        ? profilePictureBody.trim()
        : '';

    const verificationCode = generateSixDigitCode();
    const newUser = {
      _id: `demo-user-${crypto.randomUUID()}`,
      fullName: trimmedName,
      studentId: trimmedStudentId,
      email: normalizedEmail,
      university: String(university).trim(),
      department: String(department).trim(),
      phone: String(phone).trim(),
      profilePicture: bodyPicture || fallbackAvatar,
      bio: '',
      role: 'student',
      status: 'active',
      isEmailVerified: false,
      emailVerificationCode: verificationCode,
      isVerifiedStudent: false,
      verificationRequested: true,
      demoPassword: String(password),
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    pushNotification(newUser._id, {
      type: 'system',
      title: 'Welcome to Campus Gadget Hub!',
      message: `Please verify your university email using code ${verificationCode} to unlock full campus trust features.`,
      link: '/verify-email'
    });

    const token = signSessionToken(newUser, {
      demoCodeDigest: createCodeDigest(normalizedEmail, verificationCode)
    });

    return res.status(201).json({
      message: 'Registration successful! Please verify your university email.',
      token,
      user: toPublicUser(newUser),
      devVerificationCode: verificationCode,
      demoMode: true
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const normalizedEmail = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!normalizedEmail || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const account = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!account || account.demoPassword !== password) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (account.status === 'blocked' || account.status === 'suspended') {
      return res.status(403).json({
        message: `Your account is ${account.status}. Please contact the campus administrator.`
      });
    }

    const token = signSessionToken(account);
    return res.json({
      message: 'Login successful.',
      token,
      user: toPublicUser(account),
      demoMode: true
    });
  });

  app.get('/api/auth/me', protectDemo, (req, res) => {
    res.json({ user: req.user, demoMode: true });
  });

  app.post('/api/auth/resend-verification', protectDemo, (req, res) => {
    const warmUser = users.find((u) => u._id === req.user._id);
    const currentUser = warmUser || req.user;

    if (currentUser.isEmailVerified) {
      return res.json({
        message: 'Your email is already verified.',
        user: toPublicUser(currentUser),
        demoMode: true
      });
    }

    const code = generateSixDigitCode();
    if (warmUser) {
      warmUser.emailVerificationCode = code;
    }

    const token = signSessionToken(currentUser, {
      demoCodeDigest: createCodeDigest(currentUser.email, code)
    });

    return res.json({
      message: 'A new verification code has been generated.',
      devVerificationCode: code,
      token,
      demoMode: true
    });
  });

  app.post('/api/auth/verify-email', (req, res) => {
    const { email, code } = req.body || {};
    if (!email || !code) {
      return res.status(400).json({ message: 'Email and verification code are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const trimmedCode = String(code).trim();
    const warmUser = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    const payload = extractBearerPayload(req);
    const tokenUser =
      payload?.demoUser && payload.demoUser.email?.toLowerCase() === normalizedEmail
        ? payload.demoUser
        : null;

    const target = warmUser || tokenUser;
    if (!target) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    if (target.isEmailVerified) {
      return res.json({
        message: 'Email is already verified.',
        user: toPublicUser(target),
        demoMode: true
      });
    }

    const warmMatches = warmUser && warmUser.emailVerificationCode === trimmedCode;
    const digestMatches =
      payload?.demoCodeDigest &&
      payload.demoCodeDigest === createCodeDigest(normalizedEmail, trimmedCode);

    if (!warmMatches && !digestMatches) {
      return res.status(400).json({ message: 'Invalid verification code.' });
    }

    const updatedUser = {
      ...target,
      isEmailVerified: true
    };
    delete updatedUser.emailVerificationCode;

    if (warmUser) {
      warmUser.isEmailVerified = true;
      warmUser.emailVerificationCode = undefined;
    }

    pushNotification(updatedUser._id, {
      type: 'verification',
      title: 'University Email Verified',
      message: 'Your university email address has been successfully verified.',
      link: '/profile'
    });

    return res.json({
      message: 'University email verified successfully!',
      user: toPublicUser(updatedUser),
      token: signSessionToken(updatedUser),
      demoMode: true
    });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const email = req.body?.email;
    if (!email) {
      return res.status(400).json({ message: 'University email is required.' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      return res.status(404).json({ message: 'No student account found with this email.' });
    }

    const resetCode = generateSixDigitCode();
    user.resetPasswordToken = resetCode;
    user.resetPasswordExpires = Date.now() + 30 * 60 * 1000;

    return res.json({
      message: 'Password reset code generated (valid for 30 minutes).',
      devResetCode: resetCode,
      demoMode: true
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const { email, code, newPassword } = req.body || {};
    if (!email || !code || !newPassword) {
      return res.status(400).json({ message: 'Email, reset code, and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    if (
      !user.resetPasswordToken ||
      user.resetPasswordToken !== String(code).trim() ||
      !user.resetPasswordExpires ||
      user.resetPasswordExpires < Date.now()
    ) {
      return res.status(400).json({ message: 'Invalid or expired reset code.' });
    }

    user.demoPassword = String(newPassword);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    return res.json({
      message: 'Password has been reset successfully. You can now log in.',
      demoMode: true
    });
  });

  app.put('/api/auth/profile', protectDemo, demoUpload.single('profilePicture'), (req, res) => {
    const { fullName, university, department, phone, bio, profilePicture: pictureUrl } = req.body || {};
    const warmUser = users.find((u) => u._id === req.user._id);
    const updated = { ...(warmUser || req.user) };

    if (fullName) updated.fullName = String(fullName).trim();
    if (university) updated.university = String(university).trim();
    if (department) updated.department = String(department).trim();
    if (phone) updated.phone = String(phone).trim();
    if (bio !== undefined) updated.bio = String(bio).trim();
    if (typeof pictureUrl === 'string' && pictureUrl.trim()) {
      updated.profilePicture = pictureUrl.trim();
    }

    if (warmUser) {
      Object.assign(warmUser, updated);
    }

    return res.json({
      message: 'Profile updated successfully.',
      user: toPublicUser(updated),
      token: signSessionToken(updated),
      demoMode: true
    });
  });

  app.put('/api/auth/change-password', protectDemo, (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }
    const warmUser = users.find((u) => u._id === req.user._id);
    if (!warmUser) {
      return res.status(404).json({ message: 'Account not found.' });
    }
    if (warmUser.demoPassword !== String(currentPassword)) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    warmUser.demoPassword = String(newPassword);
    return res.json({ message: 'Password updated successfully.', demoMode: true });
  });

  app.post('/api/auth/request-verification', protectDemo, (req, res) => {
    const warmUser = users.find((u) => u._id === req.user._id);
    const updated = { ...(warmUser || req.user) };

    if (updated.isVerifiedStudent) {
      return res.json({
        message: 'Your student account is already verified.',
        user: toPublicUser(updated),
        demoMode: true
      });
    }

    updated.verificationRequested = true;
    if (warmUser) {
      warmUser.verificationRequested = true;
    }

    return res.json({
      message: 'Verification request submitted for campus admin review.',
      user: toPublicUser(updated),
      token: signSessionToken(updated),
      demoMode: true
    });
  });

  app.get('/api/categories', (_req, res) => {
    res.json({ categories: getDemoCategories(), demoMode: true });
  });

  app.get('/api/gadgets/meta/universities', (_req, res) => {
    const universities = [...new Set(DEMO_GADGETS.map((g) => g.university))].sort();
    res.json({ universities, demoMode: true });
  });

  app.get('/api/gadgets/my-listings', protectDemo, (req, res) => {
    const gadgets = ALL_DEMO_GADGETS.filter((g) => g.seller._id === req.user._id);
    res.json({ gadgets, demoMode: true });
  });

  app.get('/api/gadgets', (req, res) => {
    res.json(listDemoGadgets(req.query));
  });

  app.get('/api/gadgets/:id', (req, res) => {
    const result = getDemoGadgetById(req.params.id);
    if (!result) {
      return res.status(404).json({ message: 'Gadget not found.' });
    }
    return res.json(result);
  });

  app.get('/api/wishlist', protectDemo, (req, res) => {
    const items = DEMO_WISHLIST_BY_USER[req.user._id] || [];
    res.json({ items, wishlistIds: items.map((g) => g._id), demoMode: true });
  });

  app.get('/api/notifications', protectDemo, (req, res) => {
    const notifications = notificationsByUser[req.user._id] || [];
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ notifications, unreadCount, demoMode: true });
  });

  app.get('/api/messages/conversations', protectDemo, (req, res) => {
    const userId = req.user._id;
    const conversations = DEMO_CONVERSATIONS
      .filter((c) => c.participants.some((p) => p._id === userId))
      .map((c) => ({
        _id: c._id,
        participants: c.participants,
        gadget: c.gadget,
        lastMessage: c.lastMessage,
        lastMessageAt: c.lastMessageAt,
        otherParticipant: c.participants.find((p) => p._id !== userId) || c.participants[0],
        unreadCount: (c.unreadCounts && c.unreadCounts[userId]) || 0
      }));
    const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);
    res.json({ conversations, totalUnread, demoMode: true });
  });

  app.get('/api/messages/conversations/:id', protectDemo, (req, res) => {
    const conv = DEMO_CONVERSATIONS.find(
      (c) => c._id === req.params.id && c.participants.some((p) => p._id === req.user._id)
    );
    if (!conv) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }
    return res.json({ conversation: conv, messages: conv.messages, demoMode: true });
  });

  app.get('/api/exchanges', protectDemo, (req, res) => {
    const userId = req.user._id;
    const requests = DEMO_EXCHANGES.filter(
      (r) => r.requester._id === userId || r.owner._id === userId
    );
    const incoming = requests.filter((r) => r.owner._id === userId);
    const outgoing = requests.filter((r) => r.requester._id === userId);
    res.json({ requests, incoming, outgoing, demoMode: true });
  });

  app.get('/api/transactions', protectDemo, (req, res) => {
    const userId = req.user._id;
    const transactions = DEMO_TRANSACTIONS.filter(
      (t) => t.buyer._id === userId || t.seller._id === userId
    );
    const purchases = transactions.filter((t) => t.buyer._id === userId);
    const sales = transactions.filter((t) => t.seller._id === userId);
    res.json({ transactions, purchases, sales, demoMode: true });
  });

  app.get('/api/dashboard/student', protectDemo, (req, res) => {
    res.json(buildStudentDashboard(req.user, notificationsByUser));
  });

  app.get('/api/admin/overview', protectDemo, requireDemoAdmin, (_req, res) => {
    const students = users.filter((u) => u.role === 'student');
    const pendingListingApprovals = ALL_DEMO_GADGETS.filter((g) => g.approvalStatus === 'pending').length;
    const pendingVerifications = students.filter(
      (s) => !s.isVerifiedStudent && s.verificationRequested
    ).length;

    const categoryCounts = {};
    for (const g of ALL_DEMO_GADGETS) {
      categoryCounts[g.categoryName] = (categoryCounts[g.categoryName] || 0) + 1;
    }
    const categoryStats = Object.entries(categoryCounts).map(([name, count]) => ({ name, count }));

    const exchangeCounts = {};
    for (const ex of DEMO_EXCHANGES) {
      exchangeCounts[ex.status] = (exchangeCounts[ex.status] || 0) + 1;
    }
    const exchangeStats = Object.entries(exchangeCounts).map(([name, value]) => ({ name, value }));

    res.json({
      stats: {
        totalStudents: students.length,
        totalGadgets: ALL_DEMO_GADGETS.length,
        totalTransactions: DEMO_TRANSACTIONS.length,
        totalExchanges: DEMO_EXCHANGES.length,
        pendingApprovals: pendingListingApprovals + pendingVerifications,
        pendingListingApprovals,
        pendingVerifications,
        openReports: DEMO_REPORTS.filter((r) => r.status === 'Pending').length
      },
      charts: {
        categoryStats,
        exchangeStats,
        growthSeries: [
          { month: 'Jul', students: 1, gadgets: 3 },
          { month: 'Aug', students: 1, gadgets: 5 },
          { month: 'Sep', students: 2, gadgets: 6 },
          { month: 'Oct', students: 2, gadgets: 8 },
          { month: 'Nov', students: 3, gadgets: 10 },
          { month: 'Dec', students: students.length, gadgets: ALL_DEMO_GADGETS.length }
        ]
      },
      recentTransactions: DEMO_TRANSACTIONS,
      demoMode: true
    });
  });

  app.get('/api/admin/students', protectDemo, requireDemoAdmin, (req, res) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const status = req.query.status;
    let students = users.filter((u) => u.role === 'student').map(toPublicUser);
    if (status && status !== 'all') {
      students = students.filter((s) => s.status === status);
    }
    if (search) {
      students = students.filter((s) =>
        `${s.fullName} ${s.email} ${s.studentId} ${s.university}`.toLowerCase().includes(search)
      );
    }
    res.json({ students, demoMode: true });
  });

  app.get('/api/admin/gadgets', protectDemo, requireDemoAdmin, (req, res) => {
    const { approvalStatus, status, search } = req.query;
    let gadgets = ALL_DEMO_GADGETS.slice();
    if (approvalStatus && approvalStatus !== 'all') {
      gadgets = gadgets.filter((g) => g.approvalStatus === approvalStatus);
    }
    if (status && status !== 'all') {
      gadgets = gadgets.filter((g) => g.status === status);
    }
    if (search && String(search).trim()) {
      const term = String(search).trim().toLowerCase();
      gadgets = gadgets.filter((g) =>
        `${g.title} ${g.brand} ${g.model} ${g.university}`.toLowerCase().includes(term)
      );
    }
    res.json({ gadgets, demoMode: true });
  });

  app.get('/api/admin/reports', protectDemo, requireDemoAdmin, (_req, res) => {
    res.json({ reports: DEMO_REPORTS, demoMode: true });
  });

  app.get('/api/admin/categories', protectDemo, requireDemoAdmin, (_req, res) => {
    res.json({ categories: CATEGORIES, demoMode: true });
  });

  app.use('/api', (_req, res) => {
    res.status(503).json({
      message:
        'Database write operations require MONGO_URI. Add your MongoDB Atlas URI in Vercel Project Settings -> Environment Variables to save changes or create new accounts.'
    });
  });

  attachErrorHandler(app);
  return app;
}

module.exports = {
  CATEGORIES,
  getDemoCategories,
  listDemoGadgets,
  getDemoGadgetById,
  createDemoApp
};
