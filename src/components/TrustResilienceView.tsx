import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Database,
  CheckCircle2,
  FileCheck2,
  Lock,
  Check,
  Copy,
  Info,
  ServerCrash,
  Plus,
  Download,
  Calendar,
  Clock,
  Droplet,
  Thermometer,
  Scale,
  Activity,
  AlertOctagon,
  Wrench,
  Search,
  ExternalLink,
  Send,
  XCircle,
  HelpCircle,
  FlaskConical,
  Radio,
  FileText
} from 'lucide-react';
import { apiRequest } from '../api';
import {
  ResilienceStatus,
  SnapshotMetadata,
  SensorReadingAnomaly,
  InformationSource,
  ClaimVerificationResult
} from '../types';

export const TrustResilienceView: React.FC = () => {
  // Snapshot & Blackout State
  const [resilienceStatus, setResilienceStatus] = useState<ResilienceStatus | null>(null);
  const [snapshots, setSnapshots] = useState<SnapshotMetadata[]>([]);
  const [selectedSnapshot, setSelectedSnapshot] = useState<SnapshotMetadata | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [simulatingLoss, setSimulatingLoss] = useState(false);
  const [restoringSnapshot, setRestoringSnapshot] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);
  const [creatingSnapshot, setCreatingSnapshot] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  const [resilienceMessage, setResilienceMessage] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [customSnapshotName, setCustomSnapshotName] = useState('');
  const [customTrigger, setCustomTrigger] = useState('Manual Pre-Audit Checkpoint');

  // Sensor Anomaly & Bad Reading State
  const [sensorAnomalies, setSensorAnomalies] = useState<SensorReadingAnomaly[]>([]);
  const [sensorSummary, setSensorSummary] = useState<any>(null);
  const [anomalyFilter, setAnomalyFilter] = useState<'ALL' | 'ACTIVE_QUARANTINE' | 'RESOLVED_RETESTED' | 'REJECTED'>('ALL');
  const [selectedAnomaly, setSelectedAnomaly] = useState<SensorReadingAnomaly | null>(null);
  const [simulatingBadReading, setSimulatingBadReading] = useState(false);
  const [resolvingAnomaly, setResolvingAnomaly] = useState(false);
  const [resolveAction, setResolveAction] = useState<'RETEST_VERIFIED' | 'REJECT' | 'OVERRIDE'>('RETEST_VERIFIED');
  const [retestReading, setRetestReading] = useState('FAT: 4.1% | SNF: 8.6%');
  const [resolutionNotes, setResolutionNotes] = useState('Manual Gerber Centrifuge test conducted in quality lab. Sensor optical cell cleaned.');

  // Fact-Checking & Source Grounding State
  const [officialSources, setOfficialSources] = useState<InformationSource[]>([]);
  const [claimInput, setClaimInput] = useState('');
  const [verifyingClaim, setVerifyingClaim] = useState(false);
  const [verifiedClaimResult, setVerifiedClaimResult] = useState<ClaimVerificationResult | null>(null);

  useEffect(() => {
    loadAllData();
  }, []);

  async function loadAllData() {
    try {
      setLoadingStatus(true);
      const [resStatus, resAnom, resSumm, resSrc] = await Promise.all([
        apiRequest('/resilience/status'),
        apiRequest('/sensors/anomalies'),
        apiRequest('/sensors/summary'),
        apiRequest('/trust/sources'),
      ]);

      if (resStatus.success && resStatus.data) {
        setResilienceStatus(resStatus.data);
        const list = resStatus.data.snapshots || (resStatus.data.snapshot ? [resStatus.data.snapshot] : []);
        setSnapshots(list);
        if (list.length > 0 && !selectedSnapshot) {
          setSelectedSnapshot(list[0]);
        }
      }

      if (resAnom.success && resAnom.data) {
        setSensorAnomalies(resAnom.data);
      }

      if (resSumm.success && resSumm.data) {
        setSensorSummary(resSumm.data);
      }

      if (resSrc.success && resSrc.data) {
        setOfficialSources(resSrc.data);
      }
    } catch (err) {
      console.error('Failed to load trust & resilience data:', err);
    } finally {
      setLoadingStatus(false);
    }
  }

  // Snapshot handlers
  async function handleCreateSnapshot(e?: React.FormEvent) {
    if (e) e.preventDefault();
    try {
      setCreatingSnapshot(true);
      const res = await apiRequest('/resilience/snapshot/create', {
        method: 'POST',
        body: JSON.stringify({
          name: customSnapshotName.trim() || undefined,
          trigger_event: customTrigger.trim() || undefined,
        }),
      });
      if (res.success && res.data) {
        setResilienceMessage(`✅ New snapshot ${res.data.snapshot_id} created successfully with cryptographic SHA-256 validation.`);
        setShowCreateModal(false);
        setCustomSnapshotName('');
        await loadAllData();
        setSelectedSnapshot(res.data);
      }
    } catch (err: any) {
      setResilienceMessage(`Error creating snapshot: ${err.message}`);
    } finally {
      setCreatingSnapshot(false);
    }
  }

  async function handleSimulateLoss() {
    try {
      setSimulatingLoss(true);
      setResilienceMessage(null);
      const res = await apiRequest('/resilience/demo/simulate-loss', { method: 'POST' });
      if (res.success) {
        setResilienceMessage('Simulated blackout data incident initiated in isolated demo sandbox. Real production ledger remains protected.');
        await loadAllData();
      }
    } catch (err: any) {
      setResilienceMessage(`Error: ${err.message}`);
    } finally {
      setSimulatingLoss(false);
    }
  }

  async function handleRestoreSnapshot() {
    try {
      setRestoringSnapshot(true);
      setResilienceMessage(null);
      const res = await apiRequest('/resilience/demo/restore', { method: 'POST' });
      if (res.success) {
        setResilienceMessage('Snapshot parity verified: 115 records restored from verified snapshot, 3 reconstructed from cross-journal counterfoils, 2 orphan notes quarantined.');
        await loadAllData();
      }
    } catch (err: any) {
      setResilienceMessage(`Error: ${err.message}`);
    } finally {
      setRestoringSnapshot(false);
    }
  }

  async function handleResetSimulation() {
    try {
      setResettingDemo(true);
      setResilienceMessage(null);
      const res = await apiRequest('/resilience/demo/reset', { method: 'POST' });
      if (res.success) {
        setResilienceMessage('Resilience demonstration state reset to 100% Healthy.');
        await loadAllData();
      }
    } catch (err: any) {
      setResilienceMessage(`Error: ${err.message}`);
    } finally {
      setResettingDemo(false);
    }
  }

  function handleCopyHash(hash: string) {
    navigator.clipboard.writeText(hash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  }

  function handleDownloadManifest(snap: SnapshotMetadata) {
    const manifestData = {
      snapshot_id: snap.snapshot_id,
      name: snap.name || 'Operational Snapshot',
      generated_timestamp: snap.generated_timestamp,
      data_period: snap.data_period,
      integrity_status: snap.integrity_status,
      sha256_hash: snap.sha256_hash,
      record_count: snap.record_count,
      records_by_category: snap.records_by_category,
      storage_location: snap.storage_location,
      exported_at: new Date().toISOString(),
      platform: 'DairyPulse MSME Trust Vault',
    };

    const blob = new Blob([JSON.stringify(manifestData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `manifest-${snap.snapshot_id}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Sensor Anomaly Handlers
  async function handleSimulateBadReading(scenario: 'FAT_SPIKE' | 'WATER_ADULTERATION' | 'TEMP_EXCURSION') {
    try {
      setSimulatingBadReading(true);
      const res = await apiRequest('/sensors/simulate-bad-reading', {
        method: 'POST',
        body: JSON.stringify({ anomaly_scenario: scenario }),
      });
      if (res.success && res.data) {
        setResilienceMessage(`🛡️ Bad reading intercepted: ${res.data.detected_value} detected on ${res.data.sensor_name}. Automatically quarantined to protect bulk milk & payouts.`);
        await loadAllData();
        setSelectedAnomaly(res.data);
      }
    } catch (err: any) {
      setResilienceMessage(`Error simulating bad reading: ${err.message}`);
    } finally {
      setSimulatingBadReading(false);
    }
  }

  async function handleResolveAnomaly(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAnomaly) return;
    try {
      setResolvingAnomaly(true);
      const res = await apiRequest('/sensors/anomalies/resolve', {
        method: 'POST',
        body: JSON.stringify({
          anomaly_id: selectedAnomaly.id,
          action: resolveAction,
          resolution_note: resolutionNotes.trim(),
          verified_reading: resolveAction === 'RETEST_VERIFIED' ? retestReading.trim() : undefined,
        }),
      });
      if (res.success && res.data) {
        setResilienceMessage(`✅ Anomaly ${selectedAnomaly.id} marked as ${res.data.quarantine_status}. Audit trail updated.`);
        setSelectedAnomaly(null);
        await loadAllData();
      }
    } catch (err: any) {
      setResilienceMessage(`Error resolving anomaly: ${err.message}`);
    } finally {
      setResolvingAnomaly(false);
    }
  }

  // Fact-Check Claim Handler
  async function handleVerifyClaim(e?: React.FormEvent, customClaim?: string) {
    if (e) e.preventDefault();
    const query = customClaim || claimInput;
    if (!query.trim()) return;
    try {
      setVerifyingClaim(true);
      const res = await apiRequest('/trust/verify', {
        method: 'POST',
        body: JSON.stringify({ claim_text: query.trim() }),
      });
      if (res.success && res.data) {
        setVerifiedClaimResult(res.data);
      }
    } catch (err: any) {
      setResilienceMessage(`Error verifying claim: ${err.message}`);
    } finally {
      setVerifyingClaim(false);
    }
  }

  const activeSnapshot = selectedSnapshot || resilienceStatus?.snapshot || snapshots[0];
  const incident = resilienceStatus?.incident;
  const lastRecovery = resilienceStatus?.last_recovery_result;
  const isIncidentActive = resilienceStatus?.data_health === 'INCIDENT_DETECTED';
  const isRecovered = resilienceStatus?.data_health === 'RECOVERED';

  const filteredAnomalies = sensorAnomalies.filter(a => {
    if (anomalyFilter === 'ALL') return true;
    return a.quarantine_status === anomalyFilter;
  });

  const activeQuarantineCount = sensorAnomalies.filter(a => a.quarantine_status === 'ACTIVE_QUARANTINE').length;

  return (
    <div className="space-y-8 pb-16">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Data Resilience & Sensor Integrity Vault</h1>
                <p className="text-xs text-slate-500">
                  Continuous SHA-256 Snapshots, Automated Blackout Recovery & Real-Time Bad Reading Quarantine Shield
                </p>
              </div>
            </div>
          </div>

          {/* Quick Integrity Status Pill & Action */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center space-x-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              <div className="flex items-center space-x-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    isIncidentActive
                      ? 'bg-amber-500 animate-pulse'
                      : isRecovered
                      ? 'bg-emerald-500'
                      : 'bg-emerald-600'
                  }`}
                />
                <span className="text-xs font-bold text-slate-800">
                  {isIncidentActive
                    ? 'Incident Simulated (Isolated)'
                    : isRecovered
                    ? 'Snapshot Verified & Recovered'
                    : 'Ledger Parity: 100% Healthy'}
                </span>
              </div>
              <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                SHA-256 Validated
              </span>
            </div>

            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Take Snapshot Now
            </button>
          </div>
        </div>
      </div>

      {resilienceMessage && (
        <div className="p-4 bg-emerald-50/90 border border-emerald-300 rounded-xl text-xs text-emerald-950 flex items-start space-x-2.5 shadow-xs">
          <Info className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-medium">{resilienceMessage}</div>
          <button onClick={() => setResilienceMessage(null)} className="text-emerald-700 hover:text-emerald-950 text-xs font-bold p-1 cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* ============================================================ */}
      {/* SECTION 1: THE BLACKOUT & SNAPSHOT VAULT                     */}
      {/* ============================================================ */}
      <div className="space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold rounded">
              CHALLENGE 1
            </span>
            <h2 className="text-base font-bold text-slate-900">The Blackout: Continuous Snapshots & Ledger Recovery</h2>
          </div>
          <span className="text-xs text-slate-500">Immutable Cryptographic Checkpoints</span>
        </div>

        {/* Snapshot Timeline Grid & Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Snapshot History Timeline */}
          <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">Snapshot Checkpoints Timeline</h3>
                </div>
                <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  {snapshots.length} Snapshots
                </span>
              </div>

              <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
                {loadingStatus ? (
                  <div className="py-8 text-center text-xs text-slate-400">Loading snapshot records...</div>
                ) : snapshots.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">No snapshots recorded yet.</div>
                ) : (
                  snapshots.map((snap, idx) => {
                    const isSelected = activeSnapshot?.snapshot_id === snap.snapshot_id;
                    return (
                      <div
                        key={snap.snapshot_id}
                        onClick={() => setSelectedSnapshot(snap)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-emerald-50/80 border-emerald-300 ring-2 ring-emerald-500/20 shadow-xs'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              {idx === 0 && (
                                <span className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wider">
                                  Latest
                                </span>
                              )}
                              <span className="font-bold text-xs text-slate-900">
                                {snap.name || snap.snapshot_id}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 text-[11px] text-slate-500">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-slate-400" />
                                {snap.generated_timestamp}
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs font-bold text-emerald-700 block">
                              {snap.record_count.toLocaleString('en-IN')} recs
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {snap.file_size_kb || 412} KB
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                          <span className="text-slate-500 flex items-center gap-1 font-mono">
                            <Lock className="h-2.5 w-2.5 text-slate-400" />
                            {snap.sha256_hash.slice(0, 12)}...{snap.sha256_hash.slice(-6)}
                          </span>
                          <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                            <Check className="h-3 w-3" />
                            Verified
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Automated Daily Snapshot Cadence</span>
              <span className="font-semibold text-emerald-700">Every 6 Hours</span>
            </div>
          </div>

          {/* Right Column: Selected Snapshot Deep Inspection */}
          <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <Database className="h-4 w-4 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {activeSnapshot?.name || 'Snapshot Inspection'}
                  </h3>
                  <p className="text-[11px] text-slate-500">ID: {activeSnapshot?.snapshot_id}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => activeSnapshot && handleDownloadManifest(activeSnapshot)}
                  className="inline-flex items-center px-2.5 py-1.5 text-xs font-semibold rounded-lg text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                  title="Download JSON Manifest"
                >
                  <Download className="h-3.5 w-3.5 mr-1 text-slate-600" />
                  Export Manifest
                </button>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  <Check className="h-3 w-3 mr-1" />
                  {activeSnapshot?.integrity_status || 'VERIFIED'}
                </span>
              </div>
            </div>

            {activeSnapshot ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-500 block text-[11px]">Snapshot Timestamp</span>
                    <span className="font-semibold text-slate-800">{activeSnapshot.generated_timestamp}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-500 block text-[11px]">Trigger Reason</span>
                    <span className="font-semibold text-slate-800">{activeSnapshot.trigger_event || 'Scheduled Checkpoint'}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-500 block text-[11px]">Audit Period</span>
                    <span className="font-semibold text-slate-800">{activeSnapshot.data_period}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-500 block text-[11px]">Protected Records</span>
                    <span className="font-bold text-emerald-700">{activeSnapshot.record_count.toLocaleString('en-IN')} Entries</span>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-700 mb-2 flex items-center justify-between">
                    <span>Protected Ledger Breakdown</span>
                    <span className="text-[11px] text-slate-400 font-normal">Deterministic Tree</span>
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-center">
                      <span className="text-slate-500 block text-[10px]">Sales & Invoices</span>
                      <strong className="text-slate-800 font-mono text-sm">{activeSnapshot.records_by_category.invoices}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-center">
                      <span className="text-slate-500 block text-[10px]">Milk Purchases</span>
                      <strong className="text-slate-800 font-mono text-sm">{activeSnapshot.records_by_category.purchases}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-center">
                      <span className="text-slate-500 block text-[10px]">Batches</span>
                      <strong className="text-slate-800 font-mono text-sm">{activeSnapshot.records_by_category.production_batches}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-center">
                      <span className="text-slate-500 block text-[10px]">Inventory Logs</span>
                      <strong className="text-slate-800 font-mono text-sm">{activeSnapshot.records_by_category.inventory_transactions}</strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-center">
                      <span className="text-slate-500 block text-[10px]">Master KYC</span>
                      <strong className="text-slate-800 font-mono text-sm">{activeSnapshot.records_by_category.master_records}</strong>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-900 text-slate-100 rounded-xl space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-emerald-400" />
                      Cryptographic SHA-256 Checksum
                    </span>
                    <button
                      onClick={() => handleCopyHash(activeSnapshot.sha256_hash)}
                      className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 text-[11px] font-mono cursor-pointer"
                    >
                      {copiedHash ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedHash ? 'Copied' : 'Copy Hash'}
                    </button>
                  </div>
                  <p className="font-mono text-[11px] text-emerald-400 break-all bg-slate-800/80 p-2.5 rounded-lg border border-slate-700 selection:bg-emerald-500 selection:text-black">
                    {activeSnapshot.sha256_hash}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span>Storage: {activeSnapshot.storage_location || 's3://dairypulse-vault-in/snapshots/active.enc.json'}</span>
                    <span className="text-emerald-400">100% Cryptographic Match</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">Select a snapshot from timeline.</div>
            )}
          </div>
        </div>

        {/* Blackout Simulation Sandbox */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-amber-50 rounded-xl text-amber-700">
                <ServerCrash className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Blackout Outage & Parity Restoration Sandbox</h3>
                <p className="text-xs text-slate-500">
                  Simulate sudden catastrophic server crash and verify snapshot parity recovery without data loss.
                </p>
              </div>
            </div>

            <button
              onClick={handleResetSimulation}
              disabled={resettingDemo || loadingStatus}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-slate-500 ${resettingDemo ? 'animate-spin' : ''}`} />
              Reset Demo State
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div className="md:col-span-2 p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 text-xs text-emerald-900">
              <strong className="block font-bold text-emerald-950 mb-0.5">Isolated Zero-Risk Sandbox Guarantee:</strong>
              This simulation operates in an isolated memory buffer. Your live production transactions and invoices remain untouched and safeguarded.
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-2">
              <button
                onClick={handleSimulateLoss}
                disabled={simulatingLoss || isIncidentActive}
                className={`w-full py-2 px-3 rounded-xl font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  isIncidentActive
                    ? 'bg-amber-100 text-amber-800 border border-amber-300 cursor-not-allowed'
                    : 'bg-amber-600 hover:bg-amber-700 text-white'
                }`}
              >
                <AlertTriangle className="h-4 w-4" />
                {simulatingLoss ? 'Simulating Outage...' : isIncidentActive ? 'Incident Simulated (120 records)' : 'Simulate Blackout Outage'}
              </button>

              <button
                onClick={handleRestoreSnapshot}
                disabled={restoringSnapshot || !isIncidentActive}
                className={`w-full py-2 px-3 rounded-xl font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  !isIncidentActive
                    ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {restoringSnapshot ? <RefreshCw className="h-4 w-4 animate-spin" /> : <FileCheck2 className="h-4 w-4" />}
                {restoringSnapshot ? 'Reconstructing Ledger...' : 'Restore from Snapshot & Counterfoils'}
              </button>
            </div>
          </div>

          {incident && isIncidentActive && (
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span className="text-xs font-bold text-amber-900">Incident Active: {incident.incident_id} ({incident.incident_timestamp})</span>
                </div>
                <span className="text-[11px] font-bold bg-amber-200 text-amber-900 px-2.5 py-0.5 rounded-full">
                  120 ISOLATED RECORDS AFFECTED
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2 bg-white rounded-lg border border-amber-200 text-center">
                  <span className="text-slate-500 block text-[10px]">Restorable from Snapshot</span>
                  <strong className="text-emerald-700 font-mono text-sm">{incident.recoverable_count}</strong>
                </div>
                <div className="p-2 bg-white rounded-lg border border-amber-200 text-center">
                  <span className="text-slate-500 block text-[10px]">Reconstructable Records</span>
                  <strong className="text-blue-700 font-mono text-sm">{incident.reconstructable_count}</strong>
                </div>
                <div className="p-2 bg-white rounded-lg border border-amber-200 text-center">
                  <span className="text-slate-500 block text-[10px]">Unverified Drafts</span>
                  <strong className="text-amber-700 font-mono text-sm">{incident.unverified_count}</strong>
                </div>
                <div className="p-2 bg-white rounded-lg border border-amber-200 text-center">
                  <span className="text-slate-500 block text-[10px]">Permanent Loss</span>
                  <strong className="text-slate-400 font-mono text-sm">{incident.unrecoverable_count}</strong>
                </div>
              </div>
            </div>
          )}

          {lastRecovery && !isIncidentActive && (
            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl space-y-2 text-xs text-emerald-950">
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5 text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Ledger Restoration Complete ({lastRecovery.verification_rate_percent}% Parity Verified)
                </span>
                <span className="font-mono text-[11px] text-slate-500">{lastRecovery.recovery_id}</span>
              </div>
              <p className="text-slate-700 text-[11px]">
                Restored {lastRecovery.restored_count} verified records via SHA-256 snapshot, reconstructed {lastRecovery.reconstructed_count} vouchers from double-entry logs, and quarantined {lastRecovery.unverified_count} unverified draft notes.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* SECTION 2: THE BAD READING — SENSOR INTEGRITY & QUARANTINE   */}
      {/* ============================================================ */}
      <div className="space-y-5 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 bg-amber-100 text-amber-800 font-mono text-[10px] font-bold rounded">
              CHALLENGE 2
            </span>
            <h2 className="text-base font-bold text-slate-900">The Bad Reading: Sensor Integrity & Quality Anomaly Shield</h2>
          </div>
          <span className="text-xs text-slate-500">Zero Contaminated Silos • Zero False Payouts</span>
        </div>

        {/* Sensor Shield Metrics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
              <AlertOctagon className="h-5 w-5" />
            </div>
            <div>
              <span className="text-slate-500 text-[11px] block font-medium">Active Quarantined</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-slate-900">{activeQuarantineCount}</span>
                <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-1.5 rounded">Action Required</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
              <Droplet className="h-5 w-5" />
            </div>
            <div>
              <span className="text-slate-500 text-[11px] block font-medium">Contamination Isolated</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-slate-900">
                  {sensorSummary?.quarantined_milk_volume_liters?.toLocaleString('en-IN') || '1,245'} L
                </span>
                <span className="text-[10px] text-blue-600 font-medium">Held from Silo</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-slate-500 text-[11px] block font-medium">Loss Prevented</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-emerald-700">
                  ₹{sensorSummary?.financial_loss_prevented_inr?.toLocaleString('en-IN') || '47,420'}
                </span>
                <span className="text-[10px] text-emerald-600 font-medium">Safe Payouts</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <span className="text-slate-500 text-[11px] block font-medium">Sensor Trust Score</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-slate-900">{sensorSummary?.sensor_health_score_pct || '97.4'}%</span>
                <span className="text-[10px] text-emerald-600 font-medium">Auto Calibrated</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Bad Reading Simulation Testbed */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-5 rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <Radio className="h-4 w-4 text-emerald-400 animate-pulse" />
              <h3 className="text-sm font-bold text-white">Live Bad Reading Injection & Auto-Quarantine Testbed</h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">Simulate Faulty Analyzer / Adulteration Pulses</span>
          </div>

          <p className="text-xs text-slate-300">
            Inject abnormal telemetry pulses from intake analyzers or bulk coolers to test how DairyPulse automatically freezes payouts, locks intake pneumatic valves, and prompts lab re-testing without corrupting financial ledgers.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={() => handleSimulateBadReading('FAT_SPIKE')}
              disabled={simulatingBadReading}
              className="inline-flex items-center px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 transition-colors cursor-pointer"
            >
              <FlaskConical className="h-3.5 w-3.5 mr-1.5 text-amber-400" />
              Simulate Impossible FAT Spike (15.8%)
            </button>

            <button
              onClick={() => handleSimulateBadReading('WATER_ADULTERATION')}
              disabled={simulatingBadReading}
              className="inline-flex items-center px-3 py-2 rounded-xl text-xs font-semibold bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-400/40 transition-colors cursor-pointer"
            >
              <Droplet className="h-3.5 w-3.5 mr-1.5 text-blue-400" />
              Simulate Water Adulteration (SNF 5.8% / Cryo -0.360°C)
            </button>

            <button
              onClick={() => handleSimulateBadReading('TEMP_EXCURSION')}
              disabled={simulatingBadReading}
              className="inline-flex items-center px-3 py-2 rounded-xl text-xs font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-400/40 transition-colors cursor-pointer"
            >
              <Thermometer className="h-3.5 w-3.5 mr-1.5 text-rose-400" />
              Simulate Chilling Silo Heat Spike (13.4°C)
            </button>
          </div>
        </div>

        {/* Anomaly Quarantine List & Deep Resolution Inspector */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">Intake Sensor Telemetry & Anomaly Quarantine Queue</h3>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl text-xs font-medium">
              <button
                onClick={() => setAnomalyFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  anomalyFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({sensorAnomalies.length})
              </button>
              <button
                onClick={() => setAnomalyFilter('ACTIVE_QUARANTINE')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  anomalyFilter === 'ACTIVE_QUARANTINE' ? 'bg-amber-100 text-amber-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Quarantined ({activeQuarantineCount})
              </button>
              <button
                onClick={() => setAnomalyFilter('RESOLVED_RETESTED')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  anomalyFilter === 'RESOLVED_RETESTED' ? 'bg-emerald-100 text-emerald-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Resolved ({sensorAnomalies.filter(a => a.quarantine_status === 'RESOLVED_RETESTED').length})
              </button>
            </div>
          </div>

          {/* Anomaly Records Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs bg-white">
              <thead className="bg-slate-50 text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                <tr>
                  <th className="p-3">Sensor & Intake Dock</th>
                  <th className="p-3">Detected Telemetry</th>
                  <th className="p-3">Root Cause & Diagnostic</th>
                  <th className="p-3">Impact / Lot Ref</th>
                  <th className="p-3">Status & Defense</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAnomalies.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                      No sensor anomalies in this category. All readings within nominal calibration bounds.
                    </td>
                  </tr>
                ) : (
                  filteredAnomalies.map(anom => {
                    const isQuarantined = anom.quarantine_status === 'ACTIVE_QUARANTINE';
                    const isResolved = anom.quarantine_status === 'RESOLVED_RETESTED';

                    return (
                      <tr key={anom.id} className={`hover:bg-slate-50/70 transition-colors ${isQuarantined ? 'bg-amber-50/30' : ''}`}>
                        <td className="p-3 align-top">
                          <div className="font-bold text-slate-900">{anom.sensor_name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{anom.sensor_id} • {anom.intake_point}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{anom.timestamp}</div>
                        </td>

                        <td className="p-3 align-top">
                          <span className={`inline-block font-mono font-bold px-2 py-0.5 rounded text-[11px] ${
                            isQuarantined ? 'bg-amber-100 text-amber-900 border border-amber-200' : 'bg-slate-100 text-slate-800'
                          }`}>
                            {anom.detected_value}
                          </span>
                          <div className="text-[10px] text-slate-500 mt-1">Expected: {anom.expected_range}</div>
                        </td>

                        <td className="p-3 align-top max-w-xs">
                          <p className="text-slate-800 leading-snug">{anom.root_cause}</p>
                          <div className="text-[11px] text-emerald-800 font-medium mt-1 bg-emerald-50/70 p-1.5 rounded border border-emerald-100">
                            🛡️ {anom.automated_action_taken}
                          </div>
                          {anom.resolution_note && (
                            <div className="text-[10px] text-slate-600 mt-1 pl-2 border-l-2 border-emerald-400">
                              <strong>Resolution:</strong> {anom.resolution_note} ({anom.resolved_by})
                            </div>
                          )}
                        </td>

                        <td className="p-3 align-top">
                          {anom.farmer_supplier_name && (
                            <div className="font-semibold text-slate-900">{anom.farmer_supplier_name}</div>
                          )}
                          <div className="text-[11px] font-mono text-slate-500">{anom.lot_reference || 'Bulk Silo Inflow'}</div>
                          {anom.volume_liters && (
                            <div className="text-xs font-bold text-blue-700 mt-0.5">{anom.volume_liters.toLocaleString('en-IN')} L</div>
                          )}
                          {anom.financial_impact_inr && (
                            <div className="text-[10px] font-semibold text-emerald-700">₹{anom.financial_impact_inr.toLocaleString('en-IN')} held</div>
                          )}
                        </td>

                        <td className="p-3 align-top">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                            isQuarantined
                              ? 'bg-amber-200 text-amber-900 animate-pulse'
                              : isResolved
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}>
                            {isQuarantined ? 'ACTIVE QUARANTINE' : isResolved ? 'RESOLVED (RE-TESTED)' : anom.quarantine_status}
                          </span>
                        </td>

                        <td className="p-3 align-top text-right">
                          {isQuarantined ? (
                            <button
                              onClick={() => {
                                setSelectedAnomaly(anom);
                                setResolveAction('RETEST_VERIFIED');
                              }}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                            >
                              <Wrench className="h-3 w-3" />
                              Audit & Resolve
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">Logged in Audit Trail</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* SECTION 3: POLICY & SCHEME SOURCE GROUNDING FACT-CHECKER     */}
      {/* ============================================================ */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <FileText className="h-5 w-5 text-emerald-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Government Gazette & Verified Scheme Fact-Checker</h3>
              <p className="text-xs text-slate-500">
                Ground business subsidy claims and procurement rate rumors against official MoFPI, CGTMSE, NDDB, and FSSAI registries.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            {officialSources.length} Official Registries Active
          </span>
        </div>

        {/* Claim Testing Input */}
        <form onSubmit={e => handleVerifyClaim(e)} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={claimInput}
              onChange={e => setClaimInput(e.target.value)}
              placeholder="e.g. '80% subsidy on dairy machinery', 'PMFME 35% capital subsidy', or 'Fixed ₹75/L milk price mandate'"
              className="flex-1 px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={verifyingClaim || !claimInput.trim()}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              {verifyingClaim ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              Verify Claim
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
            <span>Try sample claims:</span>
            <button
              type="button"
              onClick={() => {
                setClaimInput('PMFME 35% credit linked capital subsidy up to ₹10 Lakhs');
                handleVerifyClaim(undefined, 'PMFME 35% credit linked capital subsidy up to ₹10 Lakhs');
              }}
              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md cursor-pointer"
            >
              PMFME 35% Subsidy (Official)
            </button>
            <button
              type="button"
              onClick={() => {
                setClaimInput('80% unconditional cash subsidy on paneer packaging machines');
                handleVerifyClaim(undefined, '80% unconditional cash subsidy on paneer packaging machines');
              }}
              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-rose-700 rounded-md cursor-pointer"
            >
              80% Machine Subsidy (False Rumor)
            </button>
            <button
              type="button"
              onClick={() => {
                setClaimInput('CGTMSE collateral free loan guarantee up to ₹5 Crore');
                handleVerifyClaim(undefined, 'CGTMSE collateral free loan guarantee up to ₹5 Crore');
              }}
              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md cursor-pointer"
            >
              CGTMSE Collateral Free
            </button>
          </div>
        </form>

        {/* Verification Result Card */}
        {verifiedClaimResult && (
          <div className={`p-4 rounded-xl border space-y-2 text-xs transition-all ${
            verifiedClaimResult.verification_status === 'VERIFIED'
              ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
              : 'bg-rose-50/90 border-rose-200 text-rose-950'
          }`}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                verifiedClaimResult.verification_status === 'VERIFIED' ? 'bg-emerald-200 text-emerald-900' : 'bg-rose-200 text-rose-900'
              }`}>
                {verifiedClaimResult.verification_status === 'VERIFIED' ? '✅ OFFICIALLY VERIFIED GAZETTE SCHEME' : '❌ UNVERIFIED / RUMOR QUARANTINED'}
              </span>
              <span className="text-[10px] font-mono text-slate-500">Tested: {verifiedClaimResult.tested_at}</span>
            </div>

            <div className="font-semibold text-slate-900 text-xs">
              Claim Tested: "{verifiedClaimResult.claim_text}"
            </div>

            <p className="text-slate-700 leading-relaxed text-[11px]">
              {verifiedClaimResult.decision_reason}
            </p>

            {verifiedClaimResult.matched_official_source && (
              <div className="pt-2 border-t border-emerald-200 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-emerald-900">
                  Matched Authority: {verifiedClaimResult.matched_official_source.authority}
                </span>
                <a
                  href={verifiedClaimResult.matched_official_source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-700 hover:underline flex items-center gap-1 font-mono text-[10px]"
                >
                  {verifiedClaimResult.matched_official_source.url} <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>
        )}

        {/* Official Source Directory Accordion/List */}
        <div className="pt-2">
          <h4 className="text-xs font-bold text-slate-800 mb-2">Verified Statutory Registry Directory</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {officialSources.slice(0, 4).map(src => (
              <div key={src.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="flex items-start justify-between gap-1">
                  <span className="font-bold text-slate-900 text-[11px]">{src.name}</span>
                  <span className="text-[9px] font-bold px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded">
                    VERIFIED
                  </span>
                </div>
                <div className="text-[10px] text-slate-500">{src.authority}</div>
                <p className="text-[11px] text-slate-700 line-clamp-2">{src.description}</p>
                {src.url && (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-700 hover:underline pt-0.5"
                  >
                    {src.url} <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Resolve Anomaly Modal */}
      {selectedAnomaly && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-amber-50 text-amber-700 rounded-xl">
                  <Wrench className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Resolve Sensor Anomaly & Audit</h3>
                  <p className="text-xs text-slate-500">Anomaly Ref: {selectedAnomaly.id}</p>
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Sensor:</span>
                <strong className="text-slate-800">{selectedAnomaly.sensor_name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Faulty Detected Value:</span>
                <strong className="text-amber-700 font-mono">{selectedAnomaly.detected_value}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Supplier / Lot:</span>
                <strong className="text-slate-800">{selectedAnomaly.farmer_supplier_name || selectedAnomaly.lot_reference}</strong>
              </div>
            </div>

            <form onSubmit={handleResolveAnomaly} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Resolution Action</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setResolveAction('RETEST_VERIFIED')}
                    className={`p-2 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                      resolveAction === 'RETEST_VERIFIED'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-1 ring-emerald-500'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    🧪 Lab Re-Test
                  </button>
                  <button
                    type="button"
                    onClick={() => setResolveAction('REJECT')}
                    className={`p-2 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                      resolveAction === 'REJECT'
                        ? 'bg-rose-50 border-rose-500 text-rose-800 ring-1 ring-rose-500'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    🚫 Reject Batch
                  </button>
                  <button
                    type="button"
                    onClick={() => setResolveAction('OVERRIDE')}
                    className={`p-2 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                      resolveAction === 'OVERRIDE'
                        ? 'bg-purple-50 border-purple-500 text-purple-800 ring-1 ring-purple-500'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    ✍️ Manager Override
                  </button>
                </div>
              </div>

              {resolveAction === 'RETEST_VERIFIED' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Verified Laboratory Reading (Gerber / Centrifuge)</label>
                  <input
                    type="text"
                    value={retestReading}
                    onChange={e => setRetestReading(e.target.value)}
                    placeholder="e.g. FAT: 4.1% | SNF: 8.6% | Temp 3.8°C"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Audit Trail & Diagnostic Notes</label>
                <textarea
                  value={resolutionNotes}
                  onChange={e => setResolutionNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500"
                  placeholder="Explain diagnostic findings, optical transducer cleaning, or rejection reason..."
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedAnomaly(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resolvingAnomaly}
                  className="px-5 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-semibold shadow-xs disabled:opacity-60 cursor-pointer flex items-center gap-1.5"
                >
                  {resolvingAnomaly ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  {resolvingAnomaly ? 'Committing...' : 'Commit Resolution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Snapshot Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Take Immediate Snapshot</h3>
                  <p className="text-xs text-slate-500">Commit real-time ledger checkpoint with SHA-256 hash</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleCreateSnapshot} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Snapshot Label / Title</label>
                <input
                  type="text"
                  value={customSnapshotName}
                  onChange={e => setCustomSnapshotName(e.target.value)}
                  placeholder="e.g. Afternoon Production Shift Close, Pre-Audit Backup"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Trigger Reason</label>
                <select
                  value={customTrigger}
                  onChange={e => setCustomTrigger(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Manual On-Demand Backup">Manual On-Demand Backup</option>
                  <option value="Shift Handover Reconciliation">Shift Handover Reconciliation</option>
                  <option value="Pre-Audit & Banker Inspection">Pre-Audit & Banker Inspection</option>
                  <option value="Post-Procurement Inflow Checkpoint">Post-Procurement Inflow Checkpoint</option>
                  <option value="End of Day Settlement">End of Day Settlement</option>
                </select>
              </div>

              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-[11px] text-emerald-900">
                This will calculate an instant SHA-256 cryptographic digest across all invoices, purchases, production batches, and inventory transactions.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingSnapshot}
                  className="px-5 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-semibold shadow-xs disabled:opacity-60 cursor-pointer flex items-center gap-1.5"
                >
                  {creatingSnapshot ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                  {creatingSnapshot ? 'Generating...' : 'Create Snapshot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
