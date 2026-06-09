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
} from '../types';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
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

export default api;
