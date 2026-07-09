export type UserRole = 'admin' | 'customer';

export type User = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  created_at?: string;
  updated_at?: string;
};

export type Address = {
  id: number;
  user_id: number;
  full_name: string;
  phone: string;
  city: string;
  province: string;
  detail: string;
  is_default: boolean;
  created_at?: string;
  updated_at?: string;
};