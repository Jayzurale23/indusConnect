import React, { useState } from 'react';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, RefreshCw, Download, Layers, ArrowUpRight, TrendingUp } from 'lucide-react';
import { getAuthToken } from '../api';

interface ImportsViewProps {
  setActiveTab?: (tab: string) => void;
}

export const ImportsView: React.FC<ImportsViewProps> = ({ setActiveTab }) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const sampleCsvContent = `invoice_number,date,customer_name,product_name,quantity,unit_price,total,payment_status,payment_method
INV-HIST-001,2024-03-01,Radhe Sweet Mart,Fresh Paneer,15,360,5400,paid,upi
INV-HIST-002,2024-03-02,Hotel Rajdhani,Full Cream Curd,40,65,2600,paid,bank
INV-HIST-003,2024-03-03,Shree Ganesh Dairy,Fresh Paneer,20,360,7200,paid,upi
INV-HIST-004,2024-03-04,Anand Bakers,Full Cream Curd,30,65,1950,pending,cash
INV-HIST-005,2024-03-05,Sai Prasad Sweets,Fresh Paneer,25,360,9000,paid,upi`;

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
    }
  }

  async function handleUpload(customFile?: File) {
    const fileToUpload = customFile || file;
    if (!fileToUpload) {
      setError('Please choose a CSV file first');
      return;
    }

    try {
      setUploading(true);
      setError(null);
      setResult(null);

      const formData = new FormData();
      formData.append('file', fileToUpload);

      const token = getAuthToken();
      const res = await fetch('/api/v1/imports/historical-invoices', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setResult(data.data);
      } else {
        setError(data.detail || data.error?.message || 'Upload failed');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to upload CSV');
    } finally {
      setUploading(false);
    }
  }

  function handleUseSampleCsv() {
    const blob = new Blob([sampleCsvContent], { type: 'text/csv' });
    const sampleFile = new File([blob], 'sample_historical_invoices.csv', { type: 'text/csv' });
    setFile(sampleFile);
    handleUpload(sampleFile);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Historical Data CSV Import</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Bulk ingest historical physical or excel sales records to establish a bank-ready 90+ day track record
          </p>
        </div>
        <button
          onClick={handleUseSampleCsv}
          disabled={uploading}
          className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white shadow-xs transition-colors"
        >
          <Layers className="h-4 w-4 mr-1.5" />
          {uploading ? 'Importing Sample...' : 'Import Sample 5-Invoice CSV'}
        </button>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center">
          <AlertCircle className="h-4 w-4 mr-2 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 space-y-3">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <h3 className="text-sm font-bold">Import Completed Successfully</h3>
          </div>
          <p className="text-xs text-emerald-700">
            Successfully imported <strong>{result.imported_count || 0}</strong> valid invoices into your ledger out of{' '}
            <strong>{result.total_rows || 0}</strong> records processed.
          </p>

          {result.imported_samples && result.imported_samples.length > 0 && (
            <div className="mt-3 bg-white p-3 rounded-lg border border-emerald-100 shadow-2xs">
              <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wide mb-2">Ingested Invoice Samples</p>
              <div className="space-y-1.5 text-xs text-slate-600">
                {result.imported_samples.map((s: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between border-b border-slate-50 pb-1 last:border-0 last:pb-0">
                    <span className="font-mono text-[11px] text-emerald-800 font-semibold">{s.invoice_number}</span>
                    <span className="text-slate-800 font-medium">{s.customer}</span>
                    <span className="text-slate-500">{s.product} ({s.date})</span>
                    <span className="font-semibold text-slate-900">₹{Number(s.total).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.errors && result.errors.length > 0 && (
            <div className="mt-2 text-xs text-amber-800 bg-amber-50 p-3 rounded-lg border border-amber-200">
              <span className="font-semibold">Notices / Duplicate Lines:</span>
              <ul className="list-disc pl-4 mt-1 space-y-0.5">
                {result.errors.map((e: any, i: number) => {
                  const errorText = typeof e === 'string' ? e : (e?.error || JSON.stringify(e));
                  return <li key={i}>{errorText}</li>;
                })}
              </ul>
            </div>
          )}

          {setActiveTab && (
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setActiveTab('overview')}
                className="inline-flex items-center px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
              >
                <TrendingUp className="h-3.5 w-3.5 mr-1" />
                View Updated Dashboard
              </button>
              <button
                onClick={() => setActiveTab('invoices')}
                className="inline-flex items-center px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50 transition-colors"
              >
                <FileText className="h-3.5 w-3.5 mr-1" />
                View Invoices Ledger
              </button>
            </div>
          )}
        </div>
      )}

      {/* Upload Zone */}
      <div
        onDragOver={e => e.preventDefault()}
        onDrop={handleDrop}
        className="bg-white border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-8 text-center transition-colors flex flex-col items-center justify-center space-y-3 cursor-pointer"
        onClick={() => document.getElementById('csv-upload-input')?.click()}
      >
        <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <UploadCloud className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-800">
            {file ? file.name : 'Click to upload or drag and drop CSV file'}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            Supported columns: invoice_number, date, customer_name, product_name, quantity, unit_price, total
          </p>
        </div>
        <input
          id="csv-upload-input"
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={e => e.target.files && setFile(e.target.files[0])}
        />
      </div>

      {file && (
        <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div className="flex items-center space-x-2 text-xs text-slate-700 font-medium">
            <FileText className="h-4 w-4 text-slate-500" />
            <span>{file.name}</span>
            <span className="text-slate-400">({(file.size / 1024).toFixed(1)} KB)</span>
          </div>
          <button
            onClick={() => handleUpload()}
            disabled={uploading}
            className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-colors"
          >
            {uploading ? 'Processing...' : 'Run Import Now'}
          </button>
        </div>
      )}

      {/* Expected Format Documentation */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Standard CSV Column Specifications</h3>
        <div className="bg-slate-900 text-slate-200 p-3 rounded-lg font-mono text-xs overflow-x-auto">
          <pre>{sampleCsvContent}</pre>
        </div>
      </div>
    </div>
  );
};
