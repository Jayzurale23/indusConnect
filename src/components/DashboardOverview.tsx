import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  ShoppingCart,
  Factory,
  Package,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  DollarSign,
  FileText,
  RefreshCw,
  Calendar,
  AlertTriangle,
  AlertCircle,
  Filter,
} from 'lucide-react';
import { apiRequest } from '../api';
import { Business, User, Invoice } from '../types';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface DashboardOverviewProps {
  business: Business | null;
  user: User | null;
  setActiveTab: (tab: string) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  business,
  user,
  setActiveTab,
}) => {
  const [timeFilter, setTimeFilter] = useState<'day' | 'month' | 'all'>('month');
  const [daily, setDaily] = useState<any>(null);
  const [monthly, setMonthly] = useState<any>(null);
  const [salesHistory, setSalesHistory] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [dailyRes, monthlyRes, salesRes, invRes, invoicesRes] = await Promise.all([
        apiRequest('/summaries/daily'),
        apiRequest('/summaries/monthly'),
        apiRequest('/analytics/sales-history'),
        apiRequest('/inventory'),
        apiRequest('/invoices'),
      ]);

      if (dailyRes.success) setDaily(dailyRes.data);
      if (monthlyRes.success) setMonthly(monthlyRes.data);
      if (salesRes.success) setSalesHistory(salesRes.data || []);
      if (invRes.success) setInventory(invRes.data || []);
      if (invoicesRes.success) setInvoices(invoicesRes.data || []);
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function handleManualRefresh() {
    setRefreshing(true);
    await loadData();
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const currentMonthPrefix = todayStr.substring(0, 7); // YYYY-MM

  // Filter invoices and history based on selected filter
  const todayInvoices = invoices.filter(inv => inv.invoice_date === todayStr);
  const monthInvoices = invoices.filter(inv => inv.invoice_date?.startsWith(currentMonthPrefix));

  const displayInvoices =
    timeFilter === 'day'
      ? todayInvoices
      : timeFilter === 'month'
      ? monthInvoices
      : invoices;

  // Filter metrics based on timeFilter
  let displaySales = 0;
  let displayInvoicesCount = 0;
  let displayProcurement = 0;
  let displayProduction = 0;
  let displayReceivablesDue = 0;
  let displayReceivablesPaid = 0;
  let filterLabel = '';

  if (timeFilter === 'day') {
    filterLabel = `Today (${todayStr})`;
    displaySales = daily?.sales_total ?? todayInvoices.reduce((s, i) => s + (Number(i.total) || 0), 0);
    displayInvoicesCount = daily?.invoices_count ?? todayInvoices.length;
    displayProcurement = daily?.procurement_total ?? 0;
    displayProduction = daily?.production_total_quantity ?? 0;
    displayReceivablesDue = daily?.receivables?.outstanding ?? 0;
    displayReceivablesPaid = daily?.receivables?.total_paid ?? 0;
  } else if (timeFilter === 'month') {
    filterLabel = monthly?.month || `This Month (${currentMonthPrefix})`;
    displaySales = monthly?.month_sales_total ?? monthInvoices.reduce((s, i) => s + (Number(i.total) || 0), 0);
    displayInvoicesCount = monthInvoices.length;
    displayProcurement = monthly?.month_procurement ?? monthly?.procurement_total ?? 0;
    displayProduction = monthly?.month_production ?? monthly?.production_total_quantity ?? 0;
    displayReceivablesDue = monthly?.month_receivables?.outstanding ?? (displaySales - monthInvoices.filter(i => i.payment_status === 'paid').reduce((s, i) => s + (Number(i.total) || 0), 0));
    displayReceivablesPaid = monthly?.month_receivables?.total_paid ?? monthInvoices.filter(i => i.payment_status === 'paid').reduce((s, i) => s + (Number(i.total) || 0), 0);
  } else {
    filterLabel = 'All-Time Financial History';
    displaySales = monthly?.all_time_sales ?? invoices.reduce((s, i) => s + (Number(i.total) || 0), 0);
    displayInvoicesCount = monthly?.all_time_invoices_count ?? invoices.length;
    displayProcurement = monthly?.all_time_procurement ?? monthly?.procurement_total ?? 0;
    displayProduction = monthly?.all_time_production ?? monthly?.production_total_quantity ?? 0;
    displayReceivablesDue = monthly?.receivables?.outstanding ?? 0;
    displayReceivablesPaid = monthly?.receivables?.total_paid ?? 0;
  }

  // Aggregate sales by date for timeline chart
  const salesByDate: Record<string, number> = {};
  salesHistory.forEach(s => {
    if (s.date) {
      if (timeFilter === 'day' && s.date !== todayStr) return;
      if (timeFilter === 'month' && !s.date.startsWith(currentMonthPrefix)) return;
      salesByDate[s.date] = (salesByDate[s.date] || 0) + (Number(s.total) || 0);
    }
  });

  // Ensure current day or selected month days are included in chart if empty
  if (timeFilter === 'day' && Object.keys(salesByDate).length === 0) {
    salesByDate[todayStr] = displaySales;
  }

  const sortedDates = Object.keys(salesByDate).sort();
  const recentDates = timeFilter === 'day' ? sortedDates : sortedDates.slice(-30);
  const chartData = recentDates.map(date => ({
    fullDate: date,
    date: date.length >= 10 ? date.substring(5) : date, // MM-DD
    sales: Math.round(salesByDate[date]),
  }));

  // Low & Out-of-Stock warnings for dashboard
  const outOfStockItems = inventory.filter(i => (i.current_quantity ?? 0) <= 0);
  const lowStockItems = inventory.filter(i => (i.current_quantity ?? 0) > 0 && (i.current_quantity ?? 0) <= (i.type === 'product' ? 20 : 50));

  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">
              Welcome back, {user?.name || 'Dairy Operator'} 👋
            </h1>
            <button
              onClick={handleManualRefresh}
              disabled={refreshing}
              title="Refresh ledger state"
              className="p-1 text-slate-400 hover:text-emerald-600 rounded transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {business?.business_name} • {business?.udyam_number} • {business?.enterprise_size} Enterprise
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setActiveTab('invoices')}
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer"
          >
            <TrendingUp className="h-4 w-4 mr-1.5" />
            + New Invoice
          </button>
          <button
            onClick={() => setActiveTab('purchases')}
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-900 text-white shadow-xs transition-colors cursor-pointer"
          >
            <ShoppingCart className="h-4 w-4 mr-1.5" />
            + Milk Purchase
          </button>
          <button
            onClick={() => setActiveTab('production')}
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
          >
            <Factory className="h-4 w-4 mr-1.5" />
            Record Batch
          </button>
        </div>
      </div>

      {/* Out-of-Stock Alert on Dashboard */}
      {(outOfStockItems.length > 0 || lowStockItems.length > 0) && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <div className="font-bold text-amber-900">
                Inventory Stock Alert (Strict Non-Negative Stock Active)
              </div>
              <div className="flex flex-wrap gap-2 mt-1">
                {outOfStockItems.map(item => (
                  <span key={item.id} className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                    <AlertCircle className="h-3 w-3 mr-1 text-rose-600" />
                    {item.name}: Out of Stock (0 {item.unit})
                  </span>
                ))}
                {lowStockItems.map(item => (
                  <span key={item.id} className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    <AlertTriangle className="h-3 w-3 mr-1 text-amber-600" />
                    {item.name}: About to out of stock ({item.current_quantity} {item.unit} left)
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('production')}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg text-xs shrink-0 cursor-pointer shadow-xs"
          >
            Produce Stock Now
          </button>
        </div>
      )}

      {/* Date Filter Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-50 text-emerald-700 rounded-lg">
            <Filter className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              Dashboard Time Filter
              <span className="text-[11px] font-normal text-emerald-700 bg-emerald-50 px-2 py-0.2 rounded-full border border-emerald-200">
                {filterLabel}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Select time period to dynamically calculate sales, procurement, output & receivables
            </p>
          </div>
        </div>

        {/* Filter Buttons: Day, Month, All Time */}
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold self-stretch sm:self-auto justify-center">
          <button
            onClick={() => setTimeFilter('day')}
            className={`px-3.5 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
              timeFilter === 'day'
                ? 'bg-white text-emerald-700 shadow-xs font-bold ring-1 ring-slate-200/50'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="h-3.5 w-3.5 text-emerald-600" />
            Day (Today)
          </button>

          <button
            onClick={() => setTimeFilter('month')}
            className={`px-3.5 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
              timeFilter === 'month'
                ? 'bg-white text-emerald-700 shadow-xs font-bold ring-1 ring-slate-200/50'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="h-3.5 w-3.5 text-emerald-600" />
            Month (This Month)
          </button>

          <button
            onClick={() => setTimeFilter('all')}
            className={`px-3.5 py-1.5 rounded-md transition-all cursor-pointer ${
              timeFilter === 'all'
                ? 'bg-white text-slate-900 shadow-xs font-bold ring-1 ring-slate-200/50'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {/* Metric Cards Grid - Automatically updates based on filter */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Invoiced Sales */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              {timeFilter === 'day' ? "Today's Sales" : timeFilter === 'month' ? "Month Sales" : "Total Invoiced Sales"}
            </span>
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-slate-900">
              ₹{displaySales.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
            <div className="flex items-center mt-1 text-xs text-emerald-600 font-medium">
              <ArrowUpRight className="h-3.5 w-3.5 mr-0.5" />
              <span>{displayInvoicesCount} {timeFilter === 'day' ? 'bills issued today' : 'invoices recorded'}</span>
            </div>
          </div>
        </div>

        {/* Raw Milk Procurement */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              {timeFilter === 'day' ? "Today's Procurement" : timeFilter === 'month' ? "Month Procurement" : "Raw Milk Procurement"}
            </span>
            <span className="p-2 bg-sky-50 text-sky-600 rounded-lg">
              <ShoppingCart className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-slate-900">
              ₹{displayProcurement.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
            <div className="flex items-center mt-1 text-xs text-sky-600">
              <Clock className="h-3.5 w-3.5 mr-1" />
              <span>Direct farmer/coop inflow</span>
            </div>
          </div>
        </div>

        {/* Production Quantity */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              {timeFilter === 'day' ? "Today's Yield" : timeFilter === 'month' ? "Month Output" : "Finished Yield Output"}
            </span>
            <span className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Factory className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-slate-900">
              {displayProduction.toLocaleString('en-IN', { maximumFractionDigits: 1 })} kg
            </p>
            <div className="flex items-center mt-1 text-xs text-slate-500">
              <span>Paneer & Curd Processing</span>
            </div>
          </div>
        </div>

        {/* Receivables & Outstanding */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Outstanding Receivables
            </span>
            <span className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-slate-900">
              ₹{displayReceivablesDue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
            <div className="flex items-center mt-1 text-xs text-purple-600 font-medium">
              <span>₹{displayReceivablesPaid.toLocaleString('en-IN', { maximumFractionDigits: 0 })} collected</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts & Status Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Trend Chart */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Sales Revenue Timeline ({timeFilter === 'day' ? 'Today' : timeFilter === 'month' ? 'This Month' : 'Historical'})
              </h2>
              <p className="text-xs text-slate-500">Chronological invoice transactions & daily collections in ₹</p>
            </div>
            <button
              onClick={() => setActiveTab('reports')}
              className="text-xs font-medium text-emerald-600 hover:text-emerald-700 flex items-center cursor-pointer"
            >
              Full Report <ArrowUpRight className="h-3 w-3 ml-0.5" />
            </button>
          </div>
          <div className="h-64 flex items-center justify-center">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v}`} />
                  <Tooltip
                    formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, 'Sales Total']}
                    labelFormatter={(label, items) => {
                      const item = items && items[0]?.payload;
                      return item?.fullDate ? `Date: ${item.fullDate}` : `Date: ${label}`;
                    }}
                    contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '12px', border: 'none' }}
                  />
                  <Area type="monotone" dataKey="sales" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#salesGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center p-6 border border-dashed border-slate-200 rounded-xl max-w-sm">
                <FileText className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-700">No Sales Invoices in {filterLabel}</p>
                <p className="text-[11px] text-slate-500 mt-1 mb-3">
                  Create a customer invoice to view real-time revenue analytics for this timeframe.
                </p>
                <button
                  onClick={() => setActiveTab('invoices')}
                  className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs cursor-pointer"
                >
                  <TrendingUp className="h-3.5 w-3.5 mr-1" />
                  Create Invoice
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Current Inventory Snapshot with low stock status */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900">Current Stock Levels</h2>
              <button
                onClick={() => setActiveTab('inventory')}
                className="text-xs font-medium text-emerald-600 hover:text-emerald-700 cursor-pointer"
              >
                View Ledger
              </button>
            </div>
            <div className="space-y-2.5">
              {inventory.slice(0, 5).map(item => {
                const isZero = (item.current_quantity ?? 0) <= 0;
                const isLow = (item.current_quantity ?? 0) > 0 && (item.current_quantity ?? 0) <= (item.type === 'product' ? 20 : 50);

                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-2.5 rounded-lg border transition-colors ${
                      isZero
                        ? 'bg-rose-50/50 border-rose-200'
                        : isLow
                        ? 'bg-amber-50/50 border-amber-200'
                        : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className={`h-7 w-7 rounded-md flex items-center justify-center text-xs font-bold ${
                        item.type === 'product' ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-700'
                      }`}>
                        {item.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800 leading-none">{item.name}</p>
                        <div className="mt-1 flex items-center gap-1">
                          {isZero ? (
                            <span className="text-[10px] font-bold text-rose-600">Out of Stock</span>
                          ) : isLow ? (
                            <span className="text-[10px] font-bold text-amber-700">About to out of stock</span>
                          ) : (
                            <span className="text-[10px] text-slate-400 capitalize">{item.type.replace('_', ' ')}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-xs font-bold ${
                        isZero ? 'text-rose-600' : isLow ? 'text-amber-700' : 'text-slate-900'
                      }`}>
                        {Math.max(0, item.current_quantity ?? 0)} {item.unit}
                      </p>
                      {item.selling_price && (
                        <p className="text-[10px] text-slate-500">₹{item.selling_price}/{item.unit}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Zero-Deficit Protection:</span>
              <span className="inline-flex items-center text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                <CheckCircle2 className="h-3 w-3 mr-1" /> Active
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filtered Invoices Section */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Invoices & Ingestions ({filterLabel})
            </h2>
            <p className="text-xs text-slate-500">Filtered transaction stream for selected date period</p>
          </div>
          <button
            onClick={() => setActiveTab('invoices')}
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center cursor-pointer"
          >
            All Invoices ({invoices.length}) <ArrowUpRight className="h-3.5 w-3.5 ml-0.5" />
          </button>
        </div>

        {displayInvoices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Invoice #</th>
                  <th className="py-2.5 px-3 font-semibold">Customer / Buyer</th>
                  <th className="py-2.5 px-3 font-semibold">Date</th>
                  <th className="py-2.5 px-3 font-semibold">Payment Mode</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayInvoices.slice(0, 6).map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-medium text-emerald-700">{inv.invoice_number}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">{inv.customer_name || 'General Buyer'}</td>
                    <td className="py-2.5 px-3 text-slate-500">{inv.invoice_date}</td>
                    <td className="py-2.5 px-3 capitalize text-slate-600">{inv.payment_method || 'UPI'}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                          inv.payment_status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {inv.payment_status === 'paid' ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                      ₹{Number(inv.total).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-slate-500">
            No transactions in the ledger for {filterLabel}. Click "+ New Invoice" to record one.
          </div>
        )}
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => setActiveTab('reports')}
          className="bg-white p-4 rounded-xl border border-slate-200 hover:border-emerald-500 cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <FileText className="h-5 w-5" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-600" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 mt-3">Lender Performance Report</h3>
          <p className="text-xs text-slate-500 mt-1">
            Audited sales, procurement and cashflow metrics for loan applications.
          </p>
        </div>

        <div
          onClick={() => setActiveTab('imports')}
          className="bg-white p-4 rounded-xl border border-slate-200 hover:border-sky-500 cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="p-2 bg-sky-50 text-sky-600 rounded-lg group-hover:bg-sky-600 group-hover:text-white transition-colors">
              <Package className="h-5 w-5" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-sky-600" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 mt-3">Historical CSV Import</h3>
          <p className="text-xs text-slate-500 mt-1">
            Bulk upload past sales and invoices with instant duplicate validation.
          </p>
        </div>

        <div
          onClick={() => setActiveTab('consent')}
          className="bg-white p-4 rounded-xl border border-slate-200 hover:border-purple-500 cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-purple-600" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 mt-3">Bank Consent & Sharing</h3>
          <p className="text-xs text-slate-500 mt-1">
            Grant permission to Bank of Maharashtra and lenders to inspect verified records.
          </p>
        </div>
      </div>
    </div>
  );
};
