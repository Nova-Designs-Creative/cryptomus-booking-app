# Building a Crypto Payment Booking App with Next.js, Supabase & Cryptomus

A complete step-by-step guide to building a modern booking application with cryptocurrency payments.

## 🎯 What We're Building

A full-stack booking application that allows:
- Service providers to create booking services
- Customers to book time slots
- Cryptocurrency payments via Cryptomus
- Real-time availability management
- User authentication with Supabase

## 📋 Prerequisites

Before starting, make sure you have:
- Node.js 18+ installed
- A Supabase account (free tier works)
- A Cryptomus account for payment processing
- Basic knowledge of React and TypeScript

## 🚀 Step 1: Project Setup

### Create Next.js Project

```bash
npx create-next-app@latest bookingapp --typescript --tailwind --app --use-npm
cd bookingapp
```

When prompted, select:
- ✅ TypeScript
- ✅ ESLint
- ✅ Tailwind CSS
- ✅ App Router
- ✅ No `src/` directory
- ✅ Import alias (@/*)

### Install Dependencies

```bash
npm install @supabase/supabase-js @supabase/ssr
npm install react-day-picker lucide-react
npm install class-variance-authority clsx tailwind-merge
npm install crypto
```

### Install shadcn/ui Components

```bash
npx shadcn@latest init
```

Configure shadcn when prompted:
- Style: Default
- Base color: Slate
- CSS variables: Yes

Install UI components:

```bash
npx shadcn@latest add button card input label calendar dropdown-menu badge checkbox
```

## 🗄️ Step 2: Database Setup with Supabase

### Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Wait for database provisioning

### Create Database Schema

Go to SQL Editor in Supabase Dashboard and run:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Services table
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  duration INTEGER NOT NULL, -- in minutes
  price DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Availability table
CREATE TABLE availability (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday, 6=Saturday
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bookings table
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_id UUID REFERENCES services(id) ON DELETE CASCADE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  payment_status TEXT DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'refunded')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Payments table
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT NOT NULL,
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  cryptomus_order_id TEXT UNIQUE,
  payment_url TEXT,
  transaction_hash TEXT,
  payment_method TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_services_user_id ON services(user_id);
CREATE INDEX idx_availability_user_id ON availability(user_id);
CREATE INDEX idx_bookings_service_id ON bookings(service_id);
CREATE INDEX idx_bookings_start_time ON bookings(start_time);
CREATE INDEX idx_payments_booking_id ON payments(booking_id);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Public profiles are viewable by everyone"
  ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);

-- Services policies
CREATE POLICY "Services are viewable by everyone"
  ON services FOR SELECT USING (true);

CREATE POLICY "Users can create own services"
  ON services FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own services"
  ON services FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own services"
  ON services FOR DELETE USING (auth.uid() = user_id);

-- Availability policies
CREATE POLICY "Availability is viewable by everyone"
  ON availability FOR SELECT USING (true);

CREATE POLICY "Users can manage own availability"
  ON availability FOR ALL USING (auth.uid() = user_id);

-- Bookings policies
CREATE POLICY "Users can view bookings for their services"
  ON bookings FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM services WHERE services.id = bookings.service_id AND services.user_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can create bookings"
  ON bookings FOR INSERT WITH CHECK (true);

CREATE POLICY "Service owners can update bookings"
  ON bookings FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM services WHERE services.id = bookings.service_id AND services.user_id = auth.uid()
    )
  );

-- Payments policies
CREATE POLICY "Service owners can view payments"
  ON payments FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM bookings
      JOIN services ON services.id = bookings.service_id
      WHERE bookings.id = payments.booking_id AND services.user_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can create payments"
  ON payments FOR INSERT WITH CHECK (true);

-- Function to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

## 🔐 Step 3: Environment Variables Setup

Create `.env.local` in your project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key

# Cryptomus API credentials
CRYPTOMUS_API_KEY=your_cryptomus_api_key
CRYPTOMUS_MERCHANT_ID=your_cryptomus_merchant_id

# App URL (for production)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Get your Supabase credentials from: Project Settings > API

## 📁 Step 4: Project Structure

Create the following folder structure:

```
bookingapp/
├── app/
│   ├── api/
│   │   └── payments/
│   │       ├── create/
│   │       │   └── route.ts
│   │       └── webhook/
│   │           └── route.ts
│   ├── auth/
│   │   ├── confirm/
│   │   │   └── route.ts
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── sign-up/
│   │   │   └── page.tsx
│   │   └── forgot-password/
│   │       └── page.tsx
│   ├── book/
│   │   └── [userId]/
│   │       └── page.tsx
│   ├── dashboard/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── services/
│   │   │   ├── page.tsx
│   │   │   └── new/
│   │   │       └── page.tsx
│   │   ├── availability/
│   │   │   └── page.tsx
│   │   ├── bookings/
│   │   │   └── page.tsx
│   │   └── settings/
│   │       └── page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/ (shadcn components)
│   ├── booking-calendar.tsx
│   ├── login-form.tsx
│   ├── sign-up-form.tsx
│   └── copy-link-button.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── proxy.ts
│   ├── cryptomus.ts
│   ├── types.ts
│   └── utils.ts
└── .env.local
```

## 🔧 Step 5: Supabase Client Setup

### Create `lib/supabase/client.ts`

```typescript
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  )
}
```

### Create `lib/supabase/server.ts`

```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component
          }
        },
      },
    }
  )
}
```

### Create `lib/types.ts`

```typescript
export interface Service {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  duration: number;
  price: number;
  currency: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Availability {
  id: string;
  user_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
  created_at: string;
}

export interface Booking {
  id: string;
  service_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  start_time: string;
  end_time: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  payment_status: 'unpaid' | 'pending' | 'paid' | 'refunded';
  notes: string | null;
  created_at: string;
  updated_at: string;
}
```

## 💳 Step 6: Cryptomus Payment Integration

### Create `lib/cryptomus.ts`

```typescript
import crypto from 'crypto';

interface CreatePaymentParams {
  amount: string;
  currency: string;
  order_id: string;
  url_return?: string;
  url_callback?: string;
}

class Cryptomus {
  private apiKey: string;
  private merchantId: string;
  private baseUrl = 'https://api.cryptomus.com/v1';

  constructor() {
    this.apiKey = process.env.CRYPTOMUS_API_KEY || '';
    this.merchantId = process.env.CRYPTOMUS_MERCHANT_ID || '';
  }

  private generateSignature(data: any): string {
    const jsonString = JSON.stringify(data);
    const hash = crypto
      .createHash('md5')
      .update(Buffer.from(jsonString).toString('base64') + this.apiKey)
      .digest('hex');
    return hash;
  }

  async createPayment(params: CreatePaymentParams) {
    const data = {
      amount: params.amount,
      currency: params.currency,
      order_id: params.order_id,
      url_return: params.url_return || `${process.env.NEXT_PUBLIC_SITE_URL}/booking-success`,
      url_callback: params.url_callback || `${process.env.NEXT_PUBLIC_SITE_URL}/api/payments/webhook`,
    };

    const signature = this.generateSignature(data);

    const response = await fetch(`${this.baseUrl}/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'merchant': this.merchantId,
        'sign': signature,
      },
      body: JSON.stringify(data),
    });

    return response.json();
  }

  verifyWebhook(signature: string, data: any): boolean {
    const expectedSignature = this.generateSignature(data);
    return signature === expectedSignature;
  }
}

export const cryptomus = new Cryptomus();
```

## 🎨 Step 7: Authentication Pages

### Create `components/login-form.tsx`

```typescript
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      router.push("/dashboard");
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Login</CardTitle>
        <CardDescription>Enter your email below to login to your account</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleLogin}>
          <div className="flex flex-col gap-6">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Logging in..." : "Login"}
            </Button>
            <div className="text-center text-sm">
              Don't have an account?{" "}
              <Link href="/auth/sign-up" className="underline">Sign up</Link>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
```

### Create `app/auth/login/page.tsx`

```typescript
import { LoginForm } from "@/components/login-form";

export default function Page() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <LoginForm />
      </div>
    </div>
  );
}
```

## 🏠 Step 8: Dashboard Layout

### Create `app/dashboard/layout.tsx`

```typescript
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { Calendar, Settings, LayoutDashboard, Clock } from "lucide-react";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  
  const supabase = await createClient();
  
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return redirect("/auth/login");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="w-full flex justify-center border-b border-b-foreground/10 h-16">
        <div className="w-full max-w-7xl flex justify-between items-center p-3 px-5">
          <Link href="/" className="font-bold text-xl">
            📅 BookingApp
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user.email}</span>
            <form action="/auth/sign-out" method="post">
              <button type="submit" className="px-4 py-2 text-sm border rounded-md hover:bg-muted">
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </nav>

      <div className="flex flex-1">
        <aside className="w-64 border-r border-border p-4">
          <nav className="space-y-2">
            <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition">
              <LayoutDashboard className="w-5 h-5" />
              <span>Dashboard</span>
            </Link>
            <Link href="/dashboard/services" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition">
              <Calendar className="w-5 h-5" />
              <span>Services</span>
            </Link>
            <Link href="/dashboard/availability" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition">
              <Clock className="w-5 h-5" />
              <span>Availability</span>
            </Link>
            <Link href="/dashboard/bookings" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition">
              <Calendar className="w-5 h-5" />
              <span>Bookings</span>
            </Link>
            <Link href="/dashboard/settings" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition">
              <Settings className="w-5 h-5" />
              <span>Settings</span>
            </Link>
          </nav>
        </aside>

        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}
```

## 📅 Step 9: Booking Calendar Component

### Create `components/booking-calendar.tsx`

```typescript
"use client";

import { useState } from "react";
import { Service, Availability } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { createClient } from "@/lib/supabase/client";

interface BookingCalendarProps {
  services: Service[];
  availability: Availability[];
  userId: string;
}

export function BookingCalendar({ services, availability, userId }: BookingCalendarProps) {
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    email: "",
    phone: "",
    notes: "",
  });
  const [loading, setLoading] = useState(false);

  const getAvailableSlots = () => {
    if (!selectedDate || !selectedService) return [];

    const dayOfWeek = selectedDate.getDay();
    const dayAvailability = availability.filter((a) => a.day_of_week === dayOfWeek);

    if (dayAvailability.length === 0) return [];

    const slots: string[] = [];
    dayAvailability.forEach((avail) => {
      const [startHour, startMinute] = avail.start_time.split(":").map(Number);
      const [endHour, endMinute] = avail.end_time.split(":").map(Number);

      let currentHour = startHour;
      let currentMinute = startMinute;

      while (currentHour < endHour || (currentHour === endHour && currentMinute < endMinute)) {
        const timeString = `${String(currentHour).padStart(2, "0")}:${String(currentMinute).padStart(2, "0")}`;
        slots.push(timeString);

        currentMinute += selectedService.duration;
        if (currentMinute >= 60) {
          currentHour += Math.floor(currentMinute / 60);
          currentMinute = currentMinute % 60;
        }
      }
    });

    return slots;
  };

  const handleBooking = async () => {
    if (!selectedService || !selectedDate || !selectedTime) return;

    setLoading(true);

    try {
      const supabase = createClient();
      const [hours, minutes] = selectedTime.split(":").map(Number);
      const startTime = new Date(selectedDate);
      startTime.setHours(hours, minutes, 0, 0);

      const endTime = new Date(startTime);
      endTime.setMinutes(endTime.getMinutes() + selectedService.duration);

      const { data: booking, error: bookingError } = await supabase
        .from("bookings")
        .insert({
          service_id: selectedService.id,
          customer_name: customerInfo.name,
          customer_email: customerInfo.email,
          customer_phone: customerInfo.phone || null,
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          notes: customerInfo.notes || null,
          status: "pending",
          payment_status: "unpaid",
        })
        .select()
        .single();

      if (bookingError) throw bookingError;

      const response = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: booking.id,
          amount: selectedService.price,
          currency: selectedService.currency,
        }),
      });

      const payment = await response.json();
      if (payment.error) throw new Error(payment.error);

      window.location.href = payment.payment_url;
    } catch (error: any) {
      alert("Error creating booking: " + error.message);
      setLoading(false);
    }
  };

  const availableSlots = getAvailableSlots();

  return (
    <div className="space-y-8">
      {/* Service Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Step 1: Select a Service</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <button
                key={service.id}
                onClick={() => {
                  setSelectedService(service);
                  setSelectedTime(null);
                }}
                className={`p-6 border-2 rounded-xl text-left transition-all ${
                  selectedService?.id === service.id
                    ? "border-primary bg-primary/10 shadow-lg"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <h3 className="font-bold text-lg">{service.name}</h3>
                <p className="text-sm text-muted-foreground mt-2">{service.description}</p>
                <div className="flex justify-between mt-4">
                  <span>{service.duration} min</span>
                  <span className="font-bold">${service.price}</span>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {selectedService && (
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Date & Time Selection */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Step 2: Select Date & Time</CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">
              <div>
                <h4 className="font-semibold mb-6">Choose a Date</h4>
                <div className="flex justify-center">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      setSelectedDate(date);
                      setSelectedTime(null);
                    }}
                    disabled={(date: Date) => date.getTime() < Date.now() - 86400000}
                    className="rounded-xl border-2 bg-card shadow-sm"
                  />
                </div>
              </div>

              {selectedDate && availableSlots.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-4">Available Time Slots</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot}
                        onClick={() => setSelectedTime(slot)}
                        className={`px-4 py-4 border-2 rounded-xl font-semibold transition-all ${
                          selectedTime === slot
                            ? "border-primary bg-primary text-primary-foreground shadow-lg"
                            : "border-border hover:border-primary"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Customer Details */}
          <Card className="lg:sticky lg:top-8 h-fit">
            <CardHeader>
              <CardTitle>Step 3: Your Details</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold mb-2">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={customerInfo.name}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                    className="w-full px-4 py-3 border-2 rounded-lg"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">Email *</label>
                  <input
                    type="email"
                    required
                    value={customerInfo.email}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                    className="w-full px-4 py-3 border-2 rounded-lg"
                    placeholder="john@example.com"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleBooking}
                  disabled={!selectedTime || !customerInfo.name || !customerInfo.email || loading}
                  className="w-full px-6 py-4 bg-primary text-primary-foreground rounded-xl font-bold hover:opacity-90 disabled:opacity-50"
                >
                  {loading ? "Processing..." : "Book & Pay with Crypto"}
                </button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
```

## 💰 Step 10: Payment API Routes

### Create `app/api/payments/create/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cryptomus } from "@/lib/cryptomus";

export async function POST(request: NextRequest) {
  try {
    const { booking_id, amount, currency } = await request.json();

    const supabase = await createClient();

    // Create payment record
    const { data: payment, error } = await supabase
      .from("payments")
      .insert({
        booking_id,
        amount,
        currency,
        payment_status: "pending",
      })
      .select()
      .single();

    if (error) throw error;

    // Create Cryptomus payment
    const cryptomusPayment = await cryptomus.createPayment({
      amount: amount.toString(),
      currency,
      order_id: payment.id,
    });

    // Update payment with Cryptomus data
    await supabase
      .from("payments")
      .update({
        cryptomus_order_id: cryptomusPayment.result.order_id,
        payment_url: cryptomusPayment.result.url,
      })
      .eq("id", payment.id);

    return NextResponse.json({
      payment_url: cryptomusPayment.result.url,
      order_id: payment.id,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

### Create `app/api/payments/webhook/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cryptomus } from "@/lib/cryptomus";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const signature = request.headers.get("sign");

    if (!signature || !cryptomus.verifyWebhook(signature, body)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const { order_id, payment_status } = body;
    const supabase = await createClient();

    // Find payment
    const { data: payment } = await supabase
      .from("payments")
      .select("*, booking:bookings(*)")
      .eq("cryptomus_order_id", order_id)
      .single();

    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    // Update payment and booking status
    let newPaymentStatus = "pending";
    let bookingStatus = "pending";

    if (payment_status === "paid" || payment_status === "paid_over") {
      newPaymentStatus = "paid";
      bookingStatus = "confirmed";
    } else if (payment_status === "cancel") {
      newPaymentStatus = "failed";
      bookingStatus = "cancelled";
    }

    await supabase.from("payments").update({ payment_status: newPaymentStatus }).eq("id", payment.id);
    await supabase.from("bookings").update({ status: bookingStatus, payment_status: newPaymentStatus }).eq("id", payment.booking_id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

## 🎉 Step 11: Public Booking Page

### Create `app/book/[userId]/page.tsx`

```typescript
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { BookingCalendar } from "@/components/booking-calendar";
import Link from "next/link";

export const dynamic = 'force-dynamic';

export default async function BookingPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (!profile) return notFound();

  const { data: services } = await supabase
    .from("services")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  const { data: availability } = await supabase
    .from("availability")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("day_of_week", { ascending: true });

  return (
    <div className="min-h-screen bg-background">
      <nav className="w-full flex justify-center border-b h-16">
        <div className="w-full max-w-7xl flex justify-between items-center p-3 px-5">
          <Link href="/" className="font-bold text-xl">📅 BookingApp</Link>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-2">{profile.full_name || profile.email}</h1>
          <p className="text-muted-foreground">Select a service and book a time slot</p>
        </div>

        {!services || services.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No services available for booking at this time.</p>
          </div>
        ) : (
          <BookingCalendar services={services} availability={availability || []} userId={userId} />
        )}
      </div>
    </div>
  );
}
```

## 🚀 Step 12: Run the Application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📝 Step 13: Testing the App

1. **Sign Up**: Go to `/auth/sign-up` and create an account
2. **Create Service**: Go to `/dashboard/services/new` and create a service
3. **Set Availability**: Go to `/dashboard/availability` and set your weekly schedule
4. **Share Booking Link**: Your booking page is at `/book/[your-user-id]`
5. **Test Booking**: Open your booking page in incognito mode and make a test booking

## 🔒 Step 14: Security Best Practices

### Important Security Notes:

1. **Never commit `.env.local`** - Add it to `.gitignore`
2. **Rotate API Keys** - If exposed, immediately rotate in Supabase/Cryptomus dashboards
3. **Enable RLS** - Always use Row Level Security policies in Supabase
4. **Validate Webhooks** - Always verify webhook signatures from Cryptomus
5. **Use HTTPS** - In production, always use HTTPS for secure connections

## 🚢 Step 15: Deployment

### Deploy to Vercel:

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel
```

### Environment Variables on Vercel:

Add these in Vercel Dashboard > Settings > Environment Variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `CRYPTOMUS_API_KEY`
- `CRYPTOMUS_MERCHANT_ID`
- `NEXT_PUBLIC_SITE_URL` (your production URL)

## 🎯 Features Implemented

✅ User Authentication (Supabase Auth)
✅ Service Management
✅ Availability Scheduling
✅ Public Booking Pages
✅ Calendar Date Selection
✅ Time Slot Booking
✅ Cryptocurrency Payments (Cryptomus)
✅ Webhook Handling
✅ Booking Management Dashboard
✅ Responsive Design
✅ Real-time Updates

## 🔧 Troubleshooting

### Common Issues:

**Database Connection Error:**
- Check `.env.local` has correct Supabase credentials
- Verify Supabase project is active

**Payment Creation Failed:**
- Verify Cryptomus API keys are correct
- Check Cryptomus dashboard for API status

**Booking Page Not Found:**
- Ensure you're using the correct user ID from Supabase auth

**Calendar Not Showing Dates:**
- Check availability table has data
- Verify day_of_week values (0-6)

## 📚 Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [Cryptomus API Docs](https://doc.cryptomus.com/)
- [shadcn/ui Components](https://ui.shadcn.com/)

## 🎓 Next Steps to Improve

1. **Email Notifications** - Send booking confirmations via email
2. **SMS Reminders** - Remind customers about upcoming bookings
3. **Analytics Dashboard** - Track bookings and revenue
4. **Multi-language Support** - Add internationalization
5. **Mobile App** - Build React Native companion app
6. **Calendar Integration** - Sync with Google Calendar/Outlook
7. **Review System** - Let customers leave reviews
8. **Discount Codes** - Implement promotional codes

## 🤝 Contributing

Feel free to fork this project and customize it for your needs!

## 📄 License

MIT License - feel free to use this for your own projects!

---

**Built with ❤️ using Next.js, Supabase, and Cryptomus**

Happy Coding! 🚀
