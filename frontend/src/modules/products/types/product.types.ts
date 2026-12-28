export interface Product {
  id: string;
  tenantId: string;
  categoryId: string | null;
  category?: { id: string; name: string } | null;
  name: string;
  sku: string;
  barcode: string | null;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductInput {
  name: string;
  sku: string;
  barcode?: string;
  categoryName?: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
}
