# 📅 BookingApp - Calendly Alternative with Crypto Payments

A modern booking application built with Next.js and Supabase that accepts cryptocurrency payments through Cryptomus. Perfect for freelancers, consultants, and service providers who want to schedule appointments and get paid in crypto.

## ✨ Features

- Works across the entire [Next.js](https://nextjs.org) stack
  - App Router
  - Pages Router
  - Proxy
  - Client
  - Server
  - It just works!
- supabase-ssr. A package to configure Supabase Auth to use cookies
- Password-based authentication block installed via the [Supabase UI Library](https://supabase.com/ui/docs/nextjs/password-based-auth)
- Styling with [Tailwind CSS](https://tailwindcss.com)
- Components with [shadcn/ui](https://ui.shadcn.com/)
- Optional deployment with [Supabase Vercel Integration and Vercel deploy](#deploy-your-own)
  - Environment variables automatically assigned to Vercel project

- **🔐 Authentication** - Secure user authentication with Supabase
- **📅 Service Management** - Create and manage multiple services
- **⏰ Availability Scheduling** - Set your weekly availability
- **📆 Smart Booking** - Clients can book available time slots
- **💰 Crypto Payments** - Accept Bitcoin, Ethereum, and more via Cryptomus
- **📊 Dashboard** - Track bookings, revenue, and manage your schedule
- **🎨 Modern UI** - Clean, responsive design with Tailwind CSS
- **🔒 Row Level Security** - Data protection with Supabase RLS

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ installed
- A Supabase account ([supabase.com](https://supabase.com))
- A Cryptomus account ([cryptomus.com](https://cryptomus.com))

### Installation

1. **Create the project**

```bash
npx create-next-app -e with-supabase booking-app
cd booking-app
```

2. **Install dependencies**

```bash
npm install
```

3. **Set up Supabase**

- Go to [supabase.com](https://supabase.com) and create a new project
- Once created, go to **Project Settings → API**
- Copy your **Project URL** and **Anon/Public Key**

4. **Set up Cryptomus**

- Sign up at [cryptomus.com](https://cryptomus.com)
- Create a new merchant
- Get your **API Key** and **Merchant ID** from the dashboard

5. **Configure environment variables**

Update `.env.local` file:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_publishable_key

# Cryptomus
CRYPTOMUS_API_KEY=your_cryptomus_api_key
CRYPTOMUS_MERCHANT_ID=your_cryptomus_merchant_id

# Optional: Your site URL for production
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

6. **Run the database migrations**

In your Supabase project, go to the **SQL Editor** and run the migration file located at:
`supabase/migrations/20260209000001_initial_schema.sql`

7. **Start the development server**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser!

## 📖 How to Use

### For Service Providers

1. **Sign up** for an account at `/auth/sign-up`
2. **Create services** in `/dashboard/services/new`
   - Set your service name, description, duration, and price
3. **Set availability** in `/dashboard/availability`
   - Add time slots for each day of the week
4. **Share your booking page** with clients: `/book/[your-user-id]`
5. **Manage bookings** in `/dashboard/bookings`

### For Clients

1. Visit the service provider's booking page
2. Select a service
3. Choose an available date and time
4. Enter your contact information
5. Complete payment with cryptocurrency
6. Receive confirmation

## 🏗️ Project Structure

```
bookingapp/
├── app/
│   ├── api/payments/        # Cryptomus payment API routes
│   ├── auth/                # Authentication pages
│   ├── book/                # Public booking pages
│   ├── dashboard/           # Service provider dashboard
│   └── booking-success/     # Payment confirmation
├── components/
│   ├── booking-calendar.tsx # Interactive booking calendar
│   └── ui/                  # Reusable UI components
├── lib/
│   ├── cryptomus.ts        # Cryptomus API client
│   ├── types.ts            # TypeScript definitions
│   └── supabase/           # Supabase clients
└── supabase/
    └── migrations/         # Database schema
```

## 🗄️ Database Schema

The app uses the following main tables:

- **profiles** - User profiles
- **services** - Services offered by providers
- **availability** - Weekly availability slots
- **bookings** - Customer bookings
- **payments** - Payment records from Cryptomus

## 💳 Payment Flow

1. Client selects a service and time slot
2. App creates a booking record
3. API calls Cryptomus to generate a payment link
4. Client completes crypto payment
5. Cryptomus webhook updates booking status
6. Client sees confirmation page

## 🚀 Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import your repository on [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy!

Remember to update `NEXT_PUBLIC_SITE_URL` with your production URL.

## 🛠️ Tech Stack

- **Next.js 15** - React framework
- **Supabase** - Backend as a Service
- **Cryptomus** - Crypto payment processor
- **Tailwind CSS** - Styling
- **TypeScript** - Type safety
- **Lucide React** - Icons

## 📝 License

MIT License

## 🎥 Video Tutorial

This project was created as part of a video tutorial. Check out the full walkthrough!

---

Built with ❤️ using Next.js, Supabase, and Cryptomus
