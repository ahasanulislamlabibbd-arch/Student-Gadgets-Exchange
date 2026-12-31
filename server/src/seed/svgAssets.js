const fs = require('fs');
const path = require('path');

function buildGadgetSvg({ title, subtitle, bg1, bg2, accent, iconType }) {
  const icons = {
    laptop: `<rect x="175" y="110" width="250" height="155" rx="14" fill="#0F172A" stroke="${accent}" stroke-width="4"/><rect x="192" y="127" width="216" height="120" rx="6" fill="url(#screen)"/><path d="M145 274 H455 L435 294 H165 Z" fill="#1E293B" stroke="${accent}" stroke-width="3"/>`,
    phone: `<rect x="235" y="80" width="130" height="240" rx="24" fill="#0F172A" stroke="${accent}" stroke-width="4"/><rect x="249" y="102" width="102" height="196" rx="12" fill="url(#screen)"/><rect x="282" y="90" width="36" height="6" rx="3" fill="#334155"/>`,
    tablet: `<rect x="190" y="92" width="220" height="216" rx="20" fill="#0F172A" stroke="${accent}" stroke-width="4"/><rect x="206" y="108" width="188" height="184" rx="10" fill="url(#screen)"/><circle cx="300" cy="100" r="3" fill="#64748B"/>`,
    watch: `<rect x="266" y="68" width="68" height="60" rx="12" fill="#1E293B"/><rect x="266" y="272" width="68" height="60" rx="12" fill="#1E293B"/><rect x="234" y="118" width="132" height="164" rx="34" fill="#0F172A" stroke="${accent}" stroke-width="4"/><rect x="249" y="134" width="102" height="132" rx="22" fill="url(#screen)"/><circle cx="300" cy="200" r="28" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="4"/>`,
    headphones: `<path d="M210 215 C210 130, 390 130, 390 215" fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round"/><rect x="190" y="195" width="44" height="86" rx="20" fill="#0F172A" stroke="${accent}" stroke-width="4"/><rect x="366" y="195" width="44" height="86" rx="20" fill="#0F172A" stroke="${accent}" stroke-width="4"/>`,
    camera: `<rect x="180" y="135" width="240" height="150" rx="20" fill="#0F172A" stroke="${accent}" stroke-width="4"/><rect x="245" y="110" width="110" height="30" rx="8" fill="#1E293B"/><circle cx="300" cy="210" r="52" fill="#1E293B" stroke="${accent}" stroke-width="5"/><circle cx="300" cy="210" r="30" fill="url(#screen)"/>`,
    gaming: `<rect x="175" y="145" width="250" height="125" rx="58" fill="#0F172A" stroke="${accent}" stroke-width="4"/><circle cx="240" cy="205" r="22" fill="#1E293B" stroke="${accent}" stroke-width="3"/><circle cx="360" cy="195" r="10" fill="${accent}"/><circle cx="382" cy="215" r="10" fill="#A855F7"/>`,
    accessory: `<rect x="175" y="135" width="250" height="130" rx="16" fill="#0F172A" stroke="${accent}" stroke-width="4"/><rect x="195" y="158" width="210" height="24" rx="6" fill="#1E293B"/><rect x="195" y="192" width="140" height="20" rx="6" fill="#334155"/><rect x="195" y="222" width="210" height="22" rx="6" fill="url(#screen)"/>`,
    other: `<circle cx="300" cy="195" r="85" fill="#0F172A" stroke="${accent}" stroke-width="4"/><circle cx="300" cy="195" r="52" fill="url(#screen)"/>`
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" width="600" height="420">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <linearGradient id="screen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="#7C3AED"/>
    </linearGradient>
  </defs>
  <rect width="600" height="420" fill="url(#bg)"/>
  <circle cx="510" cy="70" r="110" fill="${accent}" fill-opacity="0.12"/>
  <circle cx="90" cy="350" r="130" fill="#7C3AED" fill-opacity="0.14"/>
  ${icons[iconType] || icons.other}
  <text x="300" y="362" text-anchor="middle" font-family="Inter, Segoe UI, sans-serif" font-size="18" font-weight="700" fill="#F8FAFC">${title}</text>
  <text x="300" y="388" text-anchor="middle" font-family="Inter, Segoe UI, sans-serif" font-size="13" font-weight="500" fill="#CBD5E1">${subtitle}</text>
</svg>`;
}

function ensureGadgetAssets() {
  if (process.env.VERCEL) {
    return;
  }
  const targetDir = path.join(__dirname, '..', '..', 'public-assets', 'gadgets');
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const specs = [
    { file: 'macbook-1.svg', title: 'MacBook Air M2', subtitle: 'Space Gray • 16GB / 512GB', bg1: '#0B1D3A', bg2: '#1E293B', accent: '#3B82F6', iconType: 'laptop' },
    { file: 'macbook-2.svg', title: 'MacBook Air M2', subtitle: 'Retina Display • 97% Battery', bg1: '#1E1B4B', bg2: '#0F172A', accent: '#60A5FA', iconType: 'laptop' },
    { file: 'iphone-1.svg', title: 'iPhone 15 Pro', subtitle: 'Natural Titanium • 256GB', bg1: '#0F172A', bg2: '#1E1B4B', accent: '#38BDF8', iconType: 'phone' },
    { file: 'iphone-2.svg', title: 'iPhone 15 Pro', subtitle: 'Unlocked • Campus Verified', bg1: '#172554', bg2: '#0F172A', accent: '#818CF8', iconType: 'phone' },
    { file: 'ipad-1.svg', title: 'iPad Air 5th Gen', subtitle: 'M1 Chip + Apple Pencil 2', bg1: '#0F172A', bg2: '#312E81', accent: '#3B82F6', iconType: 'tablet' },
    { file: 'watch-1.svg', title: 'Apple Watch Series 9', subtitle: '45mm Midnight Aluminum', bg1: '#1E293B', bg2: '#0F172A', accent: '#6366F1', iconType: 'watch' },
    { file: 'sony-1.svg', title: 'Sony WH-1000XM5', subtitle: 'Active Noise Cancelling', bg1: '#0B1D3A', bg2: '#2E1065', accent: '#38BDF8', iconType: 'headphones' },
    { file: 'camera-1.svg', title: 'Canon EOS R50 Kit', subtitle: '18-45mm Lens • 4K Creator', bg1: '#0F172A', bg2: '#1E293B', accent: '#2563EB', iconType: 'camera' },
    { file: 'gaming-1.svg', title: 'DualSense Edge Controller', subtitle: 'Pro Gaming + Carrying Case', bg1: '#1E1B4B', bg2: '#0B1D3A', accent: '#7C3AED', iconType: 'gaming' },
    { file: 'keyboard-1.svg', title: 'Keychron K2 Mechanical', subtitle: 'Hot-Swappable • Wireless', bg1: '#0F172A', bg2: '#1E293B', accent: '#0EA5E9', iconType: 'accessory' },
    { file: 'ti84-1.svg', title: 'TI-84 Plus CE Calculator', subtitle: 'Free Campus Donation', bg1: '#064E3B', bg2: '#0F172A', accent: '#34D399', iconType: 'other' },
    { file: 'pixel-1.svg', title: 'Google Pixel 8', subtitle: '128GB Obsidian • Mint Condition', bg1: '#172554', bg2: '#1E1B4B', accent: '#60A5FA', iconType: 'phone' },
    { file: 'dell-1.svg', title: 'Dell XPS 13 OLED', subtitle: 'Core i7 • 16GB RAM', bg1: '#0F172A', bg2: '#312E81', accent: '#38BDF8', iconType: 'laptop' },
    { file: 'default-gadget.svg', title: 'Campus Verified Gadget', subtitle: 'Campus Gadget Hub', bg1: '#0B1D3A', bg2: '#1E293B', accent: '#3B82F6', iconType: 'other' }
  ];

  for (const item of specs) {
    fs.writeFileSync(path.join(targetDir, item.file), buildGadgetSvg(item), 'utf8');
  }
}

module.exports = { ensureGadgetAssets };
