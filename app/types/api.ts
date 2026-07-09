export interface User{
    id : number
    name : string
    email : string
    role : 'user' | 'admin'
}

export interface LoginRespone{
    success : boolean
    token : string
    user  : User
}
export interface ProductVariant {
    id: number;
    product_id: number;
    sku: string;
    size: string;
    color: string;
    price: string;
    stock: number;
}

export interface Product {
    id: number;
    name: string;
    slug: string;
    base_price: string;
    description: string | null;
    image_url: string | null; 
    variants: ProductVariant[];
}

export interface ProductsResponse {
    success: boolean;
    data: Product[];
}