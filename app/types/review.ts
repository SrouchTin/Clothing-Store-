import type { User } from './user';

export type Review = {
  id: number;
  user_id: number;
  product_id: number;
  rating: number;       // 1-5
  comment: string | null;
  user?: Pick<User, 'id' | 'name'>;
  created_at?: string;
  updated_at?: string;
};