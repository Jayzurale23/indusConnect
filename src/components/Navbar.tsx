import React from 'react';
import { Milk, RefreshCw, LogOut, ShieldCheck, Building2, User } from 'lucide-react';
import { Business, User as UserType } from '../types';

interface NavbarProps {
  business: Business | null;
  user: UserType | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  onResetDemo: () => void;
  isResetting: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  business,
  user,
  activeTab,
  setActiveTab,
  onLogout,
  onResetDemo,
  isResetting,
}) => {
  const tabs = [
    { id: 'overview', label: 'Dashboard' },
    { id: 'invoices', label: 'Sales & Invoices' },
    { id: 'purchases', label: 'Procurement' },
    { id: 'production', label: 'Production' },
    { id: 'inventory', label: 'Inventory' },
    { id: 'expenses', label: 'Expenses' },
    { id: 'reports', label: 'Reports & Readiness' },
    { id: 'resilience', label: 'Trust & Resilience' },
    { id: 'imports', label: 'CSV Import' },
    { id: 'consent', label: 'Consent Sharing' },
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
              <Milk className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold tracking-tight text-slate-900">DairyPulse</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800">
                  MSME Edition
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Digital Growth & Finance-Readiness Platform
              </p>
            </div>
          </div>

          {/* Business & User Info */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            {business && (
              <div className="hidden md:flex items-center text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                <Building2 className="h-3.5 w-3.5 mr-1.5 text-slate-500" />
                <span className="font-semibold text-slate-800 mr-1">{business.business_name}</span>
                <span className="text-slate-400">({business.location})</span>
              </div>
            )}

            {user && (
              <div className="flex items-center space-x-2 text-xs">
                <div className="h-7 w-7 rounded-full bg-slate-200 flex items-center justify-center text-slate-700 font-semibold">
                  {user.name.charAt(0)}
                </div>
                <div className="hidden lg:block text-left">
                  <p className="font-medium text-slate-800 leading-tight">{user.name}</p>
                  <p className="text-[11px] text-slate-500 capitalize">{user.role}</p>
                </div>
              </div>
            )}

            {/* Reset Demo Data Button */}
            <button
              onClick={onResetDemo}
              disabled={isResetting}
              className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
              title="Reset synthetic database to default 90-day state"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1 text-slate-500 ${isResetting ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Reset Seed</span>
            </button>

            {/* Logout */}
            <button
              onClick={onLogout}
              className="inline-flex items-center p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 overflow-x-auto py-2 scrollbar-none border-t border-slate-100">
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
