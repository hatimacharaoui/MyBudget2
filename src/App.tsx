import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { TransactionModal } from './components/modals/TransactionModal';
import { InitialSetupPage } from './components/onboarding/InitialSetupPage';
import { WelcomePage } from './components/onboarding/WelcomePage';
import { BudgetsPage } from './components/pages/BudgetsPage';
import { DashboardPage } from './components/pages/DashboardPage';
import { DebtPage } from './components/pages/DebtPage';
import { ReportsPage } from './components/pages/ReportsPage';
import { SavingsGoalsPage } from './components/pages/SavingsGoalsPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { TransactionsPage } from './components/pages/TransactionsPage';
import { PlannerPage } from './components/pages/PlannerPage';
import { OfflineIndicator } from './components/pwa/OfflineIndicator';
import { Toast, ToastMessage } from './components/ui/Toast';
import {
  db,
  ensureDatabaseInitialized,
  exportDatabaseBackup,
  getCurrentMonthKey,
  resetAllDatabaseData,
  restoreDatabaseBackup,
  saveProfile,
} from './db/database';
import { I18nProvider } from './i18n/I18nContext';
import { getCategoryLabel, translate } from './i18n/translations';
import { applyThemeTokens, resolveThemeTokens } from './themes/themes';
import { generateDueRecurringTransactions } from './utils/recurring';
import {
  AppPageId,
  AppearanceMode,
  BackupPayload,
  Category,
  CategoryBudget,
  CurrencyCode,
  DebtItem,
  DebtPayment,
  LanguageCode,
  MonthlyBudget,
  SavingsGoal,
  ThemeId,
  Transaction,
  TransactionType,
  UpcomingItem,
  UpcomingKind,
  UserProfile,
  RecurringTransaction,
} from './types/budget';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthlyBudgets, setMonthlyBudgets] = useState<MonthlyBudget[]>([]);
  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudget[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [debts, setDebts] = useState<DebtItem[]>([]);
  const [debtPayments, setDebtPayments] = useState<DebtPayment[]>([]);
  const [upcomingItems, setUpcomingItems] = useState<UpcomingItem[]>([]);
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([]);

  const [activePage, setActivePage] = useState<AppPageId>('dashboard');
  const [activeMonthKey, setActiveMonthKey] = useState<string>(getCurrentMonthKey());
  const [draftSavingsGoal, setDraftSavingsGoal] = useState<number | null>(() => {
    const saved = sessionStorage.getItem('mybudget_draft_goal');
    return saved ? Number(saved) : null;
  });

  // Theme preview state (Settings page)
  const [previewThemeId, setPreviewThemeId] = useState<ThemeId | null>(null);
  const [previewAppearance, setPreviewAppearance] = useState<AppearanceMode | null>(null);

  // Track OS dark-mode changes for 'system' appearance mode without render-phase side effects
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Transaction modal state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalDefaultType, setTxModalDefaultType] = useState<TransactionType>('expense');
  const [txModalDefaultDate, setTxModalDefaultDate] = useState<string | undefined>(undefined);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToast({ id, type, message });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3600);
  }, []);

  const hydrateFromDb = useCallback(async () => {
    await ensureDatabaseInitialized();
    await generateDueRecurringTransactions();
    const data = await ensureDatabaseInitialized();
    setProfile(data.profile);
    setCategories(data.categories);
    setTransactions(data.transactions);
    setMonthlyBudgets(data.monthlyBudgets);
    setCategoryBudgets(data.categoryBudgets);
    setSavingsGoals(data.savingsGoals);
    setDebts(data.debts);
    setDebtPayments(data.debtPayments);
    setUpcomingItems(data.upcomingItems);
    setRecurringTransactions(data.recurringTransactions);
    if (data.profile.startingMonth) {
      setActiveMonthKey(data.profile.startingMonth);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    hydrateFromDb();
  }, [hydrateFromDb]);

  // Compute active or previewed theme tokens purely during render; apply DOM mutations in useEffect
  const activeThemeId = previewThemeId || profile?.themeId || 'sage-green';
  const activeAppearance = previewAppearance || profile?.appearanceMode || 'light';

  const { tokens: themeTokens, isDark } = useMemo(
    () => resolveThemeTokens(activeThemeId, activeAppearance),
    [activeThemeId, activeAppearance, systemPrefersDark]
  );

  useEffect(() => {
    applyThemeTokens(activeThemeId, activeAppearance);
    if (activeAppearance !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
      applyThemeTokens(activeThemeId, activeAppearance);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [activeThemeId, activeAppearance]);

  const handleNavigate = (page: AppPageId) => {
    if (page !== 'settings') {
      setPreviewThemeId(null);
      setPreviewAppearance(null);
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeLanguage: LanguageCode = profile?.language || 'en';

  // Onboarding Step 1 -> Step 2
  const handleWelcomeContinue = async (displayName: string) => {
    const updated = await saveProfile({
      displayName,
      onboardingStep: 2,
    });
    setProfile(updated);
  };

  // Onboarding Step 2 draft preservation on refresh
  const handleSetupDraftChange = async (draft: {
    currency: CurrencyCode;
    monthlyIncome: number;
    monthlyBudget: number;
    startingMonth: string;
    savingsGoalAmount: number | null;
  }) => {
    if (draft.savingsGoalAmount && draft.savingsGoalAmount > 0) {
      sessionStorage.setItem('mybudget_draft_goal', String(draft.savingsGoalAmount));
      setDraftSavingsGoal(draft.savingsGoalAmount);
    } else {
      sessionStorage.removeItem('mybudget_draft_goal');
      setDraftSavingsGoal(null);
    }
    const updated = await saveProfile({
      currency: draft.currency,
      monthlyIncome: draft.monthlyIncome,
      monthlyBudget: draft.monthlyBudget,
      startingMonth: draft.startingMonth,
    });
    setProfile(updated);
  };

  // Onboarding Step 2 Back -> Step 1
  const handleSetupBack = async () => {
    const updated = await saveProfile({ onboardingStep: 1 });
    setProfile(updated);
  };

  // Onboarding Step 2 Complete Setup
  const handleCompleteSetup = async (values: {
    currency: CurrencyCode;
    monthlyIncome: number;
    monthlyBudget: number;
    startingMonth: string;
    savingsGoalAmount: number | null;
  }) => {
    const now = new Date().toISOString();
    const updated = await saveProfile({
      currency: values.currency,
      monthlyIncome: values.monthlyIncome,
      monthlyBudget: values.monthlyBudget,
      startingMonth: values.startingMonth,
      onboardingCompleted: true,
    });
    const lang: LanguageCode = updated.language || 'en';

    await db.monthlyBudgets.put({
      monthKey: values.startingMonth,
      amount: values.monthlyBudget,
      updatedAt: now,
    });

    if (values.monthlyIncome > 0) {
      const existingInc = await db.transactions
        .where('monthKey')
        .equals(values.startingMonth)
        .filter((t) => t.type === 'income')
        .count();

      if (existingInc === 0) {
        await db.transactions.put({
          id: `tx-init-${Date.now()}`,
          type: 'income',
          title: translate(lang, 'setup.initialIncomeTitle'),
          amount: values.monthlyIncome,
          categoryId: 'cat-salary',
          categoryName: getCategoryLabel('cat-salary', 'Primary Income', lang),
          date: `${values.startingMonth}-01`,
          monthKey: values.startingMonth,
          notes: translate(lang, 'setup.initialIncomeNotes'),
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    if (values.savingsGoalAmount && values.savingsGoalAmount > 0) {
      await db.savingsGoals.put({
        id: `goal-init-${Date.now()}`,
        name: translate(lang, 'setup.initialGoalName'),
        targetAmount: values.savingsGoalAmount,
        currentAmount: 0,
        notes: translate(lang, 'setup.initialGoalNotes'),
        createdAt: now,
        updatedAt: now,
      });
    }

    sessionStorage.removeItem('mybudget_draft_goal');
    setDraftSavingsGoal(null);
    setActiveMonthKey(values.startingMonth);
    setActivePage('dashboard');
    await hydrateFromDb();
    notify('success', translate(lang, 'toast.welcome', { name: updated.displayName }));
  };

  // Transactions CRUD
  const handleSaveTransaction = async (payload: {
    id?: string;
    type: TransactionType;
    title: string;
    amount: number;
    categoryId: string;
    categoryName: string;
    date: string;
    paymentMethod?: string;
    notes: string;
  }) => {
    const now = new Date().toISOString();
    const monthKey = payload.date.slice(0, 7);
    const id = payload.id || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const existing = payload.id ? transactions.find((t) => t.id === payload.id) : undefined;

    await db.transactions.put({
      id,
      type: payload.type,
      title: payload.title,
      amount: payload.amount,
      categoryId: payload.categoryId,
      categoryName: payload.categoryName,
      date: payload.date,
      monthKey,
      paymentMethod: payload.paymentMethod,
      notes: payload.notes || undefined,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });

    const refreshed = await db.transactions.orderBy('date').reverse().toArray();
    setTransactions(refreshed);
    setActiveMonthKey(monthKey);
    notify(
      'success',
      translate(activeLanguage, payload.id ? 'toast.txUpdated' : 'toast.txAdded')
    );
  };

  const handleDeleteTransaction = async (id: string) => {
    await db.transactions.delete(id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    notify('success', translate(activeLanguage, 'toast.txDeleted'));
  };

  // Upcoming Items CRUD
  const handleSaveUpcoming = async (item: {
    id?: string;
    description: string;
    kind: UpcomingKind;
    type: TransactionType;
    amount: number;
    dueDate: string;
    categoryId?: string;
    categoryName?: string;
    notes?: string;
  }) => {
    const now = new Date().toISOString();
    const existing = item.id ? upcomingItems.find((u) => u.id === item.id) : undefined;
    await db.upcomingItems.put({
      id: item.id || `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      description: item.description,
      kind: item.kind,
      type: item.type,
      amount: item.amount,
      dueDate: item.dueDate,
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      notes: item.notes,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
    setUpcomingItems(await db.upcomingItems.orderBy('dueDate').toArray());
    notify(
      'success',
      translate(activeLanguage, item.id ? 'toast.upcomingUpdated' : 'toast.upcomingScheduled')
    );
  };

  const handleDeleteUpcoming = async (id: string) => {
    await db.upcomingItems.delete(id);
    setUpcomingItems((prev) => prev.filter((u) => u.id !== id));
    notify('success', translate(activeLanguage, 'toast.upcomingRemoved'));
  };

  const handleCompleteUpcoming = async (item: UpcomingItem) => {
    const now = new Date().toISOString();
    const fallbackCat = categories.find((c) => c.type === item.type);
    const catId = item.categoryId || fallbackCat?.id || 'cat-utilities';
    const catName =
      item.categoryName || fallbackCat?.name || translate(activeLanguage, 'common.general');
    const date = item.dueDate;
    const monthKey = date.slice(0, 7);

    await db.transaction('rw', [db.transactions, db.upcomingItems], async () => {
      await db.transactions.put({
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: item.type,
        title: item.description,
        amount: item.amount,
        categoryId: catId,
        categoryName: catName,
        date,
        monthKey,
        notes: item.notes || translate(activeLanguage, 'tx.completedFromUpcoming'),
        createdAt: now,
        updatedAt: now,
      });
      await db.upcomingItems.delete(item.id);
    });

    setTransactions(await db.transactions.orderBy('date').reverse().toArray());
    setUpcomingItems((prev) => prev.filter((u) => u.id !== item.id));
    notify(
      'success',
      translate(activeLanguage, 'toast.upcomingCompleted', { title: item.description })
    );
  };

  // Recurring transaction rules
  const handleSaveRecurring = async (payload: Omit<RecurringTransaction, 'id'|'createdAt'|'updatedAt'> & { id?: string }) => {
    const now = new Date().toISOString();
    const existing = payload.id ? recurringTransactions.find((r) => r.id === payload.id) : undefined;
    const item: RecurringTransaction = { ...payload, id: payload.id || `rec-${Date.now()}-${Math.random().toString(36).slice(2,6)}`, createdAt: existing?.createdAt || now, updatedAt: now };
    await db.recurringTransactions.put(item);
    await generateDueRecurringTransactions();
    setRecurringTransactions(await db.recurringTransactions.orderBy('nextRunDate').toArray());
    setTransactions(await db.transactions.orderBy('date').reverse().toArray());
    notify('success', translate(activeLanguage, 'planner.saved'));
  };

  const handleToggleRecurring = async (item: RecurringTransaction) => {
    await db.recurringTransactions.put({ ...item, isActive: !item.isActive, updatedAt: new Date().toISOString() });
    setRecurringTransactions(await db.recurringTransactions.orderBy('nextRunDate').toArray());
  };

  const handleDeleteRecurring = async (id: string) => {
    await db.recurringTransactions.delete(id);
    setRecurringTransactions((items) => items.filter((item) => item.id !== id));
  };

  // Budgets CRUD
  const handleSaveMonthlyBudget = async (monthKey: string, amount: number) => {
    const now = new Date().toISOString();
    await db.monthlyBudgets.put({ monthKey, amount, updatedAt: now });
    setMonthlyBudgets(await db.monthlyBudgets.toArray());
    notify('success', translate(activeLanguage, 'toast.monthlyBudgetSaved'));
  };

  const handleSaveCategoryBudget = async (
    monthKey: string,
    categoryId: string,
    amount: number
  ) => {
    const id = `${monthKey}__${categoryId}`;
    if (amount <= 0) {
      await db.categoryBudgets.delete(id);
    } else {
      await db.categoryBudgets.put({
        id,
        monthKey,
        categoryId,
        amount,
        updatedAt: new Date().toISOString(),
      });
    }
    setCategoryBudgets(await db.categoryBudgets.toArray());
    notify('success', translate(activeLanguage, 'toast.categoryBudgetUpdated'));
  };

  const handleAddCategory = async (name: string, type: 'expense' | 'income') => {
    const duplicate = categories.some(
      (c) => c.type === type && c.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      notify('error', translate(activeLanguage, 'toast.categoryDuplicate', { name }));
      return;
    }
    const palette = themeTokens.chartPalette;
    const color = palette[categories.length % palette.length];
    const newCat: Category = {
      id: `cat-${Date.now()}`,
      name,
      type,
      color,
      isDefault: false,
    };
    await db.categories.put(newCat);
    setCategories(await db.categories.toArray());
    notify('success', translate(activeLanguage, 'toast.categoryAdded', { name }));
  };

  // Savings Goals CRUD
  const handleSaveGoal = async (goalData: {
    id?: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate?: string;
    notes?: string;
  }) => {
    const now = new Date().toISOString();
    const existing = goalData.id ? savingsGoals.find((g) => g.id === goalData.id) : undefined;
    await db.savingsGoals.put({
      id: goalData.id || `goal-${Date.now()}`,
      name: goalData.name,
      targetAmount: goalData.targetAmount,
      currentAmount: goalData.currentAmount,
      targetDate: goalData.targetDate,
      notes: goalData.notes,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
    setSavingsGoals(await db.savingsGoals.orderBy('createdAt').toArray());
    notify(
      'success',
      translate(activeLanguage, goalData.id ? 'toast.goalUpdated' : 'toast.goalCreated')
    );
  };

  const handleDeleteGoal = async (id: string) => {
    await db.savingsGoals.delete(id);
    setSavingsGoals((prev) => prev.filter((g) => g.id !== id));
    notify('success', translate(activeLanguage, 'toast.goalDeleted'));
  };

  const handleAdjustGoalBalance = async (goal: SavingsGoal, delta: number) => {
    const nextAmount = Math.max(0, Math.round((goal.currentAmount + delta) * 100) / 100);
    await db.savingsGoals.put({
      ...goal,
      currentAmount: nextAmount,
      updatedAt: new Date().toISOString(),
    });
    setSavingsGoals(await db.savingsGoals.orderBy('createdAt').toArray());
    notify(
      'success',
      translate(activeLanguage, delta >= 0 ? 'toast.goalDeposit' : 'toast.goalWithdraw')
    );
  };

  // Debt Management CRUD & Partial Payments (NO interest/APR)
  const handleSaveDebt = async (debtData: {
    id?: string;
    name: string;
    originalAmount: number;
    remainingAmount: number;
    startDate: string;
    dueDate?: string;
    plannedPaymentAmount?: number;
    notes?: string;
  }) => {
    const now = new Date().toISOString();
    const existing = debtData.id ? debts.find((d) => d.id === debtData.id) : undefined;
    await db.debts.put({
      id: debtData.id || `debt-${Date.now()}`,
      name: debtData.name,
      originalAmount: debtData.originalAmount,
      remainingAmount: debtData.remainingAmount,
      startDate: debtData.startDate,
      dueDate: debtData.dueDate,
      plannedPaymentAmount: debtData.plannedPaymentAmount,
      notes: debtData.notes,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
    setDebts(await db.debts.orderBy('createdAt').reverse().toArray());
    notify(
      'success',
      translate(activeLanguage, debtData.id ? 'toast.debtUpdated' : 'toast.debtAdded')
    );
  };

  const handleDeleteDebt = async (id: string) => {
    await db.transaction('rw', [db.debts, db.debtPayments], async () => {
      await db.debts.delete(id);
      await db.debtPayments.where('debtId').equals(id).delete();
    });
    setDebts((prev) => prev.filter((d) => d.id !== id));
    setDebtPayments((prev) => prev.filter((p) => p.debtId !== id));
    notify('success', translate(activeLanguage, 'toast.debtDeleted'));
  };

  const handleRecordDebtPayment = async (payload: {
    debt: DebtItem;
    amount: number;
    date: string;
    notes?: string;
  }) => {
    const now = new Date().toISOString();
    const applied = Math.min(payload.amount, payload.debt.remainingAmount);
    const nextRemaining = Math.max(
      0,
      Math.round((payload.debt.remainingAmount - applied) * 100) / 100
    );

    await db.transaction('rw', [db.debts, db.debtPayments], async () => {
      await db.debtPayments.put({
        id: `dpmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        debtId: payload.debt.id,
        amount: applied,
        date: payload.date,
        notes: payload.notes,
        createdAt: now,
      });
      await db.debts.put({
        ...payload.debt,
        remainingAmount: nextRemaining,
        updatedAt: now,
      });
    });

    setDebts(await db.debts.orderBy('createdAt').reverse().toArray());
    setDebtPayments(await db.debtPayments.orderBy('date').reverse().toArray());
    notify(
      'success',
      nextRemaining === 0
        ? translate(activeLanguage, 'toast.debtPaidFull', { name: payload.debt.name })
        : translate(activeLanguage, 'toast.debtPaymentRecorded')
    );
  };

  const handleDeleteDebtPayment = async (payment: DebtPayment) => {
    const targetDebt = debts.find((d) => d.id === payment.debtId);
    await db.transaction('rw', [db.debts, db.debtPayments], async () => {
      await db.debtPayments.delete(payment.id);
      if (targetDebt) {
        const restoredRemaining = Math.min(
          targetDebt.originalAmount,
          Math.round((targetDebt.remainingAmount + payment.amount) * 100) / 100
        );
        await db.debts.put({
          ...targetDebt,
          remainingAmount: restoredRemaining,
          updatedAt: new Date().toISOString(),
        });
      }
    });
    setDebts(await db.debts.orderBy('createdAt').reverse().toArray());
    setDebtPayments((prev) => prev.filter((p) => p.id !== payment.id));
    notify('success', translate(activeLanguage, 'toast.debtPaymentRemoved'));
  };

  // Settings, Themes & Auto-saved Preferences
  const handleApplyTheme = async (themeId: ThemeId, mode: AppearanceMode) => {
    const updated = await saveProfile({ themeId, appearanceMode: mode });
    setProfile(updated);
    setPreviewThemeId(null);
    setPreviewAppearance(null);
    notify('success', translate(activeLanguage, 'toast.themeSaved'));
  };

  const handleChangeLanguage = async (language: LanguageCode) => {
    const updated = await saveProfile({ language });
    setProfile(updated);
    notify('success', translate(language, 'toast.languageSaved'));
  };

  const handleAutoSaveProfile = async (updates: {
    displayName?: string;
    currency?: CurrencyCode;
  }) => {
    const updated = await saveProfile(updates);
    setProfile(updated);
  };

  const handleExportBackup = async () => {
    const payload = await exportDatabaseBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mybudget-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('success', translate(activeLanguage, 'toast.backupExported'));
  };

  const handleImportBackup = async (payload: BackupPayload) => {
    await restoreDatabaseBackup(payload);
    setPreviewThemeId(null);
    setPreviewAppearance(null);
    await hydrateFromDb();
    setActivePage('dashboard');
    const restoredLang: LanguageCode = payload.profile.language || 'en';
    notify('success', translate(restoredLang, 'toast.backupRestored'));
  };

  const handleResetAllData = async () => {
    const fresh = await resetAllDatabaseData();
    sessionStorage.removeItem('mybudget_draft_goal');
    setDraftSavingsGoal(null);
    setPreviewThemeId(null);
    setPreviewAppearance(null);
    setProfile(fresh);
    setTransactions([]);
    setMonthlyBudgets([]);
    setCategoryBudgets([]);
    setSavingsGoals([]);
    setDebts([]);
    setDebtPayments([]);
    setUpcomingItems([]);
    setRecurringTransactions([]);
    setCategories(await db.categories.toArray());
    setActivePage('dashboard');
    notify('success', translate('en', 'toast.dataCleared'));
  };

  if (loading || !profile) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-secondary)' }}
      >
        <p className="text-sm font-medium">{translate('en', 'app.loading')}</p>
      </div>
    );
  }

  // Two-page onboarding flow (NO sidebar)
  if (!profile.onboardingCompleted) {
    return (
      <I18nProvider language={profile.language || 'en'}>
        {profile.onboardingStep === 1 ? (
          <WelcomePage
            initialName={profile.displayName}
            selectedLanguage={profile.language || 'en'}
            selectedThemeId={profile.themeId}
            isDark={isDark}
            onNameDraftChange={(displayName) => {
              setProfile((prev) => (prev ? { ...prev, displayName } : prev));
              void saveProfile({ displayName });
            }}
            onSelectLanguage={async (language) => {
              const updated = await saveProfile({ language });
              setProfile(updated);
            }}
            onSelectTheme={async (themeId) => {
              const updated = await saveProfile({ themeId });
              setProfile(updated);
            }}
            onContinue={handleWelcomeContinue}
          />
        ) : (
          <InitialSetupPage
            displayName={
              profile.displayName || translate(profile.language || 'en', 'setup.defaultFriend')
            }
            themeId={activeThemeId}
            isDark={isDark}
            initialValues={{
              currency: profile.currency,
              monthlyIncome: profile.monthlyIncome,
              monthlyBudget: profile.monthlyBudget,
              startingMonth: profile.startingMonth || getCurrentMonthKey(),
              savingsGoalAmount: draftSavingsGoal,
            }}
            onDraftChange={handleSetupDraftChange}
            onBack={handleSetupBack}
            onComplete={handleCompleteSetup}
          />
        )}
        <OfflineIndicator />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </I18nProvider>
    );
  }

  return (
    <I18nProvider language={profile.language || 'en'}>
      <AppShell
        profile={profile}
        activeThemeId={activeThemeId}
        isDark={isDark}
        activePage={activePage}
        onNavigate={handleNavigate}
        onToggleCollapse={async () => {
          const updated = await saveProfile({
            sidebarCollapsed: !profile.sidebarCollapsed,
          });
          setProfile(updated);
        }}
      >
        {activePage === 'dashboard' && (
          <DashboardPage
            profile={profile}
            themeTokens={themeTokens}
            activeMonthKey={activeMonthKey}
            onChangeMonth={setActiveMonthKey}
            transactions={transactions}
            upcomingItems={upcomingItems}
            categories={categories}
            monthlyBudgets={monthlyBudgets}
            categoryBudgets={categoryBudgets}
            savingsGoals={savingsGoals}
            onOpenAddTransaction={(type = 'expense') => {
              setEditingTx(null);
              setTxModalDefaultType(type);
              setTxModalDefaultDate(undefined);
              setTxModalOpen(true);
            }}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'transactions' && (
          <TransactionsPage
            profile={profile}
            activeMonthKey={activeMonthKey}
            onChangeMonth={setActiveMonthKey}
            transactions={transactions}
            categories={categories}
            upcomingItems={upcomingItems}
            debts={debts}
            onOpenAdd={(type, defaultDate) => {
              setEditingTx(null);
              setTxModalDefaultType(type);
              setTxModalDefaultDate(defaultDate);
              setTxModalOpen(true);
            }}
            onOpenEdit={(tx) => {
              setEditingTx(tx);
              setTxModalDefaultType(tx.type);
              setTxModalDefaultDate(undefined);
              setTxModalOpen(true);
            }}
            onDelete={handleDeleteTransaction}
            onSaveUpcoming={handleSaveUpcoming}
            onDeleteUpcoming={handleDeleteUpcoming}
            onCompleteUpcoming={handleCompleteUpcoming}
            onNavigateToDebt={() => handleNavigate('debt')}
          />
        )}

        {activePage === 'budgets' && (
          <BudgetsPage
            profile={profile}
            themeTokens={themeTokens}
            activeMonthKey={activeMonthKey}
            onChangeMonth={setActiveMonthKey}
            transactions={transactions}
            categories={categories}
            monthlyBudgets={monthlyBudgets}
            categoryBudgets={categoryBudgets}
            onSaveMonthlyBudget={handleSaveMonthlyBudget}
            onSaveCategoryBudget={handleSaveCategoryBudget}
            onAddCategory={handleAddCategory}
          />
        )}

        {activePage === 'goals' && (
          <SavingsGoalsPage
            profile={profile}
            goals={savingsGoals}
            onSaveGoal={handleSaveGoal}
            onDeleteGoal={handleDeleteGoal}
            onAdjustGoalBalance={handleAdjustGoalBalance}
          />
        )}

        {activePage === 'debt' && (
          <DebtPage
            profile={profile}
            debts={debts}
            debtPayments={debtPayments}
            onSaveDebt={handleSaveDebt}
            onDeleteDebt={handleDeleteDebt}
            onRecordPayment={handleRecordDebtPayment}
            onDeletePayment={handleDeleteDebtPayment}
          />
        )}

        {activePage === 'reports' && (
          <ReportsPage
            profile={profile}
            themeTokens={themeTokens}
            activeMonthKey={activeMonthKey}
            onChangeMonth={setActiveMonthKey}
            transactions={transactions}
            categories={categories}
            monthlyBudgets={monthlyBudgets}
            categoryBudgets={categoryBudgets}
            savingsGoals={savingsGoals}
            debts={debts}
          />
        )}

        {activePage === 'planner' && (
          <PlannerPage
            profile={profile}
            categories={categories}
            recurring={recurringTransactions}
            upcoming={upcomingItems}
            onSaveRecurring={handleSaveRecurring}
            onToggleRecurring={handleToggleRecurring}
            onDeleteRecurring={handleDeleteRecurring}
            onSaveReminder={handleSaveUpcoming}
            onDeleteReminder={handleDeleteUpcoming}
            onCompleteReminder={handleCompleteUpcoming}
          />
        )}

        {activePage === 'settings' && (
          <SettingsPage
            profile={profile}
            previewThemeId={previewThemeId}
            previewAppearance={previewAppearance}
            onPreviewTheme={(themeId, mode) => {
              setPreviewThemeId(themeId);
              setPreviewAppearance(mode);
            }}
            onApplyTheme={handleApplyTheme}
            onChangeLanguage={handleChangeLanguage}
            onAutoSaveProfile={handleAutoSaveProfile}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetAllData={handleResetAllData}
            onNotify={notify}
          />
        )}
      </AppShell>

      <TransactionModal
        open={txModalOpen}
        currency={profile.currency}
        activeMonthKey={activeMonthKey}
        categories={categories}
        existingTransactions={transactions}
        editingTransaction={editingTx}
        defaultType={txModalDefaultType}
        defaultDate={txModalDefaultDate}
        onSave={handleSaveTransaction}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
          setTxModalDefaultDate(undefined);
        }}
      />

      <OfflineIndicator />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </I18nProvider>
  );
}
