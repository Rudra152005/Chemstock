import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Create Admin User
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@chemstock.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
  const hashedAdminPassword = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: 'Chemstock Admin',
      password: hashedAdminPassword,
      role: Role.ADMIN,
    },
  });
  console.log(`Admin user created/verified: ${admin.email}`);

  // 2. Create Seller User
  const sellerEmail = process.env.SEED_SELLER_EMAIL || 'seller@chemstock.com';
  const sellerPassword = process.env.SEED_SELLER_PASSWORD || 'Seller@123';
  const hashedSellerPassword = await bcrypt.hash(sellerPassword, 10);

  const seller = await prisma.user.upsert({
    where: { email: sellerEmail },
    update: {},
    create: {
      email: sellerEmail,
      name: 'Seller Account',
      password: hashedSellerPassword,
      role: Role.USER,
    },
  });
  console.log(`Seller user created/verified: ${seller.email}`);

  // 3. Create Sample Products
  const sampleProducts = [
    {
      sku: 'CHEM-ETH-1L',
      name: 'Ethanol (Absolute)',
      description: 'High-purity absolute ethanol for laboratory analysis and synthesis.',
      category: 'Solvents',
      baseUnit: 'mL',
      basePrice: 0.20, // ₹0.20 per mL (equivalent to ₹200 per L)
      stockQuantity: 100000.0, // 100 L in mL
    },
    {
      sku: 'CHEM-NACL-500G',
      name: 'Sodium Chloride',
      description: 'Analytical reagent grade sodium chloride crystals.',
      category: 'Salts',
      baseUnit: 'g',
      basePrice: 0.50, // ₹0.50 per g (equivalent to ₹500 per kg)
      stockQuantity: 50000.0, // 50 kg in g
    },
    {
      sku: 'CHEM-HCL-1L',
      name: 'Hydrochloric Acid 37%',
      description: 'Laboratory grade concentrated hydrochloric acid.',
      category: 'Acids',
      baseUnit: 'mL',
      basePrice: 0.80, // ₹0.80 per mL (equivalent to ₹800 per L)
      stockQuantity: 25000.0, // 25 L in mL
    },
    {
      sku: 'CHEM-NAOH-1KG',
      name: 'Sodium Hydroxide Pellets',
      description: 'Anhydrous sodium hydroxide pellets, min 98% purity.',
      category: 'Bases',
      baseUnit: 'g',
      basePrice: 0.60, // ₹0.60 per g (equivalent to ₹600 per kg)
      stockQuantity: 30000.0, // 30 kg in g
    },
    {
      sku: 'EQ-PIP-10ML',
      name: 'Graduated Pipette 10mL',
      description: 'Class A graduated glass pipette, calibrated to deliver.',
      category: 'Glassware',
      baseUnit: 'item',
      basePrice: 150.00, // ₹150 per item
      stockQuantity: 120.0, // 120 items
    },
    {
      sku: 'EQ-FLASK-250ML',
      name: 'Erlenmeyer Flask 250mL',
      description: 'Borosilicate glass narrow mouth Erlenmeyer flask.',
      category: 'Glassware',
      baseUnit: 'item',
      basePrice: 280.00, // ₹280 per item
      stockQuantity: 80.0, // 80 items
    },
  ];

  for (const prod of sampleProducts) {
    const product = await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {
        name: prod.name,
        description: prod.description,
        category: prod.category,
        baseUnit: prod.baseUnit,
        basePrice: prod.basePrice,
        stockQuantity: prod.stockQuantity,
      },
      create: prod,
    });
    console.log(`Product created/verified: ${product.sku} (${product.name})`);
  }

  console.log('Seeding completed successfully!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
