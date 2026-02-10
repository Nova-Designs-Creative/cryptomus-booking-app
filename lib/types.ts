export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  timezone: string;
  created_at: string;
  updated_at: string;
}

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
  updated_at: string;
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
  service?: Service;
}

export interface Payment {
  id: string;
  booking_id: string;
  amount: number;
  currency: string;
  cryptomus_order_id: string | null;
  payment_status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
  payment_method: string | null;
  transaction_hash: string | null;
  payment_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateServiceInput {
  name: string;
  description?: string;
  duration: number;
  price: number;
  currency?: string;
}

export interface CreateBookingInput {
  service_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  start_time: string;
  notes?: string;
}

export interface CreateAvailabilityInput {
  day_of_week: number;
  start_time: string;
  end_time: string;
}
