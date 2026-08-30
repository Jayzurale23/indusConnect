import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  AlertTriangle,
  Clock,
  Sparkles,
  RefreshCw,
  Sliders,
  Calendar,
  Layers,
  ArrowRight,
  ShieldCheck,
  Milk,
  Package,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Droplets,
  CalendarDays,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { apiRequest } from '../api';
import { DemandForecastResult, ProductForecast, RawMaterialForecast } from '../types';

interface ForecastingPanelProps {
  onNavigateToProduction?: () => void;
  onNavigateToPurchases?: () => void;
}

export const ForecastingPanel: React.FC<ForecastingPanelProps> = () => {
  const [forecast, setForecast] = useState<DemandForecastResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Simulation Controls
  const [multiplier, setMultiplier] = useState<number>(1.0);
  const [scenarioNote, setScenarioNote] = useState<string>('');
  const [activeScenario, setActiveScenario] = useState<string>('baseline');

  useEffect(() => {
    loadForecast();
  }, []);

  async function loadForecast() {
    try {
      setLoading(true);
      setError(null);
      const res = await apiRequest('/inventory/forecasting');
      if (res.success && res.data) {
        setForecast(res.data);
      } else {
        setError(res.error?.message || 'Failed to load inventory forecasting');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
    } finally {
      setLoading(false);
    }
  }

  async function handleApplySimulation(mult: number, note: string, scenarioKey: string) {
    try {
      setSimulating(true);
      setMultiplier(mult);
      setScenarioNote(note);
      setActiveScenario(scenarioKey);
      const res = await apiRequest('/inventory/forecasting/simulate', {
        method: 'POST',
        body: JSON.stringify({ multiplier: mult, scenario_note: note }),
      });
      if (res.success && res.data) {
        setForecast(res.data);
      } else {
        setError(res.error?.message || 'Simulation failed');
      }
    } catch (err: any) {
      setError(err.message || 'Simulation error');
    } finally {
      setSimulating(false);
    }
  }

  const criticalProducts = forecast?.product_forecasts.filter(p => p.stockout_risk === 'CRITICAL') || [];
  const moderateProducts = forecast?.product_forecasts.filter(p => p.stockout_risk === 'MODERATE') || [];
  const rawMilkForecast = forecast?.material_forecasts.find(m => m.material_name.toLowerCase().includes('milk')) || forecast?.material_forecasts[0];

  return (
    <div className="space-y-6">
      {/* Top Banner / AI Directive */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-5 shadow-xs relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Sparkles className="h-3 w-3 mr-1.5 text-emerald-400" />
              {forecast?.generated_by === 'gemini_ai' ? 'Gemini 3.7 Flash AI Supply Chain Engine' : 'Time-Series Velocity Engine'}
            </div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-400" />
              14-Day Demand Run-Rate & Raw Milk Buffer Forecast
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {forecast?.summary_ai_insight || 'Calculating dynamic run-rates and procurement lead times...'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => handleApplySimulation(1.0, '', 'baseline')}
              disabled={loading || simulating}
              className="inline-flex items-center px-3 py-1.5 bg-slate-700/80 hover:bg-slate-700 text-xs font-semibold rounded-lg border border-slate-600 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading || simulating ? 'animate-spin' : ''}`} />
              Reset Baseline
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center">
          <AlertCircle className="h-4 w-4 mr-2 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: 7-Day Projected Sales */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-1.5">
            <span>7-Day Projected Revenue</span>
            <span className="p-1 bg-emerald-50 text-emerald-600 rounded">
              <TrendingUp className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            ₹{forecast ? (forecast.total_projected_sales_7d / 100000).toFixed(2) : '0.00'} <span className="text-xs font-normal text-slate-500">Lakhs</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            14-Day: ₹{forecast ? (forecast.total_projected_sales_14d / 100000).toFixed(2) : '0.00'}L ({multiplier}x multiplier)
          </p>
        </div>

        {/* Card 2: 7-Day Raw Milk Buffer Needed */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-1.5">
            <span>7-Day Milk Buffer Demand</span>
            <span className="p-1 bg-sky-50 text-sky-600 rounded">
              <Droplets className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {forecast ? forecast.total_milk_needed_7d.toLocaleString('en-IN') : '0'} <span className="text-xs font-normal text-slate-500">Liters</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Avg: {forecast ? Math.round(forecast.total_milk_needed_7d / 7) : 0} L/day needed for BOM
          </p>
        </div>

        {/* Card 3: Stockout Horizon Alerts */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-1.5">
            <span>Critical Stockout Risks</span>
            <span className={`p-1 rounded ${criticalProducts.length > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
              <AlertTriangle className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {criticalProducts.length} <span className="text-xs font-normal text-slate-500">SKUs &lt; 2 days</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {moderateProducts.length} additional SKUs under moderate runout risk
          </p>
        </div>

        {/* Card 4: Raw Milk Stockout Status */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-1.5">
            <span>Raw Milk Days of Stock</span>
            <span className="p-1 bg-amber-50 text-amber-600 rounded">
              <Clock className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {rawMilkForecast ? rawMilkForecast.days_until_stockout : 0} <span className="text-xs font-normal text-slate-500">Days</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Current Stock: {rawMilkForecast ? rawMilkForecast.current_stock : 0} L • 7d Deficit: {rawMilkForecast?.projected_deficit_7d || 0} L
          </p>
        </div>
      </div>

      {/* Interactive Scenario Simulator */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="h-4 w-4 text-emerald-600" />
              What-If Demand Simulator & Seasonal Surges
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Simulate peak demand events to dynamically recalculate procurement POs and production batches
            </p>
          </div>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            Active Multiplier: {multiplier}x
          </span>
        </div>

        {/* Preset Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => handleApplySimulation(1.0, 'Normal steady sales velocity baseline', 'baseline')}
            className={`p-3 rounded-xl border text-left transition-all ${
              activeScenario === 'baseline'
                ? 'border-emerald-600 bg-emerald-50/50 text-emerald-950 ring-1 ring-emerald-500'
                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
          >
            <div className="flex justify-between items-center mb-1">
              <span className="font-bold text-xs">Standard Baseline</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100">1.0x</span>
            </div>
            <p className="text-[11px] text-slate-500">Normal daily order run-rate based on past 30 days</p>
          </button>

          <button
            type="button"
            onClick={() => handleApplySimulation(1.25, 'Weekend catering and retail surge across local towns', 'weekend')}
            className={`p-3 rounded-xl border text-left transition-all ${
              activeScenario === 'weekend'
                ? 'border-emerald-600 bg-emerald-50/50 text-emerald-950 ring-1 ring-emerald-500'
                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
          >
            <div className="flex justify-between items-center mb-1">
              <span className="font-bold text-xs">Weekend Surge (+25%)</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">1.25x</span>
            </div>
            <p className="text-[11px] text-slate-500">Friday-Sunday catering & retail demand bump for Paneer/Curd</p>
          </button>

          <button
            type="button"
            onClick={() => handleApplySimulation(1.35, 'Navratri / Diwali festival sweet making and bulk ghee orders', 'festival')}
            className={`p-3 rounded-xl border text-left transition-all ${
              activeScenario === 'festival'
                ? 'border-emerald-600 bg-emerald-50/50 text-emerald-950 ring-1 ring-emerald-500'
                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
          >
            <div className="flex justify-between items-center mb-1">
              <span className="font-bold text-xs">Festival Rush (+35%)</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800">1.35x</span>
            </div>
            <p className="text-[11px] text-slate-500">Diwali/Navratri sweet-making season requiring high Ghee buffers</p>
          </button>

          <button
            type="button"
            onClick={() => handleApplySimulation(1.50, 'Summer peak heatwave surging buttermilk and cold curd demand', 'summer')}
            className={`p-3 rounded-xl border text-left transition-all ${
              activeScenario === 'summer'
                ? 'border-emerald-600 bg-emerald-50/50 text-emerald-950 ring-1 ring-emerald-500'
                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
          >
            <div className="flex justify-between items-center mb-1">
              <span className="font-bold text-xs">Summer Heatwave (+50%)</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">1.50x</span>
            </div>
            <p className="text-[11px] text-slate-500">Chaas / Buttermilk and Lassi high turnover period</p>
          </button>
        </div>
      </div>

      {/* 14-Day Visualizer Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <BarChart3 className="h-4 w-4 text-emerald-600" />
              14-Day Timeline: Historical Invoicing vs. Projected Demand & Raw Milk Inflow
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Shows 7 historical ledger days + 7 projected upcoming days with projected raw milk buffer trajectory
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="flex items-center text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1.5"></span>
              Projected Sales (₹)
            </span>
            <span className="flex items-center text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500 mr-1.5"></span>
              Raw Milk Needed (L)
            </span>
          </div>
        </div>

        <div className="h-72 w-full pt-2">
          {forecast?.timeline ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecast.timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="milkGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day_label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis yAxisId="left" orientation="left" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#0ea5e9' }} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-3 rounded-lg shadow-lg text-xs space-y-1">
                          <p className="font-bold border-b border-slate-800 pb-1 flex justify-between">
                            <span>{data.date}</span>
                            <span className={data.is_projected ? 'text-amber-400' : 'text-emerald-400'}>
                              {data.is_projected ? 'Forecasted' : 'Recorded'}
                            </span>
                          </p>
                          <p className="text-emerald-400">
                            Sales Value: ₹{data.actual_or_forecast_sales_value?.toLocaleString('en-IN')}
                          </p>
                          <p className="text-sky-400">
                            Raw Milk Needed: {data.raw_milk_consumption_liters} Liters
                          </p>
                          <p className="text-slate-300">
                            Projected Buffer Stock: {data.projected_raw_milk_stock_liters} Liters
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="actual_or_forecast_sales_value"
                  name="Sales (₹)"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#salesGrad)"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="raw_milk_consumption_liters"
                  name="Milk Needed (L)"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400 text-xs">
              Loading forecasting timeline...
            </div>
          )}
        </div>
      </div>

      {/* Product-by-Product Stockout & Reorder Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Package className="h-4 w-4 text-emerald-600" />
              Finished Product Runout Horizon & Recommended Production Batches
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Prioritized by days-until-stockout to prevent stockouts and manage short shelf-life items
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3 text-right">Physical Stock</th>
                <th className="px-4 py-3 text-right">Daily Demand</th>
                <th className="px-4 py-3 text-right">7-Day Demand</th>
                <th className="px-4 py-3 text-center">Days of Stock</th>
                <th className="px-4 py-3 text-center">Stockout Risk</th>
                <th className="px-4 py-3 text-center">Shelf Life</th>
                <th className="px-4 py-3 text-right">Recommended Batch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">Loading product forecasts...</td>
                </tr>
              ) : forecast?.product_forecasts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">No products configured.</td>
                </tr>
              ) : (
                forecast?.product_forecasts.map(prod => {
                  const isCritical = prod.stockout_risk === 'CRITICAL';
                  const isModerate = prod.stockout_risk === 'MODERATE';
                  const isExcess = prod.stockout_risk === 'EXCESS';

                  return (
                    <tr key={prod.product_id} className={`hover:bg-slate-50/80 transition-colors ${isCritical ? 'bg-rose-50/30' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{prod.product_name}</div>
                        <div className="text-[11px] text-slate-400">₹{prod.selling_price}/{prod.unit}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-800">
                        {prod.current_stock.toLocaleString('en-IN')} <span className="text-slate-400 font-normal">{prod.unit}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-600">
                        {prod.daily_demand_velocity} {prod.unit}/d
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">
                        {prod.weekly_demand_forecast} {prod.unit}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          isCritical
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : isModerate
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : isExcess
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          {prod.days_until_stockout} Days
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          isCritical
                            ? 'bg-rose-600 text-white'
                            : isModerate
                            ? 'bg-amber-500 text-white'
                            : isExcess
                            ? 'bg-blue-600 text-white'
                            : 'bg-emerald-600 text-white'
                        }`}>
                          {prod.stockout_risk}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-[11px] text-slate-600">
                        <span>{prod.shelf_life_days}d</span>
                        {prod.spoilage_risk === 'HIGH' && (
                          <span className="block text-[10px] text-rose-600 font-semibold">Spoilage Risk</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {prod.recommended_production_batch > 0 ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs">
                            + {prod.recommended_production_batch} {prod.unit}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Sufficient Stock</span>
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

      {/* Raw Materials & Milk Procurement Plan */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Milk className="h-4 w-4 text-sky-600" />
              Upstream Raw Material & Raw Milk Procurement Schedule
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Calculated dynamically via Bill of Materials (BOM) to sustain projected finished product demand
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {forecast?.material_forecasts.map(mat => (
            <div key={mat.material_id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{mat.material_name}</h4>
                  <p className="text-xs text-slate-500">
                    Daily consumption run-rate: <strong className="text-slate-700">{mat.daily_consumption_velocity} {mat.unit}/day</strong>
                  </p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                  mat.stockout_risk === 'CRITICAL'
                    ? 'bg-rose-100 text-rose-800'
                    : mat.stockout_risk === 'MODERATE'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {mat.stockout_risk} ({mat.days_until_stockout}d left)
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs bg-white p-2.5 rounded-lg border border-slate-100">
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">Current Stock</span>
                  <span className="font-bold text-slate-800">{mat.current_stock} {mat.unit}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">7-Day Inflow Needed</span>
                  <span className="font-bold text-sky-700">{mat.required_inflow_7d} {mat.unit}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">7-Day Deficit</span>
                  <span className={`font-bold ${mat.projected_deficit_7d > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {mat.projected_deficit_7d > 0 ? `-${mat.projected_deficit_7d} ${mat.unit}` : 'Zero Deficit'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60">
                <span className="text-slate-500">
                  Recommended PO: <strong className="text-emerald-700">{mat.recommended_order_quantity} {mat.unit}</strong>
                </span>
                <span className="text-[11px] text-slate-500">
                  Supplier: <strong>{mat.suggested_supplier}</strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
