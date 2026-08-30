import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  Building,
  ArrowRight,
  AlertCircle,
  FileText,
  Download,
  Sparkles,
  Award,
  RefreshCw,
  Landmark,
  Percent,
  Check,
  ChevronRight,
  Info
} from 'lucide-react';
import { apiRequest } from '../api';
import { Business, SchemeRecommendation, SchemeAnalysisResult } from '../types';
import { generateBankDossierPDF } from '../utils/pdfGenerator';

interface ConsentViewProps {
  business: Business | null;
}

export const ConsentView: React.FC<ConsentViewProps> = ({ business }) => {
  const [partnerName, setPartnerName] = useState('Bank of Maharashtra - Agri MSME Division');
  const [purpose, setPurpose] = useState('Credit Underwriting for ₹25,00,000 Working Capital under CGTMSE Scheme');
  const [granted, setGranted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeConsent, setActiveConsent] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadingPDF, setDownloadingPDF] = useState(false);

  // Scheme Intelligence State
  const [schemeAnalysis, setSchemeAnalysis] = useState<SchemeAnalysisResult | null>(null);
  const [loadingSchemes, setLoadingSchemes] = useState(true);
  const [selectedScheme, setSelectedScheme] = useState<SchemeRecommendation | null>(null);
  const [customFocus, setCustomFocus] = useState('');
  const [analyzingCustom, setAnalyzingCustom] = useState(false);

  useEffect(() => {
    loadSchemeRecommendations();
  }, []);

  async function loadSchemeRecommendations() {
    try {
      setLoadingSchemes(true);
      const res = await apiRequest('/schemes/recommendations');
      if (res.success && res.data) {
        setSchemeAnalysis(res.data);
        if (res.data.schemes && res.data.schemes.length > 0) {
          const top = res.data.schemes[0];
          setSelectedScheme(top);
          if (top.suggested_partner) setPartnerName(top.suggested_partner);
          if (top.suggested_purpose) setPurpose(top.suggested_purpose);
        }
      }
    } catch (err) {
      console.error('Failed to load scheme recommendations:', err);
    } finally {
      setLoadingSchemes(false);
    }
  }

  async function handleAnalyzeCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!customFocus.trim()) return;

    try {
      setAnalyzingCustom(true);
      const res = await apiRequest('/schemes/analyze', {
        method: 'POST',
        body: JSON.stringify({ focus: customFocus.trim() }),
      });
      if (res.success && res.data) {
        setSchemeAnalysis(res.data);
        if (res.data.schemes && res.data.schemes.length > 0) {
          const top = res.data.schemes[0];
          setSelectedScheme(top);
          if (top.suggested_partner) setPartnerName(top.suggested_partner);
          if (top.suggested_purpose) setPurpose(top.suggested_purpose);
        }
      }
    } catch (err) {
      console.error('Failed custom analysis:', err);
    } finally {
      setAnalyzingCustom(false);
    }
  }

  function handleSelectScheme(scheme: SchemeRecommendation) {
    setSelectedScheme(scheme);
    if (scheme.suggested_partner) {
      setPartnerName(scheme.suggested_partner);
    }
    if (scheme.suggested_purpose) {
      setPurpose(scheme.suggested_purpose);
    }
  }

  async function handleGrantConsent(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await apiRequest('/consent/grant', {
        method: 'POST',
        body: JSON.stringify({
          partner_name: partnerName,
          purpose,
          scopes: ['sales_history', 'procurement_ledger', 'inventory_audit', 'udyam_profile'],
          validity_days: 90,
          selected_scheme: selectedScheme,
        }),
      });

      if (res.success) {
        setGranted(true);
        setActiveConsent(res.data);
      } else {
        setError(res.error?.message || 'Failed to grant consent');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
    } finally {
      setLoading(false);
    }
  }

  async function handleDownloadDossier() {
    try {
      setDownloadingPDF(true);
      const [pRes, rRes, invRes, purRes, prodRes, expRes] = await Promise.all([
        apiRequest('/reports/performance'),
        apiRequest('/reports/readiness'),
        apiRequest('/invoices'),
        apiRequest('/purchases'),
        apiRequest('/production'),
        apiRequest('/expenses'),
      ]);

      generateBankDossierPDF({
        business,
        perfReport: pRes.data,
        readiness: rRes.data,
        invoices: invRes.data || [],
        purchases: purRes.data || [],
        production: prodRes.data || [],
        expenses: expRes.data || [],
        selectedScheme,
        schemeAnalysis,
      });
    } catch (err) {
      console.error('Failed to download dossier', err);
    } finally {
      setDownloadingPDF(false);
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 mb-1.5">
            <Sparkles className="h-3 w-3 mr-1 text-emerald-600" />
            AI & Operational Rules Matching Layer Active
          </div>
          <h1 className="text-xl font-bold text-slate-900">Partner & Bank Consent Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Authorize lenders and match government MSME credit schemes dynamically tailored to your operational ledger
          </p>
        </div>
        <button
          onClick={handleDownloadDossier}
          disabled={downloadingPDF}
          className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer"
        >
          <FileText className="h-4 w-4 mr-1.5" />
          {downloadingPDF ? 'Generating...' : 'Export Dossier (PDF)'}
        </button>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center">
          <AlertCircle className="h-4 w-4 mr-2 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Intelligent Scheme Matcher Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Matched Central & State MSME Lending Schemes</h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranked dynamically by evaluating your live invoicing volume, milk procurement, value addition, and Udyam profile
            </p>
          </div>
          <button
            onClick={loadSchemeRecommendations}
            disabled={loadingSchemes}
            className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1 ${loadingSchemes ? 'animate-spin' : ''}`} />
            {loadingSchemes ? 'Evaluating Ledger...' : 'Re-Evaluate Schemes'}
          </button>
        </div>

        {/* Dynamic Summary Callout */}
        {schemeAnalysis && (
          <div className="p-4 bg-emerald-50/70 border-b border-emerald-100 flex items-start gap-3 text-xs">
            <Sparkles className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-emerald-950">
                Credit Limit Assessment: <span className="font-bold text-emerald-800">{schemeAnalysis.recommended_limit}</span>
              </p>
              <p className="text-emerald-800 leading-relaxed">
                {schemeAnalysis.summary_analysis}
              </p>
            </div>
          </div>
        )}

        {/* Custom AI Intent Search */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/30">
          <form onSubmit={handleAnalyzeCustom} className="flex gap-2 text-xs">
            <input
              type="text"
              value={customFocus}
              onChange={e => setCustomFocus(e.target.value)}
              placeholder="e.g. 'I need term loan to purchase a 500L milk chilling bulk tank and paneer press' or 'Export working capital for Ghee'"
              className="flex-1 px-3 py-2 border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 text-xs"
            />
            <button
              type="submit"
              disabled={analyzingCustom || !customFocus.trim()}
              className="inline-flex items-center px-3.5 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-lg font-semibold text-xs transition-colors shrink-0 cursor-pointer"
            >
              {analyzingCustom ? <RefreshCw className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 mr-1 text-emerald-400" />}
              {analyzingCustom ? 'Analyzing...' : 'Ask AI'}
            </button>
          </form>
        </div>

        {/* Scheme Cards Grid */}
        <div className="p-5">
          {loadingSchemes ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400 text-xs space-y-2">
              <RefreshCw className="h-6 w-6 animate-spin text-emerald-600" />
              <span>Analyzing live operational ledgers against RBI & Government MSME guidelines...</span>
            </div>
          ) : schemeAnalysis?.schemes && schemeAnalysis.schemes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {schemeAnalysis.schemes.map((scheme) => {
                const isSelected = selectedScheme?.id === scheme.id;
                return (
                  <div
                    key={scheme.id}
                    onClick={() => handleSelectScheme(scheme)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer relative flex flex-col justify-between ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/40 ring-2 ring-emerald-500/20 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                          {scheme.scheme_category}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            scheme.match_score >= 85
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            <Percent className="h-2.5 w-2.5 mr-0.5" />
                            {scheme.match_score}% Match
                          </span>
                          {isSelected && (
                            <span className="bg-emerald-600 text-white p-0.5 rounded-full">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                      </div>

                      <h3 className="text-xs font-bold text-slate-900 leading-snug">
                        {scheme.scheme_name}
                      </h3>
                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                        {scheme.ministry_or_agency}
                      </p>

                      {/* Suitability Reason */}
                      <div className="mt-2.5 p-2.5 bg-slate-50/80 rounded-lg border border-slate-100 text-[11px] text-slate-700 leading-relaxed">
                        <span className="font-semibold text-slate-900 block mb-0.5">Why You Qualify:</span>
                        {scheme.suitability_reason}
                      </div>

                      {/* Highlights */}
                      <div className="mt-3 space-y-1.5 text-[11px]">
                        <div className="flex justify-between text-slate-600">
                          <span className="text-slate-400 font-medium">Eligible Facility:</span>
                          <span className="font-bold text-slate-900">{scheme.eligible_amount}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span className="text-slate-400 font-medium">Subsidy / Benefit:</span>
                          <span className="font-semibold text-emerald-700 text-right">{scheme.subsidy_or_benefit}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span className="text-slate-400 font-medium">Collateral:</span>
                          <span className="text-slate-800 text-right">{scheme.collateral_requirement}</span>
                        </div>
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] text-slate-500">
                        Partner: <strong className="text-slate-700">{scheme.suggested_partner}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectScheme(scheme);
                        }}
                        className={`inline-flex items-center px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                          isSelected
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {isSelected ? 'Selected for Consent' : 'Apply to Consent'}
                        <ChevronRight className="h-3 w-3 ml-1" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-500 text-center py-6">No specific schemes found for this query.</p>
          )}
        </div>
      </div>

      {/* Active Consent Confirmation Banner */}
      {granted && activeConsent && (
        <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center space-x-2 text-emerald-900">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
              <div>
                <h3 className="text-sm font-bold">Active Bank Consent Token Generated</h3>
                <p className="text-xs text-emerald-700">Token: <span className="font-mono font-bold">{activeConsent.consent_id || activeConsent.id}</span></p>
              </div>
            </div>
            <button
              onClick={handleDownloadDossier}
              disabled={downloadingPDF}
              className="inline-flex items-center px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 mr-1" />
              Download Bank Dossier PDF
            </button>
          </div>
          <div className="p-3 bg-white rounded-xl border border-emerald-100 text-xs space-y-1">
            <p><span className="text-slate-500">Authorized Partner:</span> <strong className="text-slate-800">{activeConsent.partner_name}</strong></p>
            <p><span className="text-slate-500">Authorized Purpose:</span> <span className="text-slate-700">{activeConsent.purpose}</span></p>
            {selectedScheme && (
              <p><span className="text-slate-500">Attached Scheme:</span> <span className="text-emerald-700 font-semibold">{selectedScheme.scheme_name} ({selectedScheme.match_score}% match)</span></p>
            )}
            <p><span className="text-slate-500">Valid For:</span> <span className="text-slate-700">90 Days (RBI AA Compliant)</span></p>
          </div>
        </div>
      )}

      {/* Grant Consent Form */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900">Issue Legal Digital Consent</h2>
          <p className="text-xs text-slate-500">Grant authorized, read-only API access to your chosen bank or underwriting partner</p>
        </div>

        {selectedScheme && (
          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="text-emerald-950">
                Form auto-configured for: <strong>{selectedScheme.scheme_name}</strong> ({selectedScheme.eligible_amount})
              </span>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 uppercase bg-white px-2 py-0.5 rounded border border-emerald-200">
              {selectedScheme.match_score}% Score
            </span>
          </div>
        )}

        <form onSubmit={handleGrantConsent} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Financial Institution / Lending Partner</label>
            <input
              type="text"
              value={partnerName}
              onChange={e => setPartnerName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 font-medium"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Underwriting Purpose & Credit Facility</label>
            <input
              type="text"
              value={purpose}
              onChange={e => setPurpose(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 font-medium"
              required
            />
          </div>

          {/* Scopes */}
          <div>
            <label className="block font-semibold text-slate-700 mb-2">Certified Ledger Scopes Included</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="flex items-center space-x-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer">
                <input type="checkbox" defaultChecked disabled className="rounded text-emerald-600" />
                <span className="text-slate-700 font-medium">90-Day Invoicing & Sales Ledger</span>
              </label>
              <label className="flex items-center space-x-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer">
                <input type="checkbox" defaultChecked disabled className="rounded text-emerald-600" />
                <span className="text-slate-700 font-medium">Raw Milk Procurement Inflows (COGS)</span>
              </label>
              <label className="flex items-center space-x-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer">
                <input type="checkbox" defaultChecked disabled className="rounded text-emerald-600" />
                <span className="text-slate-700 font-medium">Yield & Inventory Audit Trail</span>
              </label>
              <label className="flex items-center space-x-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer">
                <input type="checkbox" defaultChecked disabled className="rounded text-emerald-600" />
                <span className="text-slate-700 font-medium">Udyam Registration & Statutory KYC</span>
              </label>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-3">
            <Lock className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
            <p className="text-[11px] text-slate-600 leading-relaxed">
              By authorizing, you permit <strong>{partnerName}</strong> to perform automated API-based underwriting checks on {business?.business_name || 'DairyPulse'}. Access is encrypted, logged, and revokable at any time under RBI Account Aggregator guidelines.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {loading ? 'Authorizing Consent...' : 'Digitally Authorize Consent (90 Days)'}
          </button>
        </form>
      </div>
    </div>
  );
};
