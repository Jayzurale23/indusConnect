import React, { useEffect, useState } from 'react';
import { Plus, Search, CheckCircle2, Clock, AlertCircle, AlertTriangle, FileText, X } from 'lucide-react';
import { apiRequest } from '../api';
import { Customer, Product, Invoice } from '../types';

export const InvoicesView: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // New Invoice Form State
  const [customerId, setCustomerId] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentStatus, setPaymentStatus] = useState('paid');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<{ product_id: string; quantity: number; unit_price: number; unit: string }[]>([
    { product_id: '', quantity: 1, unit_price: 0, unit: 'kg' }
  ]);

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    try {
      setLoading(true);
      const [invRes, catRes] = await Promise.all([
        apiRequest('/invoices'),
        apiRequest('/catalog'),
      ]);

      if (invRes.success) setInvoices(invRes.data);
      if (catRes.success) {
        setCustomers(catRes.data.customers || []);
        setProducts(catRes.data.products || []);
        if (catRes.data.customers?.length > 0) setCustomerId(catRes.data.customers[0].id);
        if (catRes.data.products?.length > 0) {
          const firstInStock = catRes.data.products.find((p: Product) => (p.current_stock || 0) > 0) || catRes.data.products[0];
          const initialQty = Math.min(5, Math.max(1, firstInStock.current_stock || 1));
          setItems([{
            product_id: firstInStock.id,
            quantity: initialQty,
            unit_price: firstInStock.selling_price,
            unit: firstInStock.unit,
          }]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleProductChange(index: number, prodId: string) {
    const prod = products.find(p => p.id === prodId);
    const updated = [...items];
    updated[index].product_id = prodId;
    if (prod) {
      updated[index].unit_price = prod.selling_price;
      updated[index].unit = prod.unit;
    }
    setItems(updated);
  }

  function handleQuantityChange(index: number, qty: number) {
    const updated = [...items];
    updated[index].quantity = qty;
    setItems(updated);
  }

  function handlePriceChange(index: number, price: number) {
    const updated = [...items];
    updated[index].unit_price = price;
    setItems(updated);
  }

  function addItemRow() {
    if (products.length > 0) {
      const defaultProd = products.find(p => (p.current_stock || 0) > 0) || products[0];
      setItems([...items, {
        product_id: defaultProd.id,
        quantity: 1,
        unit_price: defaultProd.selling_price,
        unit: defaultProd.unit,
      }]);
    }
  }

  function removeItemRow(index: number) {
    if (items.length > 1) {
      setItems(items.filter((_, idx) => idx !== index));
    }
  }

  const subtotal = items.reduce((sum, it) => sum + (it.quantity * it.unit_price), 0);

  // Compute aggregated requested quantity per product in current form
  const requestedPerProduct: Record<string, number> = {};
  items.forEach(it => {
    if (it.product_id) {
      requestedPerProduct[it.product_id] = (requestedPerProduct[it.product_id] || 0) + (Number(it.quantity) || 0);
    }
  });

  // Check if any product has stock deficit or stock would drop below 0
  const stockErrors: { productId: string; productName: string; requested: number; available: number; unit: string }[] = [];
  Object.entries(requestedPerProduct).forEach(([prodId, reqQty]) => {
    const prod = products.find(p => p.id === prodId);
    const avail = prod?.current_stock ?? 0;
    if (reqQty > avail || avail <= 0) {
      stockErrors.push({
        productId: prodId,
        productName: prod?.name || 'Product',
        requested: reqQty,
        available: avail,
        unit: prod?.unit || 'units',
      });
    }
  });

  const hasStockDeficit = stockErrors.length > 0;

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!customerId) {
      setError('Please select a customer');
      return;
    }

    if (hasStockDeficit) {
      const firstErr = stockErrors[0];
      setError(
        `Cannot create bill: Requested quantity (${firstErr.requested} ${firstErr.unit}) for "${firstErr.productName}" exceeds available stock (${firstErr.available} ${firstErr.unit}). Current stock cannot drop below zero.`
      );
      return;
    }

    try {
      setCreating(true);
      const res = await apiRequest('/invoices', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: customerId,
          invoice_date: invoiceDate,
          payment_status: paymentStatus,
          payment_method: paymentMethod,
          notes,
          items: items.map(it => ({
            product_id: it.product_id,
            quantity: Number(it.quantity),
            unit_price: Number(it.unit_price),
            unit: it.unit,
          })),
        }),
      });

      if (res.success) {
        setSuccessMsg(`Invoice ${res.data.invoice_number} created successfully! Total: ₹${res.data.total}`);
        setShowModal(false);
        // Refresh invoices and catalog stock
        await loadInitialData();
      } else {
        setError(res.error?.message || 'Failed to create invoice');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
    } finally {
      setCreating(false);
    }
  }

  const filteredInvoices = invoices.filter(inv =>
    inv.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (inv.customer_name && inv.customer_name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const lowStockProducts = products.filter(p => (p.current_stock ?? 0) <= 20);

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Sales Invoices & Billing</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create customer invoices with strict zero-deficit stock protection and automatic inventory deductions
          </p>
        </div>
        <button
          onClick={() => {
            setError(null);
            setShowModal(true);
          }}
          className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Create New Invoice
        </button>
      </div>

      {/* Stock Warnings Banner if any product is low/out of stock */}
      {lowStockProducts.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-amber-900">Live Inventory Advisory</p>
              <div className="flex flex-wrap gap-2 mt-1">
                {lowStockProducts.map(p => {
                  const isZero = (p.current_stock ?? 0) <= 0;
                  return (
                    <span
                      key={p.id}
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                        isZero
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {p.name}: {isZero ? 'Out of Stock (0 ' + p.unit + ')' : `About to out of stock (${p.current_stock} ${p.unit} left)`}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
          <span className="text-[11px] text-amber-700 italic shrink-0">
            * Bills cannot be generated when requested quantity exceeds available stock.
          </span>
        </div>
      )}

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

      {/* Filter & Search Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by invoice # or customer name..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium px-2">
          {filteredInvoices.length} Invoices
        </div>
      </div>

      {/* Invoice Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment Mode</th>
                <th className="px-4 py-3 text-right">Total Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">Loading invoices...</td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No sales invoices found. Click "Create New Invoice" to issue a bill.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono font-medium text-emerald-700 flex items-center">
                      <FileText className="h-3.5 w-3.5 mr-1.5 text-emerald-600 shrink-0" />
                      {inv.invoice_number}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{inv.customer_name}</td>
                    <td className="px-4 py-3 text-slate-500">{inv.invoice_date}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.payment_status === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {inv.payment_status === 'paid' ? <CheckCircle2 className="h-3 w-3 mr-1" /> : <Clock className="h-3 w-3 mr-1" />}
                        {inv.payment_status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 uppercase">{inv.payment_method}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      ₹{inv.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create Sales Invoice</h3>
                <p className="text-xs text-slate-500">Atomic inventory deduction with zero-deficit stock protection</p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Error Banner */}
            {error && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-start">
                <AlertCircle className="h-4 w-4 mr-2 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Live Stock Deficit Warning */}
            {hasStockDeficit && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-300 rounded-xl text-xs space-y-1">
                <div className="flex items-center font-bold text-rose-900">
                  <AlertTriangle className="h-4 w-4 mr-1.5 text-rose-600" />
                  Bill Creation Blocked: Insufficient Current Stock
                </div>
                <p className="text-rose-700 text-[11px]">
                  Current stock cannot drop below zero (0). Please adjust requested quantity or record production before generating this bill:
                </p>
                <ul className="list-disc list-inside text-rose-800 font-medium pl-1 text-[11px]">
                  {stockErrors.map((err, i) => (
                    <li key={i}>
                      <strong>{err.productName}</strong>: Requested {err.requested} {err.unit}, but only{' '}
                      <span className="font-bold underline">{err.available} {err.unit}</span> available in stock.
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <form onSubmit={handleCreateInvoice} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer</label>
                  <select
                    value={customerId}
                    onChange={e => setCustomerId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                    required
                  >
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone_email})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Invoice Date</label>
                  <input
                    type="date"
                    value={invoiceDate}
                    onChange={e => setInvoiceDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                    required
                  />
                </div>
              </div>

              {/* Items Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-semibold text-slate-700">Line Items & Stock Availability</label>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="text-emerald-600 hover:text-emerald-700 font-semibold text-xs flex items-center cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 mr-0.5" /> Add Item
                  </button>
                </div>

                <div className="space-y-2">
                  {items.map((it, idx) => {
                    const currentProd = products.find(p => p.id === it.product_id);
                    const available = currentProd?.current_stock ?? 0;
                    const isExceeded = (Number(it.quantity) || 0) > available;
                    const isOutOfStock = available <= 0;
                    const isAboutToOutOfStock = available > 0 && available <= 20;

                    return (
                      <div key={idx} className={`p-2.5 rounded-lg border transition-colors ${
                        isExceeded
                          ? 'bg-rose-50/80 border-rose-200'
                          : 'bg-slate-50 border-slate-100'
                      }`}>
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <select
                              value={it.product_id}
                              onChange={e => handleProductChange(idx, e.target.value)}
                              className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-md text-xs"
                              required
                            >
                              {products.map(p => {
                                const stock = p.current_stock ?? 0;
                                const tag = stock <= 0 ? ' [OUT OF STOCK]' : stock <= 20 ? ` [LOW: ${stock} ${p.unit}]` : ` [Stock: ${stock} ${p.unit}]`;
                                return (
                                  <option key={p.id} value={p.id}>
                                    {p.name} - ₹{p.selling_price}/{p.unit} {tag}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                          <div className="w-24">
                            <input
                              type="number"
                              step="0.1"
                              min="0.1"
                              placeholder="Qty"
                              value={it.quantity}
                              onChange={e => handleQuantityChange(idx, parseFloat(e.target.value) || 0)}
                              className={`w-full px-2 py-1.5 bg-white border rounded-md text-xs text-right font-medium ${
                                isExceeded ? 'border-rose-400 text-rose-700 ring-1 ring-rose-300' : 'border-slate-200'
                              }`}
                              required
                            />
                          </div>
                          <div className="w-24">
                            <input
                              type="number"
                              step="0.01"
                              placeholder="Price"
                              value={it.unit_price}
                              onChange={e => handlePriceChange(idx, parseFloat(e.target.value) || 0)}
                              className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-md text-xs text-right"
                              required
                            />
                          </div>
                          <div className="w-20 text-right font-bold text-slate-800">
                            ₹{(it.quantity * it.unit_price).toFixed(2)}
                          </div>
                          {items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeItemRow(idx)}
                              className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>

                        {/* Stock indicator badge under row */}
                        <div className="mt-1.5 flex items-center justify-between text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-500 font-medium">Available in Stock:</span>
                            <span className={`font-bold px-1.5 py-0.5 rounded ${
                              isOutOfStock
                                ? 'bg-rose-100 text-rose-800'
                                : isAboutToOutOfStock
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {available} {it.unit}
                            </span>
                            {isOutOfStock && (
                              <span className="text-rose-600 font-semibold">• Out of stock</span>
                            )}
                            {isAboutToOutOfStock && !isOutOfStock && (
                              <span className="text-amber-600 font-semibold">• About to out of stock</span>
                            )}
                          </div>
                          {isExceeded && (
                            <span className="text-rose-600 font-bold flex items-center">
                              <AlertCircle className="h-3 w-3 mr-0.5" />
                              Shortfall: {(Number(it.quantity) - available).toFixed(1)} {it.unit} (Cannot create bill)
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Status</label>
                  <select
                    value={paymentStatus}
                    onChange={e => setPaymentStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={e => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="upi">UPI</option>
                    <option value="bank">Bank Transfer (NEFT/IMPS)</option>
                    <option value="cash">Cash</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Description</label>
                <input
                  type="text"
                  placeholder="Optional delivery notes or batch details"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>

              {/* Total Card */}
              <div className="p-3 bg-emerald-50 rounded-xl flex items-center justify-between border border-emerald-100">
                <span className="font-semibold text-emerald-900">Total Invoice Amount</span>
                <span className="text-lg font-bold text-emerald-900">₹{subtotal.toFixed(2)}</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || hasStockDeficit}
                  className={`px-5 py-2 rounded-lg font-semibold shadow-xs flex items-center transition-colors ${
                    hasStockDeficit
                      ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  }`}
                  title={hasStockDeficit ? 'Cannot create bill: requested quantity exceeds current stock' : 'Issue Invoice'}
                >
                  {creating
                    ? 'Saving...'
                    : hasStockDeficit
                    ? 'Cannot Create Bill (Insufficient Stock)'
                    : 'Issue Invoice & Deduct Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
