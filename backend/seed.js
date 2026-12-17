require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const User = require('./models/User');
const Product = require('./models/Product');
const Cart = require('./models/Cart');
const Order = require('./models/Order');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ecommerce_db';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase().trim();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123';
const DEMO_USER_EMAIL = 'user@example.com';
const DEMO_USER_PASSWORD = 'User@1234';

const LEGACY_SAMPLE_NAMES = [
  'Wireless Noise-Canceling Headphones',
  'Mechanical Keyboard 75%',
  '4K USB-C Webcam',
  'Minimalist Cotton Hoodie',
  'Classic Denim Jacket',
  'Merino Crewneck Sweater',
  'Clean Code & React Patterns',
  'Designing Data-Intensive Apps',
  'Modern CSS Architecture',
  'Matte Ceramic Desk Lamp',
  'Pour-Over Coffee Carafe',
  'Acoustic Felt Desk Mat'
];

function saveSvg(filename, innerSvg, bg1 = '#FAF6F2', bg2 = '#F4ECE6') {
  const uploadsDir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="45%" r="50%">
      <stop offset="0%" stop-color="#FFFDFB" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#F3D5DE" stop-opacity="0.18"/>
    </radialGradient>
    <linearGradient id="blushPetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F7DEE5"/>
      <stop offset="100%" stop-color="#D495A0"/>
    </linearGradient>
    <linearGradient id="roseDeep" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#C27D89"/>
      <stop offset="100%" stop-color="#6B2737"/>
    </linearGradient>
    <linearGradient id="sageLeaf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#9EB29C"/>
      <stop offset="100%" stop-color="#667D64"/>
    </linearGradient>
  </defs>
  <rect width="600" height="450" fill="url(#bg)"/>
  <circle cx="300" cy="215" r="185" fill="url(#glow)"/>
  ${innerSvg}
</svg>`;
  fs.writeFileSync(path.join(uploadsDir, filename), svg, 'utf8');
  return `/uploads/${filename}`;
}

function resolveProductImage(jpgName, fallbackSvg) {
  const jpgPath = path.join(__dirname, 'uploads', jpgName);
  if (fs.existsSync(jpgPath)) {
    return `/uploads/${jpgName}`;
  }
  return fallbackSvg;
}

function generateAllProductImages() {
  return {
    peonyBouquet: resolveProductImage(
      'floral-peony-bouquet.jpg',
      saveSvg(
        'floral-peony-bouquet.svg',
        `<g transform="translate(300,225)">
           <path d="M-40 50 L-65 155 L65 155 L40 50 Z" fill="#FFFDFB" stroke="#E5D5CE" stroke-width="2"/>
           <ellipse cx="-55" cy="-25" rx="46" ry="22" transform="rotate(-32 -55 -25)" fill="url(#sageLeaf)" opacity="0.85"/>
           <ellipse cx="60" cy="-20" rx="46" ry="22" transform="rotate(28 60 -20)" fill="url(#sageLeaf)" opacity="0.85"/>
           <circle cx="-40" cy="-35" r="46" fill="url(#blushPetal)"/>
           <circle cx="42" cy="-28" r="44" fill="#F3D5DE"/>
           <circle cx="0" cy="-58" r="52" fill="url(#blushPetal)"/>
           <circle cx="0" cy="-58" r="28" fill="#C27D89" opacity="0.65"/>
           <path d="M-48 58 Q0 76 48 58" fill="none" stroke="#C27D89" stroke-width="7" stroke-linecap="round"/>
         </g>`
      )
    ),
    burgundyBundle: resolveProductImage(
      'floral-burgundy-bundle.jpg',
      saveSvg(
        'floral-burgundy-bundle.svg',
        `<g transform="translate(300,225)">
           <ellipse cx="-65" cy="-15" rx="48" ry="20" transform="rotate(-35 -65 -15)" fill="url(#sageLeaf)"/>
           <ellipse cx="65" cy="-15" rx="48" ry="20" transform="rotate(35 65 -15)" fill="url(#sageLeaf)"/>
           <circle cx="-36" cy="-35" r="46" fill="url(#roseDeep)"/>
           <circle cx="38" cy="-30" r="42" fill="#C27D89"/>
           <circle cx="0" cy="-65" r="48" fill="url(#roseDeep)"/>
           <circle cx="0" cy="5" r="38" fill="#F3D5DE"/>
           <rect x="-16" y="45" width="32" height="105" rx="8" fill="#8A9E88" opacity="0.5"/>
         </g>`
      )
    ),
    hatbox: resolveProductImage(
      'floral-hatbox.jpg',
      saveSvg(
        'floral-hatbox.svg',
        `<g transform="translate(300,235)">
           <ellipse cx="-55" cy="-65" rx="42" ry="18" transform="rotate(-25 -55 -65)" fill="url(#sageLeaf)"/>
           <ellipse cx="55" cy="-65" rx="42" ry="18" transform="rotate(25 55 -65)" fill="url(#sageLeaf)"/>
           <circle cx="-42" cy="-58" r="38" fill="url(#blushPetal)"/>
           <circle cx="42" cy="-58" r="38" fill="#FFFDFB" stroke="#EADCD5"/>
           <circle cx="0" cy="-76" r="44" fill="#C27D89"/>
           <rect x="-92" y="-32" width="184" height="145" rx="18" fill="#D59AA5"/>
           <rect x="-98" y="-42" width="196" height="24" rx="10" fill="#C27D89"/>
           <path d="M-24 25 Q0 42 24 25" fill="none" stroke="#6B2737" stroke-width="6" stroke-linecap="round"/>
         </g>`
      )
    ),
    centerpiece: resolveProductImage(
      'floral-centerpiece.jpg',
      saveSvg(
        'floral-centerpiece.svg',
        `<g transform="translate(300,240)">
           <ellipse cx="-95" cy="-40" rx="52" ry="18" transform="rotate(-18 -95 -40)" fill="url(#sageLeaf)"/>
           <ellipse cx="95" cy="-40" rx="52" ry="18" transform="rotate(18 95 -40)" fill="url(#sageLeaf)"/>
           <circle cx="-55" cy="-46" r="38" fill="url(#blushPetal)"/>
           <circle cx="55" cy="-46" r="38" fill="url(#blushPetal)"/>
           <circle cx="0" cy="-62" r="46" fill="#FFFDFB" stroke="#E7D8D0" stroke-width="2"/>
           <path d="M-110 -12 Q0 58 110 -12 L75 52 L-75 52 Z" fill="#FFFDFB" stroke="#DFCFC6" stroke-width="2"/>
           <rect x="-32" y="52" width="64" height="28" rx="6" fill="#F4ECE6" stroke="#DFCFC6" stroke-width="2"/>
           <ellipse cx="0" cy="84" rx="60" ry="10" fill="#EAE0DA"/>
         </g>`
      )
    ),
    cloche: resolveProductImage(
      'floral-cloche.jpg',
      saveSvg(
        'floral-cloche.svg',
        `<g transform="translate(300,245)">
           <!-- Wood pedestal -->
           <ellipse cx="0" cy="112" rx="115" ry="18" fill="#D9C3B4"/>
           <rect x="-115" y="96" width="230" height="18" rx="9" fill="#E8D7CA"/>
           <!-- Moss bed & delicate stems -->
           <ellipse cx="0" cy="94" rx="84" ry="12" fill="#8A9E88"/>
           <path d="M0 90 L0 -8" stroke="#6B7F69" stroke-width="5" stroke-linecap="round"/>
           <ellipse cx="-26" cy="46" rx="22" ry="10" transform="rotate(-32 -26 46)" fill="url(#sageLeaf)"/>
           <ellipse cx="26" cy="36" rx="22" ry="10" transform="rotate(32 26 36)" fill="url(#sageLeaf)"/>
           <!-- Preserved dusty rose -->
           <circle cx="0" cy="-24" r="44" fill="url(#blushPetal)"/>
           <path d="M-34 -24 C-34 -56, 34 -56, 34 -24 C34 8, -34 8, -34 -24 Z" fill="#C27D89"/>
           <path d="M-20 -26 C-20 -44, 20 -44, 20 -26 C20 -8, -20 -8, -20 -26 Z" fill="#A6626F"/>
           <path d="M-10 -28 C-10 -36, 10 -36, 10 -28 C10 -20, -10 -20, -10 -28 Z" fill="#6B2737" opacity="0.75"/>
           <!-- Tiny baby's breath dots -->
           <circle cx="-48" cy="54" r="4" fill="#FFFDFB"/><circle cx="-38" cy="64" r="3" fill="#FFFDFB"/>
           <circle cx="48" cy="52" r="4" fill="#FFFDFB"/><circle cx="38" cy="66" r="3" fill="#FFFDFB"/>
           <!-- Crystal glass dome -->
           <path d="M-98 96 L-98 -32 C-98 -118, 98 -118, 98 -32 L98 96" fill="rgba(255,253,251,0.22)" stroke="#D9C8C0" stroke-width="3"/>
           <circle cx="0" cy="-120" r="10" fill="#FFFDFB" stroke="#D9C8C0" stroke-width="2.5"/>
           <path d="M-68 -48 C-68 -90, -24 -102, -16 -96" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.65"/>
         </g>`
      )
    ),
    preservedBox: resolveProductImage(
      'floral-preserved-box.jpg',
      saveSvg(
        'floral-preserved-box.svg',
        `<g transform="translate(300,235)">
           <!-- Velvet ivory keepsake box -->
           <rect x="-125" y="-55" width="250" height="190" rx="18" fill="#FFFDFB" stroke="#E0CFC7" stroke-width="3"/>
           <rect x="-112" y="-42" width="224" height="164" rx="12" fill="#F8F0EC"/>
           <!-- Preserved Hydrangea & Rose Trio -->
           <circle cx="-48" cy="-4" r="38" fill="#F3D5DE"/>
           <circle cx="-62" cy="-16" r="18" fill="#E8B8C5"/><circle cx="-34" cy="-16" r="18" fill="#F9E4EB"/>
           <circle cx="48" cy="-4" r="38" fill="#E9EFE7"/>
           <circle cx="36" cy="-16" r="16" fill="#FFFDFB"/><circle cx="60" cy="6" r="16" fill="#DCE5D9"/>
           <circle cx="0" cy="48" r="42" fill="url(#roseDeep)"/>
           <circle cx="0" cy="48" r="24" fill="#C27D89"/>
           <circle cx="0" cy="48" r="11" fill="#F3D5DE"/>
           <circle cx="-55" cy="68" r="30" fill="url(#blushPetal)"/>
           <circle cx="55" cy="68" r="30" fill="url(#blushPetal)"/>
           <!-- Satin ribbon corner accent -->
           <path d="M-125 90 L125 90" stroke="#C27D89" stroke-width="10" opacity="0.75"/>
           <circle cx="0" cy="90" r="12" fill="#6B2737"/>
         </g>`
      )
    ),
    pampas: resolveProductImage(
      'floral-pampas.jpg',
      saveSvg(
        'floral-pampas.svg',
        `<g transform="translate(300,235)">
           <path d="M-38 25 L-52 150 L52 150 L38 25 Z" fill="#FFFDFB" stroke="#DFCFC6" stroke-width="2.5"/>
           <path d="M0 30 Q-48 -75 -75 -130" fill="none" stroke="#D5C4B6" stroke-width="4"/>
           <path d="M0 30 Q0 -90 8 -145" fill="none" stroke="#D5C4B6" stroke-width="4"/>
           <path d="M0 30 Q48 -75 78 -125" fill="none" stroke="#D5C4B6" stroke-width="4"/>
           <ellipse cx="-75" cy="-105" rx="22" ry="52" transform="rotate(-18 -75 -105)" fill="#F3E7DD" opacity="0.95"/>
           <ellipse cx="8" cy="-118" rx="24" ry="58" fill="#FAF0E8" opacity="0.95"/>
           <ellipse cx="78" cy="-100" rx="22" ry="50" transform="rotate(18 78 -100)" fill="#F3D5DE" opacity="0.85"/>
         </g>`
      )
    ),
    lavenderSheaf: resolveProductImage(
      'floral-lavender-sheaf.jpg',
      saveSvg(
        'floral-lavender-sheaf.svg',
        `<g transform="translate(300,230)">
           <g stroke="#7D937B" stroke-width="3" fill="none">
             <path d="M0 130 L-45 -110"/><path d="M0 130 L-20 -125"/>
             <path d="M0 130 L0 -135"/><path d="M0 130 L22 -125"/>
             <path d="M0 130 L45 -110"/>
           </g>
           <g fill="#9F8CB6">
             <ellipse cx="-44" cy="-95" rx="9" ry="26" transform="rotate(-18 -44 -95)"/>
             <ellipse cx="-18" cy="-110" rx="9" ry="28" transform="rotate(-8 -18 -110)"/>
             <ellipse cx="0" cy="-118" rx="10" ry="30"/>
             <ellipse cx="20" cy="-110" rx="9" ry="28" transform="rotate(8 20 -110)"/>
             <ellipse cx="44" cy="-95" rx="9" ry="26" transform="rotate(18 44 -95)"/>
           </g>
           <circle cx="-28" cy="-42" r="14" fill="#FFFDFB" stroke="#E7D8D0"/>
           <circle cx="28" cy="-38" r="14" fill="#FFFDFB" stroke="#E7D8D0"/>
           <rect x="-26" y="42" width="52" height="16" rx="6" fill="#C27D89"/>
           <path d="M-12 58 L-28 102 M12 58 L28 102" stroke="#C27D89" stroke-width="6" stroke-linecap="round"/>
         </g>`
      )
    ),
    sanctuaryHamper: resolveProductImage(
      'floral-hamper.jpg',
      saveSvg(
        'floral-hamper.svg',
        `<g transform="translate(300,235)">
           <!-- Woven willow basket -->
           <path d="M-135 15 L135 15 L110 135 Q0 150 -110 135 Z" fill="#DFC9B7" stroke="#C4A995" stroke-width="2.5"/>
           <path d="M-126 48 L126 48 M-120 82 L120 82 M-114 114 L114 114" stroke="#C4A995" stroke-width="2" opacity="0.7"/>
           <!-- Botanical candle & bath jar inside -->
           <rect x="28" y="-58" width="58" height="72" rx="10" fill="#FFFDFB" stroke="#DECBC2" stroke-width="2"/>
           <rect x="36" y="-40" width="42" height="32" rx="4" fill="#F3D5DE" opacity="0.55"/>
           <rect x="-92" y="-48" width="52" height="62" rx="12" fill="#F4ECE6" stroke="#D7C3B8" stroke-width="2"/>
           <!-- Fresh blush rose posy tucked into hamper -->
           <ellipse cx="-24" cy="-58" rx="34" ry="14" transform="rotate(-24 -24 -58)" fill="url(#sageLeaf)"/>
           <ellipse cx="14" cy="-58" rx="34" ry="14" transform="rotate(24 14 -58)" fill="url(#sageLeaf)"/>
           <circle cx="-18" cy="-42" r="30" fill="url(#blushPetal)"/>
           <circle cx="14" cy="-36" r="28" fill="#C27D89"/>
           <circle cx="-2" cy="-64" r="32" fill="#F3D5DE"/>
           <!-- Burgundy ribbon tie -->
           <path d="M-135 15 Q0 28 135 15" fill="none" stroke="#6B2737" stroke-width="8"/>
           <circle cx="0" cy="22" r="11" fill="#6B2737"/>
         </g>`
      )
    ),
    macaronGiftBox: resolveProductImage(
      'floral-gift-box.jpg',
      saveSvg(
        'floral-gift-box.svg',
        `<g transform="translate(300,230)">
           <!-- Velvet blush gift box -->
           <rect x="-140" y="-80" width="280" height="190" rx="22" fill="#F3D5DE" stroke="#D6A3B0" stroke-width="3"/>
           <rect x="-124" y="-64" width="120" height="158" rx="12" fill="#FFFDFB"/>
           <rect x="6" y="-64" width="118" height="158" rx="12" fill="#FAF6F2"/>
           <!-- Six rose-vanilla macarons on left -->
           <g>
             <rect x="-106" y="-44" width="38" height="22" rx="11" fill="#E8B8C5"/>
             <rect x="-60" y="-44" width="38" height="22" rx="11" fill="#F6E5DF"/>
             <rect x="-106" y="-2" width="38" height="22" rx="11" fill="#F6E5DF"/>
             <rect x="-60" y="-2" width="38" height="22" rx="11" fill="#D59AA5"/>
             <rect x="-106" y="40" width="38" height="22" rx="11" fill="#E8B8C5"/>
             <rect x="-60" y="40" width="38" height="22" rx="11" fill="#F6E5DF"/>
           </g>
           <!-- Fresh spray-rose posy on right -->
           <ellipse cx="42" cy="-22" rx="26" ry="11" transform="rotate(-35 42 -22)" fill="url(#sageLeaf)"/>
           <ellipse cx="86" cy="-16" rx="26" ry="11" transform="rotate(30 86 -16)" fill="url(#sageLeaf)"/>
           <circle cx="48" cy="14" r="26" fill="url(#blushPetal)"/>
           <circle cx="84" cy="18" r="24" fill="#C27D89"/>
           <circle cx="65" cy="-10" r="28" fill="#F7DEE5"/>
           <circle cx="65" cy="48" r="24" fill="#6B2737" opacity="0.85"/>
         </g>`
      )
    ),
    urnVase: resolveProductImage(
      'floral-urn-vase.jpg',
      saveSvg(
        'floral-urn-vase.svg',
        `<g transform="translate(300,235)">
           <!-- Fluted ivory ceramic urn silhouette -->
           <path d="M-86 -95 Q-96 -108 -74 -112 L74 -112 Q96 -108 86 -95 Q76 -5 44 45 L44 92 L78 122 L-78 122 L-44 92 L-44 45 Q-76 -5 -86 -95 Z"
                 fill="#FFFDFB" stroke="#DCD0C9" stroke-width="3"/>
           <!-- Vertical subtle fluting lines -->
           <g stroke="#EAE0DA" stroke-width="2.5" fill="none">
             <path d="M-54 -102 Q-46 -12 -28 40"/>
             <path d="M-28 -105 Q-22 -12 -14 42"/>
             <path d="M0 -106 L0 44"/>
             <path d="M28 -105 Q22 -12 14 42"/>
             <path d="M54 -102 Q46 -12 28 40"/>
           </g>
           <!-- Fallen rose petal & sage sprig beside vase -->
           <ellipse cx="105" cy="120" rx="20" ry="9" transform="rotate(-14 105 120)" fill="#D495A0"/>
           <ellipse cx="-102" cy="118" rx="24" ry="9" transform="rotate(15 -102 118)" fill="url(#sageLeaf)"/>
         </g>`
      )
    ),
    weddingGarland: resolveProductImage(
      'floral-wedding-garland.jpg',
      saveSvg(
        'floral-wedding-garland.svg',
        `<g transform="translate(300,225)">
           <!-- Cascading olive-sage garland vine -->
           <path d="M-210 -45 Q-105 20 0 -10 Q105 -40 210 25" fill="none" stroke="#667D64" stroke-width="10" stroke-linecap="round"/>
           <g fill="url(#sageLeaf)" opacity="0.9">
             <ellipse cx="-165" cy="-35" rx="30" ry="12" transform="rotate(-24 -165 -35)"/>
             <ellipse cx="-120" cy="-2" rx="32" ry="13" transform="rotate(18 -120 -2)"/>
             <ellipse cx="-60" cy="-26" rx="32" ry="12" transform="rotate(-20 -60 -26)"/>
             <ellipse cx="45" cy="-30" rx="34" ry="13" transform="rotate(15 45 -30)"/>
             <ellipse cx="125" cy="-6" rx="32" ry="13" transform="rotate(-18 125 -6)"/>
             <ellipse cx="178" cy="24" rx="28" ry="11" transform="rotate(28 178 24)"/>
           </g>
           <!-- Garden roses along the garland -->
           <circle cx="-135" cy="-22" r="28" fill="#FFFDFB" stroke="#E5D5CE" stroke-width="2"/>
           <circle cx="-55" cy="-4" r="34" fill="url(#blushPetal)"/>
           <circle cx="0" cy="-18" r="38" fill="#FFFDFB" stroke="#E5D5CE" stroke-width="2"/>
           <circle cx="15" cy="14" r="28" fill="#C27D89"/>
           <circle cx="88" cy="-12" r="32" fill="url(#blushPetal)"/>
           <circle cx="145" cy="10" r="24" fill="#6B2737" opacity="0.85"/>
         </g>`
      )
    )
  };
}

async function seedDatabase() {
  const shouldReset = process.argv.includes('--reset');

  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB for seeding');

    if (shouldReset) {
      await Promise.all([
        User.deleteMany({}),
        Product.deleteMany({}),
        Cart.deleteMany({}),
        Order.deleteMany({})
      ]);
      console.log('🧹 Cleared existing Users, Products, Carts, and Orders (--reset)');
    } else {
      // Remove legacy electronics/clothing/books/home sample items if upgrading catalog
      const removed = await Product.deleteMany({ name: { $in: LEGACY_SAMPLE_NAMES } });
      if (removed.deletedCount > 0) {
        console.log(`🌷 Replaced ${removed.deletedCount} legacy sample products with Maison Pétale floral catalog`);
      }
    }

    // 1. Admin user
    let admin = await User.findOne({ email: ADMIN_EMAIL });
    if (!admin) {
      const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);
      admin = await User.create({
        name: 'Atelier Curator',
        email: ADMIN_EMAIL,
        password: hashedPassword,
        role: 'admin',
        bio: 'Head Florist & Creative Director at Maison Pétale'
      });
      console.log(`👤 Created admin user: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
    } else {
      console.log(`👤 Admin user already exists: ${ADMIN_EMAIL}`);
    }

    // 2. Demo customer user
    let demoUser = await User.findOne({ email: DEMO_USER_EMAIL });
    if (!demoUser) {
      const hashedPassword = await bcrypt.hash(DEMO_USER_PASSWORD, 10);
      demoUser = await User.create({
        name: 'Clara Laurent',
        email: DEMO_USER_EMAIL,
        password: hashedPassword,
        role: 'user',
        bio: 'Collector of seasonal garden roses & botanical keepsakes',
        addresses: [
          {
            label: 'Home',
            street: '42 Rosewell Terrace',
            city: 'Austin',
            state: 'TX',
            postalCode: '78701',
            phone: '5551234567',
            isDefault: true
          }
        ]
      });
      console.log(`👤 Created demo user: ${DEMO_USER_EMAIL} / ${DEMO_USER_PASSWORD}`);
    } else {
      console.log(`👤 Demo user already exists: ${DEMO_USER_EMAIL}`);
    }

    const imgs = generateAllProductImages();

    // 3. Seed 12 luxury floral products across 8 boutique categories (idempotent)
    const sampleProducts = [
      {
        name: 'Blush Peony & Garden Rose Bouquet',
        description: 'Hand-tied English garden roses, blush pink peonies, and trailing silver-dollar eucalyptus wrapped in ivory linen paper and silk ribbon.',
        price: 78.0,
        category: 'Fresh Bouquets',
        stock: 14,
        image: imgs.peonyBouquet
      },
      {
        name: 'Burgundy Ranunculus & Dahlia Bundle',
        description: 'Velvety deep burgundy dahlias, soft dusty-rose ranunculus, and seeded sage eucalyptus finished with a frayed ivory satin bow.',
        price: 84.0,
        category: 'Fresh Bouquets',
        stock: 9,
        image: imgs.burgundyBundle
      },
      {
        name: 'Bespoke Parisian Hatbox Arrangement',
        description: 'Florist-curated blush and cream garden roses arranged in a dusty-rose velvet keepsake hatbox with a satin bow and handwritten note card.',
        price: 115.0,
        category: 'Custom Arrangements',
        stock: 7,
        image: imgs.hatbox
      },
      {
        name: 'Atelier Signature Table Centerpiece',
        description: 'Low, lush asymmetrical arrangement of cream Juliet roses, blush lisianthus, and fresh sage foliage nestled in an ivory ceramic compote.',
        price: 132.0,
        category: 'Custom Arrangements',
        stock: 5,
        image: imgs.centerpiece
      },
      {
        name: 'Forever Rose Glass Cloche',
        description: 'Real Ecuadorian dusty-rose bloom preserved at peak radiance under a crystal dome with dried baby’s breath on a light oak pedestal.',
        price: 95.0,
        category: 'Preserved Flowers',
        stock: 12,
        image: imgs.cloche
      },
      {
        name: 'Preserved Hydrangea & Rose Trio Box',
        description: 'Long-lasting preserved blush roses and ivory hydrangeas arranged in a linen keepsake box crafted to stay vibrant for over a year.',
        price: 110.0,
        category: 'Preserved Flowers',
        stock: 8,
        image: imgs.preservedBox
      },
      {
        name: 'Sunlit Pampas & Bunny Tail Meadow',
        description: 'Fluffy ivory pampas plumes, soft blush lagurus bunny tails, bleached ruscus, and dried lavender stems for effortless warmth.',
        price: 54.0,
        category: 'Dried Flowers',
        stock: 18,
        image: imgs.pampas
      },
      {
        name: 'Dried Lavender & Sage Botanical Sheaf',
        description: 'Fragrant French Provence lavender bundled with dried ivory strawflowers and silvery sage leaves, tied with dusty-rose cotton ribbon.',
        price: 46.0,
        category: 'Dried Flowers',
        stock: 22,
        image: imgs.lavenderSheaf
      },
      {
        name: 'Rosewater & Bloom Sanctuary Hamper',
        description: 'Woven willow gift hamper featuring a fresh blush spray-rose posy, rose-petal bath soak, botanical soy candle, and herbal tea.',
        price: 148.0,
        category: 'Floral Hampers',
        stock: 6,
        image: imgs.sanctuaryHamper
      },
      {
        name: 'Sweetheart Macaron & Posy Gift Box',
        description: 'Velvet blush keepsake box pairing six artisanal rose-vanilla French macarons with a delicate fresh spray-rose and eucalyptus posy.',
        price: 88.0,
        category: 'Gift Boxes',
        stock: 11,
        image: imgs.macaronGiftBox
      },
      {
        name: 'Fluted Ivory Ceramic Urn Vase',
        description: 'Hand-thrown matte ivory stoneware pedestal urn vase with delicate vertical fluting, weighted for lush garden bouquets.',
        price: 62.0,
        category: 'Vases',
        stock: 15,
        image: imgs.urnVase
      },
      {
        name: 'Bridal Cascading Rose & Sage Garland',
        description: 'Romantic ceremony arch and sweetheart-table floral garland woven with ivory garden roses, dusty-rose blooms, and olive-sage greenery.',
        price: 195.0,
        category: 'Wedding & Event',
        stock: 4,
        image: imgs.weddingGarland
      }
    ];

    let inserted = 0;
    let updated = 0;
    for (const item of sampleProducts) {
      const exists = await Product.findOne({ name: item.name });
      if (!exists) {
        await Product.create(item);
        inserted += 1;
      } else if (exists.image !== item.image) {
        exists.image = item.image;
        await exists.save();
        updated += 1;
      }
    }

    console.log(`🌸 Seeded ${inserted} new floral products, updated ${updated} images (total catalog: ${sampleProducts.length})`);
    console.log('🎉 Maison Pétale seeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
}

seedDatabase();
