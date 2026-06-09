export interface EventLog {
  id: number;
  name: string;
  description?: string;
  file_path?: string;
  created_at: string;
  updated_at: string;
}

export interface EventLogDetail extends EventLog {
  statistics: {
    total_events: number;
    total_cases: number;
    activity_statistics: ActivityStat[];
  };
}

export interface ActivityStat {
  activity: string;
  count: number;
}

export interface ProcessModel {
  id: number;
  name: string;
  description?: string;
  algorithm: string;
  event_log_id: number;
  image_path: string;
  model_data?: string;
  created_at: string;
}

export interface Algorithm {
  id: string;
  name: string;
  description: string;
  advantages: string[];
  disadvantages: string[];
}

export interface AlgorithmRecommendation {
  first_use: string;
  structured_process: string;
  complex_process: string;
}

export interface Metrics {
  fitness: number;
  precision: number;
  generalization: number;
  simplicity: number;
}

export interface Activity {
  name: string;
  count: number;
  trace_coverage: number;
}

export interface ProcessDiscoveryResult {
  process_model_id: number;
  name: string;
  algorithm: string;
  algorithm_name: string;
  image_path: string;
  metrics: Metrics;
  activities: Activity[];
  created_at: string;
}

export interface CaseDurationStats {
  min: number;
  max: number;
  mean: number;
  median: number;
  count: number;
}

export interface ActivityWaitTime {
  path: string;
  min: number;
  max: number;
  mean: number;
  median: number;
  count: number;
}

export interface PerformanceAnalysis {
  case_duration_statistics: CaseDurationStats;
  activity_wait_times: ActivityWaitTime[];
  activity_counts: Record<string, number>;
  total_cases: number;
}

export interface Variant {
  variant: string[];
  case_count: number;
  percentage: number;
}

export interface VariantsAnalysis {
  total_variants: number;
  total_cases: number;
  variants: Variant[];
}

export interface ResourceStat {
  org_resource: string;
  case_count: number;
  activity_count: number;
}

export interface ResourceAnalysis {
  resource_statistics: ResourceStat[];
  resource_activity_distribution: Record<string, Record<string, number>>;
}

export interface DepartmentCase {
  department: string;
  case_count: number;
}

export interface DepartmentAmount {
  department: string;
  total_amount: number;
  avg_amount: number;
  min_amount: number;
  max_amount: number;
}

export interface DepartmentAnalysis {
  department_cases: DepartmentCase[];
  department_amounts: DepartmentAmount[];
  department_activity_distribution: Record<string, Record<string, number>>;
}

export interface ConformanceCheckResult {
  id: number;
  name: string;
  event_log_id: number;
  process_model_id?: number;
  fitness: number;
  precision: number;
  generalization: number;
  simplicity: number;
  total_cases: number;
  compliant_cases: number;
  non_compliant_cases: number;
  compliance_rate: number;
  deviations: Deviation[];
  created_at: string;
}

export interface Deviation {
  case_id: string;
  case_index: number;
  is_fit: boolean;
  deviations: CaseDeviation[];
}

export interface CaseDeviation {
  type: string;
  activity?: string;
  description: string;
  count?: number;
  activities?: string[];
}

export interface ComplianceRule {
  id: number;
  name: string;
  description?: string;
  rule_type: 'flow' | 'temporal' | 'resource' | 'data';
  config: Record<string, any>;
  is_active: boolean;
  event_log_id?: number;
  created_at: string;
  updated_at: string;
}

export interface ComplianceViolation {
  id: number;
  compliance_rule_id: number;
  event_log_id: number;
  case_id: string;
  violation_type: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  affected_activities: string[];
  is_resolved: boolean;
  resolved_at?: string;
  resolution_notes?: string;
  created_at: string;
}

export interface ComplianceCheckResult {
  event_log_id: number;
  total_rules_checked: number;
  total_cases: number;
  violating_cases: number;
  total_violations: number;
  violation_by_rule: Record<string, number>;
  violation_by_type: Record<string, number>;
  violations: ComplianceViolation[];
  compliance_rate: number;
}

export interface RootCause {
  factor: string;
  impact: 'low' | 'medium' | 'high' | 'critical';
  slow_cases_rate?: number;
  fast_cases_rate?: number;
  risk_ratio?: number;
  slow_rate?: number;
  avg_duration_hours?: number;
  case_count?: number;
  missing_approvals?: string[];
  amount?: number;
  description: string;
}

export interface Insight {
  type: string;
  title: string;
  description: string;
  recommendation: string;
  severity: 'low' | 'medium' | 'high';
}

export interface RootCauseAnalysisResultType {
  id: number;
  name: string;
  event_log_id: number;
  target_kpi: string;
  filter_conditions: Record<string, any>;
  root_causes: RootCause[];
  insights: Insight[];
  total_cases_analyzed: number;
  positive_cases: number;
  negative_cases: number;
  created_at: string;
}

export interface SimulationResult {
  id: number;
  name: string;
  event_log_id?: number;
  process_model_id?: number;
  simulation_type: string;
  config: Record<string, any>;
  result_data: Record<string, any>;
  metrics: Record<string, any>;
  baseline_comparison: Record<string, ScenarioComparison>;
  created_at: string;
}

export interface ScenarioComparison {
  baseline_mean_hours: number;
  scenario_mean_hours: number;
  improvement_hours: number;
  improvement_percent: number;
  expected_savings_per_case_hours: number;
}

export interface BaselineMetrics {
  mean_duration_hours: number;
  median_duration_hours: number;
  min_duration_hours: number;
  max_duration_hours: number;
  std_duration_hours: number;
  num_simulations: number;
}
