import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding ChemStock Pro database...");

  // ─── Users ────────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash("Admin@123", 12);
  const sellerHash = await bcrypt.hash("Seller@123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@chemstock.pro" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@chemstock.pro",
      passwordHash: adminHash,
      role: "ADMIN",
    },
  });

  const seller = await prisma.user.upsert({
    where: { email: "seller@chemstock.pro" },
    update: {},
    create: {
      name: "Seller User",
      email: "seller@chemstock.pro",
      passwordHash: sellerHash,
      role: "SELLER",
    },
  });

  console.log(`✅ Users seeded: ${admin.email}, ${seller.email}`);

  // ─── Products ─────────────────────────────────────────────────────────────
  // All quantities stored in BASE UNITS: g / mL / unit
  // basePricePerUnit = price per 1 gram / 1 mL / 1 unit in INR
  const products = [
    // WEIGHT products (stored in grams)
    {
      sku: "CHM-001",
      name: "Sodium Chloride (NaCl)",
      description: "Analytical grade sodium chloride, ≥99.5% purity",
      category: "Reagents",
      dimensionType: "WEIGHT" as const,
      inventoryQty: "500000", // 500 kg → 500,000 g
      basePricePerUnit: "0.00045", // ₹0.00045 per gram = ₹450/kg
      imageUrl:
        "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=400",
    },
    {
      sku: "CHM-002",
      name: "Glucose (Dextrose)",
      description: "D-Glucose monohydrate, pharmaceutical grade",
      category: "Reagents",
      dimensionType: "WEIGHT" as const,
      inventoryQty: "250000", // 250 kg → 250,000 g
      basePricePerUnit: "0.00120", // ₹0.00120 per gram = ₹1,200/kg
      imageUrl:
        "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400",
    },
    {
      sku: "CHM-003",
      name: "Activated Charcoal",
      description: "Activated carbon powder for laboratory use",
      category: "Adsorbents",
      dimensionType: "WEIGHT" as const,
      inventoryQty: "100000", // 100 kg
      basePricePerUnit: "0.00280", // ₹2.80/g = ₹2,800/kg
      imageUrl:
        "https://images.unsplash.com/photo-1518302057166-c990a3585cc3?w=400",
    },
    {
      sku: "CHM-004",
      name: "Potassium Permanganate",
      description: "KMnO4 — strong oxidizing agent, laboratory grade",
      category: "Oxidizers",
      dimensionType: "WEIGHT" as const,
      inventoryQty: "50000", // 50 kg
      basePricePerUnit: "0.00350", // ₹3.50/g = ₹3,500/kg
      imageUrl:
        "https://images.unsplash.com/photo-1563298723-dcfebaa392e3?w=400",
    },
    // VOLUME products (stored in mL)
    {
      sku: "CHM-005",
      name: "Ethanol 99% (Absolute)",
      description: "Absolute ethanol, denatured, laboratory grade",
      category: "Solvents",
      dimensionType: "VOLUME" as const,
      inventoryQty: "200000", // 200 L → 200,000 mL
      basePricePerUnit: "0.00210", // ₹0.0021/mL = ₹2.10/L → ₹2100/L
      imageUrl:
        "https://images.unsplash.com/photo-1574169208507-84376144848b?w=400",
    },
    {
      sku: "CHM-006",
      name: "Hydrochloric Acid 37%",
      description: "HCl — 37% concentration, analytical reagent grade",
      category: "Acids",
      dimensionType: "VOLUME" as const,
      inventoryQty: "50000", // 50 L
      basePricePerUnit: "0.00180", // ₹1.80/L → ₹1,800/L
      imageUrl:
        "https://images.unsplash.com/photo-1605289982774-9a6fef564df8?w=400",
    },
    {
      sku: "CHM-007",
      name: "Acetone (Propanone)",
      description: "Pure acetone solvent, ≥99.5% purity",
      category: "Solvents",
      dimensionType: "VOLUME" as const,
      inventoryQty: "100000", // 100 L
      basePricePerUnit: "0.00095", // ₹0.95/L → ₹950/L
      imageUrl:
        "https://images.unsplash.com/photo-1582560475093-ba66accbc424?w=400",
    },
    // COUNT products (stored in units)
    {
      sku: "CHM-008",
      name: "Petri Dish (90mm)",
      description: "Glass petri dish 90mm diameter, pack pricing per unit",
      category: "Glassware",
      dimensionType: "COUNT" as const,
      inventoryQty: "5000",
      basePricePerUnit: "85.00", // ₹85 per unit
      imageUrl:
        "https://images.unsplash.com/photo-1576086213369-97a306d36557?w=400",
    },
    {
      sku: "CHM-009",
      name: "Borosilicate Flask 500mL",
      description: "Borosilicate glass Erlenmeyer flask, 500mL capacity",
      category: "Glassware",
      dimensionType: "COUNT" as const,
      inventoryQty: "2000",
      basePricePerUnit: "320.00", // ₹320 per unit
      imageUrl:
        "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=400",
    },
    {
      sku: "CHM-010",
      name: "Nitrile Gloves (Box/100)",
      description: "Powder-free nitrile examination gloves, 100 per box",
      category: "Safety",
      dimensionType: "COUNT" as const,
      inventoryQty: "1500",
      basePricePerUnit: "450.00", // ₹450 per box
      imageUrl:
        "https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=400",
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: {},
      create: product,
    });
  }

  console.log(`✅ ${products.length} products seeded`);
  console.log("\n🔑 Test credentials:");
  console.log("  Admin:  admin@chemstock.pro  /  Admin@123");
  console.log("  Seller: seller@chemstock.pro /  Seller@123");
  console.log("\n✅ Seeding complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
