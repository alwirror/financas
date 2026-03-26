import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { GoogleGenAI, Type } from "@google/genai";
import { supabase } from './lib/supabase';
import Login from './components/Login';
import { 
  PlusCircle, 
  ArrowUpCircle, 
  ArrowDownCircle, 
  CreditCard as CardIcon, 
  TrendingUp, 
  Calendar,
  User,
  Trash2,
  ChevronRight,
  Bell,
  Info,
  AlertCircle,
  X,
  LayoutDashboard,
  ReceiptText,
  CheckCircle2,
  FileText,
  BrainCircuit,
  Rocket
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency, cn } from './lib/utils';
import { Transaction, CreditCard as CreditCardType, Receipt, Debt } from './types';
import CardFilterWheel from './components/CardFilterWheel';

const COLORS = ['#10b981', '#ef4444', '#3b82f6', '#f59e0b', '#8b5cf6'];

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const queryClient = useQueryClient();

  const { data: txData, isLoading: isTxLoading } = useQuery({
    queryKey: ['transactions', session?.user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('transactions').select('*').order('date', { ascending: false });
      if (error) throw error;
      return data ? data.map(t => ({
        id: t.id,
        description: t.description,
        amount: Number(t.amount),
        type: t.type as 'income' | 'expense',
        date: t.date,
        category: t.category,
        paymentMethod: t.payment_method,
        cardId: t.card_id,
        installments: t.installments,
        currentInstallment: t.current_installment
      })) : [];
    },
    enabled: !!session?.user?.id,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const { data: cardsData, isLoading: isCardsLoading } = useQuery({
    queryKey: ['cards', session?.user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('credit_cards').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data ? data.map(c => ({
        id: c.id,
        brand: c.brand,
        lastDigits: c.last_digits,
        expiryDay: c.expiry_day,
        limit: Number(c.credit_limit),
        owner: c.owner,
        color: c.color,
        bank: c.bank,
        isPaid: c.is_paid
      })) : [];
    },
    enabled: !!session?.user?.id,
    staleTime: 1000 * 60 * 5,
  });

  const { data: debtsData, isLoading: isDebtsLoading } = useQuery({
    queryKey: ['debts', session?.user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('debts').select('*').order('date', { ascending: false });
      if (error) throw error;
      return data ? data.map(d => ({
        id: d.id,
        personName: d.person_name,
        amount: Number(d.amount),
        description: d.description,
        date: d.date,
        status: d.status as 'pendente' | 'pago'
      })) : [];
    },
    enabled: !!session?.user?.id,
    staleTime: 1000 * 60 * 5,
  });

  const { data: receiptsData, isLoading: isReceiptsLoading } = useQuery({
    queryKey: ['receipts', session?.user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('receipts').select('*, receipt_items(*)').order('date', { ascending: false });
      if (error) throw error;
      return data ? data.map(r => ({
        id: r.id,
        date: r.date,
        total: Number(r.total),
        paymentMethod: r.payment_method,
        otherPersonName: r.other_person_name,
        items: r.receipt_items.map((i: any) => ({
          id: i.id,
          description: i.description,
          amount: Number(i.amount),
          isMine: i.is_mine
        }))
      })) : [];
    },
    enabled: !!session?.user?.id,
    staleTime: 1000 * 60 * 5,
  });

  const transactions = txData || [];
  const cards = cardsData || [];
  const debts = debtsData || [];
  const receipts = receiptsData || [];

  const setTransactions = (updater: any) => {
    queryClient.setQueryData(['transactions', session?.user?.id], (old: any) => 
      typeof updater === 'function' ? updater(old || []) : updater
    );
  };

  const setCards = (updater: any) => {
    queryClient.setQueryData(['cards', session?.user?.id], (old: any) => 
      typeof updater === 'function' ? updater(old || []) : updater
    );
  };

  const setDebts = (updater: any) => {
    queryClient.setQueryData(['debts', session?.user?.id], (old: any) => 
      typeof updater === 'function' ? updater(old || []) : updater
    );
  };

  const setReceipts = (updater: any) => {
    queryClient.setQueryData(['receipts', session?.user?.id], (old: any) => 
      typeof updater === 'function' ? updater(old || []) : updater
    );
  };

  const [activeTab, setActiveTab] = useState<'dashboard' | 'transactions' | 'cards' | 'profile' | 'receipts' | 'debts'>('dashboard');
  const tabs: ('dashboard' | 'transactions' | 'cards' | 'profile' | 'receipts' | 'debts')[] = ['dashboard', 'transactions', 'cards', 'profile', 'receipts', 'debts'];

  const handleSwipe = (direction: number) => {
    const currentIndex = tabs.indexOf(activeTab);
    let nextIndex = currentIndex + direction;
    if (nextIndex >= 0 && nextIndex < tabs.length) {
      setActiveTab(tabs[nextIndex]);
    }
  };
  const [formType, setFormType] = useState<'income' | 'expense'>('expense');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showQuickEntry, setShowQuickEntry] = useState(false);
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [showAddDebtModal, setShowAddDebtModal] = useState(false);
  const [showAIAssistantModal, setShowAIAssistantModal] = useState(false);
  const [isWalletHovered, setIsWalletHovered] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isFetchingColor, setIsFetchingColor] = useState(false);
  const [isGeneratingMessage, setIsGeneratingMessage] = useState(false);
  const [isGeneratingAdvice, setIsGeneratingAdvice] = useState(false);
  const [generatedMessage, setGeneratedMessage] = useState('');
  const [aiAdvice, setAiAdvice] = useState('');
  const [newDebtData, setNewDebtData] = useState({
    personName: '',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    pixKey: ''
  });
  const [newCardData, setNewCardData] = useState({
    brand: 'Visa',
    bank: '',
    lastDigits: '',
    expiryDay: 15,
    limit: '',
    owner: '',
    color: '#3b82f6'
  });
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    type: 'all',
    cardId: 'all'
  });
  const [cardFilter, setCardFilter] = useState<'Todos' | 'Visa' | 'Mastercard'>('Todos');

  const getCardInfo = (cardId?: string) => {
    if (!cardId) return null;
    return cards.find(c => c.id === cardId);
  };

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'credit_card': return 'Cartão de Crédito';
      case 'debit_card': return 'Cartão de Débito';
      case 'pix': return 'Pix';
      case 'cash': return 'Dinheiro';
      default: return method;
    }
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!session?.user?.id) return;
    
    // Mock receipt data - in a real app, this would come from the uploaded file
    const mockReceipt = {
      date: new Date().toISOString().split('T')[0],
      total: 150.00,
      paymentMethod: 'meu_cartao',
      otherPersonName: 'João',
      items: [
        { description: 'Arroz', amount: 30.00, isMine: true },
        { description: 'Cerveja', amount: 50.00, isMine: false },
        { description: 'Pão', amount: 20.00, isMine: true },
        { description: 'Vinho', amount: 50.00, isMine: false },
      ]
    };

    try {
      const { data: receiptData, error: receiptError } = await supabase.from('receipts').insert([{
        user_id: session.user.id,
        date: mockReceipt.date,
        total: mockReceipt.total,
        payment_method: mockReceipt.paymentMethod,
        other_person_name: mockReceipt.otherPersonName
      }]).select().single();

      if (receiptError) throw receiptError;

      if (receiptData) {
        const itemsToInsert = mockReceipt.items.map(item => ({
          receipt_id: receiptData.id,
          description: item.description,
          amount: item.amount,
          is_mine: item.isMine
        }));

        const { data: itemsData, error: itemsError } = await supabase.from('receipt_items').insert(itemsToInsert).select();

        if (itemsError) throw itemsError;

        if (itemsData) {
          const newReceipt: Receipt = {
            id: receiptData.id,
            date: receiptData.date,
            total: Number(receiptData.total),
            paymentMethod: receiptData.payment_method,
            otherPersonName: receiptData.other_person_name,
            items: itemsData.map(i => ({
              id: i.id,
              description: i.description,
              amount: Number(i.amount),
              isMine: i.is_mine
            }))
          };
          setReceipts(prev => [...prev, newReceipt]);
        }
      }
    } catch (error) {
      console.error('Error adding receipt:', error);
    }
  };

  const handleToggleReceiptItem = async (receiptId: string, itemId: string, currentIsMine: boolean) => {
    try {
      const { error } = await supabase
        .from('receipt_items')
        .update({ is_mine: !currentIsMine })
        .eq('id', itemId);

      if (error) throw error;

      setReceipts(prev => prev.map(r => r.id === receiptId ? {
        ...r,
        items: r.items.map(i => i.id === itemId ? {...i, isMine: !currentIsMine} : i)
      } : r));
    } catch (error) {
      console.error('Error toggling receipt item:', error);
    }
  };

  const handleFinalizeReceipt = async (receipt: Receipt) => {
    if (!session?.user?.id) return;

    try {
      // 1. Create transactions for 'isMine' items
      const myItems = receipt.items.filter(i => i.isMine);
      const newTransactions = myItems.map(item => ({
        user_id: session.user.id,
        description: item.description,
        amount: item.amount,
        type: 'expense',
        date: receipt.date,
        category: 'Mercado'
      }));

      if (newTransactions.length > 0) {
        const { data: txData, error: txError } = await supabase.from('transactions').insert(newTransactions).select();
        if (txError) throw txError;
        
        if (txData) {
          setTransactions(prev => [...prev, ...txData.map(t => ({
            id: t.id,
            description: t.description,
            amount: Number(t.amount),
            type: t.type as 'income' | 'expense',
            date: t.date,
            category: t.category,
            paymentMethod: t.payment_method,
            cardId: t.card_id,
            installments: t.installments,
            currentInstallment: t.current_installment
          }))]);
        }
      }

      // 2. Create debt if payment method is 'meu_cartao'
      if (receipt.paymentMethod === 'meu_cartao') {
        const debtAmount = receipt.items.filter(i => !i.isMine).reduce((acc, i) => acc + i.amount, 0);
        if (debtAmount > 0) {
          const { data: debtData, error: debtError } = await supabase.from('debts').insert([{
            user_id: session.user.id,
            person_name: receipt.otherPersonName,
            amount: debtAmount,
            description: `Compra de mercado em ${receipt.date}`,
            date: receipt.date,
            status: 'pendente'
          }]).select().single();

          if (debtError) throw debtError;

          if (debtData) {
            setDebts(prev => [...prev, {
              id: debtData.id,
              personName: debtData.person_name,
              amount: Number(debtData.amount),
              description: debtData.description,
              date: debtData.date,
              status: debtData.status as 'pendente' | 'pago'
            }]);
          }
        }
      }

      // 3. Delete the receipt (and its items via cascade)
      const { error: deleteError } = await supabase.from('receipts').delete().eq('id', receipt.id);
      if (deleteError) throw deleteError;

      setReceipts(prev => prev.filter(r => r.id !== receipt.id));

    } catch (error) {
      console.error('Error finalizing receipt:', error);
    }
  };

  const calculateLastInstallmentDate = (startDate: string, installments: number, cardId?: string) => {
    const card = getCardInfo(cardId);
    const date = new Date(startDate + 'T00:00:00');
    const transactionDay = date.getDate();
    
    if (card) {
      // Se a compra foi feita perto do vencimento (ex: 7 dias antes), a primeira parcela cai no próximo mês
      // Caso contrário, cai no mês atual
      const closingDay = card.expiryDay - 7;
      const startMonthOffset = transactionDay > closingDay ? 1 : 0;
      
      date.setDate(card.expiryDay);
      date.setMonth(date.getMonth() + startMonthOffset + (installments - 1));
    } else {
      date.setMonth(date.getMonth() + (installments - 1));
    }
    
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  };

  // Totals
  const totals = useMemo(() => {
    const today = new Date('2026-03-25T00:00:00');
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();

    // Income
    const bankIncome = transactions.filter(t => t.type === 'income' && t.paymentMethod !== 'cash').reduce((acc, t) => acc + t.amount, 0);
    const cashIncome = transactions.filter(t => t.type === 'income' && t.paymentMethod === 'cash').reduce((acc, t) => acc + t.amount, 0);
    
    // Expenses
    const cashExpenses = transactions.filter(t => t.type === 'expense' && t.paymentMethod === 'cash').reduce((acc, t) => acc + t.amount, 0);
    
    // Bank Expenses (Debit + Pix + Due Credit Card)
    const bankExpenses = transactions.filter(t => t.type === 'expense' && (t.paymentMethod === 'debit_card' || t.paymentMethod === 'pix')).reduce((acc, t) => acc + t.amount, 0);
    
    const dueCardExpenses = transactions.filter(t => t.type === 'expense' && t.paymentMethod === 'credit_card').reduce((acc, t) => {
      if (!t.installments || t.installments <= 1) {
        // One-time payment: check if it belongs to the current billing cycle
        const card = getCardInfo(t.cardId);
        if (!card) return acc;
        
        const transDate = new Date(t.date + 'T00:00:00');
        const closingDay = card.expiryDay - 7;
        
        // If transaction is after closing day, it goes to next month
        const billMonth = transDate.getDate() > closingDay ? transDate.getMonth() + 1 : transDate.getMonth();
        const billYear = transDate.getFullYear() + (billMonth > 11 ? 1 : 0);
        const normalizedBillMonth = billMonth % 12;

        if (normalizedBillMonth === currentMonth && billYear === currentYear) {
          return acc + t.amount;
        }
        return acc;
      } else {
        // Installments: calculate which installment falls in the current month
        const card = getCardInfo(t.cardId);
        if (!card) return acc;

        const transDate = new Date(t.date + 'T00:00:00');
        const closingDay = card.expiryDay - 7;
        const startMonthOffset = transDate.getDate() > closingDay ? 1 : 0;
        
        const firstInstallmentMonth = transDate.getMonth() + startMonthOffset;
        const firstInstallmentYear = transDate.getFullYear() + Math.floor(firstInstallmentMonth / 12);
        const normalizedFirstMonth = firstInstallmentMonth % 12;

        // Check if current month is within the installment range
        const monthsDiff = (currentYear - firstInstallmentYear) * 12 + (currentMonth - normalizedFirstMonth);
        
        if (monthsDiff >= 0 && monthsDiff < t.installments) {
          return acc + t.amount;
        }
        return acc;
      }
    }, 0);
    
    const totalCardDebt = transactions.filter(t => t.type === 'expense' && t.paymentMethod === 'credit_card').reduce((acc, t) => {
      if (t.installments && t.installments > 1) {
        const remaining = t.installments - (t.currentInstallment || 1);
        return acc + (t.amount * (remaining + 1));
      }
      return acc + t.amount;
    }, 0);
    
    return { 
      bankBalance: bankIncome - bankExpenses - dueCardExpenses,
      cashBalance: cashIncome - cashExpenses,
      totalIncome: bankIncome + cashIncome,
      totalExpenses: bankExpenses + dueCardExpenses + cashExpenses,
      creditCardDebt: totalCardDebt
    };
  }, [transactions, cards]);

  // Chart Data
  const chartData = useMemo(() => {
    return [
      { name: 'Entradas', value: totals.totalIncome, color: '#10b981' },
      { name: 'Saídas', value: totals.totalExpenses, color: '#ef4444' },
    ];
  }, [totals]);

  // Pie Chart Data (Expenses by Card) for current month
  const pieData = useMemo(() => {
    const cardExpenses: Record<string, number> = {};
    const today = new Date('2026-03-25T00:00:00');
    const currentYearMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    
    transactions
      .filter(t => t.type === 'expense' && t.date.startsWith(currentYearMonth))
      .forEach(t => {
        const card = getCardInfo(t.cardId);
        const name = card ? `${card.brand} (**** ${card.lastDigits})` : 'Dinheiro / Outros';
        cardExpenses[name] = (cardExpenses[name] || 0) + t.amount;
      });

    return Object.entries(cardExpenses).map(([name, value]) => ({ name, value }));
  }, [transactions, cards]);

  // Category Pie Chart Data for current month
  const categoryPieData = useMemo(() => {
    const categoryExpenses: Record<string, number> = {};
    const today = new Date('2026-03-25T00:00:00');
    const currentYearMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    
    transactions
      .filter(t => t.type === 'expense' && t.date.startsWith(currentYearMonth))
      .forEach(t => {
        categoryExpenses[t.category] = (categoryExpenses[t.category] || 0) + t.amount;
      });

    return Object.entries(categoryExpenses).map(([name, value]) => ({ name, value }));
  }, [transactions]);

  // History Data (Last 6 Months)
  const historyData = useMemo(() => {
    const months = [];
    const today = new Date('2026-03-25T00:00:00');
    
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthName = d.toLocaleDateString('pt-BR', { month: 'short' });
      const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      
      const income = transactions
        .filter(t => t.type === 'income' && t.date.startsWith(yearMonth))
        .reduce((acc, t) => acc + t.amount, 0);
        
      const expenses = transactions
        .filter(t => t.type === 'expense' && t.date.startsWith(yearMonth))
        .reduce((acc, t) => acc + t.amount, 0);
        
      months.push({ name: monthName, Entradas: income, Saídas: expenses });
    }
    return months;
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const dateMatch = (!filters.startDate || t.date >= filters.startDate) &&
                        (!filters.endDate || t.date <= filters.endDate);
      const typeMatch = filters.type === 'all' || t.type === filters.type;
      const cardMatch = filters.cardId === 'all' || 
                        (filters.cardId === 'none' && !t.cardId) || 
                        t.cardId === filters.cardId;
      return dateMatch && typeMatch && cardMatch;
    });
  }, [transactions, filters]);

  const addTransaction = async (t: Omit<Transaction, 'id'>) => {
    if (!session?.user?.id) return;
    
    try {
      const { data, error } = await supabase.from('transactions').insert([{
        user_id: session.user.id,
        description: t.description,
        amount: t.amount,
        type: t.type,
        date: t.date,
        category: t.category,
        payment_method: t.paymentMethod,
        card_id: t.cardId,
        installments: t.installments,
        current_installment: t.currentInstallment
      }]).select().single();

      if (error) throw error;

      if (data) {
        setTransactions(prev => [{
          id: data.id,
          description: data.description,
          amount: Number(data.amount),
          type: data.type as 'income' | 'expense',
          date: data.date,
          category: data.category,
          paymentMethod: data.payment_method,
          cardId: data.card_id,
          installments: data.installments,
          currentInstallment: data.current_installment
        }, ...prev]);
      }
    } catch (error) {
      console.error('Error adding transaction:', error);
    }
  };

  const handleAddCard = async () => {
    if (!session?.user?.id) return;
    
    setIsFetchingColor(true);
    let cardColor = '#3b82f6';

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Qual é a cor principal (hexadecimal) da marca do banco "${newCardData.bank}"? Responda apenas o código hex, por exemplo: #FF0000. Se não souber, responda #3b82f6.`,
      });
      
      const hexMatch = response.text?.match(/#[0-9A-Fa-f]{6}/);
      if (hexMatch) {
        cardColor = hexMatch[0];
      }
    } catch (error) {
      console.error("Erro ao buscar cor do banco:", error);
    }

    setIsFetchingColor(false);
    
    try {
      const { data, error } = await supabase.from('credit_cards').insert([{
        user_id: session.user.id,
        brand: newCardData.brand,
        last_digits: newCardData.lastDigits,
        expiry_day: newCardData.expiryDay,
        credit_limit: Number(newCardData.limit) || 0,
        owner: newCardData.owner,
        color: cardColor,
        bank: newCardData.bank,
        is_paid: false
      }]).select().single();

      if (error) throw error;

      if (data) {
        setIsSuccess(true);
        setTimeout(() => {
          setCards(prev => [{
            id: data.id,
            brand: data.brand,
            lastDigits: data.last_digits,
            expiryDay: data.expiry_day,
            limit: Number(data.credit_limit),
            owner: data.owner,
            color: data.color,
            bank: data.bank,
            isPaid: data.is_paid
          }, ...prev]);
          setShowAddCardModal(false);
          setIsSuccess(false);
          setNewCardData({
            brand: 'Visa',
            bank: '',
            lastDigits: '',
            expiryDay: 15,
            limit: '',
            owner: '',
            color: '#3b82f6'
          });
        }, 1500);
      }
    } catch (error) {
      console.error('Error adding card:', error);
    }
  };

  const handleGenerateMessage = async () => {
    if (!newDebtData.personName || !newDebtData.amount || !newDebtData.pixKey) return;
    setIsGeneratingMessage(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Crie uma mensagem amigável de cobrança para ${newDebtData.personName} que me deve R$ ${newDebtData.amount} referente a "${newDebtData.description}". A data combinada ou da dívida é ${newDebtData.date}. A mensagem deve ser educada, descontraída e incluir minha chave Pix no final: ${newDebtData.pixKey}. Não use placeholders, gere o texto pronto para enviar.`,
      });
      setGeneratedMessage(response.text || '');
    } catch (error) {
      console.error("Erro ao gerar mensagem:", error);
      setGeneratedMessage(`Oi ${newDebtData.personName}! Tudo bem? Passando pra lembrar do valor de R$ ${newDebtData.amount} referente a ${newDebtData.description}. Quando puder, me envia no Pix: ${newDebtData.pixKey}. Valeu!`);
    }
    setIsGeneratingMessage(false);
  };

  const handleAddDebt = async () => {
    if (!session?.user?.id) return;
    
    try {
      const { data, error } = await supabase.from('debts').insert([{
        user_id: session.user.id,
        person_name: newDebtData.personName,
        amount: Number(newDebtData.amount),
        description: newDebtData.description,
        date: newDebtData.date,
        status: 'pendente'
      }]).select().single();

      if (error) throw error;

      if (data) {
        const newDebt: Debt = {
          id: data.id,
          personName: data.person_name,
          amount: Number(data.amount),
          description: data.description,
          date: data.date,
          status: data.status as 'pendente' | 'pago'
        };
        setDebts(prev => [...prev, newDebt]);
        setShowAddDebtModal(false);
        setNewDebtData({
          personName: '',
          amount: '',
          description: '',
          date: new Date().toISOString().split('T')[0],
          pixKey: ''
        });
        setGeneratedMessage('');
      }
    } catch (error) {
      console.error('Error adding debt:', error);
    }
  };

  const handleGenerateAdvice = async () => {
    setIsGeneratingAdvice(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const prompt = `Você é um mentor financeiro e especialista em tráfego pago e marketing digital (nível top player do mercado).
      Aqui estão os dados financeiros atuais do usuário:
      - Entradas: R$ ${totals.income}
      - Saídas: R$ ${totals.expenses}
      - Saldo em Conta: R$ ${totals.bankBalance}
      - Saldo em Dinheiro: R$ ${totals.cashBalance}

      Sua missão é fazer esse usuário virar uma MÁQUINA DE FAZER DINHEIRO com anúncios online e vendas, para que ele nunca fique com saldo baixo.

      Por favor, forneça:
      1. Uma análise rápida e agressiva (mas construtiva) do perfil financeiro dele.
      2. Uma dica de ouro para economizar ou otimizar o caixa para investir em tráfego.
      3. 3 Nichos altamente lucrativos e EM ALTA no momento para rodar campanhas de tráfego pago (Facebook Ads, TikTok Ads, Google Ads). Para cada nicho, dê um exemplo de "oferta irresistível" ou ângulo de campanha impossível de ignorar.

      Responda em português, com formatação clara (use quebras de linha e emojis), tom motivacional, direto e focado em ROI (Retorno sobre Investimento).`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });
      setAiAdvice(response.text || '');
    } catch (error) {
      console.error("Erro ao gerar conselho:", error);
      setAiAdvice("Erro ao conectar com o mentor IA. Tente novamente mais tarde.");
    }
    setIsGeneratingAdvice(false);
  };

  const notifications = useMemo(() => {
    const today = new Date('2026-03-25T00:00:00');
    const list: { id: string, title: string, message: string, type: 'info' | 'alert', date: string }[] = [];

    cards.forEach(card => {
      // Closing Day (7 days before expiry)
      const closingDay = card.expiryDay - 7;
      
      // Helper to get closing date for a specific month/year
      const getClosingDate = (year: number, month: number) => {
        const d = new Date(year, month, closingDay);
        return d;
      };

      // Find the "relevant" closing date (the one that is upcoming)
      let targetClosing = getClosingDate(today.getFullYear(), today.getMonth());
      if (today > targetClosing) {
        targetClosing = getClosingDate(today.getFullYear(), today.getMonth() + 1);
      }

      // Calculate bill amount for the cycle ending at targetClosing
      const cycleStart = new Date(targetClosing.getFullYear(), targetClosing.getMonth() - 1, closingDay);
      
      const billTransactions = transactions.filter(t => 
        t.cardId === card.id && 
        t.type === 'expense' &&
        new Date(t.date + 'T00:00:00') > cycleStart &&
        new Date(t.date + 'T00:00:00') <= targetClosing
      );
      
      const billTotal = billTransactions.reduce((acc, t) => acc + t.amount, 0);

      // Alert 3 days before closing
      const diffClosing = Math.ceil((targetClosing.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffClosing > 0 && diffClosing <= 3) {
        list.push({
          id: `closing-${card.id}`,
          title: 'Fatura Fechando',
          message: `A fatura do seu ${card.brand} (**** ${card.lastDigits}) fecha em ${diffClosing} dias. Valor parcial: ${formatCurrency(billTotal)}`,
          type: 'info',
          date: targetClosing.toISOString()
        });
      }

      // Alert 5 days before expiry
      const targetExpiry = new Date(targetClosing.getFullYear(), targetClosing.getMonth(), card.expiryDay);
      const diffExpiry = Math.ceil((targetExpiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      
      if (diffExpiry > 0 && diffExpiry <= 5) {
        list.push({
          id: `expiry-${card.id}`,
          title: 'Vencimento Próximo',
          message: `A fatura do seu ${card.brand} (**** ${card.lastDigits}) vence em ${diffExpiry} dias. Valor: ${formatCurrency(billTotal)}`,
          type: 'alert',
          date: targetExpiry.toISOString()
        });
      }
    });

    return list;
  }, [cards, transactions]);

  const isDataLoading = isTxLoading || isCardsLoading || isDebtsLoading || isReceiptsLoading;

  if (!isAuthReady || (session && isDataLoading)) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-white/10 border-t-white rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!session) {
    return <Login onLogin={() => {}} />;
  }

  return (
    <div className="min-h-screen text-white font-sans selection:bg-white/20 pb-24 md:pb-0">
      <AnimatePresence>
        {showAddCardModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddCardModal(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 40 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 40 }}
              className="relative w-full max-w-lg z-10"
            >
              <div className="glass-dark p-6 md:p-10 rounded-[3rem] border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.5)] space-y-8 max-h-[90vh] overflow-y-auto custom-scrollbar">
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="text-3xl font-black tracking-tighter">Novo Cartão</h2>
                    <p className="text-white/40 text-xs font-medium mt-1">Identifique seus cartões facilmente</p>
                  </div>
                  <button onClick={() => setShowAddCardModal(false)} className="p-3 hover:bg-white/10 rounded-full transition-colors text-white/40 hover:text-white">
                    <X size={28} />
                  </button>
                </div>

                {/* Card Preview */}
                <div className="relative group perspective-1000">
                  <motion.div 
                    whileHover={{ rotateY: 5, rotateX: -5 }}
                    className="relative overflow-hidden glass text-white p-8 rounded-[2.5rem] shadow-2xl min-h-[220px] flex flex-col justify-between border border-white/20 bg-gradient-to-br from-white/20 via-white/5 to-transparent transition-all duration-500"
                  >
                    <div className="flex justify-between items-start relative z-10">
                      <div className="p-4 bg-white/10 rounded-2xl backdrop-blur-md border border-white/10">
                        <CardIcon size={32} className="text-white" />
                      </div>
                      <div className="text-right">
                        <span className="text-3xl font-black italic tracking-tighter text-white block drop-shadow-lg">
                          {newCardData.brand || 'Bandeira'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="relative z-10 mt-8">
                      <div className="flex gap-4 mb-6">
                        <div className="w-12 h-9 bg-gradient-to-br from-amber-400 to-amber-600 rounded-lg shadow-inner opacity-80" />
                        <div className="flex-1">
                          <p className="text-2xl tracking-[0.3em] font-mono font-bold text-white drop-shadow-md">
                            •••• •••• •••• {newCardData.lastDigits || '0000'}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-[9px] font-black uppercase opacity-50 mb-1 tracking-widest">Dono do Cartão</p>
                          <p className="font-bold tracking-tight text-sm uppercase drop-shadow-sm">{newCardData.owner || 'NOME NO CARTÃO'}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] font-black uppercase opacity-50 mb-1 tracking-widest">Limite Disponível</p>
                          <p className="font-black text-xl tabular-nums drop-shadow-sm">
                            {formatCurrency(Number(newCardData.limit) || 0)}
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    {/* Decorative elements */}
                    <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full blur-[60px] group-hover:bg-white/10 transition-colors"></div>
                    <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none"></div>
                  </motion.div>
                </div>

                {/* Form */}
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase text-white/40 tracking-widest ml-4">Bandeira</label>
                      <div className="relative">
                        <select 
                          value={newCardData.brand}
                          onChange={(e) => setNewCardData({...newCardData, brand: e.target.value})}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20 appearance-none font-bold"
                        >
                          <option value="Visa" className="bg-zinc-900">Visa</option>
                          <option value="Mastercard" className="bg-zinc-900">Mastercard</option>
                          <option value="Elo" className="bg-zinc-900">Elo</option>
                          <option value="Amex" className="bg-zinc-900">Amex</option>
                          <option value="Nubank" className="bg-zinc-900">Nubank</option>
                          <option value="Inter" className="bg-zinc-900">Inter</option>
                          <option value="Outro" className="bg-zinc-900">Outro</option>
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white/20">
                          <ChevronRight size={20} className="rotate-90" />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase text-white/40 tracking-widest ml-4">Últimos 4 Dígitos</label>
                      <input 
                        type="text"
                        maxLength={4}
                        placeholder="0000"
                        value={newCardData.lastDigits}
                        onChange={(e) => setNewCardData({...newCardData, lastDigits: e.target.value.replace(/\D/g, '')})}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20 font-mono font-bold text-lg tracking-widest"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase text-white/40 tracking-widest ml-4">Limite Total</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 font-bold">R$</span>
                        <input 
                          type="number"
                          placeholder="0.00"
                          value={newCardData.limit}
                          onChange={(e) => setNewCardData({...newCardData, limit: e.target.value})}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 pl-12 text-white focus:outline-none focus:ring-2 focus:ring-white/20 font-bold"
                        />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase text-white/40 tracking-widest ml-4">Dia Vencimento</label>
                      <input 
                        type="number"
                        min={1}
                        max={31}
                        value={newCardData.expiryDay}
                        onChange={(e) => setNewCardData({...newCardData, expiryDay: Number(e.target.value)})}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20 font-bold"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase text-white/40 tracking-widest ml-4">Nome no Cartão</label>
                    <input 
                      type="text"
                      placeholder="EX: JOÃO SILVA"
                      value={newCardData.owner}
                      onChange={(e) => setNewCardData({...newCardData, owner: e.target.value.toUpperCase()})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20 font-bold uppercase"
                    />
                  </div>
                </div>

                <button 
                  onClick={handleAddCard}
                  disabled={isSuccess}
                  className={cn(
                    "w-full py-6 rounded-3xl font-black uppercase tracking-widest transition-all shadow-xl flex items-center justify-center gap-3",
                    isSuccess 
                      ? "bg-emerald-500 text-white" 
                      : "bg-white text-black hover:scale-[1.02] active:scale-95"
                  )}
                >
                  {isSuccess ? (
                    <>
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 200, damping: 10 }}
                      >
                        <CheckCircle2 size={24} />
                      </motion.div>
                      <span>Cartão Salvo!</span>
                    </>
                  ) : (
                    'Salvar Cartão'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Entry FAB */}
      <div className="fixed bottom-24 right-6 z-[60] md:bottom-8 md:right-8">
        {!showQuickEntry && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute -top-24 right-0 glass-dark px-4 py-2 rounded-2xl border border-white/10 shadow-2xl flex flex-col items-end"
          >
            <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Conta / Dinheiro</span>
            <span className="text-sm font-black text-emerald-400 tabular-nums">{formatCurrency(totals.bankBalance)} / {formatCurrency(totals.cashBalance)}</span>
          </motion.div>
        )}
        <button
          onClick={() => setShowQuickEntry(!showQuickEntry)}
          className={cn(
            "w-16 h-16 rounded-full flex items-center justify-center shadow-2xl transition-all duration-500 active:scale-90 group",
            showQuickEntry ? "bg-rose-500 rotate-45" : "bg-white text-black hover:scale-110"
          )}
        >
          <PlusCircle size={32} className={cn("transition-transform", showQuickEntry ? "text-white" : "text-black")} />
          {!showQuickEntry && (
            <span className="absolute -top-12 right-0 bg-white text-black text-[10px] font-black px-3 py-1.5 rounded-full shadow-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap uppercase tracking-widest">
              Novo Lançamento
            </span>
          )}
        </button>
      </div>

      <AnimatePresence>
        {showQuickEntry && (
          <React.Fragment>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowQuickEntry(false)}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[55]"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="fixed left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 md:absolute md:left-auto md:translate-x-0 md:top-auto md:bottom-20 md:right-0 md:translate-y-0 w-[90vw] max-w-md glass-dark rounded-[3rem] p-8 shadow-2xl border border-white/10 overflow-hidden z-[60]"
              >
              <div className="relative z-10">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-black tracking-tighter">Novo Lançamento</h3>
                  <div className="flex items-center gap-4">
                    <div className="flex gap-2 p-1 bg-white/5 rounded-2xl">
                      <button
                        type="button"
                        onClick={() => setFormType('expense')}
                        className={cn(
                          "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                          formType === 'expense' ? "bg-rose-500 text-white shadow-lg shadow-rose-500/20" : "text-white/40 hover:text-white"
                        )}
                      >
                        Gasto
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormType('income')}
                        className={cn(
                          "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                          formType === 'income' ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20" : "text-white/40 hover:text-white"
                        )}
                      >
                        Saldo
                      </button>
                    </div>
                    <button 
                      onClick={() => setShowQuickEntry(false)}
                      className="p-2 bg-white/5 rounded-full text-white/40 hover:text-white transition-colors"
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>
                <form className="space-y-4" onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const installments = Number(formData.get('installments')) || 1;
                  const currentInstallment = Number(formData.get('currentInstallment')) || 1;
                  
                  addTransaction({
                    description: formData.get('desc') as string,
                    amount: Number(formData.get('amount')),
                    type: formType,
                    category: formData.get('category') as string,
                    paymentMethod: formData.get('paymentMethod') as any || 'cash',
                    cardId: formData.get('cardId') as string || undefined,
                    installments: installments > 1 ? installments : undefined,
                    currentInstallment: installments > 1 ? currentInstallment : undefined,
                    date: new Date().toISOString().split('T')[0]
                  });
                  setShowQuickEntry(false);
                  (e.target as HTMLFormElement).reset();
                }}>
                  <div className="flex gap-2 p-1 bg-white/5 rounded-2xl mb-4">
                    <button
                      type="button"
                      onClick={() => setFormType('expense')}
                      className={cn(
                        "flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                        formType === 'expense' ? "bg-rose-500 text-white shadow-lg shadow-rose-500/20" : "text-white/40 hover:text-white"
                      )}
                    >
                      Saída
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormType('income')}
                      className={cn(
                        "flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                        formType === 'income' ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20" : "text-white/40 hover:text-white"
                      )}
                    >
                      Entrada / Venda
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <input name="desc" placeholder="Descrição (ex: Aluguel, Salário, Venda)" required className="bg-white/5 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 ring-white/20 transition-all placeholder:text-white/20 text-sm font-medium" />
                    <input name="amount" type="number" step="0.01" placeholder="Valor (R$)" required className="bg-white/5 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 ring-white/20 transition-all placeholder:text-white/20 text-sm font-medium" />
                    
                    <select name="paymentMethod" className="bg-white/5 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 ring-white/20 transition-all text-sm font-medium appearance-none">
                      <option value="pix" className="bg-[#0a0a0a]">Pix</option>
                      <option value="cash" className="bg-[#0a0a0a]">Dinheiro</option>
                      <option value="credit_card" className="bg-[#0a0a0a]">Cartão de Crédito</option>
                      <option value="debit_card" className="bg-[#0a0a0a]">Cartão de Débito</option>
                    </select>
                    
                    {formType === 'expense' && (
                      <select name="cardId" className="bg-white/5 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 ring-white/20 transition-all text-sm font-medium appearance-none">
                        <option value="" className="bg-[#0a0a0a]">Selecione o Cartão (se aplicável)</option>
                        {cards.map(card => (
                          <option key={card.id} value={card.id} className="bg-[#0a0a0a]">
                            {card.brand} (**** {card.lastDigits})
                          </option>
                        ))}
                      </select>
                    )}

                    <input name="category" placeholder="Categoria (ex: Lazer, Alimentação, Vendas)" className="bg-white/5 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 ring-white/20 transition-all placeholder:text-white/20 text-sm font-medium" />

                    {formType === 'expense' && (
                      <div className="grid grid-cols-2 gap-4">
                        <input name="installments" type="number" placeholder="Total Parc." className="bg-white/5 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 ring-white/20 transition-all placeholder:text-white/20 text-sm font-medium" />
                        <input name="currentInstallment" type="number" placeholder="Parc. Atual" className="bg-white/5 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 ring-white/20 transition-all placeholder:text-white/20 text-sm font-medium" />
                      </div>
                    )}
                  </div>

                  <button type="submit" className={cn(
                    "w-full rounded-2xl font-black py-5 mt-4 transition-all shadow-2xl active:scale-95 text-sm uppercase tracking-widest",
                    formType === 'expense' ? "bg-rose-500 text-white shadow-rose-500/20" : "bg-emerald-500 text-white shadow-emerald-500/20"
                  )}>
                    {formType === 'expense' ? 'Lançar Gasto' : 'Adicionar Entrada / Venda'}
                  </button>
                </form>
              </div>
              <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-white/5 rounded-full blur-[100px]"></div>
            </motion.div>
          </React.Fragment>
        )}
      </AnimatePresence>

      {/* Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 md:top-0 md:bottom-0 md:w-24 glass-dark z-50 flex md:flex-col items-center justify-around md:justify-center gap-8 p-6 md:p-0 border-t border-white/5 md:border-t-0 md:border-r">
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={cn(
            "p-4 rounded-2xl transition-all duration-300 active:scale-90", 
            activeTab === 'dashboard' ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.3)]" : "text-white/40 hover:text-white hover:bg-white/5"
          )}
        >
          <LayoutDashboard size={24} />
        </button>
        <button 
          onClick={() => setActiveTab('transactions')}
          className={cn(
            "p-4 rounded-2xl transition-all duration-300 active:scale-90", 
            activeTab === 'transactions' ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.3)]" : "text-white/40 hover:text-white hover:bg-white/5"
          )}
        >
          <ReceiptText size={24} />
        </button>
        <div className="w-12 h-12 md:hidden"></div> {/* Spacer for mobile FAB */}
        <button 
          onClick={() => setActiveTab('cards')}
          className={cn(
            "p-4 rounded-2xl transition-all duration-300 active:scale-90", 
            activeTab === 'cards' ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.3)]" : "text-white/40 hover:text-white hover:bg-white/5"
          )}
        >
          <CardIcon size={24} />
        </button>
        <button 
          onClick={() => setActiveTab('receipts')}
          className={cn(
            "p-4 rounded-2xl transition-all duration-300 active:scale-90", 
            activeTab === 'receipts' ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.3)]" : "text-white/40 hover:text-white hover:bg-white/5"
          )}
        >
          <FileText size={24} />
        </button>
        <button 
          onClick={() => setActiveTab('debts')}
          className={cn(
            "p-4 rounded-2xl transition-all duration-300 active:scale-90", 
            activeTab === 'debts' ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.3)]" : "text-white/40 hover:text-white hover:bg-white/5"
          )}
        >
          <AlertCircle size={24} />
        </button>
        <button 
          onClick={() => setActiveTab('profile')}
          className={cn(
            "p-4 rounded-2xl transition-all duration-300 active:scale-90", 
            activeTab === 'profile' ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.3)]" : "text-white/40 hover:text-white hover:bg-white/5"
          )}
        >
          <User size={24} />
        </button>
      </nav>

      <main className="pb-32 pt-4 px-4 md:pl-32 max-w-7xl mx-auto">
        <header className="mb-8 flex justify-between items-center sticky top-4 z-40 glass-dark border border-white/5 p-6 rounded-[2.5rem] shadow-2xl">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
              <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">Sistema Ativo</p>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tighter bg-gradient-to-r from-white to-white/40 bg-clip-text text-transparent">Minhas Finanças</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end mr-4">
              <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">Conta / Dinheiro</p>
              <p className="text-lg font-black text-emerald-400 tabular-nums">{formatCurrency(totals.bankBalance)} / {formatCurrency(totals.cashBalance)}</p>
            </div>
            <div className="relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="w-12 h-12 glass rounded-2xl flex items-center justify-center text-white/40 hover:text-white transition-all relative group active:scale-90"
            >
              <Bell size={20} className="group-hover:rotate-12 transition-transform" />
              {notifications.length > 0 && (
                <span className="absolute top-3 right-3 w-2 h-2 bg-rose-500 rounded-full border border-[#0a0a0a] shadow-[0_0_10px_rgba(244,63,94,0.5)]"></span>
              )}
            </button>

            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-4 w-80 glass-dark rounded-[2rem] shadow-2xl z-[60] overflow-hidden border border-white/10"
                >
                  <div className="p-6 border-b border-white/5 bg-white/5">
                    <h3 className="font-bold text-sm uppercase tracking-widest opacity-60">Notificações</h3>
                  </div>
                  <div className="max-h-[400px] overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.map(n => (
                        <div key={n.id} className="p-6 border-b border-white/5 hover:bg-white/5 transition-colors flex gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                            n.type === 'alert' ? "bg-rose-500/20 text-rose-400" : "bg-blue-500/20 text-blue-400"
                          )}>
                            {n.type === 'alert' ? <AlertCircle size={20} /> : <Info size={20} />}
                          </div>
                          <div>
                            <p className="text-sm font-bold">{n.title}</p>
                            <p className="text-xs text-white/40 mt-1 leading-relaxed">{n.message}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-10 text-center text-white/20">
                        <Bell size={32} className="mx-auto mb-4 opacity-20" />
                        <p className="text-sm">Tudo em dia!</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

        <motion.div 
          className="relative min-h-[60vh]"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.2}
          onDragEnd={(e, { offset, velocity }) => {
            const swipe = offset.x;
            if (swipe < -100) handleSwipe(1);
            else if (swipe > 100) handleSwipe(-1);
          }}
        >
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6"
              >
              {/* Summary Cards */}
              <div className="glass p-6 md:p-8 rounded-[2.5rem] flex flex-col justify-between h-40 md:h-48 relative overflow-hidden group">
                <div className="relative z-10">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Saldo Conta / Dinheiro</span>
                  <h2 className="text-2xl md:text-3xl font-black mt-2 tracking-tighter">{formatCurrency(totals.bankBalance)} / {formatCurrency(totals.cashBalance)}</h2>
                </div>
                <div className="relative z-10 flex items-center text-emerald-400 text-xs font-bold bg-emerald-400/10 self-start px-3 py-1 rounded-full">
                  <ArrowUpCircle size={14} className="mr-1" /> +2.4%
                </div>
                <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-white/5 rounded-full blur-3xl group-hover:bg-white/10 transition-colors"></div>
              </div>

              <div className="glass p-6 md:p-8 rounded-[2.5rem] flex flex-col justify-between h-40 md:h-48 relative overflow-hidden group">
                <div className="relative z-10">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Entradas</span>
                  <h2 className="text-3xl md:text-4xl font-black mt-2 tracking-tighter text-emerald-400">{formatCurrency(totals.income)}</h2>
                </div>
                <div className="relative z-10 w-full bg-white/5 h-2 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: '80%' }}
                    className="bg-emerald-400 h-full shadow-[0_0_15px_rgba(52,211,153,0.5)]"
                  ></motion.div>
                </div>
                <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-emerald-400/5 rounded-full blur-3xl group-hover:bg-emerald-400/10 transition-colors"></div>
              </div>

              <div className="glass p-6 md:p-8 rounded-[2.5rem] flex flex-col justify-between h-40 md:h-48 relative overflow-hidden group">
                <div className="relative z-10">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Saídas</span>
                  <h2 className="text-3xl md:text-4xl font-black mt-2 tracking-tighter text-rose-400">{formatCurrency(totals.expenses)}</h2>
                </div>
                <div className="relative z-10 w-full bg-white/5 h-2 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: '45%' }}
                    className="bg-rose-400 h-full shadow-[0_0_15px_rgba(251,113,133,0.5)]"
                  ></motion.div>
                </div>
                <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-rose-500/5 rounded-full blur-3xl group-hover:bg-rose-500/10 transition-colors"></div>
              </div>

              <div className="glass p-6 md:p-8 rounded-[2.5rem] flex flex-col justify-between h-40 md:h-48 relative overflow-hidden group">
                <div className="relative z-10">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Dívida Cartão</span>
                  <h2 className="text-3xl md:text-4xl font-black mt-2 tracking-tighter text-amber-400">{formatCurrency(totals.creditCardDebt)}</h2>
                </div>
                <div className="relative z-10 flex items-center text-amber-400 text-xs font-bold bg-amber-400/10 self-start px-3 py-1 rounded-full">
                  <CardIcon size={14} className="mr-1" /> {cards.length} Cartões
                </div>
                <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-amber-400/5 rounded-full blur-3xl group-hover:bg-amber-400/10 transition-colors"></div>
              </div>

              {/* Chart Section */}
              <div className="md:col-span-2 lg:col-span-3 glass p-8 rounded-[2.5rem] min-h-[400px]">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-lg font-bold tracking-tight">Fluxo de Caixa</h3>
                  <select className="bg-white/5 border-none rounded-xl text-xs px-4 py-2 outline-none focus:ring-2 ring-white/10">
                    <option className="bg-[#0a0a0a]">Últimos 7 dias</option>
                    <option className="bg-[#0a0a0a]">Este mês</option>
                  </select>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.4)' }} />
                      <YAxis hide />
                      <Tooltip 
                        cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                        contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}
                      />
                      <Bar dataKey="value" radius={[12, 12, 0, 0]} barSize={60}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie Chart Section (Expenses by Card) */}
              <div className="glass p-8 rounded-[2.5rem] min-h-[400px]">
                <h3 className="text-lg font-bold tracking-tight mb-6">Gastos por Cartão (Mês Atual)</h3>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={90}
                        paddingAngle={8}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}
                        formatter={(value: number) => formatCurrency(value)}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-6 space-y-3">
                  {pieData.map((entry, index) => (
                    <div key={entry.name} className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center">
                        <div className="w-2.5 h-2.5 rounded-full mr-3 shadow-[0_0_10px_rgba(255,255,255,0.2)]" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                        <span className="text-white/60 truncate max-w-[120px]">{entry.name}</span>
                      </div>
                      <span className="font-bold">{formatCurrency(entry.value)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pie Chart Section (Expenses by Category) */}
              <div className="glass p-8 rounded-[2.5rem] min-h-[400px]">
                <h3 className="text-lg font-bold tracking-tight mb-6">Gastos por Categoria (Mês Atual)</h3>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={90}
                        paddingAngle={8}
                        dataKey="value"
                      >
                        {categoryPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}
                        formatter={(value: number) => formatCurrency(value)}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-6 space-y-3">
                  {categoryPieData.map((entry, index) => (
                    <div key={entry.name} className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center">
                        <div className="w-2.5 h-2.5 rounded-full mr-3 shadow-[0_0_10px_rgba(255,255,255,0.2)]" style={{ backgroundColor: COLORS[(index + 2) % COLORS.length] }}></div>
                        <span className="text-white/60 truncate max-w-[120px]">{entry.name}</span>
                      </div>
                      <span className="font-bold">{formatCurrency(entry.value)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Trend Chart (Last 6 Months) */}
              <div className="md:col-span-3 glass p-10 rounded-[3rem] min-h-[450px]">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
                  <h3 className="text-xl font-bold tracking-tight">Tendência Semestral</h3>
                  <div className="flex gap-6 text-[10px] font-bold uppercase tracking-widest">
                    <div className="flex items-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 mr-2 shadow-[0_0_10px_rgba(52,211,153,0.4)]"></div>
                      <span className="text-white/40">Entradas</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-rose-400 mr-2 shadow-[0_0_10px_rgba(251,113,133,0.4)]"></div>
                      <span className="text-white/40">Saídas</span>
                    </div>
                  </div>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={historyData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.4)' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.4)' }} tickFormatter={(value) => `R$ ${value}`} />
                      <Tooltip 
                        cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                        contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}
                      />
                      <Bar dataKey="Entradas" fill="#34d399" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Saídas" fill="#fb7185" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Recent Transactions Mini List */}
              <div className="glass p-8 rounded-[2.5rem] relative overflow-hidden group">
                <h3 className="text-lg font-bold mb-8 tracking-tight">Transações Recentes</h3>
                <div className="space-y-6 relative z-10">
                  {transactions.slice(0, 4).map(t => (
                    <div key={t.id} className="flex items-center justify-between group/item">
                      <div className="flex items-center">
                        <div className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center mr-4 transition-all duration-300 group-hover/item:scale-110",
                          t.type === 'income' ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                        )}>
                          {t.type === 'income' ? <ArrowUpCircle size={20} /> : <ArrowDownCircle size={20} />}
                        </div>
                        <div>
                          <p className="text-sm font-bold tracking-tight">{t.description}</p>
                          <p className="text-[10px] text-white/40 font-medium mt-0.5">
                            {t.category} • {getPaymentMethodLabel(t.paymentMethod)} {t.cardId && `• ${getCardInfo(t.cardId)?.brand} (${getCardInfo(t.cardId)?.lastDigits})`}
                            {t.installments && t.installments > 1 && (
                              <>
                                <br />
                                <span className="text-[9px] text-rose-400/80 font-bold">
                                  Parcela {t.currentInstallment || 1}/{t.installments} • Final: {calculateLastInstallmentDate(t.date, t.installments - (t.currentInstallment || 1) + 1, t.cardId)}
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className={cn("text-sm font-black tabular-nums", t.type === 'income' ? "text-emerald-400" : "text-rose-400")}>
                        {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                      </span>
                    </div>
                  ))}
                </div>
                <button 
                  onClick={() => setActiveTab('transactions')}
                  className="w-full mt-10 py-4 glass rounded-2xl text-xs font-bold text-white/40 hover:text-white hover:bg-white/10 transition-all flex items-center justify-center group/btn"
                >
                  Ver todas <ChevronRight size={14} className="ml-1 group-hover/btn:translate-x-1 transition-transform" />
                </button>
                <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-white/5 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>
            </motion.div>
          )}

          {activeTab === 'transactions' && (
            <motion.div 
              key="transactions"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="glass rounded-[3rem] overflow-hidden border border-white/10">
                <div className="p-10 border-b border-white/5 flex flex-wrap gap-6 items-end bg-white/5">
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Início</label>
                    <input 
                      type="date" 
                      value={filters.startDate}
                      onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                      className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 ring-white/20 transition-all" 
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Fim</label>
                    <input 
                      type="date" 
                      value={filters.endDate}
                      onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                      className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 ring-white/20 transition-all" 
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Tipo</label>
                    <select 
                      value={filters.type}
                      onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value }))}
                      className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 ring-white/20 transition-all appearance-none"
                    >
                      <option value="all" className="bg-[#0a0a0a]">Todos</option>
                      <option value="income" className="bg-[#0a0a0a]">Entradas</option>
                      <option value="expense" className="bg-[#0a0a0a]">Saídas</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Cartão</label>
                    <select 
                      value={filters.cardId}
                      onChange={(e) => setFilters(prev => ({ ...prev, cardId: e.target.value }))}
                      className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 ring-white/20 transition-all appearance-none"
                    >
                      <option value="all" className="bg-[#0a0a0a]">Todos</option>
                      <option value="none" className="bg-[#0a0a0a]">Dinheiro / Outros</option>
                      {cards.map(card => (
                        <option key={card.id} value={card.id} className="bg-[#0a0a0a]">{card.brand} (**** {card.lastDigits})</option>
                      ))}
                    </select>
                  </div>
                  <button 
                    onClick={() => setFilters({ startDate: '', endDate: '', type: 'all', cardId: 'all' })}
                    className="text-[10px] font-black text-white/40 hover:text-white transition-all mb-3 uppercase tracking-widest"
                  >
                    Limpar Filtros
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-white/5">
                        <th className="px-10 py-6 text-[10px] font-bold uppercase tracking-widest text-white/40">Descrição</th>
                        <th className="px-10 py-6 text-[10px] font-bold uppercase tracking-widest text-white/40">Categoria / Pagamento</th>
                        <th className="px-10 py-6 text-[10px] font-bold uppercase tracking-widest text-white/40">Data</th>
                        <th className="px-10 py-6 text-[10px] font-bold uppercase tracking-widest text-white/40 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTransactions.map(t => (
                        <tr key={t.id} className="border-t border-white/5 hover:bg-white/5 transition-colors group">
                          <td className="px-10 py-6 font-bold text-sm tracking-tight">{t.description}</td>
                          <td className="px-10 py-6">
                            <div className="flex flex-col">
                              <span className="text-xs font-medium">{t.category}</span>
                              <span className="text-[10px] text-white/40 flex items-center mt-1 font-medium">
                                {getPaymentMethodLabel(t.paymentMethod)}
                              </span>
                              {t.cardId && (
                                <span className="text-[10px] text-white/40 flex items-center mt-1 font-medium">
                                  <CardIcon size={10} className="mr-1 opacity-50" /> {getCardInfo(t.cardId)?.brand} (**** {getCardInfo(t.cardId)?.lastDigits})
                                </span>
                              )}
                              {t.installments && t.installments > 1 && (
                                <span className="text-[10px] text-rose-400/60 flex items-center mt-1 font-bold">
                                  <Calendar size={10} className="mr-1 opacity-50" /> Parcela {t.currentInstallment || 1}/{t.installments} 
                                  <span className="ml-1 opacity-50">• Final: {calculateLastInstallmentDate(t.date, t.installments - (t.currentInstallment || 1) + 1, t.cardId)}</span>
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-10 py-6 text-xs text-white/40 font-medium">{t.date}</td>
                          <td className={cn("px-10 py-6 font-black text-right tabular-nums", t.type === 'income' ? "text-emerald-400" : "text-rose-400")}>
                            {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredTransactions.length === 0 && (
                  <div className="p-20 text-center text-white/20">
                    <p className="text-sm font-medium">Nenhuma transação encontrada.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'cards' && (
            <motion.div 
              key="cards"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto space-y-8"
            >
              {/* Header & Filter */}
              <div className="flex flex-col md:flex-row items-center justify-between gap-6 glass-dark p-8 rounded-[2.5rem] border border-white/10">
                <h2 className="text-3xl font-black tracking-tighter">Minha Carteira</h2>
                <CardFilterWheel currentFilter={cardFilter} onFilterChange={setCardFilter} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                {/* Interactive Wallet Section */}
                <div className="lg:col-span-1 glass-dark p-8 rounded-[2.5rem] border border-white/10 flex flex-col items-center">
                  <div 
                    className="relative w-[280px] h-[240px] cursor-pointer flex justify-center items-end transition-transform duration-500 group"
                    style={{ perspective: '1000px' }}
                    onMouseEnter={() => setIsWalletHovered(true)}
                    onMouseLeave={() => setIsWalletHovered(false)}
                  >
                    {/* Wallet Back */}
                    <div className="absolute bottom-0 w-[280px] h-[180px] bg-[#1a2e1a] rounded-t-[22px] rounded-b-[50px] z-0 shadow-[inset_0_20px_30px_rgba(0,0,0,0.5),0_10px_20px_rgba(0,0,0,0.3)] border border-white/5" />

                    {/* Dynamic Cards in Wallet */}
                    {cards.length > 0 && cards
                      .filter(c => cardFilter === 'Todos' || c.brand === cardFilter)
                      .slice(0, 3).map((card, index) => {
                        const bottomOffsets = [80, 55, 30];
                        const hoverY = [-80, -50, -15];
                        const hoverRotate = [-4, 3, 0];

                        return (
                          <motion.div
                            key={card.id}
                            animate={{ 
                              y: isWalletHovered ? hoverY[index] : 0,
                              rotate: isWalletHovered ? hoverRotate[index] : 0,
                              scale: isWalletHovered ? 1.02 : 1,
                            }}
                            transition={{ type: 'spring', stiffness: 260, damping: 20, delay: index * 0.05 }}
                            className={cn(
                              "absolute w-[250px] h-[135px] left-[15px] rounded-2xl p-4 shadow-2xl border border-white/10",
                              index === 0 ? "z-10" : index === 1 ? "z-20" : "z-30"
                            )}
                            style={{ 
                              bottom: `${bottomOffsets[index]}px`,
                              backgroundColor: card.color || '#3b82f6',
                              backgroundImage: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, transparent 100%)'
                            }}
                          >
                            <div className="flex flex-col justify-between h-full">
                              <div className="flex justify-between items-center">
                                <div className="flex flex-col">
                                  <span className="text-[8px] font-black uppercase tracking-widest opacity-60 leading-none mb-1">{card.bank}</span>
                                  <span className="text-[10px] font-black uppercase tracking-widest opacity-80 leading-none">{card.brand}</span>
                                </div>
                                <div className="w-7 h-5 bg-black/10 rounded-md border border-white/10" />
                              </div>
                              <div className="flex justify-between items-end">
                                <div className="max-w-[120px]">
                                  <span className="text-[6px] uppercase opacity-50 block mb-0.5">Titular</span>
                                  <span className="text-[9px] font-bold truncate block">{card.owner || 'USUÁRIO'}</span>
                                </div>
                                <div className="text-right">
                                  <span className="text-[12px] font-mono tracking-wider">**** {card.lastDigits}</span>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })
                    }

                    {/* Pocket Front */}
                    <div className="absolute bottom-0 w-[280px] h-[150px] z-40">
                      <svg className="w-full h-full drop-shadow-2xl" viewBox="0 0 280 160" fill="none">
                        <path d="M 0 20 C 0 10, 5 10, 10 10 C 20 10, 25 25, 40 25 L 240 25 C 255 25, 260 10, 270 10 C 275 10, 280 10, 280 20 L 280 120 C 280 155, 260 160, 240 160 L 40 160 C 20 160, 0 155, 0 120 Z" fill="#1e341e" />
                        <path d="M 8 22 C 8 16, 12 16, 15 16 C 23 16, 27 29, 40 29 L 240 29 C 253 29, 257 16, 265 16 C 268 16, 272 16, 272 22 L 272 120 C 272 150, 255 152, 240 152 L 40 152 C 25 152, 8 152, 8 120 Z" stroke="#3d5635" strokeWidth="1.5" strokeDasharray="6 4" />
                      </svg>
                      
                      <div className="absolute top-[40px] w-full text-center z-50 flex flex-col items-center gap-1">
                        <div className="relative h-8 w-full flex items-center justify-center">
                          <motion.div 
                            animate={{ opacity: isWalletHovered ? 0 : 1, y: isWalletHovered ? -10 : 0 }}
                            className="text-[#839e7b] text-2xl tracking-[6px] font-bold"
                          >
                            ******
                          </motion.div>
                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: isWalletHovered ? 1 : 0, y: isWalletHovered ? 0 : 10 }}
                            className="absolute text-[#a7c59e] text-2xl font-black tabular-nums tracking-tighter"
                          >
                            {formatCurrency(cards.reduce((acc, card) => acc + (parseFloat(card.limit) || 0), 0))}
                          </motion.div>
                        </div>
                        <div className="text-[#698263] text-[10px] font-black uppercase tracking-widest">
                          Limite Total
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card List & Add Card */}
                <div className="lg:col-span-2 space-y-6">
                  <motion.button 
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setShowAddCardModal(true)}
                    className="w-full p-6 bg-white/5 border-2 border-dashed border-white/20 rounded-[2rem] flex items-center justify-center gap-4 text-white/60 hover:text-white hover:border-white/40 transition-all group"
                  >
                    <PlusCircle size={24} className="group-hover:rotate-90 transition-transform" />
                    <span className="font-black uppercase tracking-widest">Adicionar Novo Cartão</span>
                  </motion.button>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {cards.map(card => (
                      <button 
                        key={card.id} 
                        onClick={() => setSelectedCardId(card.id === selectedCardId ? null : card.id)}
                        className={cn(
                          "glass p-6 rounded-3xl border border-white/5 flex items-center justify-between text-left transition-all",
                          selectedCardId === card.id ? "ring-2 ring-white" : "hover:bg-white/5"
                        )}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-8 rounded-lg" style={{ backgroundColor: card.color }} />
                          <div>
                            <p className="font-bold">{card.bank}</p>
                            <p className="text-xs text-white/40">**** {card.lastDigits}</p>
                          </div>
                        </div>
                        <p className="font-black">{formatCurrency(parseFloat(card.limit) || 0)}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Detail View */}
              <AnimatePresence>
                {selectedCardId && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="glass-dark p-10 rounded-[3rem] relative overflow-hidden border border-white/10">
                      {(() => {
                        const card = cards.find(c => c.id === selectedCardId);
                        if (!card) return null;
                        
                        const cardTransactions = transactions.filter(t => t.cardId === selectedCardId);
                        const totalSpent = cardTransactions.reduce((acc, t) => acc + t.amount, 0);
                        const remainingLimit = (parseFloat(card.limit) || 0) - totalSpent;
                        const usagePercentage = ((parseFloat(card.limit) || 0) > 0) ? (totalSpent / (parseFloat(card.limit) || 0)) * 100 : 0;

                        return (
                          <div className="space-y-10 relative z-10">
                            <div className="flex justify-between items-center">
                              <h3 className="text-2xl font-black tracking-tighter">Resumo do Cartão: {card.bank}</h3>
                              <button 
                                onClick={() => setSelectedCardId(null)}
                                className="p-3 bg-white/5 rounded-2xl text-white/40 hover:text-white hover:bg-rose-500/20 transition-all"
                              >
                                <X size={20} />
                              </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                              <div className="bg-white/5 p-8 rounded-[2rem] border border-white/5">
                                <p className="text-[10px] font-black text-white/40 uppercase mb-3 tracking-widest">Limite Total</p>
                                <p className="text-2xl font-black tracking-tight">{formatCurrency(parseFloat(card.limit) || 0)}</p>
                              </div>
                              <div className="bg-rose-500/10 p-8 rounded-[2rem] border border-rose-500/10">
                                <p className="text-[10px] font-black text-rose-400 uppercase mb-3 tracking-widest">Gasto no Mês</p>
                                <p className="text-2xl font-black tracking-tight text-rose-400">{formatCurrency(totalSpent)}</p>
                              </div>
                              <div className="bg-emerald-500/10 p-8 rounded-[2rem] border border-emerald-500/10">
                                <p className="text-[10px] font-black text-emerald-400 uppercase mb-3 tracking-widest">Limite Disponível</p>
                                <p className="text-2xl font-black tracking-tight text-emerald-400">{formatCurrency(remainingLimit)}</p>
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest opacity-60">
                                <span>Uso do Limite</span>
                                <span>{usagePercentage.toFixed(1)}%</span>
                              </div>
                              <div className="w-full bg-white/5 h-3 rounded-full overflow-hidden p-0.5 border border-white/5">
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${Math.min(usagePercentage, 100)}%` }}
                                  className={cn(
                                    "h-full rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(255,255,255,0.2)]",
                                    usagePercentage > 90 ? "bg-rose-500" : usagePercentage > 70 ? "bg-amber-500" : "bg-emerald-500"
                                  )}
                                ></motion.div>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}


          {activeTab === 'receipts' && (
            <motion.div 
              key="receipts"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto space-y-8"
            >
              <div className="glass-dark p-10 rounded-[3rem] border border-white/10 text-center relative overflow-hidden group">
                <h2 className="text-4xl font-black tracking-tighter mb-4">Upload de Notas Fiscais</h2>
                <p className="text-white/40 mb-8">Envie suas notas de mercado, padaria, etc. para categorização.</p>
                <label className="border-2 border-dashed border-white/20 rounded-[2rem] p-12 hover:border-white/40 transition-colors cursor-pointer block">
                  <input type="file" className="hidden" onChange={handleReceiptUpload} />
                  <PlusCircle size={48} className="mx-auto mb-4 text-white/40" />
                  <p className="text-white/60 font-medium">Clique ou arraste a nota fiscal aqui</p>
                </label>
              </div>

              {receipts.map(receipt => (
                <div key={receipt.id} className="glass-dark p-10 rounded-[3rem] border border-white/10">
                  <h3 className="text-2xl font-black mb-6">Nota de {receipt.date}</h3>
                  <div className="space-y-4">
                    {receipt.items.map(item => (
                      <div key={item.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl">
                        <span>{item.description} - {formatCurrency(item.amount)}</span>
                        <button 
                          onClick={() => handleToggleReceiptItem(receipt.id, item.id, item.isMine)}
                          className={cn("px-4 py-2 rounded-xl font-bold", item.isMine ? "bg-emerald-500" : "bg-rose-500")}
                        >
                          {item.isMine ? 'Minha' : 'Não é minha'}
                        </button>
                      </div>
                    ))}
                    <button 
                      onClick={() => handleFinalizeReceipt(receipt)}
                      className="w-full bg-white text-black font-black py-4 rounded-2xl mt-4"
                    >
                      Finalizar
                    </button>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === 'debts' && (
            <motion.div 
              key="debts"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto space-y-8"
            >
              <div className="glass-dark p-10 rounded-[3rem] border border-white/10">
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-4xl font-black tracking-tighter">Valores e Cobranças</h2>
                  <button 
                    onClick={() => setShowAddDebtModal(true)}
                    className="bg-white text-black px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 transition-transform"
                  >
                    Nova Dívida
                  </button>
                </div>
                <div className="space-y-4">
                  {debts.length > 0 ? debts.map(debt => (
                    <div key={debt.id} className="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/5">
                      <div>
                        <p className="font-bold text-lg">{debt.personName}</p>
                        <p className="text-sm text-white/40">{debt.description} • {debt.date}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-lg text-rose-400">{formatCurrency(debt.amount)}</p>
                        <p className="text-xs font-bold uppercase tracking-widest text-white/40">{debt.status}</p>
                      </div>
                    </div>
                  )) : (
                    <div className="p-12 text-center glass rounded-3xl border border-white/5">
                      <p className="text-sm font-medium text-white/20">Nenhuma dívida encontrada.</p>
                    </div>
                  )}
                </div>
              </div>

              <AnimatePresence>
                {showAddDebtModal && (
                  <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setShowAddDebtModal(false)}
                      className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
                    />
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0, y: 40 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.9, opacity: 0, y: 40 }}
                      className="relative w-full max-w-lg z-10"
                    >
                      <div className="glass-dark p-6 md:p-10 rounded-[3rem] border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.5)] space-y-6 max-h-[90vh] overflow-y-auto custom-scrollbar">
                        <div className="flex justify-between items-center">
                          <div>
                            <h2 className="text-3xl font-black tracking-tighter">Nova Dívida</h2>
                            <p className="text-white/40 text-xs font-medium mt-1">Registre quem te deve e gere uma cobrança</p>
                          </div>
                          <button onClick={() => setShowAddDebtModal(false)} className="p-3 hover:bg-white/10 rounded-full transition-colors text-white/40 hover:text-white">
                            <X size={28} />
                          </button>
                        </div>

                        <div className="space-y-4">
                          <input 
                            placeholder="Nome do Devedor" 
                            value={newDebtData.personName}
                            onChange={(e) => setNewDebtData({...newDebtData, personName: e.target.value})}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20 font-bold"
                          />
                          <input 
                            type="number"
                            placeholder="Valor (R$)" 
                            value={newDebtData.amount}
                            onChange={(e) => setNewDebtData({...newDebtData, amount: e.target.value})}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20 font-bold"
                          />
                          <input 
                            placeholder="Descrição (Ex: Empréstimo, Conta do Bar)" 
                            value={newDebtData.description}
                            onChange={(e) => setNewDebtData({...newDebtData, description: e.target.value})}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20 font-bold"
                          />
                          <input 
                            type="date"
                            value={newDebtData.date}
                            onChange={(e) => setNewDebtData({...newDebtData, date: e.target.value})}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20 font-bold"
                          />
                          <input 
                            placeholder="Sua Chave Pix" 
                            value={newDebtData.pixKey}
                            onChange={(e) => setNewDebtData({...newDebtData, pixKey: e.target.value})}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-white/20 font-bold"
                          />
                        </div>

                        <div className="space-y-4 pt-4 border-t border-white/10">
                          <button 
                            onClick={handleGenerateMessage}
                            disabled={isGeneratingMessage || !newDebtData.personName || !newDebtData.amount || !newDebtData.pixKey}
                            className="w-full py-4 rounded-2xl font-black uppercase tracking-widest transition-all shadow-xl bg-indigo-500 text-white hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isGeneratingMessage ? 'Gerando...' : 'Gerar Mensagem de Cobrança'}
                          </button>

                          {generatedMessage && (
                            <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                              <p className="text-sm text-white/80 whitespace-pre-wrap">{generatedMessage}</p>
                              <button 
                                onClick={() => navigator.clipboard.writeText(generatedMessage)}
                                className="mt-4 text-xs font-bold uppercase tracking-widest text-emerald-400 hover:text-emerald-300"
                              >
                                Copiar Mensagem
                              </button>
                            </div>
                          )}

                          <button 
                            onClick={handleAddDebt}
                            disabled={!newDebtData.personName || !newDebtData.amount}
                            className="w-full py-4 rounded-2xl font-black uppercase tracking-widest transition-all shadow-xl bg-white text-black hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Salvar Dívida
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div 
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto space-y-8"
            >
              <div className="glass-dark p-10 rounded-[3rem] border border-white/10 text-center relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-full h-48 bg-gradient-to-b from-emerald-500/10 to-transparent"></div>
                
                <div className="relative z-10 flex flex-col items-center">
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="w-32 h-32 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 p-1 mb-6 shadow-[0_0_50px_rgba(16,185,129,0.3)] relative group"
                  >
                    <div className="w-full h-full rounded-full bg-zinc-900 flex items-center justify-center overflow-hidden">
                      <User size={64} className="text-emerald-400 group-hover:scale-110 transition-transform duration-500" />
                    </div>
                    <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-black p-2 rounded-full shadow-xl">
                      <CheckCircle2 size={16} />
                    </div>
                  </motion.div>
                  
                  <h2 className="text-4xl font-black tracking-tighter mb-2">{session?.user?.email?.split('@')[0] || 'Usuário'}</h2>
                  <p className="text-white/40 font-medium mb-8 flex items-center gap-2">
                    <Bell size={14} /> {session?.user?.email}
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
                    <div className="glass p-6 rounded-3xl border border-white/5 hover:bg-white/5 transition-colors">
                      <p className="text-[10px] font-black uppercase text-white/20 tracking-widest mb-2">Membro desde</p>
                      <p className="font-bold text-lg">Março 2026</p>
                    </div>
                    <div className="glass p-6 rounded-3xl border border-white/5 hover:bg-white/5 transition-colors">
                      <p className="text-[10px] font-black uppercase text-white/20 tracking-widest mb-2">Status da Conta</p>
                      <p className="font-bold text-lg text-emerald-400">Premium</p>
                    </div>
                    <div className="glass p-6 rounded-3xl border border-white/5 hover:bg-white/5 transition-colors">
                      <p className="text-[10px] font-black uppercase text-white/20 tracking-widest mb-2">Cartões Ativos</p>
                      <p className="font-bold text-lg">{cards.length}</p>
                    </div>
                  </div>

                  <div className="w-full mt-8">
                    <button
                      onClick={() => {
                        setShowAIAssistantModal(true);
                        if (!aiAdvice) handleGenerateAdvice();
                      }}
                      className="w-full relative group overflow-hidden rounded-3xl p-1"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 via-teal-500 to-indigo-500 opacity-70 group-hover:opacity-100 transition-opacity duration-500"></div>
                      <div className="relative bg-zinc-900/90 backdrop-blur-xl p-6 rounded-[1.4rem] flex items-center justify-between border border-white/10">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-gradient-to-br from-emerald-400 to-indigo-500 rounded-2xl text-white">
                            <BrainCircuit size={24} />
                          </div>
                          <div className="text-left">
                            <h3 className="font-black text-lg text-white">Mentor IA & Tráfego</h3>
                            <p className="text-sm text-white/60">Análise financeira e nichos em alta para anúncios</p>
                          </div>
                        </div>
                        <ChevronRight size={20} className="text-white/40 group-hover:text-white transition-colors" />
                      </div>
                    </button>
                  </div>
                </div>
                <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-emerald-500/5 rounded-full blur-[100px]"></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="text-sm font-black uppercase tracking-widest text-white/40 ml-6">Conta & Segurança</h3>
                  <div className="glass-dark rounded-[2.5rem] border border-white/10 overflow-hidden">
                    {[
                      { icon: <User size={20} />, label: 'Dados Pessoais', value: 'Editar' },
                      { icon: <Bell size={20} />, label: 'Notificações', value: 'Ativas' },
                      { icon: <Info size={20} />, label: 'Privacidade', value: 'Gerenciar' },
                    ].map((item, i) => (
                      <button key={i} className="w-full p-6 flex items-center justify-between hover:bg-white/5 transition-colors border-b border-white/5 last:border-0 group">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-white/5 rounded-2xl text-white/60 group-hover:bg-white/10 group-hover:text-white transition-all">
                            {item.icon}
                          </div>
                          <span className="font-bold text-sm">{item.label}</span>
                        </div>
                        <ChevronRight size={16} className="text-white/20 group-hover:text-white transition-all" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-black uppercase tracking-widest text-white/40 ml-6">Preferências</h3>
                  <div className="glass-dark rounded-[2.5rem] border border-white/10 overflow-hidden">
                    {[
                      { icon: <CardIcon size={20} />, label: 'Moeda Principal', value: 'BRL (R$)' },
                      { icon: <LayoutDashboard size={20} />, label: 'Tema do App', value: 'Dark Glitch' },
                      { icon: <TrendingUp size={20} />, label: 'Metas Mensais', value: 'Configurar' },
                    ].map((item, i) => (
                      <button key={i} className="w-full p-6 flex items-center justify-between hover:bg-white/5 transition-colors border-b border-white/5 last:border-0 group">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-white/5 rounded-2xl text-white/60 group-hover:bg-white/10 group-hover:text-white transition-all">
                            {item.icon}
                          </div>
                          <span className="font-bold text-sm">{item.label}</span>
                        </div>
                        <span className="text-xs text-white/40 font-medium group-hover:text-white/60">{item.value}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={() => {
                    setShowAIAssistantModal(true);
                    if (!aiAdvice) handleGenerateAdvice();
                  }}
                  className="flex-1 py-6 bg-white/5 text-white/60 rounded-3xl font-black uppercase tracking-widest hover:bg-white/10 transition-all border border-white/10 flex items-center justify-center gap-2"
                >
                  <BrainCircuit size={20} /> Suporte Técnico IA
                </button>
                <button 
                  onClick={() => supabase.auth.signOut()}
                  className="flex-1 py-6 bg-rose-500/10 text-rose-500 rounded-3xl font-black uppercase tracking-widest hover:bg-rose-500/20 transition-all border border-rose-500/20"
                >
                  Sair da Conta
                </button>
              </div>

              <AnimatePresence>
                {showAIAssistantModal && (
                  <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setShowAIAssistantModal(false)}
                      className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
                    />
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0, y: 40 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.9, opacity: 0, y: 40 }}
                      className="relative w-full max-w-2xl z-10"
                    >
                      <div className="glass-dark p-6 md:p-10 rounded-[3rem] border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.5)] space-y-6 max-h-[90vh] flex flex-col">
                        <div className="flex justify-between items-center shrink-0">
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-gradient-to-br from-emerald-400 to-indigo-500 rounded-2xl text-white">
                              <BrainCircuit size={28} />
                            </div>
                            <div>
                              <h2 className="text-3xl font-black tracking-tighter">Mentor IA</h2>
                              <p className="text-white/40 text-xs font-medium mt-1">Especialista em Tráfego & Vendas</p>
                            </div>
                          </div>
                          <button onClick={() => setShowAIAssistantModal(false)} className="p-3 hover:bg-white/10 rounded-full transition-colors text-white/40 hover:text-white">
                            <X size={28} />
                          </button>
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-4">
                          {isGeneratingAdvice ? (
                            <div className="flex flex-col items-center justify-center py-12 space-y-4">
                              <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
                              <p className="text-white/60 font-bold animate-pulse">Analisando seu perfil e buscando nichos em alta...</p>
                            </div>
                          ) : (
                            <div className="bg-white/5 p-6 rounded-3xl border border-white/10 text-white/80 whitespace-pre-wrap leading-relaxed">
                              {aiAdvice || "Nenhuma dica gerada ainda."}
                            </div>
                          )}
                        </div>

                        <div className="shrink-0 pt-4 border-t border-white/10">
                          <button 
                            onClick={handleGenerateAdvice}
                            disabled={isGeneratingAdvice}
                            className="w-full py-4 rounded-2xl font-black uppercase tracking-widest transition-all shadow-xl bg-gradient-to-r from-emerald-500 to-indigo-500 text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                          >
                            <Rocket size={20} /> {isGeneratingAdvice ? 'Gerando...' : 'Atualizar Dicas & Nichos'}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </main>
    </div>
  );
}
