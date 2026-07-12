import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || import.meta.env.SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export type Database = {
  profiles: {
    Row: {
      id: string;
      full_name: string | null;
      phone: string | null;
      avatar_url: string | null;
      role: 'customer' | 'owner' | 'admin';
      is_verified: boolean;
      bio: string | null;
      created_at: string;
      updated_at: string;
    };
    Insert: {
      id: string;
      full_name?: string | null;
      phone?: string | null;
      avatar_url?: string | null;
      role?: 'customer' | 'owner' | 'admin';
      is_verified?: boolean;
      bio?: string | null;
    };
    Update: {
      full_name?: string | null;
      phone?: string | null;
      avatar_url?: string | null;
      role?: 'customer' | 'owner' | 'admin';
      is_verified?: boolean;
      bio?: string | null;
    };
  };
  cars: {
    Row: {
      id: string;
      owner_id: string;
      make: string;
      model: string;
      year: number;
      category: 'sedan' | 'suv' | 'sports' | 'luxury' | 'electric' | 'van' | 'pickup';
      transmission: 'automatic' | 'manual';
      fuel_type: 'petrol' | 'diesel' | 'electric' | 'hybrid';
      seats: number;
      doors: number;
      color: string | null;
      plate_number: string | null;
      description: string | null;
      location: string | null;
      city: string | null;
      latitude: number | null;
      longitude: number | null;
      daily_rate: number;
      weekly_rate: number | null;
      monthly_rate: number | null;
      currency: string;
      mileage: number;
      features: string[];
      images: string[];
      status: 'pending' | 'active' | 'suspended' | 'rejected';
      is_featured: boolean;
      created_at: string;
      updated_at: string;
    };
    Insert: {
      id?: string;
      owner_id?: string;
      make: string;
      model: string;
      year: number;
      category?: 'sedan' | 'suv' | 'sports' | 'luxury' | 'electric' | 'van' | 'pickup';
      transmission?: 'automatic' | 'manual';
      fuel_type?: 'petrol' | 'diesel' | 'electric' | 'hybrid';
      seats?: number;
      doors?: number;
      color?: string | null;
      plate_number?: string | null;
      description?: string | null;
      location?: string | null;
      city?: string | null;
      latitude?: number | null;
      longitude?: number | null;
      daily_rate: number;
      weekly_rate?: number | null;
      monthly_rate?: number | null;
      currency?: string;
      mileage?: number;
      features?: string[];
      images?: string[];
      status?: 'pending' | 'active' | 'suspended' | 'rejected';
      is_featured?: boolean;
    };
    Update: {
      make?: string;
      model?: string;
      year?: number;
      category?: 'sedan' | 'suv' | 'sports' | 'luxury' | 'electric' | 'van' | 'pickup';
      transmission?: 'automatic' | 'manual';
      fuel_type?: 'petrol' | 'diesel' | 'electric' | 'hybrid';
      seats?: number;
      doors?: number;
      color?: string | null;
      plate_number?: string | null;
      description?: string | null;
      location?: string | null;
      city?: string | null;
      latitude?: number | null;
      longitude?: number | null;
      daily_rate?: number;
      weekly_rate?: number | null;
      monthly_rate?: number | null;
      mileage?: number;
      features?: string[];
      images?: string[];
      status?: 'pending' | 'active' | 'suspended' | 'rejected';
      is_featured?: boolean;
    };
  };
  bookings: {
    Row: {
      id: string;
      car_id: string;
      renter_id: string;
      start_date: string;
      end_date: string;
      pickup_time: string | null;
      return_time: string | null;
      total_price: number;
      daily_rate: number;
      status: 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled' | 'rejected';
      payment_status: 'pending' | 'paid' | 'refunded' | 'failed';
      pickup_location: string | null;
      return_location: string | null;
      notes: string | null;
      created_at: string;
      updated_at: string;
    };
    Insert: {
      id?: string;
      car_id: string;
      renter_id?: string;
      start_date: string;
      end_date: string;
      pickup_time?: string | null;
      return_time?: string | null;
      total_price: number;
      daily_rate: number;
      status?: 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled' | 'rejected';
      payment_status?: 'pending' | 'paid' | 'refunded' | 'failed';
      pickup_location?: string | null;
      return_location?: string | null;
      notes?: string | null;
    };
    Update: {
      status?: 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled' | 'rejected';
      payment_status?: 'pending' | 'paid' | 'refunded' | 'failed';
      pickup_location?: string | null;
      return_location?: string | null;
      notes?: string | null;
    };
  };
  reviews: {
    Row: {
      id: string;
      car_id: string;
      booking_id: string | null;
      reviewer_id: string;
      rating: number;
      comment: string | null;
      created_at: string;
    };
    Insert: {
      id?: string;
      car_id: string;
      booking_id?: string | null;
      reviewer_id?: string;
      rating: number;
      comment?: string | null;
    };
  };
  favorites: {
    Row: {
      id: string;
      user_id: string;
      car_id: string;
      created_at: string;
    };
    Insert: {
      id?: string;
      user_id?: string;
      car_id: string;
    };
  };
  messages: {
    Row: {
      id: string;
      sender_id: string;
      receiver_id: string;
      car_id: string | null;
      booking_id: string | null;
      content: string;
      is_read: boolean;
      created_at: string;
    };
    Insert: {
      id?: string;
      sender_id?: string;
      receiver_id: string;
      car_id?: string | null;
      booking_id?: string | null;
      content: string;
      is_read?: boolean;
    };
  };
  notifications: {
    Row: {
      id: string;
      user_id: string;
      type: string;
      title: string;
      body: string | null;
      data: Record<string, unknown>;
      is_read: boolean;
      created_at: string;
    };
    Insert: {
      id?: string;
      user_id?: string;
      type: string;
      title: string;
      body?: string | null;
      data?: Record<string, unknown>;
      is_read?: boolean;
    };
  };
  payments: {
    Row: {
      id: string;
      booking_id: string;
      user_id: string;
      amount: number;
      currency: string;
      status: 'pending' | 'completed' | 'failed' | 'refunded';
      payment_method: string | null;
      transaction_id: string | null;
      created_at: string;
    };
    Insert: {
      id?: string;
      booking_id: string;
      user_id?: string;
      amount: number;
      currency?: string;
      status?: 'pending' | 'completed' | 'failed' | 'refunded';
      payment_method?: string | null;
      transaction_id?: string | null;
    };
  };
  car_availability: {
    Row: {
      id: string;
      car_id: string;
      date: string;
      is_available: boolean;
      created_at: string;
    };
    Insert: {
      id?: string;
      car_id: string;
      date: string;
      is_available?: boolean;
    };
  };
  activity_logs: {
    Row: {
      id: string;
      user_id: string | null;
      action: string;
      entity_type: string | null;
      entity_id: string | null;
      metadata: Record<string, unknown>;
      created_at: string;
    };
    Insert: {
      id?: string;
      user_id?: string | null;
      action: string;
      entity_type?: string | null;
      entity_id?: string | null;
      metadata?: Record<string, unknown>;
    };
  };
};
