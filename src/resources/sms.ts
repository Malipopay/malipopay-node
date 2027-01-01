import { withSkip } from "../filters";
import type { HttpClient } from "../http";
import type {
  SendSmsParams,
  SendBulkSmsParams,
  ScheduleSmsParams,
  SmsResponse,
} from "../types/sms";

export class Sms {
  constructor(private readonly http: HttpClient) {}

  async send(params: SendSmsParams): Promise<SmsResponse> {
    return this.http.post("/api/v1/sms", params);
  }

  async sendBulk(params: SendBulkSmsParams): Promise<SmsResponse> {
    return this.http.post("/api/v1/sms/bulk", params);
  }

  async schedule(params: ScheduleSmsParams): Promise<SmsResponse> {
    return this.http.post("/api/v1/sms/schedule", params);
  }

  async list(params?: Record<string, unknown>): Promise<SmsResponse> {
    return this.http.get("/api/v1/sms", withSkip(params));
  }

  async get(id: string): Promise<SmsResponse> {
    return this.http.get(`/api/v1/sms/${encodeURIComponent(id)}`);
  }

  async search(params: Record<string, unknown>): Promise<SmsResponse> {
    return this.http.get("/api/v1/sms/search", withSkip(params));
  }
}
