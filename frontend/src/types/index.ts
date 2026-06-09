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
