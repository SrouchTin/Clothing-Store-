// ─── NTTI Shop — Review Types ─────────────────────────────────────────────────

export interface ReviewProduct {
  id: number;
  name: string;
  images?: { image_url: string; is_primary: boolean }[];
}

export interface ReviewUser {
  id: number;
  name: string;
  email: string;
}

export interface Review {
  id: number;
  product_id: number;
  user_id: number;
  rating: number;       // 1–5
  comment: string | null;
  created_at: string;
  updated_at: string;
  product?: ReviewProduct;
  user?: ReviewUser;
}