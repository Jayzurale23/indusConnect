import React, { useEffect, useState } from 'react';
import { Plus, Search, CheckCircle2, Clock, ShoppingBag, X, AlertCircle } from 'lucide-react';
import { apiRequest } from '../api';
import { Purchase, Supplier, RawMaterial } from '../types';

export const PurchasesView: React.FC = () => {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [supplierId, setSupplierId] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [leadTimeDays, setLeadTimeDays] = useState(1);
  const [paymentStatus, setPaymentStatus] = useState('paid');
  const [items, setItems] = useState<{ material_id: string; quantity: number; unit_price: number; unit: string }[]>([
    { material_id: '', quantity: 1000, unit_price: 38.5, unit: 'L' }
  ]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [pRes, catRes] = await Promise.all([
        apiRequest('/purchases'),
        apiRequest('/catalog'),
      ]);

      if (pRes.success) setPurchases(pRes.data);
      if (catRes.success) {
        setSuppliers(catRes.data.suppliers);
        setMaterials(catRes.data.rawMaterials);
        if (catRes.data.suppliers.length > 0) setSupplierId(catRes.data.suppliers[0].id);
        if (catRes.data.rawMaterials.length > 0) {
          setItems([{
            material_id: catRes.data.rawMaterials[0].id,
            quantity: 500,
            unit_price: 38.5,
            unit: catRes.data.rawMaterials[0].unit,
          }]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const subtotal = items.reduce((sum, it) => sum + (it.quantity * it.unit_price), 0);

  async function handleCreatePurchase(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    try {
      setCreating(true);
      const res = await apiRequest('/purchases', {
        method: 'POST',
        body: JSON.stringify({
          supplier_id: supplierId,
          purchase_date: purchaseDate,
          lead_time_days: leadTimeDays,
          payment_status: paymentStatus,
          items: items.map(it => ({
            material_id: it.material_id,
            quantity: Number(it.quantity),
            unit_price: Number(it.unit_price),
            unit: it.unit,
          })),
        }),
      });

      if (res.success) {
        setSuccessMsg(`Procurement recorded! Stock-in updated. Total: ₹${res.data.total_amount}`);
        setShowModal(false);
        const pRes = await apiRequest('/purchases');
        if (pRes.success) setPurchases(pRes.data);
      } else {
        setError(res.error?.message || 'Failed to record purchase');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
    } finally {
      setCreating(false);
    }
  }

  const filtered = purchases.filter(p =>
    (p.reference_number && p.reference_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (p.supplier_name && p.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Raw Milk & Material Procurement</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Record supplier raw milk inflows, track pricing benchmarks, and stock-in inventory
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white shadow-xs transition-colors"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Record Purchase
        </button>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center justify-between">
          <div className="flex items-center">
            <CheckCircle2 className="h-4 w-4 mr-2 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by PO # or supplier name..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium px-2">
          {filtered.length} Purchases Recorded
        </div>
      </div>

      {/* Purchases Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">PO Reference</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Lead Time</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3 text-right">Total Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">Loading procurement history...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">No purchases found.</td>
                </tr>
              ) : (
                filtered.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900 flex items-center">
                      <ShoppingBag className="h-3.5 w-3.5 mr-1.5 text-sky-500" />
                      {p.reference_number || `PO-${p.id.substring(0, 8)}`}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.purchase_date}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{p.supplier_name || 'Village Coop'}</td>
                    <td className="px-4 py-3 text-slate-500">{p.lead_time_days || 1} day(s)</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                        {p.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      ₹{p.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Purchase Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Record Procurement</h3>
                <p className="text-xs text-slate-500">Adds stock-in entry and logs supplier purchase</p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center">
                <AlertCircle className="h-4 w-4 mr-2 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreatePurchase} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Supplier</label>
                  <select
                    value={supplierId}
                    onChange={e => setSupplierId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-sky-500"
                    required
                  >
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Purchase Date</label>
                  <input
                    type="date"
                    value={purchaseDate}
                    onChange={e => setPurchaseDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-sky-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Raw Material</label>
                <div className="flex gap-2">
                  <select
                    value={items[0]?.material_id}
                    onChange={e => {
                      const mat = materials.find(m => m.id === e.target.value);
                      setItems([{ ...items[0], material_id: e.target.value, unit: mat?.unit || 'L' }]);
                    }}
                    className="flex-1 px-3 py-2 border border-slate-200 rounded-lg"
                    required
                  >
                    {materials.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity ({items[0]?.unit})</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={items[0]?.quantity}
                    onChange={e => setItems([{ ...items[0], quantity: parseFloat(e.target.value) || 0 }])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit Price (₹)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={items[0]?.unit_price}
                    onChange={e => setItems([{ ...items[0], unit_price: parseFloat(e.target.value) || 0 }])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Lead Time (Days)</label>
                  <input
                    type="number"
                    min="0"
                    value={leadTimeDays}
                    onChange={e => setLeadTimeDays(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Status</label>
                  <select
                    value={paymentStatus}
                    onChange={e => setPaymentStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-sky-50 rounded-xl flex items-center justify-between border border-sky-100">
                <span className="font-semibold text-sky-900">Total Purchase Value</span>
                <span className="text-lg font-bold text-sky-900">₹{subtotal.toFixed(2)}</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 font-semibold"
                >
                  {creating ? 'Saving...' : 'Record Purchase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
