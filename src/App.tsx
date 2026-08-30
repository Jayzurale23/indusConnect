import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { DashboardOverview } from './components/DashboardOverview';
import { InvoicesView } from './components/InvoicesView';
import { PurchasesView } from './components/PurchasesView';
import { ProductionView } from './components/ProductionView';
import { InventoryView } from './components/InventoryView';
import { ExpensesView } from './components/ExpensesView';
import { ReportsView } from './components/ReportsView';
import { ImportsView } from './components/ImportsView';
import { ConsentView } from './components/ConsentView';
import { TrustResilienceView } from './components/TrustResilienceView';
import { LoginView } from './components/LoginView';
import { apiRequest, getAuthToken, setAuthToken, clearAuthToken } from './api';
import { Business, User } from './types';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [isInitializing, setIsInitializing] = useState(true);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    checkAuthAndInit();
  }, []);

  async function checkAuthAndInit() {
    try {
      setIsInitializing(true);
      // Auto-login or verify existing token
      let token = getAuthToken();
      if (!token) {
        // Automatically perform login for seamless preview experience
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username: 'owner@dairypulse.in', password: 'admin123' }),
        });
        if (res.success && res.data?.access_token) {
          setAuthToken(res.data.access_token);
          setUser(res.data.user);
          setBusiness(res.data.business);
          return;
        }
      }

      // If token exists, fetch current user info
      const meRes = await apiRequest('/auth/me');
      if (meRes.success) {
        setUser(meRes.data.user);
        setBusiness(meRes.data.business);
      } else {
        clearAuthToken();
        setUser(null);
        setBusiness(null);
      }
    } catch (err) {
      console.warn('Authentication check note:', err);
    } finally {
      setIsInitializing(false);
    }
  }

  function handleLogout() {
    clearAuthToken();
    setUser(null);
    setBusiness(null);
  }

  function handleLoginSuccess(u: User, b: Business) {
    setUser(u);
    setBusiness(b);
  }

  async function handleResetDemo() {
    if (!window.confirm('Clear all ledger data and start with a fresh empty user account?')) {
      return;
    }
    try {
      setIsResetting(true);
      await apiRequest('/auth/clear-data', { method: 'POST' });
      window.location.reload();
    } catch (err) {
      console.error('Failed to clear data', err);
    } finally {
      setIsResetting(false);
    }
  }

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="h-10 w-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-500 font-medium">Booting DairyPulse MSME Engine...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <Navbar
        business={business}
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
        onResetDemo={handleResetDemo}
        isResetting={isResetting}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'overview' && (
          <DashboardOverview
            business={business}
            user={user}
            setActiveTab={setActiveTab}
          />
        )}
        {activeTab === 'invoices' && <InvoicesView />}
        {activeTab === 'purchases' && <PurchasesView />}
        {activeTab === 'production' && <ProductionView />}
        {activeTab === 'inventory' && <InventoryView />}
        {activeTab === 'expenses' && <ExpensesView />}
        {activeTab === 'reports' && <ReportsView business={business} />}
        {activeTab === 'resilience' && <TrustResilienceView />}
        {activeTab === 'imports' && <ImportsView setActiveTab={setActiveTab} />}
        {activeTab === 'consent' && <ConsentView business={business} />}
      </main>

      <footer className="bg-white border-t border-slate-200 py-3 text-center text-xs text-slate-400">
        <p>DairyPulse MSME Operating System • Real-Time Transaction Engine • Underwriting & Credit Ready</p>
      </footer>
    </div>
  );
}

export default App;
