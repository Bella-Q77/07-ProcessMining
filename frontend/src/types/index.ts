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

export interface ConformanceResult {
  fitness: number;
  method: 'token_based' | 'alignment_based';
  details: DeviationDetails;
}

export interface DeviationDetails {
  missing_activities: string[];
  unexpected_activities: string[];
  rework_activities: ReworkActivity[];
  case_deviations: CaseDeviation[];
  rework_summary: Array<[string, number]>;
}

export interface ReworkActivity {
  activity: string;
  case_id: string;
}

export interface CaseDeviation {
  case_id: string;
  deviation_type: string;
  description: string;
}

export interface ComplianceResult {
  total_cases: number;
  compliant_cases: number;
  non_compliant_cases: number;
  violations: CaseViolation[];
  summary: Record<string, any>;
  compliance_rate: number;
}

export interface CaseViolation {
  case_id: string;
  violations: Violation[];
  activities: string[];
}

export interface Violation {
  rule_id: string;
  rule_name: string;
  details: string;
}

export interface RemainingTimePrediction {
  historical_statistics: HistoricalDurationStats;
  transition_statistics: Record<string, TransitionStats>;
  partial_trace_prediction?: PartialTracePrediction;
}

export interface HistoricalDurationStats {
  avg_total_duration_hours: number;
  median_total_duration_hours: number;
  min_duration_hours: number;
  max_duration_hours: number;
  total_cases: number;
}

export interface TransitionStats {
  mean: number;
  median: number;
  min: number;
  max: number;
  count: number;
}

export interface PartialTracePrediction {
  partial_trace: string[];
  estimated_remaining_hours: number;
  estimated_total_hours: number;
}

export interface OutcomePrediction {
  historical_summary: OutcomeSummary;
  risk_factors: RiskFactors;
  duration_analysis: DurationAnalysis;
  case_prediction?: CasePrediction;
}

export interface OutcomeSummary {
  total_cases: number;
  compliant_cases: number;
  non_compliant_cases: number;
  compliance_rate: number;
}

export interface RiskFactors {
  rework_rate: number;
  audit_skip_rate: number;
}

export interface DurationAnalysis {
  avg_compliant_duration: number;
  avg_non_compliant_duration: number;
}

export interface CasePrediction {
  features: Record<string, any>;
  risk_score: number;
  risk_level: 'high' | 'medium' | 'low';
  compliance_probability: number;
}

export interface MonitoringDashboard {
  monitoring_summary: MonitoringSummary;
  active_cases: ActiveCase[];
  activity_distribution: Record<string, number>;
  resource_distribution: Record<string, number>;
  recent_activities: RecentActivity[];
}

export interface MonitoringSummary {
  total_cases: number;
  active_cases: number;
  completed_cases: number;
  active_case_rate: number;
}

export interface ActiveCase {
  case_id: string;
  current_activity: string;
  activity_count: number;
  start_time: string;
  last_update: string;
}

export interface RecentActivity {
  case_id: string;
  activity: string;
  resource: string;
  timestamp: string;
  department: string;
}

export interface CollaborationNetwork {
  network: NetworkData;
  statistics: NetworkStatistics;
}

export interface NetworkData {
  nodes: ResourceNode[];
  edges: CollaborationEdge[];
}

export interface ResourceNode {
  id: string;
  name: string;
  department: string;
  total_activities: number;
  top_activities: string[];
  collaboration_count: number;
}

export interface CollaborationEdge {
  source: string;
  target: string;
  weight: number;
  source_department: string;
  target_department: string;
}

export interface NetworkStatistics {
  total_resources: number;
  total_collaborations: number;
  avg_collaborations_per_resource: number;
}

export interface RoleIdentification {
  roles: RoleSummary[];
  total_roles: number;
  activity_role_mapping: Record<string, string>;
}

export interface RoleSummary {
  role: string;
  member_count: number;
  total_activities: number;
  activities: string[];
  members: RoleMember[];
}

export interface RoleMember {
  resource: string;
  activity_counts: Record<string, number>;
  total_activities: number;
}

export interface WorkDistribution {
  resource_workload: ResourceWorkload[];
  activity_resource_distribution: Record<string, Record<string, number>>;
  workload_balance: WorkloadBalance;
  top_performers: ResourceWorkload[];
  least_active: ResourceWorkload[];
}

export interface ResourceWorkload {
  org_resource: string;
  case_count: number;
  activity_count: number;
}

export interface WorkloadBalance {
  gini_coefficient: number;
  interpretation: string;
}

export interface SocialNetworkAnalysis {
  collaboration_network: CollaborationNetwork;
  role_identification: RoleIdentification;
  work_distribution: WorkDistribution;
  summary: SocialNetworkSummary;
}

export interface SocialNetworkSummary {
  total_resources: number;
  total_roles: number;
  workload_balance: WorkloadBalance;
}
