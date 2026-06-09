import axios from 'axios';
import type {
  EventLog,
  EventLogDetail,
  ProcessModel,
  Algorithm,
  AlgorithmRecommendation,
  ProcessDiscoveryResult,
  PerformanceAnalysis,
  VariantsAnalysis,
  ResourceAnalysis,
  DepartmentAnalysis,
  ConformanceCheckResult,
  ComplianceRule,
  ComplianceViolation,
  ComplianceCheckResult,
  RootCauseAnalysisResultType,
  SimulationResult,
} from '../types';

const isElectron = typeof (window as any).electronAPI !== 'undefined';

let API_BASE_URL: string;
if (isElectron) {
  API_BASE_URL = 'http://127.0.0.1:51828/api';
} else {
  API_BASE_URL = '/api';
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const healthCheck = async (): Promise<{ status: string; message: string }> => {
  const response = await api.get('/health');
  return response.data;
};

export const getEventLogs = async (): Promise<EventLog[]> => {
  const response = await api.get('/event-logs');
  return response.data;
};

export const getEventLogDetail = async (logId: number): Promise<EventLogDetail> => {
  const response = await api.get(`/event-logs/${logId}`);
  return response.data;
};

export const getProcessModels = async (): Promise<ProcessModel[]> => {
  const response = await api.get('/process-models');
  return response.data;
};

export const getProcessModelDetail = async (modelId: number): Promise<ProcessModel> => {
  const response = await api.get(`/process-models/${modelId}`);
  return response.data;
};

export const getAlgorithms = async (): Promise<{
  success: boolean;
  algorithms: Algorithm[];
  recommendation: AlgorithmRecommendation;
}> => {
  const response = await api.get('/mining/algorithms');
  return response.data;
};

export const discoverProcess = async (
  eventLogId: number,
  algorithm: string,
  modelName?: string
): Promise<ProcessDiscoveryResult> => {
  const response = await api.post('/mining/discover', {
    event_log_id: eventLogId,
    algorithm,
    model_name: modelName,
  });
  return response.data.data;
};

export const getPerformanceAnalysis = async (eventLogId: number): Promise<PerformanceAnalysis> => {
  const response = await api.get(`/mining/performance/${eventLogId}`);
  return response.data.data;
};

export const getVariants = async (eventLogId: number): Promise<VariantsAnalysis> => {
  const response = await api.get(`/mining/variants/${eventLogId}`);
  return response.data.data;
};

export const getResourceAnalysis = async (eventLogId: number): Promise<ResourceAnalysis> => {
  const response = await api.get(`/mining/resources/${eventLogId}`);
  return response.data.data;
};

export const getDepartmentAnalysis = async (eventLogId: number): Promise<DepartmentAnalysis> => {
  const response = await api.get(`/mining/departments/${eventLogId}`);
  return response.data.data;
};

export const deleteEventLog = async (logId: number): Promise<{ success: boolean; message: string }> => {
  const response = await api.delete(`/event-logs/${logId}`);
  return response.data;
};

export const deleteProcessModel = async (modelId: number): Promise<{ success: boolean; message: string }> => {
  const response = await api.delete(`/process-models/${modelId}`);
  return response.data;
};

export const performConformanceCheck = async (
  eventLogId: number,
  processModelId?: number,
  name?: string
): Promise<{
  success: boolean;
  message: string;
  data: {
    conformance_check_id: number;
    name: string;
    event_log_id: number;
    process_model_id?: number;
    metrics: {
      fitness: number;
      precision: number;
      generalization: number;
      simplicity: number;
    };
    case_statistics: {
      total_cases: number;
      compliant_cases: number;
      non_compliant_cases: number;
      compliance_rate: number;
    };
    deviations: any[];
    created_at: string;
  };
}> => {
  const response = await api.post('/advanced/conformance/check', {
    event_log_id: eventLogId,
    process_model_id: processModelId,
    name,
  });
  return response.data;
};

export const getConformanceHistory = async (eventLogId?: number): Promise<{
  success: boolean;
  count: number;
  data: ConformanceCheckResult[];
}> => {
  const params = eventLogId ? { event_log_id: eventLogId } : {};
  const response = await api.get('/advanced/conformance/history', { params });
  return response.data;
};

export const getComplianceRules = async (eventLogId?: number): Promise<{
  success: boolean;
  count: number;
  data: ComplianceRule[];
}> => {
  const params = eventLogId ? { event_log_id: eventLogId } : {};
  const response = await api.get('/advanced/compliance/rules', { params });
  return response.data;
};

export const createComplianceRule = async (
  name: string,
  ruleType: 'flow' | 'temporal' | 'resource' | 'data',
  config: Record<string, any>,
  description?: string,
  eventLogId?: number
): Promise<{
  success: boolean;
  message: string;
  data: ComplianceRule;
}> => {
  const response = await api.post('/advanced/compliance/rules', {
    name,
    rule_type: ruleType,
    config,
    description,
    event_log_id: eventLogId,
  });
  return response.data;
};

export const getDefaultComplianceRules = async (): Promise<{
  success: boolean;
  count: number;
  data: ComplianceRule[];
  description: string;
}> => {
  const response = await api.get('/advanced/compliance/rules/defaults');
  return response.data;
};

export const checkCompliance = async (
  eventLogId: number,
  ruleIds?: number[]
): Promise<{
  success: boolean;
  message: string;
  data: ComplianceCheckResult;
}> => {
  const response = await api.post('/advanced/compliance/check', {
    event_log_id: eventLogId,
    rule_ids: ruleIds,
  });
  return response.data;
};

export const getComplianceViolations = async (
  eventLogId?: number,
  isResolved?: boolean
): Promise<{
  success: boolean;
  count: number;
  data: ComplianceViolation[];
}> => {
  const params: Record<string, any> = {};
  if (eventLogId) params.event_log_id = eventLogId;
  if (isResolved !== undefined) params.is_resolved = isResolved;
  const response = await api.get('/advanced/compliance/violations', { params });
  return response.data;
};

export const resolveViolation = async (
  violationId: number,
  resolutionNotes: string
): Promise<{
  success: boolean;
  message: string;
  data: ComplianceViolation;
}> => {
  const response = await api.post(`/advanced/compliance/violations/${violationId}/resolve`, {
    resolution_notes: resolutionNotes,
  });
  return response.data;
};

export const performRootCauseAnalysis = async (
  eventLogId: number,
  targetKpi: string = 'duration',
  name?: string,
  filterConditions?: Record<string, any>
): Promise<{
  success: boolean;
  message: string;
  data: {
    root_cause_analysis_id: number;
    name: string;
    event_log_id: number;
    target_kpi: string;
    summary: {
      total_cases: number;
      root_causes_found: number;
      insights_found: number;
    };
    root_causes: any[];
    insights: any[];
    created_at: string;
  };
}> => {
  const response = await api.post('/advanced/root-cause/analyze', {
    event_log_id: eventLogId,
    target_kpi: targetKpi,
    name,
    filter_conditions: filterConditions,
  });
  return response.data;
};

export const getRootCauseHistory = async (eventLogId?: number): Promise<{
  success: boolean;
  count: number;
  data: RootCauseAnalysisResultType[];
}> => {
  const params = eventLogId ? { event_log_id: eventLogId } : {};
  const response = await api.get('/advanced/root-cause/history', { params });
  return response.data;
};

export const runSimulation = async (
  eventLogId: number,
  simulationType: string = 'what_if',
  name?: string,
  config?: Record<string, any>
): Promise<{
  success: boolean;
  message: string;
  data: {
    simulation_id: number;
    name: string;
    event_log_id: number;
    simulation_type: string;
    baseline_metrics: {
      mean_duration_hours: number;
      median_duration_hours: number;
      min_duration_hours: number;
      max_duration_hours: number;
      std_duration_hours: number;
      num_simulations: number;
    };
    what_if_comparison: Record<string, any>;
    activity_statistics: Record<string, any>;
    created_at: string;
  };
}> => {
  const response = await api.post('/advanced/simulation/run', {
    event_log_id: eventLogId,
    simulation_type: simulationType,
    name,
    config,
  });
  return response.data;
};

export const getSimulationHistory = async (eventLogId?: number): Promise<{
  success: boolean;
  count: number;
  data: SimulationResult[];
}> => {
  const params = eventLogId ? { event_log_id: eventLogId } : {};
  const response = await api.get('/advanced/simulation/history', { params });
  return response.data;
};

export const getCases = async (eventLogId: number): Promise<{
  log_id: number;
  log_name: string;
  cases: Array<{
    case_id: string;
    event_count: number;
    start_time: string;
    end_time: string;
  }>;
}> => {
  const response = await api.get(`/event-logs/${eventLogId}/cases`);
  return response.data;
};

export const getCaseDetail = async (eventLogId: number, caseId: string): Promise<{
  case_id: string;
  log_id: number;
  start_time: string;
  end_time: string;
  duration_seconds: number;
  duration_hours: number;
  event_count: number;
  events: Array<{
    id: number;
    event_log_id: number;
    case_id: string;
    activity: string;
    timestamp: string;
    resource: string;
    document_type: string;
    department: string;
    amount: number;
    status: string;
  }>;
}> => {
  const response = await api.get(`/event-logs/${eventLogId}/cases/${caseId}`);
  return response.data;
};

export default api;
