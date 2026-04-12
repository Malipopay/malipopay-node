export interface CreateProductParams {
  name: string;
  description?: string;
  price: number;
  currency: string;
  category?: string;
  unit?: string;
  taxable?: boolean;
  active?: boolean;
}

export interface ProductResponse {
  _id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  category?: string;
  unit?: string;
  taxable: boolean;
  active: boolean;
  project: string;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}
