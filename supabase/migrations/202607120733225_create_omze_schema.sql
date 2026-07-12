/*
# OMZE Marketplace Core Schema

## Overview
Creates the complete database schema for OMZE - Egypt's premium peer-to-peer car rental marketplace.
This includes user profiles, cars, bookings, reviews, favorites, messages, notifications, payments,
and analytics tables with full Row Level Security policies.

## New Tables

### 1. profiles
- Extends Supabase auth.users with additional user information
- `id` (uuid, PK, references auth.users)
- `full_name` (text)
- `phone` (text)
- `avatar_url` (text)
- `role` (enum: customer, owner, admin)
- `is_verified` (boolean)
- `bio` (text)
- `created_at`, `updated_at` (timestamps)

### 2. cars
- Car listings created by owners
- `id` (uuid, PK)
- `owner_id` (uuid, references profiles)
- `make`, `model`, `year` (vehicle details)
- `category` (enum: sedan, suv, sports, luxury, electric, van, pickup)
- `transmission` (enum: automatic, manual)
- `fuel_type` (enum: petrol, diesel, electric, hybrid)
- `seats` (int)
- `doors` (int)
- `color` (text)
- `plate_number` (text)
- `description` (text)
- `location` (text)
- `city` (text)
- `latitude`, `longitude` (numeric)
- `daily_rate` (numeric)
- `weekly_rate` (numeric)
- `monthly_rate` (numeric)
- `currency` (text, default EGP)
- `mileage` (int)
- `features` (text[])
- `images` (text[])
- `status` (enum: pending, active, suspended, rejected)
- `is_featured` (boolean)
- `created_at`, `updated_at` (timestamps)

### 3. bookings
- Rental reservations
- `id` (uuid, PK)
- `car_id` (uuid, references cars)
- `renter_id` (uuid, references profiles)
- `start_date`, `end_date` (date)
- `pickup_time`, `return_time` (time)
- `total_price` (numeric)
- `daily_rate` (numeric)
- `status` (enum: pending, confirmed, active, completed, cancelled, rejected)
- `payment_status` (enum: pending, paid, refunded, failed)
- `pickup_location` (text)
- `return_location` (text)
- `notes` (text)
- `created_at`, `updated_at` (timestamps)

### 4. reviews
- Reviews for cars and owners
- `id` (uuid, PK)
- `car_id` (uuid, references cars)
- `booking_id` (uuid, references bookings)
- `reviewer_id` (uuid, references profiles)
- `rating` (int, 1-5)
- `comment` (text)
- `created_at` (timestamp)

### 5. favorites
- User's favorite cars
- `id` (uuid, PK)
- `user_id` (uuid, references profiles)
- `car_id` (uuid, references cars)
- `created_at` (timestamp)

### 6. messages
- Conversations between users
- `id` (uuid, PK)
- `sender_id` (uuid, references profiles)
- `receiver_id` (uuid, references profiles)
- `car_id` (uuid, nullable, references cars)
- `booking_id` (uuid, nullable, references bookings)
- `content` (text)
- `is_read` (boolean, default false)
- `created_at` (timestamp)

### 7. notifications
- User notifications
- `id` (uuid, PK)
- `user_id` (uuid, references profiles)
- `type` (text: booking, message, system, payment, review)
- `title` (text)
- `body` (text)
- `data` (jsonb)
- `is_read` (boolean, default false)
- `created_at` (timestamp)

### 8. payments
- Payment records for bookings
- `id` (uuid, PK)
- `booking_id` (uuid, references bookings)
- `user_id` (uuid, references profiles)
- `amount` (numeric)
- `currency` (text)
- `status` (enum: pending, completed, failed, refunded)
- `payment_method` (text)
- `transaction_id` (text)
- `created_at` (timestamp)

### 9. car_availability
- Blocks dates when cars are unavailable
- `id` (uuid, PK)
- `car_id` (uuid, references cars)
- `date` (date)
- `is_available` (boolean, default false)
- `created_at` (timestamp)

### 10. activity_logs
- Audit trail of user actions
- `id` (uuid, PK)
- `user_id` (uuid, references profiles)
- `action` (text)
- `entity_type` (text)
- `entity_id` (uuid)
- `metadata` (jsonb)
- `created_at` (timestamp)

## Security
- RLS enabled on all tables
- Owner-scoped CRUD for profiles, cars, bookings, reviews, favorites, messages, notifications, payments
- Public read access for active cars (anon + authenticated)
- Admin access via service role (not RLS)
*/

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============= ENUM TYPES =============
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('customer', 'owner', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE car_category AS ENUM ('sedan', 'suv', 'sports', 'luxury', 'electric', 'van', 'pickup');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE transmission_type AS ENUM ('automatic', 'manual');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE fuel_type AS ENUM ('petrol', 'diesel', 'electric', 'hybrid');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE car_status AS ENUM ('pending', 'active', 'suspended', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'active', 'completed', 'cancelled', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'refunded', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_state AS ENUM ('pending', 'completed', 'failed', 'refunded');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============= TABLES =============

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  avatar_url text,
  role user_role NOT NULL DEFAULT 'customer',
  is_verified boolean NOT NULL DEFAULT false,
  bio text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS cars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  make text NOT NULL,
  model text NOT NULL,
  year int NOT NULL,
  category car_category NOT NULL DEFAULT 'sedan',
  transmission transmission_type NOT NULL DEFAULT 'automatic',
  fuel_type fuel_type NOT NULL DEFAULT 'petrol',
  seats int NOT NULL DEFAULT 5,
  doors int NOT NULL DEFAULT 4,
  color text,
  plate_number text,
  description text,
  location text,
  city text,
  latitude numeric(10,7),
  longitude numeric(10,7),
  daily_rate numeric(10,2) NOT NULL DEFAULT 0,
  weekly_rate numeric(10,2),
  monthly_rate numeric(10,2),
  currency text NOT NULL DEFAULT 'EGP',
  mileage int DEFAULT 0,
  features text[] DEFAULT '{}',
  images text[] DEFAULT '{}',
  status car_status NOT NULL DEFAULT 'pending',
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE cars ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  car_id uuid NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  renter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  pickup_time time,
  return_time time,
  total_price numeric(10,2) NOT NULL DEFAULT 0,
  daily_rate numeric(10,2) NOT NULL DEFAULT 0,
  status booking_status NOT NULL DEFAULT 'pending',
  payment_status payment_status NOT NULL DEFAULT 'pending',
  pickup_location text,
  return_location text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  car_id uuid NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  booking_id uuid REFERENCES bookings(id) ON DELETE SET NULL,
  reviewer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  rating int NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  car_id uuid NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, car_id)
);
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  car_id uuid REFERENCES cars(id) ON DELETE SET NULL,
  booking_id uuid REFERENCES bookings(id) ON DELETE SET NULL,
  content text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  data jsonb DEFAULT '{}',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'EGP',
  status payment_state NOT NULL DEFAULT 'pending',
  payment_method text,
  transaction_id text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS car_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  car_id uuid NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  date date NOT NULL,
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  UNIQUE(car_id, date)
);
ALTER TABLE car_availability ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text,
  entity_id uuid,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- ============= INDEXES =============
CREATE INDEX IF NOT EXISTS idx_cars_owner ON cars(owner_id);
CREATE INDEX IF NOT EXISTS idx_cars_status ON cars(status);
CREATE INDEX IF NOT EXISTS idx_cars_category ON cars(category);
CREATE INDEX IF NOT EXISTS idx_cars_city ON cars(city);
CREATE INDEX IF NOT EXISTS idx_bookings_car ON bookings(car_id);
CREATE INDEX IF NOT EXISTS idx_bookings_renter ON bookings(renter_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_reviews_car ON reviews(car_id);
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_availability_car_date ON car_availability(car_id, date);

-- ============= RLS POLICIES =============

-- profiles: users can read all profiles, update own
DROP POLICY IF EXISTS "profiles_select_all" ON profiles;
CREATE POLICY "profiles_select_all" ON profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- cars: public can read active cars, owners manage their own
DROP POLICY IF EXISTS "cars_select_public" ON cars;
CREATE POLICY "cars_select_public" ON cars FOR SELECT TO anon, authenticated USING (status = 'active' OR owner_id = auth.uid());

DROP POLICY IF EXISTS "cars_insert_own" ON cars;
CREATE POLICY "cars_insert_own" ON cars FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "cars_update_own" ON cars;
CREATE POLICY "cars_update_own" ON cars FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "cars_delete_own" ON cars;
CREATE POLICY "cars_delete_own" ON cars FOR DELETE TO authenticated USING (auth.uid() = owner_id);

-- bookings: renter and car owner can access
DROP POLICY IF EXISTS "bookings_select_parties" ON bookings;
CREATE POLICY "bookings_select_parties" ON bookings FOR SELECT TO authenticated USING (
  auth.uid() = renter_id OR auth.uid() = (SELECT owner_id FROM cars WHERE id = car_id)
);

DROP POLICY IF EXISTS "bookings_insert_own" ON bookings;
CREATE POLICY "bookings_insert_own" ON bookings FOR INSERT TO authenticated WITH CHECK (auth.uid() = renter_id);

DROP POLICY IF EXISTS "bookings_update_parties" ON bookings;
CREATE POLICY "bookings_update_parties" ON bookings FOR UPDATE TO authenticated USING (
  auth.uid() = renter_id OR auth.uid() = (SELECT owner_id FROM cars WHERE id = car_id)
) WITH CHECK (
  auth.uid() = renter_id OR auth.uid() = (SELECT owner_id FROM cars WHERE id = car_id)
);

DROP POLICY IF EXISTS "bookings_delete_own" ON bookings;
CREATE POLICY "bookings_delete_own" ON bookings FOR DELETE TO authenticated USING (auth.uid() = renter_id);

-- reviews: public read, owner of booking can create
DROP POLICY IF EXISTS "reviews_select_public" ON reviews;
CREATE POLICY "reviews_select_public" ON reviews FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "reviews_insert_own" ON reviews;
CREATE POLICY "reviews_insert_own" ON reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = reviewer_id);

DROP POLICY IF EXISTS "reviews_delete_own" ON reviews;
CREATE POLICY "reviews_delete_own" ON reviews FOR DELETE TO authenticated USING (auth.uid() = reviewer_id);

-- favorites: owner-scoped
DROP POLICY IF EXISTS "favorites_select_own" ON favorites;
CREATE POLICY "favorites_select_own" ON favorites FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "favorites_insert_own" ON favorites;
CREATE POLICY "favorites_insert_own" ON favorites FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "favorites_delete_own" ON favorites;
CREATE POLICY "favorites_delete_own" ON favorites FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- messages: sender and receiver
DROP POLICY IF EXISTS "messages_select_parties" ON messages;
CREATE POLICY "messages_select_parties" ON messages FOR SELECT TO authenticated USING (
  auth.uid() = sender_id OR auth.uid() = receiver_id
);

DROP POLICY IF EXISTS "messages_insert_own" ON messages;
CREATE POLICY "messages_insert_own" ON messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "messages_update_own" ON messages;
CREATE POLICY "messages_update_own" ON messages FOR UPDATE TO authenticated USING (auth.uid() = sender_id) WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "messages_delete_own" ON messages;
CREATE POLICY "messages_delete_own" ON messages FOR DELETE TO authenticated USING (auth.uid() = sender_id);

-- notifications: owner-scoped
DROP POLICY IF EXISTS "notifications_select_own" ON notifications;
CREATE POLICY "notifications_select_own" ON notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_insert_own" ON notifications;
CREATE POLICY "notifications_insert_own" ON notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_update_own" ON notifications;
CREATE POLICY "notifications_update_own" ON notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_delete_own" ON notifications;
CREATE POLICY "notifications_delete_own" ON notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- payments: booking parties
DROP POLICY IF EXISTS "payments_select_parties" ON payments;
CREATE POLICY "payments_select_parties" ON payments FOR SELECT TO authenticated USING (
  auth.uid() = user_id OR auth.uid() = (SELECT renter_id FROM bookings WHERE id = booking_id)
);

DROP POLICY IF EXISTS "payments_insert_own" ON payments;
CREATE POLICY "payments_insert_own" ON payments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "payments_update_own" ON payments;
CREATE POLICY "payments_update_own" ON payments FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- car_availability: car owner and public read
DROP POLICY IF EXISTS "availability_select_public" ON car_availability;
CREATE POLICY "availability_select_public" ON car_availability FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "availability_insert_owner" ON car_availability;
CREATE POLICY "availability_insert_owner" ON car_availability FOR INSERT TO authenticated WITH CHECK (
  auth.uid() = (SELECT owner_id FROM cars WHERE id = car_id)
);

DROP POLICY IF EXISTS "availability_update_owner" ON car_availability;
CREATE POLICY "availability_update_owner" ON car_availability FOR UPDATE TO authenticated USING (
  auth.uid() = (SELECT owner_id FROM cars WHERE id = car_id)
) WITH CHECK (
  auth.uid() = (SELECT owner_id FROM cars WHERE id = car_id)
);

DROP POLICY IF EXISTS "availability_delete_owner" ON car_availability;
CREATE POLICY "availability_delete_owner" ON car_availability FOR DELETE TO authenticated USING (
  auth.uid() = (SELECT owner_id FROM cars WHERE id = car_id)
);

-- activity_logs: owner-scoped
DROP POLICY IF EXISTS "logs_select_own" ON activity_logs;
CREATE POLICY "logs_select_own" ON activity_logs FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "logs_insert_own" ON activity_logs;
CREATE POLICY "logs_insert_own" ON activity_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- ============= TRIGGER: auto-create profile on signup =============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'avatar_url')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============= STORAGE BUCKET =============
INSERT INTO storage.buckets (id, name, public) VALUES ('cars', 'cars', true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for cars bucket
DROP POLICY IF EXISTS "cars_bucket_read" ON storage.objects;
CREATE POLICY "cars_bucket_read" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'cars');

DROP POLICY IF EXISTS "cars_bucket_insert" ON storage.objects;
CREATE POLICY "cars_bucket_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'cars');

DROP POLICY IF EXISTS "cars_bucket_update" ON storage.objects;
CREATE POLICY "cars_bucket_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'cars');

DROP POLICY IF EXISTS "cars_bucket_delete" ON storage.objects;
CREATE POLICY "cars_bucket_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'cars');

-- Storage policies for avatars bucket
DROP POLICY IF EXISTS "avatars_bucket_read" ON storage.objects;
CREATE POLICY "avatars_bucket_read" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_bucket_insert" ON storage.objects;
CREATE POLICY "avatars_bucket_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_bucket_update" ON storage.objects;
CREATE POLICY "avatars_bucket_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_bucket_delete" ON storage.objects;
CREATE POLICY "avatars_bucket_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars');
