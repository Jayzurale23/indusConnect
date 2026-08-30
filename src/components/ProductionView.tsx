import React, { useEffect, useState } from 'react';
import { Plus, Factory, CheckCircle2, X, AlertCircle, Sparkles, Package, Layers, Droplets } from 'lucide-react';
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
        if (catRes.data.products.length > 0 && !productId) {
          setProductId(catRes.data.products[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const selectedProduct = products.find(p => p.id === productId);
  const rawMilkMaterial = materials.find(m => m.id === 'm-raw-milk');
  const availableMilk = rawMilkMaterial?.current_stock ?? 0;

  const estimatedMilkConsumption = selectedProduct?.name.toLowerCase().includes('paneer')
    ? quantity * 8.0
    : selectedProduct?.name.toLowerCase().includes('curd')
    ? quantity * 1.05
    : quantity * 1.0;

  const currentProductStock = selectedProduct?.current_stock ?? 0;
  const projectedProductStock = Math.round((currentProductStock + Number(quantity || 0)) * 100) / 100;

  function openProductionModalFor(prodId?: string) {
    if (prodId) setProductId(prodId);
    setQuantity(25);
    setBatchRef(`BATCH-${new Date().toISOString().split('T')[0].replace(/-/g, '')}`);
    setError(null);
    setShowModal(true);
  }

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
        const newStock = res.data?.current_stock ?? (currentProductStock + Number(quantity));
        const prodName = res.data?.product_name || selectedProduct?.name || 'Product';
        const unit = selectedProduct?.unit || 'kg';

        setSuccessMsg(`✅ Production logged successfully! Added +${quantity} ${unit} to ${prodName}. Current stock is now ${newStock} ${unit}.`);
        setShowModal(false);

        // Immediately refresh full data (catalog + records)
        await loadData();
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
            Log daily processing yields (Paneer, Curd, Buttermilk, Milk) with automatic recipe-based raw milk deduction
          </p>
        </div>
        <button
          onClick={() => openProductionModalFor()}
          className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Record Production Batch
        </button>
      </div>

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center">
            <CheckCircle2 className="h-4 w-4 mr-2.5 text-emerald-600 shrink-0" />
            <span className="font-medium">{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-950 p-1">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Real-time Finished Goods Stock Status Grid */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center">
            <Layers className="h-3.5 w-3.5 mr-1.5 text-amber-600" />
            Live Finished Goods Inventory Status
          </h2>
          <span className="text-[11px] text-slate-400">Updates dynamically upon batch production</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {products.map(p => {
            const stock = p.current_stock ?? 0;
            const isOutOfStock = stock <= 0;
            const isLowStock = stock > 0 && stock <= 20;

            return (
              <div
                key={p.id}
                className={`p-4 rounded-xl border transition-all ${
                  isOutOfStock
                    ? 'bg-rose-50/50 border-rose-200'
                    : isLowStock
                    ? 'bg-amber-50/50 border-amber-200'
                    : 'bg-white border-slate-200 shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-800">{p.name}</span>
                    <div className="text-lg font-bold text-slate-900 mt-1">
                      {stock} <span className="text-xs font-normal text-slate-500">{p.unit}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => openProductionModalFor(p.id)}
                    className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-md transition-colors"
                    title={`Produce more ${p.name}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2.5 flex items-center justify-between">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      isOutOfStock
                        ? 'bg-rose-100 text-rose-700'
                        : isLowStock
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {isOutOfStock
                      ? 'Out of Stock'
                      : isLowStock
                      ? 'About to out of stock'
                      : 'In Stock'}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">₹{p.selling_price}/{p.unit}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recipe Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200 flex items-start space-x-3">
          <div className="p-2 bg-amber-100 text-amber-800 rounded-lg shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-amber-900">Standard Paneer Yield Formula</h3>
            <p className="text-xs text-amber-700 mt-0.5">
              1.0 kg Paneer Output = 8.0 L Raw Milk Inflow. The backend automatically deducts 8L raw milk per kg produced and adds +1 kg to Paneer stock.
            </p>
          </div>
        </div>
        <div className="bg-sky-50/70 p-4 rounded-xl border border-sky-200 flex items-start space-x-3">
          <div className="p-2 bg-sky-100 text-sky-800 rounded-lg shrink-0">
            <Droplets className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-sky-900">Raw Milk Inventory & Curd Recipe</h3>
            <p className="text-xs text-sky-700 mt-0.5">
              Current Available Raw Milk: <strong className="text-sky-900">{availableMilk} L</strong>. 1.0 kg Curd Output = 1.05 L Raw Milk Inflow.
            </p>
          </div>
        </div>
      </div>

      {/* Production Records Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center">
            <Factory className="h-3.5 w-3.5 mr-1.5 text-slate-600" />
            Batch Production History
          </h3>
          <span className="text-[11px] text-slate-400">{records.length} batches recorded</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Batch Reference</th>
                <th className="px-4 py-3">Raw Milk Consumed</th>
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
                    <td className="px-4 py-3 text-slate-500 font-mono text-[11px]">{r.batch_reference || 'Standard Batch'}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {Math.round(r.quantity_produced * 8.0 * 10) / 10} L Raw Milk
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      +{r.quantity_produced} {r.unit}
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
                <h3 className="text-base font-bold text-slate-900">Record Production Batch</h3>
                <p className="text-xs text-slate-500">Adds finished product stock and auto-deducts milk</p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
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
                <label className="block font-semibold text-slate-700 mb-1">Finished Product to Produce</label>
                <select
                  value={productId}
                  onChange={e => setProductId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
                  required
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Current Stock: {p.current_stock ?? 0} {p.unit})
                    </option>
                  ))}
                </select>
              </div>

              {/* Stock Preview Card */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-500 block">Current Stock</span>
                  <span className="font-bold text-slate-800">{currentProductStock} {selectedProduct?.unit || 'kg'}</span>
                </div>
                <div className="text-slate-400 font-bold text-sm">→</div>
                <div>
                  <span className="text-[11px] text-emerald-600 font-semibold block">Stock After Batch</span>
                  <span className="font-bold text-emerald-700">{projectedProductStock} {selectedProduct?.unit || 'kg'}</span>
                </div>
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
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Production Date</label>
                  <input
                    type="date"
                    value={prodDate}
                    onChange={e => setProdDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500"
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

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="e.g., Morning batch, fat 4.5%"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              {/* Recipe calculation preview */}
              <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-amber-800 font-medium">Estimated Raw Milk Deduction:</span>
                  <span className="font-bold text-amber-900">{estimatedMilkConsumption.toFixed(1)} L</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-amber-700">
                  <span>Available Raw Milk:</span>
                  <span className="font-semibold">{availableMilk} L</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-semibold shadow-xs disabled:opacity-60 cursor-pointer"
                >
                  {creating ? 'Saving...' : 'Confirm & Produce Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
