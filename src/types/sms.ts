export interface SendSmsParams {
  sender: string;
  phoneNumber: string;
  message: string;
  provider?: string;
}

export interface SendBulkSmsParams {
  sender: string;
  phoneNumber: string[];
  message: string;
  provider?: string;
}

export interface ScheduleSmsParams {
  sender: string;
  phoneNumber: string[];
  message: string;
  date: string;
}

export interface SmsResponse {
  success: boolean;
  code: number;
  message: string;
  data?: unknown;
}
