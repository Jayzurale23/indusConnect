import React, { useEffect, useState } from 'react';
import { Plus, Search, Filter, CheckCircle2, Clock, AlertCircle, FileText, X } from 'lucide-react';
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
        setCustomers(catRes.data.customers);
        setProducts(catRes.data.products);
        if (catRes.data.customers.length > 0) setCustomerId(catRes.data.customers[0].id);
        if (catRes.data.products.length > 0) {
          setItems([{
            product_id: catRes.data.products[0].id,
            quantity: 5,
            unit_price: catRes.data.products[0].selling_price,
            unit: catRes.data.products[0].unit,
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
      setItems([...items, {
        product_id: products[0].id,
        quantity: 1,
        unit_price: products[0].selling_price,
        unit: products[0].unit,
      }]);
    }
  }

  function removeItemRow(index: number) {
    if (items.length > 1) {
      setItems(items.filter((_, idx) => idx !== index));
    }
  }

  const subtotal = items.reduce((sum, it) => sum + (it.quantity * it.unit_price), 0);

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!customerId) {
      setError('Please select a customer');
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
        // Refresh invoices
        const invRes = await apiRequest('/invoices');
        if (invRes.success) setInvoices(invRes.data);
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

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Sales Invoices & Billing</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create customer invoices, track collections, and automate inventory deductions
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Create New Invoice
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
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3 text-right">Total Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading invoices...
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No invoices found. Click "Create New Invoice" to issue one.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900 flex items-center">
                      <FileText className="h-3.5 w-3.5 mr-1.5 text-slate-400" />
                      {inv.invoice_number}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{inv.invoice_date}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{inv.customer_name || 'Customer'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${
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
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create Sales Invoice</h3>
                <p className="text-xs text-slate-500">Atomic inventory deduction & event audit log</p>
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

            <form onSubmit={handleCreateInvoice} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer</label>
                  <select
                    value={customerId}
                    onChange={e => setCustomerId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500"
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
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
              </div>

              {/* Items Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-semibold text-slate-700">Line Items</label>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="text-emerald-600 hover:text-emerald-700 font-semibold text-xs flex items-center"
                  >
                    <Plus className="h-3.5 w-3.5 mr-0.5" /> Add Item
                  </button>
                </div>

                <div className="space-y-2">
                  {items.map((it, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      <div className="flex-1">
                        <select
                          value={it.product_id}
                          onChange={e => handleProductChange(idx, e.target.value)}
                          className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-md text-xs"
                          required
                        >
                          {products.map(p => (
                            <option key={p.id} value={p.id}>
                              {p.name} (₹{p.selling_price}/{p.unit})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-20">
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          placeholder="Qty"
                          value={it.quantity}
                          onChange={e => handleQuantityChange(idx, parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-md text-xs text-right"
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
                          className="text-slate-400 hover:text-rose-500 p-1"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Status</label>
                  <select
                    value={paymentStatus}
                    onChange={e => setPaymentStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500"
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
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500"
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
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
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
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold shadow-xs flex items-center"
                >
                  {creating ? 'Saving...' : 'Issue Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
