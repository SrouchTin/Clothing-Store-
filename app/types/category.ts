export type Category = {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
  children?: Category[];
  created_at?: string;
  updated_at?: string;
};