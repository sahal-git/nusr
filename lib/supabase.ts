import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  job_type: string;
  working_model: string;
  level: string;
  category: string;
  salary_min: number;
  salary_max: number;
  salary_period: string;
  description: string;
  requirements: string;
  company_logo: string;
  company_logo_bg: string;
  currency: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Residence = {
  id: string;
  name: string;
  house_no: string;
  building_no: string;
  floor: string;
  phone: string;
  email: string;
  move_in_date: string;
  status: string;
  total_members: number;
  general_body_members: number;
  created_at: string;
  updated_at: string;
};

export type ResidenceMember = {
  id: string;
  residence_id: string;
  name: string;
  relation: string;
  age: number;
  is_general_body: boolean;
  created_at: string;
  updated_at: string;
};

export type Offering = {
  id: string;
  title: string;
  description: string;
  amount: number;
  due_date: string;
  status: string;
  created_at: string;
  updated_at: string;
};

export type OfferingPayment = {
  id: string;
  offering_id: string;
  residence_id: string;
  amount_paid: number;
  payment_date: string;
  payment_method: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type Post = {
  id: string;
  user_id: string | null;
  author_name: string;
  author_avatar: string;
  content: string;
  created_at: string;
  updated_at: string;
  images?: PostImage[];
};

export type PostImage = {
  id: string;
  post_id: string;
  image_url: string;
  display_order: number;
  created_at: string;
};

export type Profile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  email: string | null;
  phone: string | null;
  bio: string | null;
  updated_at: string | null;
  created_at: string;
  user_role?: string;
  public_id?: string | null;
};
