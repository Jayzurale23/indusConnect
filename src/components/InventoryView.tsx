import React, { useEffect, useState } from 'react';
import { Layers, ArrowDownLeft, ArrowUpRight, History, PackageCheck, AlertTriangle, AlertCircle, CheckCircle2, TrendingUp, Sparkles, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../api';
import { InventoryItem, InventoryTransaction } from '../types';
import { ForecastingPanel } from './ForecastingPanel';

export const InventoryView: React.FC = () => {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [ledger, setLedger] = useState<InventoryTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'current' | 'forecasting' | 'ledger'>('forecasting');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [invRes, ledgRes] = await Promise.all([
        apiRequest('/inventory'),
        apiRequest('/analytics/inventory-history'),
      ]);

      if (invRes.success) setItems(invRes.data);
      if (ledgRes.success) setLedger(ledgRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const products = items.filter(i => i.type === 'product');
  const materials = items.filter(i => i.type === 'raw_material');

  const outOfStockItems = items.filter(i => i.current_quantity <= 0);
  const lowStockItems = items.filter(i => i.current_quantity > 0 && i.current_quantity <= (i.type === 'product' ? 20 : 50));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            Inventory & Demand Intelligence
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Non-negative live stock guard, out-of-stock prevention, and real-time inventory ledger
          </p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
          <button
            onClick={() => setTab('forecasting')}
            className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
              tab === 'forecasting' ? 'bg-white text-emerald-800 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
            Demand Forecasting
          </button>
          <button
            onClick={() => setTab('current')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              tab === 'current' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Current Stock ({items.length})
          </button>
          <button
            onClick={() => setTab('ledger')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              tab === 'ledger' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Audit Ledger ({ledger.length})
          </button>
        </div>
      </div>

      {/* Stock Health Alert Banner */}
      {(outOfStockItems.length > 0 || lowStockItems.length > 0) && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <div className="font-bold text-amber-900 flex items-center gap-2">
                Inventory Stock Protection Active
                <span className="text-[11px] font-normal text-amber-700">
                  (Stock is strictly non-negative & bills exceeding stock are blocked)
                </span>
              </div>
              <div className="flex flex-wrap gap-2 mt-1.5">
                {outOfStockItems.map(item => (
                  <span key={item.id} className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                    <AlertCircle className="h-3 w-3 mr-1 text-rose-600" />
                    {item.name}: Out of Stock (0 {item.unit})
                  </span>
                ))}
                {lowStockItems.map(item => (
                  <span key={item.id} className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                    <AlertTriangle className="h-3 w-3 mr-1 text-amber-600" />
                    {item.name}: About to out of stock ({item.current_quantity} {item.unit} left)
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'forecasting' ? (
        <ForecastingPanel />
      ) : tab === 'current' ? (
        <div className="space-y-6">
          {/* Finished Products */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Finished Dairy Products Stock
              </h2>
              <span className="text-xs text-slate-400">Bills are blocked if order quantity exceeds available stock</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {products.map(p => {
                const isZero = p.current_quantity <= 0;
                const isLow = p.current_quantity > 0 && p.current_quantity <= 20;

                return (
                  <div
                    key={p.id}
                    className={`bg-white p-5 rounded-xl border transition-all shadow-xs ${
                      isZero
                        ? 'border-rose-200 bg-rose-50/20'
                        : isLow
                        ? 'border-amber-200 bg-amber-50/20'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">{p.name}</span>
                      <span className="p-1.5 bg-emerald-50 text-emerald-700 rounded-md text-xs font-bold">
                        ₹{p.selling_price}/{p.unit}
                      </span>
                    </div>

                    <div className="mt-3">
                      <p className={`text-2xl font-black ${
                        isZero ? 'text-rose-600' : isLow ? 'text-amber-700' : 'text-slate-900'
                      }`}>
                        {Math.max(0, p.current_quantity).toLocaleString('en-IN')}{' '}
                        <span className="text-xs font-normal text-slate-500">{p.unit}</span>
                      </p>

                      {/* Status indicator tag */}
                      <div className="mt-2 flex items-center">
                        {isZero ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            About to out of stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-600" />
                            In Stock ({p.current_quantity} {p.unit})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Raw Materials */}
          <div>
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Raw Materials & Inflow Stock
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {materials.map(m => {
                const isZero = m.current_quantity <= 0;
                const isLow = m.current_quantity > 0 && m.current_quantity <= 50;

                return (
                  <div
                    key={m.id}
                    className={`bg-white p-5 rounded-xl border transition-all shadow-xs ${
                      isZero
                        ? 'border-rose-200 bg-rose-50/20'
                        : isLow
                        ? 'border-amber-200 bg-amber-50/20'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">{m.name}</span>
                      <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md text-xs font-bold">
                        RAW
                      </span>
                    </div>

                    <div className="mt-3">
                      <p className={`text-2xl font-black ${
                        isZero ? 'text-rose-600' : isLow ? 'text-amber-700' : 'text-slate-900'
                      }`}>
                        {Math.max(0, m.current_quantity).toLocaleString('en-IN')}{' '}
                        <span className="text-xs font-normal text-slate-500">{m.unit}</span>
                      </p>

                      <div className="mt-2 flex items-center">
                        {isZero ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            About to out of stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-100 text-sky-800 border border-sky-200">
                            <CheckCircle2 className="h-3 w-3 mr-1 text-sky-600" />
                            In Stock
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Ledger Table */
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Item Category</th>
                  <th className="px-4 py-3">Transaction Type</th>
                  <th className="px-4 py-3 text-right">Inflow (+IN)</th>
                  <th className="px-4 py-3 text-right">Outflow (-OUT)</th>
                  <th className="px-4 py-3">Unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">Loading ledger...</td>
                  </tr>
                ) : ledger.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">No ledger transactions found.</td>
                  </tr>
                ) : (
                  ledger.slice(0, 100).map(tx => (
                    <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 text-slate-500 font-mono text-[11px]">
                        {new Date(tx.date).toLocaleDateString()} {new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 capitalize">
                        {tx.item_type.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                          tx.transaction_type.includes('output') || tx.transaction_type.includes('purchase') || tx.transaction_type.includes('opening')
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}>
                          {tx.transaction_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                        {tx.quantity_in > 0 ? `+${tx.quantity_in}` : '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-rose-600">
                        {tx.quantity_out > 0 ? `-${tx.quantity_out}` : '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{tx.unit}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
