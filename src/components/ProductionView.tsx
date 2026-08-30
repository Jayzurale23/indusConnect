import React, { useEffect, useState } from 'react';
import { Plus, Factory, CheckCircle2, Clock, X, AlertCircle, Sparkles } from 'lucide-react';
import { apiRequest } from '../api';
import { ProductionRecord, Product, RawMaterial } from '../types';

export const ProductionView: React.FC = () => {
  const [records, setRecords] = useState<ProductionRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form State
  const [productId, setProductId] = useState('');
  const [prodDate, setProdDate] = useState(new Date().toISOString().split('T')[0]);
  const [quantity, setQuantity] = useState(25);
  const [batchRef, setBatchRef] = useState(`BATCH-${new Date().toISOString().split('T')[0].replace(/-/g, '')}`);
  const [notes, setNotes] = useState('Daily Morning Processing');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [recRes, catRes] = await Promise.all([
        apiRequest('/production'),
        apiRequest('/catalog'),
      ]);

      if (recRes.success) setRecords(recRes.data);
      if (catRes.success) {
        setProducts(catRes.data.products);
        setMaterials(catRes.data.rawMaterials);
        if (catRes.data.products.length > 0) setProductId(catRes.data.products[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const selectedProduct = products.find(p => p.id === productId);
  const estimatedMilkConsumption = selectedProduct?.name.toLowerCase().includes('paneer')
    ? quantity * 8.0
    : selectedProduct?.name.toLowerCase().includes('curd')
    ? quantity * 1.05
    : quantity * 1.0;

  async function handleRecordProduction(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    try {
      setCreating(true);
      const res = await apiRequest('/production', {
        method: 'POST',
        body: JSON.stringify({
          product_id: productId,
          date: prodDate,
          quantity_produced: Number(quantity),
          unit: selectedProduct?.unit || 'kg',
          batch_reference: batchRef,
          notes,
        }),
      });

      if (res.success) {
        setSuccessMsg(`Production logged! Yield: ${res.data.quantity_produced} ${selectedProduct?.unit || 'kg'}, raw milk stock automatically deducted.`);
        setShowModal(false);
        const recRes = await apiRequest('/production');
        if (recRes.success) setRecords(recRes.data);
      } else {
        setError(res.error?.message || 'Failed to record production');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dairy Processing & Production</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Log daily processing yields (Paneer, Curd, Buttermilk) with automatic recipe-based milk consumption
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition-colors"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Record Production Batch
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

      {/* Recipe Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200 flex items-start space-x-3">
          <div className="p-2 bg-amber-100 text-amber-800 rounded-lg shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-amber-900">Standard Paneer Yield Formula</h3>
            <p className="text-xs text-amber-700 mt-0.5">
              1.0 kg Paneer Output = 8.0 L Raw Milk Inflow. The backend atomically deducts 8L raw milk per kg produced.
            </p>
          </div>
        </div>
        <div className="bg-sky-50/70 p-4 rounded-xl border border-sky-200 flex items-start space-x-3">
          <div className="p-2 bg-sky-100 text-sky-800 rounded-lg shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-sky-900">Standard Curd Yield Formula</h3>
            <p className="text-xs text-sky-700 mt-0.5">
              1.0 kg Curd Output = 1.05 L Raw Milk Inflow + starter culture.
            </p>
          </div>
        </div>
      </div>

      {/* Production Records Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Batch Reference</th>
                <th className="px-4 py-3">Estimated Raw Milk Consumed</th>
                <th className="px-4 py-3 text-right">Yield Produced</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">Loading production history...</td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">No production logs found.</td>
                </tr>
              ) : (
                records.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-600">{r.date}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900 flex items-center">
                      <Factory className="h-3.5 w-3.5 mr-1.5 text-amber-500" />
                      {r.product_name || 'Paneer'}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{r.batch_reference || 'Standard Batch'}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {Math.round(r.quantity_produced * 8.0)} L Raw Milk
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {r.quantity_produced} {r.unit}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Production Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Record Production Yield</h3>
                <p className="text-xs text-slate-500">Adds product stock and auto-deducts milk</p>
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

            <form onSubmit={handleRecordProduction} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Finished Product</label>
                <select
                  value={productId}
                  onChange={e => setProductId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500"
                  required
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Yield Quantity ({selectedProduct?.unit || 'kg'})</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={quantity}
                    onChange={e => setQuantity(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={prodDate}
                    onChange={e => setProdDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Batch Reference</label>
                <input
                  type="text"
                  value={batchRef}
                  onChange={e => setBatchRef(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              {/* Recipe calculation preview */}
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-amber-800 font-medium">Estimated Raw Milk Consumed:</span>
                  <span className="font-bold text-amber-900">{estimatedMilkConsumption.toFixed(1)} L</span>
                </div>
                <p className="text-[11px] text-amber-600 mt-1">
                  Will be automatically deducted from Raw Milk inventory upon submission.
                </p>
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
                  className="px-5 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-semibold"
                >
                  {creating ? 'Saving...' : 'Record Batch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
