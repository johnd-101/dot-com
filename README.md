# Clients Invoices Payments
1. Copy .env.example to .env AND .env.local, fill DATABASE_URL(6543), DIRECT_URL(5432), JWT_SECRET, SMTP Gmail App Password
2. npm install
3. npx prisma generate
4. npx prisma db push
5. npm run dev
Register -> verify email (SMTP empty = link in terminal) -> login
