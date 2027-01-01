# Student Money Analyzer

Modern fintech-style personal finance dashboard built for students with React, TypeScript, Tailwind CSS, Zustand, and Supabase.

## Features
- **Auth & Profile:** Email/password registration and login, profile photo upload (`sma-avatars`), name/college, email & password updates
- **Dashboard & Expense Graph:** Dynamic Bar/Line expense graph, category share donut, KPIs, and custom date filters (`Daily`, `Weekly`, `Monthly`, `Yearly`, `Custom`)
- **Expenses & 13 Categories:** Search, filter, sort, custom category CRUD with icons & colors
- **Analytics & Smart Insights:** 10 time filters, Pie/Donut/Line/Bar charts, period comparisons, real-data spending insights
- **Budgets, Income, Savings & Calendar:** Threshold alerts (`50%`, `75%`, `90%`, `100%`), income tracking, savings goals, monthly expense calendar, CSV & printable PDF reports

## Setup
1. Run `supabase/schema.sql` in your Supabase SQL Editor.
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Run `npm install && npm run dev`.
