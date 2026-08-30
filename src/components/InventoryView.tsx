import React, { useEffect, useState } from 'react';
import { Layers, ArrowDownLeft, ArrowUpRight, History, PackageCheck, AlertTriangle, TrendingUp, Sparkles } from 'lucide-react';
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            Inventory & Demand Intelligence
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Predictive stock runout forecasting, upstream raw milk replenishment planning, and real-time ledger
          </p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
          <button
            onClick={() => setTab('forecasting')}
            className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 ${
              tab === 'forecasting' ? 'bg-white text-emerald-800 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
            Demand Forecasting
          </button>
          <button
            onClick={() => setTab('current')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              tab === 'current' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Current Stock ({items.length})
          </button>
          <button
            onClick={() => setTab('ledger')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              tab === 'ledger' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Audit Ledger ({ledger.length})
          </button>
        </div>
      </div>

      {tab === 'forecasting' ? (
        <ForecastingPanel />
      ) : tab === 'current' ? (
        <div className="space-y-6">

          {/* Raw Materials */}
          <div>
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Raw Materials & Inflow Stock
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {materials.map(m => (
                <div key={m.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">{m.name}</span>
                    <span className="p-1.5 bg-sky-50 text-sky-600 rounded-md text-xs font-bold">
                      RAW
                    </span>
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-bold text-slate-900">
                      {m.current_quantity.toLocaleString('en-IN')} <span className="text-xs text-slate-500 font-normal">{m.unit}</span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1 flex items-center">
                      <PackageCheck className="h-3.5 w-3.5 mr-1 text-sky-500" />
                      Dynamic balance
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Finished Products */}
          <div>
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Finished Dairy Products Stock
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {products.map(p => (
                <div key={p.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">{p.name}</span>
                    <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-md text-xs font-bold">
                      ₹{p.selling_price}/{p.unit}
                    </span>
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-bold text-slate-900">
                      {p.current_quantity.toLocaleString('en-IN')} <span className="text-xs text-slate-500 font-normal">{p.unit}</span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1 flex items-center">
                      <PackageCheck className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                      Available for invoicing
                    </p>
                  </div>
                </div>
              ))}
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
