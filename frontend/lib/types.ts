// Auth
export interface LoginRequest {
  email: string;
  password: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  language: string;
  business_name: string;
  business_type: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  phone?: string;
  language?: string;
  business_name: string;
  business_type: string;
  bank_balance?: number;
  petty_cash?: number;
}

// Dashboard
export interface DashboardAlert {
  type: "critical" | "warning" | null;
  message: string;
}

export interface RecentNews {
  id: number;
  title: string;
  category: string;
}

export interface PendingReceivable {
  id: number;
  source: string;
  amount: number;
  expected_date: string;
  status: string;
  is_due_today: boolean;
}

export interface DashboardSummary {
  business_name: string;
  bank_balance: number;
  petty_cash: number;
  total_cash: number;
  total_receivables: number;
  total_payables: number;
  net_cash_flow: number;
  daily_burn_rate: number;
  days_to_zero: number;
  upcoming_expenses_7d: number;
  expected_income_7d: number;
  alert: DashboardAlert | null;
  recent_news: RecentNews[];
  pending_receivable_notifications: PendingReceivable[];
}

export interface CashFlowProjection {
  date: string;
  projected_balance: number;
  inflows: number;
  outflows: number;
}

export interface CashFlowResponse {
  projections: CashFlowProjection[];
  zero_date: string | null;
}

// Actions
export interface ActionFactors {
  urgency: number;
  penalty_risk: number;
  operational_importance: number;
  cash_availability: number;
  flexibility: number;
}

export interface Action {
  id: number;
  name: string;
  amount: number;
  due_date: string;
  category: string;
  status: "pending" | "delayed" | "paid";
  obligation_score: number;
  priority_label: string;
  recommendation: string;
  reasoning: string;
  factors: ActionFactors;
}

export interface ActionsResponse {
  actions: Action[];
  total_pending: number;
  available_cash: number;
}

// Insights
export interface SmartSummary {
  deficit: number;
  days_to_zero: number;
  daily_burn_rate: number;
  total_recommendations: number;
  urgent_count: number;
  moderate_count: number;
}

export interface Insight {
  id: number;
  type: "action" | "warning" | "opportunity" | "critical";
  priority: "urgent" | "moderate" | "low";
  title: string;
  description: string;
  potential_savings: number | null;
  generated_at: string;
}

export interface InsightsResponse {
  smart_summary: SmartSummary;
  insights: Insight[];
}

// News
export interface NewsItem {
  id: number;
  title: string;
  description: string | null;
  category: string;
  severity: "info" | "warning" | "critical";
  source_url: string | null;
  published_at: string | null;
  time_ago: string;
}

export interface NewsResponse {
  news: NewsItem[];
}

// Entries
export interface Payable {
  id: number;
  user_id: number;
  name: string;
  amount: number;
  due_date: string;
  category: string;
  penalty_risk: number;
  operational_importance: number;
  flexibility: number;
  is_recurring: boolean;
  recurrence_interval: string | null;
  status: "pending" | "delayed" | "paid";
  created_at: string;
}

export interface PayableCreate {
  name: string;
  amount: number;
  due_date: string;
  category: string;
  penalty_risk?: number;
  operational_importance?: number;
  flexibility?: number;
  is_recurring: boolean;
  recurrence_interval?: string | null;
}

export interface Receivable {
  id: number;
  user_id: number;
  source: string;
  amount: number;
  expected_date: string;
  confidence: number;
  status: "pending" | "received" | "overdue";
  created_at: string;
}

export interface ReceivableCreate {
  source: string;
  amount: number;
  expected_date: string;
  confidence?: number;
}

export interface DailyExpense {
  id: number;
  user_id: number;
  description: string;
  amount: number;
  is_active: boolean;
}

export interface DailyExpenseCreate {
  description: string;
  amount: number;
}

// OCR
export interface Transaction {
  id: number;
  user_id: number;
  counterparty_name: string;
  transaction_type: "credit" | "debit";
  amount: number;
  balance_after: number;
  created_at: string;
}

export interface OCRUploadResponse {
  transactions_parsed: number;
  transactions: Transaction[];
  updated_balance: number;
}

export interface TransactionsResponse {
  transactions: Transaction[];
}
