import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppModule } from './app.module';
import { User, UserRole, KycStatus } from './database/entities/user.entity';
import { InventoryItem, InventoryStatus } from './database/entities/inventory.entity';
import { Faq } from './database/entities/faq.entity';
import { v4 as uuidv4 } from 'uuid';

const vendors = ['Sajilo Mobile Hub', 'Kathmandu Digital', 'Everest Tech', 'Lalitpur Mart'];
const categories = ['Smartphone', 'Laptop', 'Accessories', 'Tablet'];
const featuresPool = ['5G', 'OLED', 'Dual SIM', 'Fast Charge', '256GB Storage', 'Bluetooth 5.3', '16GB RAM', '512GB SSD'];
const names = ['Sajilo Pro Max', 'Nimbus Airbook', 'Aurora Headset', 'Himal One', 'Valley Tab'];

const catalogSeedItems = [
  {
    name: 'iPhone 15 Pro',
    sku: 'IPHONE-15-PRO',
    price: 149999,
    quantity: 15,
    vendor: 'Apple',
    category: 'Electronics',
    emiPlans: [
      { termMonths: 3 as const, interestRate: 2.5 },
      { termMonths: 6 as const, interestRate: 4.5 },
      { termMonths: 12 as const, interestRate: 8 },
    ],
    features: ['A17 Pro Chip', '6.1" Super Retina', '48MP Camera', '5G'],
  },
  {
    name: 'MacBook Air M3',
    sku: 'MACBOOK-AIR-M3',
    price: 249999,
    quantity: 8,
    vendor: 'Apple',
    category: 'Electronics',
    emiPlans: [
      { termMonths: 6 as const, interestRate: 4.5 },
      { termMonths: 12 as const, interestRate: 8 },
    ],
    features: ['M3 Chip', '8GB RAM', '256GB SSD', '13.6" Display'],
  },
  {
    name: 'Samsung 65" QN90D',
    sku: 'SAMSUNG-TV-65',
    price: 199999,
    quantity: 5,
    vendor: 'Samsung',
    category: 'Electronics',
    emiPlans: [
      { termMonths: 3 as const, interestRate: 2.5 },
      { termMonths: 6 as const, interestRate: 4.5 },
      { termMonths: 12 as const, interestRate: 8 },
    ],
    features: ['4K Resolution', '144Hz', 'OLED', 'Smart TV'],
  },
  {
    name: 'Sony WH-1000XM5',
    sku: 'SONY-HEADPHONES',
    price: 45000,
    quantity: 25,
    vendor: 'Sony',
    category: 'Audio',
    emiPlans: [
      { termMonths: 3 as const, interestRate: 2.5 },
      { termMonths: 6 as const, interestRate: 4.5 },
    ],
    features: ['Noise Cancelling', '30hr Battery', 'Wireless', 'Premium Sound'],
  },
  {
    name: 'iPad Pro 12.9"',
    sku: 'IPAD-PRO-12',
    price: 129999,
    quantity: 12,
    vendor: 'Apple',
    category: 'Tablets',
    emiPlans: [
      { termMonths: 3 as const, interestRate: 2.5 },
      { termMonths: 6 as const, interestRate: 4.5 },
      { termMonths: 12 as const, interestRate: 8 },
    ],
    features: ['M2 Chip', 'ProMotion 120Hz', 'Pencil Support', '8GB RAM'],
  },
  {
    name: 'Dell XPS 15',
    sku: 'DELL-XPS-15',
    price: 189999,
    quantity: 10,
    vendor: 'Dell',
    category: 'Laptops',
    emiPlans: [
      { termMonths: 6 as const, interestRate: 4.5 },
      { termMonths: 12 as const, interestRate: 8 },
    ],
    features: ['Intel i7', '16GB RAM', '512GB SSD', '15.6" OLED'],
  },
  {
    name: 'Nikon Z9',
    sku: 'NIKON-Z9',
    price: 359999,
    quantity: 3,
    vendor: 'Nikon',
    category: 'Cameras',
    emiPlans: [
      { termMonths: 6 as const, interestRate: 4.5 },
      { termMonths: 12 as const, interestRate: 8 },
    ],
    features: ['45.7MP', '8K Video', 'Full Frame', 'Professional'],
  },
  {
    name: 'Samsung 990 Pro SSD',
    sku: 'SAMSUNG-SSD-2TB',
    price: 25000,
    quantity: 40,
    vendor: 'Samsung',
    category: 'Storage',
    emiPlans: [{ termMonths: 3 as const, interestRate: 2.5 }],
    features: ['2TB', 'NVMe', 'PCIe 4.0', 'Up to 7100MB/s'],
  },
  {
    name: 'LG 27" Monitor',
    sku: 'LG-MONITOR-27',
    price: 35000,
    quantity: 18,
    vendor: 'LG',
    category: 'Monitors',
    emiPlans: [
      { termMonths: 3 as const, interestRate: 2.5 },
      { termMonths: 6 as const, interestRate: 4.5 },
    ],
    features: ['4K', '144Hz', 'USB-C', 'HDR10'],
  },
  {
    name: 'Logitech MX Master 3S',
    sku: 'LOGITECH-MOUSE',
    price: 8500,
    quantity: 50,
    vendor: 'Logitech',
    category: 'Peripherals',
    emiPlans: [{ termMonths: 3 as const, interestRate: 2.5 }],
    features: ['Wireless', 'Multi-device', 'Precision Scrolling', '70-day Battery'],
  },
  {
    name: 'Starter Test Cable',
    sku: 'SK-TEST-001',
    price: 15,
    quantity: 100,
    vendor: 'Sajilo Test Lab',
    category: 'Accessories',
    emiPlans: [{ termMonths: 3 as const, interestRate: 0 }],
    features: ['Low-cost checkout test', 'Wallet-friendly price', 'Fast purchase validation'],
  },
];

const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const pick = <T>(list: T[]) => list[randomInt(0, list.length - 1)];

const buildEmiPlans = () => {
  const terms: Array<3 | 6 | 9 | 12> = [3, 6, 9, 12];
  return terms
    .filter(() => Math.random() > 0.3)
    .map((term) => ({
      termMonths: term,
      interestRate: randomInt(8, 18),
    }));
};

const buildFeatures = () => {
  const count = randomInt(2, 4);
  return Array.from({ length: count }, () => pick(featuresPool));
};

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  const userRepository = app.get<Repository<User>>(getRepositoryToken(User));
  const inventoryRepository = app.get<Repository<InventoryItem>>(getRepositoryToken(InventoryItem));

  // Ensure an admin user exists for local testing
  const adminPhone = '+9779800000010';
  const adminEmail = 'admin@example.test';
  const existingAdmin = await userRepository.findOne({ where: [{ phone: adminPhone }, { email: adminEmail }] });
  if (!existingAdmin) {
    const adminUser = userRepository.create({
      id: uuidv4(),
      phone: adminPhone,
      email: adminEmail,
      full_name: 'Administrator',
      role: UserRole.ADMIN,
      trust_score: 100,
      kyc_status: KycStatus.VERIFIED,
      onboarding_step: 'kyc_verified',
      device_fingerprint: uuidv4(),
      is_active: true,
    });

    await userRepository.save(adminUser);
    console.log('Admin user created:', adminPhone, adminEmail);
  } else {
    console.log('Admin user already exists:', existingAdmin.phone || existingAdmin.email);
  }

  const users: User[] = [];
  for (let i = 0; i < 5; i += 1) {
    const phone = `+97798${String(10000000 + i).slice(-8)}`;
    const email = `user${i + 1}@sajilo.local`;

    const existing = await userRepository.findOne({ where: { phone } });
    if (existing) {
      users.push(existing);
      continue;
    }

    const user = userRepository.create({
      id: uuidv4(),
      phone,
      full_name: `Demo User ${i + 1}`,
      email,
      role: UserRole.CUSTOMER,
      trust_score: randomInt(30, 85),
      kyc_status: pick([KycStatus.PENDING, KycStatus.SUBMITTED, KycStatus.VERIFIED]),
      onboarding_step: 'phone_verified',
      device_fingerprint: uuidv4(),
    });
    users.push(await userRepository.save(user));
  }

  for (let i = 0; i < 12; i += 1) {
    const sku = `SK-${String(100 + i)}`;
    const existing = await inventoryRepository.findOne({ where: { sku } });

    if (existing) {
      continue;
    }

    const item = inventoryRepository.create({
      name: `${pick(names)} ${i + 1}`,
      sku,
      price: randomInt(15000, 185000),
      quantity: randomInt(0, 40),
      status: pick([
        InventoryStatus.ACTIVE,
        InventoryStatus.DRAFT,
        InventoryStatus.OUT_OF_STOCK,
      ]),
      vendor: pick(vendors),
      category: pick(categories),
      emiPlans: buildEmiPlans(),
      features: buildFeatures(),
    });

    await inventoryRepository.save(item);
  }

  for (const catalogItem of catalogSeedItems) {
    const existingCatalogItem = await inventoryRepository.findOne({ where: { sku: catalogItem.sku } });

    if (existingCatalogItem) {
      continue;
    }

    await inventoryRepository.save(
      inventoryRepository.create({
        ...catalogItem,
        status: InventoryStatus.ACTIVE,
      }),
    );
  }

  // Seed some FAQ entries for testing/admin UI
  const faqRepository = app.get(getRepositoryToken(Faq)) as Repository<Faq>;
  const sampleFaqs: Partial<Faq>[] = [
    {
      question: 'How do I make a purchase using EMI?',
      answer: 'Select the EMI option at checkout and choose a term. Follow the prompts to complete payment.',
      category: 'payment',
      is_published: true,
      sort_order: 1,
    },
    {
      question: 'What documents are required for KYC?',
      answer: 'We accept government-issued ID and a recent utility bill for address verification.',
      category: 'kyc',
      is_published: true,
      sort_order: 2,
    },
    {
      question: 'How do I request a refund?',
      answer: 'Open the order in your account and click Request Refund. Our support will contact you.',
      category: 'orders',
      is_published: true,
      sort_order: 3,
    },
    {
      question: 'Can I change my repayment date?',
      answer: 'Contact support to request a repayment date change; eligibility depends on your plan.',
      category: 'repayments',
      is_published: false,
      sort_order: 4,
    },
    {
      question: 'How do I contact customer support?',
      answer: 'Use the Support page in the app or email support@example.test for further assistance.',
      category: 'support',
      is_published: true,
      sort_order: 5,
    },
  ];

  for (const f of sampleFaqs) {
    const exists = await faqRepository.findOne({ where: { question: f.question } });
    if (exists) continue;
    const created = faqRepository.create({ ...f, created_by: null, updated_by: null });
    await faqRepository.save(created);
  }

  console.log('Sample FAQs seeded.');

  await app.close();
  console.log('Seed completed.');
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
