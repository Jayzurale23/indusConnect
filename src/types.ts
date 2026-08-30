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
}

export interface RawMaterial {
  id: string;
  business_id: string;
  name: string;
  unit: string;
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

