export interface CreateProductParams {
  name: string;
  unit_price: number;
  description?: string;
  product_type?: "product" | "service" | "event";
  category?: string;
  /** The id of a sales tax. */
  salesTax?: string;
  is_sold?: boolean;
  is_bought?: boolean;
}

export type UpdateProductParams = Partial<CreateProductParams> & { productId: string };

export interface ProductResponse {
  _id: string;
  product_no: string;
  name: string;
  description?: string;
  unit_price: number;
  product_type?: string;
  category?: string;
  project: string;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}
