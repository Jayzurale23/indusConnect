import React, { useState } from 'react';
import { Play, Code2, CheckCircle2, AlertCircle, Copy, Terminal } from 'lucide-react';
import { getAuthToken } from '../api';

export const ApiExplorerView: React.FC = () => {
  const [selectedEndpoint, setSelectedEndpoint] = useState('/api/v1/summaries/monthly');
  const [method, setMethod] = useState<'GET' | 'POST'>('GET');
  const [payload, setPayload] = useState('');
  const [response, setResponse] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [statusCode, setStatusCode] = useState<number | null>(null);

  const endpoints = [
    { label: 'GET Monthly Summary', path: '/api/v1/summaries/monthly', method: 'GET', body: '' },
    { label: 'GET Daily Summary', path: '/api/v1/summaries/daily', method: 'GET', body: '' },
    { label: 'GET Sales Analytics History', path: '/api/v1/analytics/sales-history', method: 'GET', body: '' },
    { label: 'GET Inventory Levels', path: '/api/v1/inventory', method: 'GET', body: '' },
    { label: 'GET Catalog (Products/Suppliers)', path: '/api/v1/catalog', method: 'GET', body: '' },
    { label: 'GET Invoices List', path: '/api/v1/invoices', method: 'GET', body: '' },
    { label: 'GET Purchases List', path: '/api/v1/purchases', method: 'GET', body: '' },
    { label: 'GET Production Records', path: '/api/v1/production', method: 'GET', body: '' },
    { label: 'GET Credit Readiness Report', path: '/api/v1/reports/readiness', method: 'GET', body: '' },
    { label: 'GET Performance Report', path: '/api/v1/reports/performance', method: 'GET', body: '' },
    {
      label: 'POST Create Invoice',
      path: '/api/v1/invoices',
      method: 'POST',
      body: JSON.stringify({
        customer_id: 'cust-1',
        invoice_date: new Date().toISOString().split('T')[0],
        payment_status: 'paid',
        payment_method: 'upi',
        notes: 'API Explorer Test Order',
        items: [{ product_id: 'prod-paneer', quantity: 10, unit_price: 360, unit: 'kg' }]
      }, null, 2),
    },
    {
      label: 'POST Record Purchase',
      path: '/api/v1/purchases',
      method: 'POST',
      body: JSON.stringify({
        supplier_id: 'supp-1',
        purchase_date: new Date().toISOString().split('T')[0],
        lead_time_days: 1,
        payment_status: 'paid',
        items: [{ material_id: 'raw-milk', quantity: 500, unit_price: 38.5, unit: 'L' }]
      }, null, 2),
    },
    {
      label: 'POST Record Production',
      path: '/api/v1/production',
      method: 'POST',
      body: JSON.stringify({
        product_id: 'prod-paneer',
        date: new Date().toISOString().split('T')[0],
        quantity_produced: 20,
        unit: 'kg',
        batch_reference: 'BATCH-API-TEST',
        notes: 'Batch produced via API Explorer'
      }, null, 2),
    },
    {
      label: 'POST Grant Partner Consent',
      path: '/api/v1/consent/grant',
      method: 'POST',
      body: JSON.stringify({
        partner_name: 'State Bank of India',
        purpose: 'MSME Loan Evaluation',
        scopes: ['sales_history', 'inventory_audit'],
        validity_days: 90
      }, null, 2),
    },
  ];

  function selectEndpointPreset(ep: typeof endpoints[0]) {
    setSelectedEndpoint(ep.path);
    setMethod(ep.method as any);
    setPayload(ep.body);
  }

  async function handleExecute() {
    setLoading(true);
    setResponse(null);
    setStatusCode(null);

    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const options: RequestInit = {
        method,
        headers,
      };

      if (method === 'POST') {
        headers['Content-Type'] = 'application/json';
        options.body = payload;
      }

      const res = await fetch(selectedEndpoint, options);
      setStatusCode(res.status);
      const data = await res.json();
      setResponse(data);
    } catch (err: any) {
      setResponse({ error: err.message });
      setStatusCode(500);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">API Explorer & Swagger Console</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Direct interactive REST client for all 18+ DairyPulse MSME backend endpoints
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Preset Endpoints List */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Endpoint Presets</h3>
          <div className="space-y-1 max-h-[500px] overflow-y-auto pr-1">
            {endpoints.map((ep, i) => (
              <button
                key={i}
                onClick={() => selectEndpointPreset(ep)}
                className={`w-full text-left p-2.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                  selectedEndpoint === ep.path && method === ep.method
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                }`}
              >
                <div className="flex items-center space-x-2 truncate">
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    ep.method === 'GET' ? 'bg-sky-100 text-sky-700' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {ep.method}
                  </span>
                  <span className="truncate">{ep.label}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Request & Response Workspace */}
        <div className="lg:col-span-2 space-y-4">
          {/* Request Header Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <select
                value={method}
                onChange={e => setMethod(e.target.value as any)}
                className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-xs font-bold"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
              </select>
              <input
                type="text"
                value={selectedEndpoint}
                onChange={e => setSelectedEndpoint(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
              />
              <button
                onClick={handleExecute}
                disabled={loading}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center shadow-xs transition-colors shrink-0"
              >
                <Play className="h-3.5 w-3.5 mr-1 fill-white" />
                {loading ? 'Executing...' : 'Send Request'}
              </button>
            </div>

            {method === 'POST' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">JSON Request Body</label>
                <textarea
                  rows={6}
                  value={payload}
                  onChange={e => setPayload(e.target.value)}
                  className="w-full p-3 font-mono text-xs bg-slate-900 text-slate-100 rounded-lg focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Response Console */}
          <div className="bg-slate-950 text-slate-100 p-4 rounded-xl border border-slate-800 font-mono text-xs space-y-2 min-h-[250px] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center space-x-2">
                <Terminal className="h-4 w-4 text-emerald-400" />
                <span className="text-slate-400 text-[11px]">Response Output</span>
              </div>
              {statusCode !== null && (
                <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                  statusCode >= 200 && statusCode < 300 ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-rose-950 text-rose-400 border border-rose-800'
                }`}>
                  Status: {statusCode} {statusCode === 200 ? 'OK' : ''}
                </span>
              )}
            </div>

            <div className="flex-1 overflow-auto max-h-[350px]">
              {loading ? (
                <p className="text-slate-500 py-6 text-center">Executing request...</p>
              ) : response ? (
                <pre className="text-emerald-400 leading-relaxed">{JSON.stringify(response, null, 2)}</pre>
              ) : (
                <p className="text-slate-600 py-6 text-center">Click "Send Request" to trigger endpoint live execution.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
