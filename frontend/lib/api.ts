import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  DashboardSummary,
  CashFlowResponse,
  ActionsResponse,
  InsightsResponse,
  NewsResponse,
  Payable,
  PayableCreate,
  Receivable,
  ReceivableCreate,
  DailyExpense,
  DailyExpenseCreate,
  OCRUploadResponse,
  TransactionsResponse,
} from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

class ApiClient {
  private getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("token");
  }

  private headers(extra?: Record<string, string>): Record<string, string> {
    const h: Record<string, string> = { ...extra };
    const token = this.getToken();
    if (token) h["Authorization"] = `Bearer ${token}`;
    return h;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${BASE_URL}/api/v1${path}`;
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...this.headers(options.headers as Record<string, string>),
      },
    });

    if (res.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
      throw new Error("Unauthorized");
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail || `Request failed: ${res.status}`);
    }

    return res.json();
  }

  // Auth
  async login(data: LoginRequest): Promise<LoginResponse> {
    const res = await this.request<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (typeof window !== "undefined") {
      localStorage.setItem("token", res.access_token);
      localStorage.setItem("user", JSON.stringify(res.user));
    }
    return res;
  }

  async register(data: RegisterRequest): Promise<LoginResponse> {
    const res = await this.request<LoginResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (typeof window !== "undefined") {
      localStorage.setItem("token", res.access_token);
      localStorage.setItem("user", JSON.stringify(res.user));
    }
    return res;
  }

  logout() {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
  }

  // Dashboard
  async getDashboardSummary(): Promise<DashboardSummary> {
    return this.request("/dashboard/summary");
  }

  async getCashflow(days = 7): Promise<CashFlowResponse> {
    return this.request(`/dashboard/cashflow?days=${days}`);
  }

  // Actions
  async getActions(): Promise<ActionsResponse> {
    return this.request("/actions");
  }

  async takeAction(id: number): Promise<DashboardSummary> {
    return this.request(`/actions/${id}/action-taken`, { method: "POST" });
  }

  async delayAction(id: number, days = 7): Promise<unknown> {
    return this.request(`/actions/${id}/delay`, {
      method: "POST",
      body: JSON.stringify({ delay_days: days }),
    });
  }

  // Insights
  async getInsights(): Promise<InsightsResponse> {
    return this.request("/insights");
  }

  async refreshInsights(): Promise<InsightsResponse> {
    return this.request("/insights/refresh", { method: "POST" });
  }

  async clearInsightsCache(): Promise<{ deleted_count: number }> {
    return this.request("/insights/cache", { method: "DELETE" });
  }

  // News
  async getNews(limit = 20): Promise<NewsResponse> {
    return this.request(`/news?limit=${limit}`);
  }

  async refreshNews(): Promise<{ new_items: number; total_items: number }> {
    return this.request("/news/refresh", { method: "POST" });
  }

  // Payables
  async getPayables(): Promise<{ payables: Payable[] }> {
    return this.request("/entries/payables");
  }

  async createPayable(data: PayableCreate): Promise<Payable> {
    return this.request("/entries/payables", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updatePayable(id: number, data: Partial<PayableCreate>): Promise<Payable> {
    return this.request(`/entries/payables/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deletePayable(id: number): Promise<void> {
    await this.request(`/entries/payables/${id}`, { method: "DELETE" });
  }

  // Receivables
  async getReceivables(): Promise<{ receivables: Receivable[] }> {
    return this.request("/entries/receivables");
  }

  async createReceivable(data: ReceivableCreate): Promise<Receivable> {
    return this.request("/entries/receivables", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateReceivable(id: number, data: Partial<ReceivableCreate>): Promise<Receivable> {
    return this.request(`/entries/receivables/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteReceivable(id: number): Promise<void> {
    await this.request(`/entries/receivables/${id}`, { method: "DELETE" });
  }

  async markReceived(id: number): Promise<DashboardSummary> {
    return this.request(`/entries/receivables/${id}/mark-received`, {
      method: "POST",
    });
  }

  async rescheduleReceivable(
    id: number,
    newDate: string,
    reduceConfidence = true
  ): Promise<Receivable> {
    return this.request(`/entries/receivables/${id}/reschedule`, {
      method: "POST",
      body: JSON.stringify({
        new_expected_date: newDate,
        reduce_confidence: reduceConfidence,
      }),
    });
  }

  // Daily Expenses
  async getDailyExpenses(): Promise<{
    daily_expenses: DailyExpense[];
    daily_burn_rate: number;
  }> {
    return this.request("/entries/daily-expenses");
  }

  async createDailyExpense(data: DailyExpenseCreate): Promise<DailyExpense> {
    return this.request("/entries/daily-expenses", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateDailyExpense(
    id: number,
    data: Partial<DailyExpenseCreate & { is_active: boolean }>
  ): Promise<DailyExpense> {
    return this.request(`/entries/daily-expenses/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteDailyExpense(id: number): Promise<void> {
    await this.request(`/entries/daily-expenses/${id}`, { method: "DELETE" });
  }

  // OCR
  async uploadOCR(file: File): Promise<OCRUploadResponse> {
    const formData = new FormData();
    formData.append("file", file);
    const token = this.getToken();
    const res = await fetch(`${BASE_URL}/api/v1/ocr/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail || "Upload failed");
    }
    return res.json();
  }

  // Transactions
  async getTransactions(limit = 50): Promise<TransactionsResponse> {
    return this.request(`/transactions?limit=${limit}`);
  }
}

export const api = new ApiClient();
