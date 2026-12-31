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

const DEMO_SELLERS = {
  alex: {
    _id: 'demo-user-alex',
    fullName: 'Alex Rivera',
    studentId: 'STU-2026-1042',
    university: 'Stanford University',
    department: 'Computer Science',
    profilePicture: 'https://api.dicebear.com/9.x/avataaars/svg?seed=AlexRivera',
    isEmailVerified: true,
    isVerifiedStudent: true,
    createdAt: '2026-09-01T00:00:00.000Z'
  },
  maya: {
    _id: 'demo-user-maya',
    fullName: 'Maya Lin',
    studentId: 'MIT-2026-3891',
    university: 'MIT',
    department: 'Electrical Engineering',
    profilePicture: 'https://api.dicebear.com/9.x/avataaars/svg?seed=MayaLin',
    isEmailVerified: true,
    isVerifiedStudent: true,
    createdAt: '2026-09-02T00:00:00.000Z'
  },
  liam: {
    _id: 'demo-user-liam',
    fullName: 'Liam Patel',
    studentId: 'UCB-2026-7710',
    university: 'UC Berkeley',
    department: 'Media & Design',
    profilePicture: 'https://api.dicebear.com/9.x/avataaars/svg?seed=LiamPatel',
    isEmailVerified: true,
    isVerifiedStudent: false,
    createdAt: '2026-09-03T00:00:00.000Z'
  }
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

function handleDemoCatalogRequest(req, res) {
  if (req.method !== 'GET' || !req.url) {
    return false;
  }

  const origin = req.headers && req.headers.origin;
  if (
    origin &&
    (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
      /^https:\/\/[a-z0-9.-]+\.vercel\.app$/i.test(origin))
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }

  const parsed = new URL(req.url, 'http://localhost');
  const pathname = parsed.pathname;

  if (pathname === '/api/categories') {
    res.status(200).json({ categories: getDemoCategories(), demoMode: true });
    return true;
  }

  if (pathname === '/api/gadgets/meta/universities') {
    const universities = [...new Set(DEMO_GADGETS.map((g) => g.university))].sort();
    res.status(200).json({ universities, demoMode: true });
    return true;
  }

  if (pathname === '/api/gadgets') {
    const query = Object.fromEntries(parsed.searchParams.entries());
    res.status(200).json(listDemoGadgets(query));
    return true;
  }

  if (pathname.startsWith('/api/gadgets/')) {
    const id = pathname.slice('/api/gadgets/'.length);
    if (!id || id === 'my-listings') {
      return false;
    }
    const result = getDemoGadgetById(id);
    if (!result) {
      res.status(404).json({ message: 'Gadget not found.' });
      return true;
    }
    res.status(200).json(result);
    return true;
  }

  return false;
}

module.exports = {
  CATEGORIES,
  getDemoCategories,
  listDemoGadgets,
  getDemoGadgetById,
  handleDemoCatalogRequest
};
