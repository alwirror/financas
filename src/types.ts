export type PaymentMethod = 'credit_card' | 'debit_card' | 'pix' | 'cash';

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  category: string;
  paymentMethod: PaymentMethod;
  cardId?: string;
  installments?: number;
  currentInstallment?: number;
}

export interface ReceiptItem {
  id: string;
  description: string;
  amount: number;
  isMine: boolean;
}

export interface Receipt {
  id: string;
  date: string;
  items: ReceiptItem[];
  total: number;
  paymentMethod: 'meu_cartao' | 'cartao_do_outro' | 'dinheiro';
  otherPersonName: string;
}

export interface Debt {
  id: string;
  personName: string;
  amount: number;
  description: string;
  date: string;
  status: 'pendente' | 'pago';
}

export interface CreditCard {
  id: string;
  owner: string;
  lastDigits: string;
  expiryDay: number;
  limit: number;
  brand: string;
  bank: string;
  color: string;
  isPaid?: boolean; // Added for tracking monthly payment
}

export interface DashboardData {
  bankBalance: number;
  cashBalance: number;
  totalIncome: number;
  totalExpenses: number;
  monthlyHistory: { month: string; income: number; expenses: number }[];
}
