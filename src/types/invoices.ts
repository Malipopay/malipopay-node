export type InvoiceStatus =
  | "CREATED"
  | "DRAFT"
  | "AWAITING_APPROVAL"
  | "APPROVED"
  | "OPENED"
  | "VIEWED"
  | "OVERDUE"
  | "PAID"
  | "REJECTED"
  | "CUSTOMER_REJECTED"
  | "CANCELLED"
  | "FAILED";

export interface InvoiceItem {
  /** The name of the product or service. */
  name: string;
  /** The text on the invoice. */
  description: string;
  quantity: number;
  /** Includes VAT, unless `price_includes_vat` is false. */
  unit_price: number;
  /** The tax class: 1 to 5, for A to E. */
  tax_code: number;
  /** The `product_no` of a product you have. Without it, the line is also saved as a new product. */
  item_code?: string;
  discount?: number;
  price_includes_vat?: boolean;
}

/** Found by phone number, or saved when it is new. Without a phone number it is a walk-in customer. */
export interface InvoiceCustomer {
  firstname?: string;
  lastname?: string;
  phoneNumber?: string;
  email?: string;
  business_name?: string;
}

export interface CreateInvoiceParams {
  /** DRAFT when you leave it out. */
  type?: "INVOICE" | "DRAFT" | "PROFORMA";
  customer?: InvoiceCustomer;
  items: InvoiceItem[];
  /** Like 2027-02-15. */
  due_date?: string;
  invoice_date?: string;
  /** TZS when you leave it out. */
  currency?: string;
  notes?: string;
  footer?: string;
}

/** Name the invoice by `invoice_no` or by `invoice_id`. */
export type RecordPaymentParams = ({ invoice_no: string } | { invoice_id: string }) & {
  /** Not more than what is still owed. */
  amount: number;
  /** How the money came, such as CASH. */
  channel?: string;
  reference?: string;
  paidAt?: string;
  note?: string;
};

export interface ApproveDraftParams {
  invoice_id: string;
  type?: "INVOICE";
}

export interface NextInvoiceNo {
  last_invoice_no: string | null;
  next_invoice_no: string;
}

export interface InvoiceResponse {
  _id: string;
  invoice_no: string;
  type: string;
  customer: InvoiceCustomer & { _id?: string; customer_no?: string };
  items: Omit<InvoiceItem, "name">[];
  total: number;
  tax_amount: number;
  net_amount: number;
  amount_due: number;
  amount_paid: number;
  currency?: string;
  status: InvoiceStatus;
  payment_status?: "UNPAID" | "PARTIAL" | "PAID";
  invoice_date?: string;
  due_date?: string;
  notes?: string;
  createdAt: string;
}
