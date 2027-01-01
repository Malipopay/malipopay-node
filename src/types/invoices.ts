export type InvoiceStatus =
  | "DRAFT"
  | "SENT"
  | "PAID"
  | "OVERDUE"
  | "CANCELLED";

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount?: number;
}

export interface CreateInvoiceParams {
  customer: string;
  items: InvoiceItem[];
  dueDate: string;
  currency: string;
  notes?: string;
  taxRate?: number;
}

export interface RecordPaymentParams {
  invoiceId: string;
  amount: number;
  reference?: string;
  method?: string;
}

export interface ApproveDraftParams {
  invoiceId: string;
}

export interface NextInvoiceNo {
  last_invoice_no: string | null;
  next_invoice_no: string;
}

export interface InvoiceResponse {
  _id: string;
  reference: string;
  customer: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  status: InvoiceStatus;
  dueDate: string;
  notes?: string;
  project: string;
  deleted: boolean;
  createdAt: string;
}
