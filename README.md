# Chemstock — Full Stack Inventory & Order Management System

Chemstock is a production-ready Full Stack Inventory & Order Management System engineered for laboratories, chemical suppliers, and distributors. Built with **Next.js 15**, **TypeScript**, **Neon Serverless PostgreSQL**, **Prisma ORM**, **NextAuth.js**, and styled with a premium custom dark **Tailwind CSS** dashboard system.

---

## 1. Architectural System Diagram

```mermaid
graph TD
    Client[Web Client: Tailwind/React]
    
    subgraph Next.js App Router (Vercel)
        API[API Route Handlers /api/*]
        Pages[App Pages /dashboard, /admin, /auth]
        MW[Auth Middleware]
        
        subgraph Business Logic Layer
            Service[Services: ProductService, OrderService, QuotationService]
        end
        
        subgraph Data Access Layer
            Repo[Repositories: ProductRepo, OrderRepo, UserRepo]
        end
    end
    
    subgraph Database Layer (Neon Serverless Cloud)
        DB[(PostgreSQL Database)]
    end

    Client --> Pages
    Pages --> MW
    MW --> API
    API --> Service
    Service --> Repo
    Repo --> DB
```

---

## 2. Key Features

- **Unit Conversion Workspace**: Handles multi-unit calculations instantly (e.g., kilograms `kg` to grams `g`, liters `L` to milliliters `mL`, and individual count items).
- **Transactional Stock Deduction**: Uses database transactions (`prisma.$transaction`) to prevent stock-update race conditions during concurrent orders.
- **Active Quotation Engine**: Search products, configure units, and compile dynamic quotations which can be converted to orders with one click.
- **Role-Based Access Control**: Fully isolated dashboards. Sellers manage catalog configurations and place orders; Admins control product listings (CRUD), stock adjustments, order approvals, and user roles.
- **Edge Route Protection**: Employs NextAuth Middleware to redirect unauthorized users at the edge.

---

## 3. Database Schema Design (Neon PostgreSQL)

```prisma
enum Role {
  ADMIN
  USER
}

model User {
  id        String   @id @default(cuid())
  name      String?
  email     String   @unique
  password  String
  role      Role     @default(USER)
  createdAt DateTime @default(now())
}

model Product {
  id            String   @id @default(cuid())
  sku           String   @unique
  name          String
  description   String?
  category      String
  baseUnit      String   // "g", "mL", "item"
  basePrice     Decimal  @db.Decimal(20, 6) // price per base unit
  stockQuantity Decimal  @db.Decimal(20, 6) // stock in base unit
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

model Quotation {
  id          String          @id @default(cuid())
  userId      String
  totalAmount Decimal         @db.Decimal(20, 6)
  status      String          @default("DRAFT") // DRAFT, CONVERTED
  createdAt   DateTime        @default(now())
  items       QuotationItem[]
}

model QuotationItem {
  id                String  @id @default(cuid())
  quotationId       String
  productId         String
  quantity          Decimal @db.Decimal(20, 6) // qty entered by user
  selectedUnit      String  // "kg", "g", "L", "mL", "item"
  convertedQuantity Decimal @db.Decimal(20, 6) // qty in base unit
  unitPrice         Decimal @db.Decimal(20, 6) // unit price for selected unit
  totalPrice        Decimal @db.Decimal(20, 6)
}

model Order {
  id          String      @id @default(cuid())
  userId      String
  totalAmount Decimal     @db.Decimal(20, 6)
  status      String      @default("PENDING") // PENDING, APPROVED, CANCELLED
  createdAt   DateTime    @default(now())
  items       OrderItem[]
}

model OrderItem {
  id                String  @id @default(cuid())
  orderId           String
  productId         String
  quantity          Decimal @db.Decimal(20, 6) // qty entered by user
  orderUnit         String  // "kg", "g", "L", "mL", "item"
  convertedQuantity Decimal @db.Decimal(20, 6) // qty in base unit
  unitPrice         Decimal @db.Decimal(20, 6) // unit price for selected unit
  totalPrice        Decimal @db.Decimal(20, 6)
}
```

---

## 4. Unit Conversion & Pricing Strategy

### Storage Blueprint
- All **Weight** variables are stored internally in grams (`g`).
- All **Volume** variables are stored internally in milliliters (`mL`).
- All **Count** items are stored as `item`.
- Base prices and quantities are stored using high-precision PostgreSQL `NUMERIC(20,6)` fields.

### Pricing Calculation
Base price is stored *per base unit* (e.g. ₹0.50 per gram, which equates to ₹500.00/kg). 
1. If the user enters a quantity of `2` and selects unit `kg`, the system converts `2 kg` to `2000 g` internally: `convertedQty = 2 * 1000 = 2000`.
2. The unit price for the target unit is calculated: `unitPrice = 0.50 * 1000 = 500`.
3. Total price: `2 * 500 = ₹1000.00`.
4. This ensures robust calculations and simplifies multi-unit stock comparisons.

---

## 5. Local Setup Instructions

### Prerequisites
- Node.js (v18 or later)
- Git

### 1. Clone & Install Dependencies
```bash
git clone <repository_url> chemstock
cd chemstock
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory (based on `.env.example`):
```env
DATABASE_URL="postgresql://username:password@ep-cool-water-123456.us-east-2.aws.neon.tech/chemstock?sslmode=require"
NEXTAUTH_SECRET="use-any-random-32-character-hash"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Setup Neon Database & Database Seeding
Run migrations and apply the seed script to populate default accounts and items:
```bash
npx prisma db push
npx prisma db seed
```

### 4. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000` to access the application.

---

## 6. Deployment on Vercel

1. Create a free account at [Vercel](https://vercel.com).
2. Install Vercel CLI or import the repository through Vercel Git Integration.
3. Configure the following **Environment Variables** in Vercel settings:
   - `DATABASE_URL`: Your Neon PostgreSQL Connection String.
   - `NEXTAUTH_SECRET`: Random hash.
   - `NEXTAUTH_URL`: Your deployed Vercel domain (e.g., `https://chemstock.vercel.app`).
4. Set the Build Command as: `prisma generate && next build`.
5. Deploy!

---

## 7. Test Credentials (Seeded)

- **Admin Account**:
  - Email: `admin@chemstock.com`
  - Password: `Admin@123`
- **Seller / User Account**:
  - Email: `seller@chemstock.com`
  - Password: `Seller@123`

---

## 8. API Documentation

### Auth Endpoints
- `POST /api/register` — Creates a new seller account. Returns the created profile.
- `POST /api/auth/signin` — Managed by NextAuth. Performs credential authorization.

### Products Endpoints
- `GET /api/products` — List products.
  - Supports query filters: `search`, `category`, `sortBy`, `sortOrder`, `page`, `limit`.
- `POST /api/products` — Create product (Admin Only).
- `PUT /api/products/:id` — Update product details (Admin Only).
- `DELETE /api/products/:id` — Delete product (Admin Only).

### Quotations Endpoints
- `GET /api/quotations` — List quotations (Admins get all; Users get their own).
- `POST /api/quotations` — Generates and saves a quotation.

### Orders Endpoints
- `GET /api/orders` — List orders (Admins get all; Users get their own).
- `POST /api/orders` — Submits a manual order OR converts a quote using `{ quotationId }`. Updates inventory.
- `PUT /api/orders/:id` — Updates order status (`PENDING`, `APPROVED`, `CANCELLED`) (Admin Only).
