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
  ConformanceResult,
  ComplianceResult,
  RemainingTimePrediction,
  OutcomePrediction,
  MonitoringDashboard,
  CollaborationNetwork,
  RoleIdentification,
  WorkDistribution,
  SocialNetworkAnalysis,
} from '../types';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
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

export const tokenBasedConformance = async (
  eventLogId: number,
  processModelId: number
): Promise<ConformanceResult> => {
  const response = await api.post('/advanced/conformance/token-based', {
    event_log_id: eventLogId,
    process_model_id: processModelId,
  });
  return response.data.data;
};

export const alignmentBasedConformance = async (
  eventLogId: number,
  processModelId: number
): Promise<ConformanceResult> => {
  const response = await api.post('/advanced/conformance/alignment-based', {
    event_log_id: eventLogId,
    process_model_id: processModelId,
  });
  return response.data.data;
};

export const getComplianceCheck = async (
  eventLogId: number,
  rules?: any[]
): Promise<ComplianceResult> => {
  const response = rules
    ? await api.post(`/advanced/conformance/compliance/${eventLogId}`, { rules })
    : await api.get(`/advanced/conformance/compliance/${eventLogId}`);
  return response.data.data;
};

export const getRemainingTimePrediction = async (
  eventLogId: number,
  partialTrace?: string[]
): Promise<RemainingTimePrediction> => {
  const response = partialTrace
    ? await api.post(`/advanced/predictive/remaining-time/${eventLogId}`, { partial_trace: partialTrace })
    : await api.get(`/advanced/predictive/remaining-time/${eventLogId}`);
  return response.data.data;
};

export const getOutcomePrediction = async (
  eventLogId: number,
  caseFeatures?: Record<string, any>
): Promise<OutcomePrediction> => {
  const response = caseFeatures
    ? await api.post(`/advanced/predictive/outcome/${eventLogId}`, { case_features: caseFeatures })
    : await api.get(`/advanced/predictive/outcome/${eventLogId}`);
  return response.data.data;
};

export const getMonitoringDashboard = async (
  eventLogId: number
): Promise<MonitoringDashboard> => {
  const response = await api.get(`/advanced/predictive/monitoring/${eventLogId}`);
  return response.data.data;
};

export const getCollaborationNetwork = async (
  eventLogId: number
): Promise<CollaborationNetwork> => {
  const response = await api.get(`/advanced/organizational/collaboration-network/${eventLogId}`);
  return response.data.data;
};

export const getRoleIdentification = async (
  eventLogId: number
): Promise<RoleIdentification> => {
  const response = await api.get(`/advanced/organizational/roles/${eventLogId}`);
  return response.data.data;
};

export const getWorkDistribution = async (
  eventLogId: number
): Promise<WorkDistribution> => {
  const response = await api.get(`/advanced/organizational/work-distribution/${eventLogId}`);
  return response.data.data;
};

export const getSocialNetworkAnalysis = async (
  eventLogId: number
): Promise<SocialNetworkAnalysis> => {
  const response = await api.get(`/advanced/organizational/social-network/${eventLogId}`);
  return response.data.data;
};

export default api;
