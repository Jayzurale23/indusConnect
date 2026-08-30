export interface Business {
  id: string;
  business_name: string;
  legal_name: string;
  location: string;
  district: string;
  state: string;
  pincode: string;
  industry: string;
  enterprise_size: string;
  udyam_number: string;
  contact_information: string;
  status: string;
}

export interface User {
  id: string;
  business_id: string;
  name: string;
  phone_email: string;
  role: string;
  language: string;
}

export interface Product {
  id: string;
  business_id: string;
  name: string;
  unit: string;
  selling_price: number;
  current_stock?: number;
  stock_status?: 'in_stock' | 'about_to_out_of_stock' | 'out_of_stock';
  is_out_of_stock?: boolean;
  is_about_to_out_of_stock?: boolean;
  low_stock_threshold?: number;
}

export interface RawMaterial {
  id: string;
  business_id: string;
  name: string;
  unit: string;
  current_stock?: number;
  stock_status?: 'in_stock' | 'about_to_out_of_stock' | 'out_of_stock';
  is_out_of_stock?: boolean;
  is_about_to_out_of_stock?: boolean;
  low_stock_threshold?: number;
}

export interface Customer {
  id: string;
  business_id: string;
  name: string;
  phone_email: string;
}

export interface Supplier {
  id: string;
  business_id: string;
  name: string;
  contact: string;
}

export interface Recipe {
  id: string;
  business_id: string;
  product_id: string;
  material_id: string;
  quantity_required: number;
  unit: string;
  active: boolean;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  product_id: string;
  quantity: number;
  unit: string;
  unit_price: number;
  line_total: number;
}

export interface Invoice {
  id: string;
  business_id: string;
  invoice_number: string;
  invoice_date: string;
  customer_id: string;
  customer_name?: string;
  subtotal: number;
  tax: number;
  total: number;
  payment_status: string;
  payment_method: string;
  notes?: string;
  created_at: string;
  items?: InvoiceItem[];
}

export interface PurchaseItem {
  id: string;
  purchase_id: string;
  material_id: string;
  quantity: number;
  unit: string;
  unit_price: number;
  line_total: number;
}

export interface Purchase {
  id: string;
  business_id: string;
  supplier_id: string;
  supplier_name?: string;
  purchase_date: string;
  reference_number?: string;
  total_amount: number;
  payment_status: string;
  lead_time_days: number;
  notes?: string;
  created_at: string;
  items?: PurchaseItem[];
}

export interface ProductionRecord {
  id: string;
  business_id: string;
  product_id: string;
  product_name?: string;
  date: string;
  quantity_produced: number;
  unit: string;
  batch_reference?: string;
  notes?: string;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  type: 'product' | 'raw_material';
  current_quantity: number;
  unit: string;
  selling_price?: number;
  stock_status?: 'in_stock' | 'about_to_out_of_stock' | 'out_of_stock';
  is_out_of_stock?: boolean;
  is_about_to_out_of_stock?: boolean;
  low_stock_threshold?: number;
}

export interface InventoryTransaction {
  id: string;
  item_type: string;
  item_id: string;
  transaction_type: string;
  quantity_in: number;
  quantity_out: number;
  unit: string;
  date: string;
}

export interface Expense {
  id: string;
  business_id: string;
  date: string;
  category: string;
  amount: number;
  payment_method: string;
  reference: string;
  notes: string;
  created_at: string;
}

export interface SchemeRecommendation {
  id: string;
  scheme_name: string;
  ministry_or_agency: string;
  scheme_category: 'Working Capital' | 'Capital Subsidy' | 'Interest Subvention' | 'Equipment Modernization' | 'Credit Guarantee';
  match_score: number; // 0 - 100
  match_tier: 'High' | 'Medium' | 'Eligible';
  eligible_amount: string;
  subsidy_or_benefit: string;
  interest_rate: string;
  collateral_requirement: string;
  suitability_reason: string;
  key_prerequisites: string[];
  suggested_partner: string;
  suggested_purpose: string;
  authority?: string;
  official_url?: string;
  last_verified?: string;
  verification_status?: VerificationStatus;
  trust_level?: TrustSourceLevel;
}

export interface SchemeAnalysisResult {
  summary_analysis: string;
  recommended_limit: string;
  best_scheme_id: string;
  schemes: SchemeRecommendation[];
  generated_by: 'gemini_ai' | 'intelligent_rules_engine';
}

export interface ProductForecast {
  product_id: string;
  product_name: string;
  unit: string;
  current_stock: number;
  daily_demand_velocity: number; // units/day avg
  weekly_demand_forecast: number; // 7 days total
  fortnight_demand_forecast: number; // 14 days total
  days_until_stockout: number; // e.g. 2.4 days
  stockout_risk: 'CRITICAL' | 'MODERATE' | 'SAFE' | 'EXCESS';
  recommended_production_batch: number;
  reorder_point: number;
  safety_stock: number;
  shelf_life_days: number;
  spoilage_risk: 'LOW' | 'MEDIUM' | 'HIGH';
  selling_price: number;
  projected_revenue_7d: number;
}

export interface RawMaterialForecast {
  material_id: string;
  material_name: string;
  unit: string;
  current_stock: number;
  daily_consumption_velocity: number; // units/day consumed
  days_until_stockout: number;
  stockout_risk: 'CRITICAL' | 'MODERATE' | 'SAFE' | 'EXCESS';
  required_inflow_7d: number; // derived from finished product BOM recipes
  required_inflow_14d: number;
  projected_deficit_7d: number; // if current_stock < required_inflow_7d
  recommended_order_quantity: number;
  suggested_supplier?: string;
  supplier_lead_time_days: number;
}

export interface ForecastTimelinePoint {
  date: string;
  day_label: string;
  is_projected: boolean;
  actual_or_forecast_sales_units: number;
  actual_or_forecast_sales_value: number;
  raw_milk_consumption_liters: number;
  raw_milk_procurement_liters: number;
  projected_raw_milk_stock_liters: number;
}

export interface DemandForecastResult {
  generated_at: string;
  forecast_horizon_days: number;
  summary_ai_insight: string;
  total_projected_sales_7d: number;
  total_projected_sales_14d: number;
  total_milk_needed_7d: number;
  total_milk_needed_14d: number;
  critical_alerts_count: number;
  product_forecasts: ProductForecast[];
  material_forecasts: RawMaterialForecast[];
  timeline: ForecastTimelinePoint[];
  seasonal_factors: {
    factor_name: string;
    impact_description: string;
    multiplier: number;
  }[];
  generated_by: 'gemini_ai' | 'statistical_model';
}

// --- HACKATHON CHALLENGE 1: DATA RESILIENCE & THE BLACKOUT ---
export type RecoveryState = 'VERIFIED' | 'RECONSTRUCTED' | 'UNVERIFIED' | 'UNRECOVERABLE';

export interface ResilientRecordItem {
  id: string;
  record_type: 'invoice' | 'purchase' | 'production' | 'inventory_tx' | 'expense' | 'customer' | 'supplier' | 'product';
  record_reference: string;
  description: string;
  timestamp: string;
  recovery_state: RecoveryState;
  provenance_source: string;
  hash_valid: boolean;
}

export interface SnapshotMetadata {
  snapshot_id: string;
  name?: string;
  trigger_event?: string;
  generated_timestamp: string;
  data_period: string;
  record_count: number;
  records_by_category: {
    invoices: number;
    purchases: number;
    production_batches: number;
    inventory_transactions: number;
    master_records: number;
  };
  integrity_status: 'VERIFIED' | 'TAMPER_DETECTED' | 'CHECKING';
  sha256_hash: string;
  file_size_kb?: number;
  storage_location?: string;
  is_current?: boolean;
}

export interface ResilienceStatus {
  data_health: 'HEALTHY' | 'INCIDENT_DETECTED' | 'RECOVERED';
  is_demo_mode: boolean;
  snapshot: SnapshotMetadata;
  snapshots?: SnapshotMetadata[];
  incident?: {
    incident_id: string;
    incident_timestamp: string;
    affected_records_count: number;
    recoverable_count: number;
    reconstructable_count: number;
    unverified_count: number;
    unrecoverable_count: number;
    status: 'PARTIALLY_RECOVERABLE' | 'RECOVERED' | 'CRITICAL';
    affected_samples: ResilientRecordItem[];
  };
  last_recovery_result?: RecoveryResult;
}

export interface RecoveryResult {
  recovery_id: string;
  recovery_timestamp: string;
  restored_count: number;
  reconstructed_count: number;
  unverified_count: number;
  unrecoverable_count: number;
  recovery_hash: string;
  status: 'RECOVERY_COMPLETE' | 'PARTIAL_RECOVERY' | 'FAILED';
  verification_rate_percent: number;
  restored_items: ResilientRecordItem[];
}

// --- HACKATHON CHALLENGE 2: THE BAD READING / INFORMATION TRUST ---
export type TrustSourceLevel =
  | 'OFFICIAL_SOURCE'
  | 'VERIFIED_BUSINESS_RECORD'
  | 'VERIFIED_INDUSTRY_SOURCE'
  | 'SECONDARY_SOURCE'
  | 'USER_SUBMITTED'
  | 'UNKNOWN';

export type VerificationStatus =
  | 'VERIFIED'
  | 'UNVERIFIED'
  | 'OUTDATED'
  | 'REJECTED'
  | 'USER_SUBMITTED';

export interface InformationSource {
  id: string;
  name: string;
  authority: string;
  source_type: TrustSourceLevel;
  url?: string;
  last_verified: string;
  verification_status: VerificationStatus;
  description: string;
  usage_scope: string;
  verified_guidelines?: string;
}

export interface ClaimVerificationResult {
  id: string;
  claim_text: string;
  source_name: string;
  source_type: TrustSourceLevel;
  verification_status: VerificationStatus;
  official_source_found: boolean;
  matched_official_source?: {
    name: string;
    authority: string;
    url: string;
    last_verified: string;
    verified_terms: string;
  };
  decision: 'ALLOWED_FOR_SCHEME_MATCHING' | 'ALLOWED_FOR_PROCUREMENT' | 'NOT_USED_IN_RECOMMENDATION' | 'EXCLUDED_FROM_PRICING';
  decision_reason: string;
  tested_at: string;
}

export type SensorAnomalySeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM';
export type SensorQuarantineStatus = 'ACTIVE_QUARANTINE' | 'RESOLVED_RETESTED' | 'OVERRIDDEN' | 'REJECTED';

export interface SensorReadingAnomaly {
  id: string;
  sensor_id: string;
  sensor_name: string;
  sensor_type: 'MILK_ANALYZER' | 'BMC_CHILLER' | 'WEIGHING_SCALE' | 'ACIDITY_PH';
  intake_point: string;
  timestamp: string;
  detected_value: string;
  expected_range: string;
  anomaly_type: 'FAT_SPIKE' | 'WATER_ADULTERATION' | 'TEMPERATURE_EXCURSION' | 'TARE_DRIFT' | 'MICROBIAL_ACIDITY';
  severity: SensorAnomalySeverity;
  quarantine_status: SensorQuarantineStatus;
  farmer_supplier_name?: string;
  lot_reference?: string;
  volume_liters?: number;
  financial_impact_inr?: number;
  root_cause: string;
  automated_action_taken: string;
  resolution_note?: string;
  resolved_by?: string;
  resolved_at?: string;
}

