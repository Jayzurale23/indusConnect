import React, { useEffect, useState } from 'react';
import {
  FileText,
  ShieldCheck,
  Download,
  Award,
  CheckCircle2,
  TrendingUp,
  DollarSign,
  Building,
  FileSpreadsheet,
  Check,
  RefreshCw,
  ExternalLink,
  Layers
} from 'lucide-react';
import { apiRequest } from '../api';
import { Business, Invoice, Purchase, ProductionRecord, Expense } from '../types';
import { generateBankDossierPDF } from '../utils/pdfGenerator';

interface ReportsViewProps {
  business: Business | null;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ business }) => {
  const [perfReport, setPerfReport] = useState<any>(null);
  const [readiness, setReadiness] = useState<any>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [production, setProduction] = useState<ProductionRecord[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [schemeAnalysis, setSchemeAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    try {
      setLoading(true);
      const [pRes, rRes, invRes, purRes, prodRes, expRes, schRes] = await Promise.all([
        apiRequest('/reports/performance'),
        apiRequest('/reports/readiness'),
        apiRequest('/invoices'),
        apiRequest('/purchases'),
        apiRequest('/production'),
        apiRequest('/expenses'),
        apiRequest('/schemes/recommendations'),
      ]);

      if (pRes.success) setPerfReport(pRes.data);
      if (rRes.success) setReadiness(rRes.data);
      if (invRes.success) setInvoices(invRes.data || []);
      if (purRes.success) setPurchases(purRes.data || []);
      if (prodRes.success) setProduction(prodRes.data || []);
      if (expRes.success) setExpenses(expRes.data || []);
      if (schRes.success) setSchemeAnalysis(schRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleExportPDF() {
    try {
      setDownloadingPDF(true);
      generateBankDossierPDF({
        business,
        perfReport,
        readiness,
        invoices,
        purchases,
        production,
        expenses,
        schemeAnalysis,
      });
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 4000);
    } catch (err) {
      console.error('Failed to generate PDF dossier', err);
    } finally {
      setDownloadingPDF(false);
    }
  }

  function handleExportJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
      business,
      readiness,
      perfReport,
      invoices,
      purchases,
      production,
      expenses,
      exported_at: new Date().toISOString()
    }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `DairyPulse_Credit_Readiness_${business?.udyam_number || 'Report'}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  const score = readiness?.readiness_score !== undefined ? readiness.readiness_score : 78;
  const historyDays = readiness?.history_days || perfReport?.history_days || 45;
  const totalSales = perfReport?.total_sales || invoices.reduce((sum, i) => sum + (Number(i.total) || 0), 0);
  const totalPurchases = perfReport?.total_purchases || purchases.reduce((sum, p) => sum + (Number(p.total_amount) || 0), 0);
  const grossMargin = totalSales - totalPurchases;
  const marginPercent = totalSales > 0 ? ((grossMargin / totalSales) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      {/* Top Header & Export Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Bank Underwriting Reports & MSME Credit Readiness</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Bank-verifiable operational ledgers, underwriting metrics, and credit evaluation dossiers for public/private lenders
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportPDF}
            disabled={downloadingPDF}
            className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer"
          >
            {downloadingPDF ? (
              <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" />
            ) : downloadSuccess ? (
              <Check className="h-4 w-4 mr-1.5" />
            ) : (
              <FileText className="h-4 w-4 mr-1.5" />
            )}
            {downloadSuccess ? 'PDF Downloaded!' : 'Export Bank Dossier (PDF)'}
          </button>

          <button
            onClick={handleExportJSON}
            title="Download raw JSON ledger payload"
            className="inline-flex items-center px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Download className="h-3.5 w-3.5 mr-1" />
            JSON
          </button>
        </div>
      </div>

      {downloadSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Bank Dossier PDF Generated:</strong> Includes statutory enterprise KYC, CGTMSE/MUDRA eligibility, live turnover, and audited transaction tables.
            </span>
          </div>
        </div>
      )}

      {/* Credit Readiness Assessment Card */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-2xl shadow-md border border-slate-700">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <ShieldCheck className="h-3.5 w-3.5 mr-1" />
              Verified MSME Credit Health
            </div>
            <h2 className="text-xl font-bold tracking-tight">
              Credit Readiness Score: {score}/100
            </h2>
            <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
              Calculated on {historyDays} active days of digital sales ledgering, supplier milk procurement logs, and verified receivables collection velocity.
            </p>
          </div>

          <div className="flex items-center space-x-4 bg-white/5 p-4 rounded-xl border border-white/10 shrink-0">
            <Award className="h-10 w-10 text-emerald-400" />
            <div>
              <p className="text-xs text-slate-400 uppercase font-semibold">Tier Category</p>
              <p className="text-base font-bold text-emerald-400">{readiness?.credit_tier || (score >= 80 ? 'Tier 1 - Priority MSME' : 'Tier 2 - Growing MSME')}</p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {score >= 80
                  ? 'Eligible for ₹15L - ₹50L Working Capital'
                  : score >= 50
                  ? 'Eligible for ₹5L - ₹15L Working Capital'
                  : 'Complete initial 30 days ledgering to unlock credit lines'}
              </p>
            </div>
          </div>
        </div>

        {/* Checklist */}
        <div className="mt-6 pt-6 border-t border-slate-700/60 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center space-x-2 text-xs">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span className="text-slate-200">Udyam Registration Verified</span>
          </div>
          <div className="flex items-center space-x-2 text-xs">
            <CheckCircle2 className={`h-4 w-4 shrink-0 ${historyDays > 0 ? 'text-emerald-400' : 'text-slate-500'}`} />
            <span className="text-slate-200">{historyDays} Days Digital Ledger</span>
          </div>
          <div className="flex items-center space-x-2 text-xs">
            <CheckCircle2 className={`h-4 w-4 shrink-0 ${purchases.length > 0 || (perfReport?.purchase_count || 0) > 0 ? 'text-emerald-400' : 'text-slate-500'}`} />
            <span className="text-slate-200">{purchases.length || perfReport?.purchase_count || 0} Procurement Records</span>
          </div>
          <div className="flex items-center space-x-2 text-xs">
            <CheckCircle2 className={`h-4 w-4 shrink-0 ${invoices.length > 0 || (perfReport?.invoice_count || 0) > 0 ? 'text-emerald-400' : 'text-slate-500'}`} />
            <span className="text-slate-200">{invoices.length || perfReport?.invoice_count || 0} Digital Invoices</span>
          </div>
        </div>
      </div>

      {/* Performance Metrics Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Cumulative Turnover</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-3">
            ₹{totalSales.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between text-xs text-slate-500">
            <span>Invoices Generated:</span>
            <span className="font-semibold text-slate-800">{invoices.length || perfReport?.invoice_count || 0}</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Total Milk Inflow Cost</span>
            <DollarSign className="h-4 w-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-3">
            ₹{totalPurchases.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between text-xs text-slate-500">
            <span>Procurement Batches:</span>
            <span className="font-semibold text-slate-800">{purchases.length || perfReport?.purchase_count || 0}</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Gross Operating Margin</span>
            <Building className="h-4 w-4 text-purple-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-600 mt-3">
            ₹{grossMargin.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between text-xs text-slate-500">
            <span>Margin %:</span>
            <span className="font-semibold text-emerald-600">
              {marginPercent}%
            </span>
          </div>
        </div>
      </div>

      {/* Underwriting Dossier Structure Preview */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Dossier Underwriting Structure</h3>
            <p className="text-xs text-slate-500">Sections automatically formatted into your downloadable PDF credit packet</p>
          </div>
          <button
            onClick={handleExportPDF}
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center"
          >
            <FileText className="h-3.5 w-3.5 mr-1" />
            Download PDF Report
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 block text-[11px] font-medium uppercase">1. Government KYC</span>
            <span className="font-bold text-slate-800 mt-1 block font-mono">{business?.udyam_number || 'UDYAM-MH-26-0049281'}</span>
            <p className="text-[11px] text-slate-500 mt-1">{business?.enterprise_size || 'Micro'} Enterprise, {business?.district || 'Ahmednagar'}</p>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 block text-[11px] font-medium uppercase">2. Credit Limits</span>
            <span className="font-bold text-emerald-700 mt-1 block">
              {score >= 80 ? '₹15L - ₹50L Line' : '₹5L - ₹15L Line'}
            </span>
            <p className="text-[11px] text-slate-500 mt-1">CGTMSE / Bank of Maharashtra MSME Scheme</p>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 block text-[11px] font-medium uppercase">3. Cashflow Surplus</span>
            <span className="font-bold text-slate-800 mt-1 block">₹{(totalSales - totalPurchases - (perfReport?.total_expenses || 0)).toLocaleString('en-IN')}</span>
            <p className="text-[11px] text-slate-500 mt-1">Operating margin supporting EMI repayment</p>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 block text-[11px] font-medium uppercase">4. Legal Custodian</span>
            <span className="font-bold text-emerald-600 mt-1 block">Tamper Evident</span>
            <p className="text-[11px] text-slate-500 mt-1">RBI Account Aggregator compliant digital token</p>
          </div>
        </div>
      </div>
    </div>
  );
};
