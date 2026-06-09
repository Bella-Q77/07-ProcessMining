import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Card,
  Row,
  Col,
  Select,
  Button,
  Table,
  Descriptions,
  message,
  Spin,
  Statistic,
  Typography,
  Tag,
  Space,
  Modal,
  List,
  Empty,
  Timeline,
  Divider,
  Form,
  Input,
  InputNumber,
  Checkbox,
  Slider,
  Tabs,
} from 'antd';
import {
  PlayCircleOutlined,
  HistoryOutlined,
  EyeOutlined,
  RocketOutlined,
  BarChartOutlined,
  CheckCircleOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  PlusOutlined,
  MinusCircleOutlined,
  PauseCircleOutlined,
  ReloadOutlined,
  FastForwardOutlined,
  SwapRightOutlined,
} from '@ant-design/icons';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import {
  getEventLogs,
  runSimulation,
  getSimulationHistory,
  getCases,
  getCaseDetail,
  getVariants,
} from '../services/api';
import type { EventLog, SimulationResult, ScenarioComparison, VariantsAnalysis, Variant } from '../types';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TabPane } = Tabs;

const COLORS = ['#1890ff', '#52c41a', '#faad14', '#ff4d4f', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16'];

interface CaseInfo {
  case_id: string;
  event_count: number;
  start_time: string;
  end_time: string;
}

interface CaseDetail {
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
}

interface ActivityNode {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isActive: boolean;
  isVisited: boolean;
  color: string;
}

interface TransitionEdge {
  id: string;
  from: string;
  to: string;
  isActive: boolean;
  isVisited: boolean;
  color: string;
}

const ProcessSimulation: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [history, setHistory] = useState<SimulationResult[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [simulationResult, setSimulationResult] = useState<any>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<SimulationResult | null>(null);
  const [showScenarioConfig, setShowScenarioConfig] = useState(false);
  const [form] = Form.useForm();

  const [cases, setCases] = useState<CaseInfo[]>([]);
  const [selectedCases, setSelectedCases] = useState<string[]>([]);
  const [caseDetails, setCaseDetails] = useState<Map<string, CaseDetail>>(new Map());
  const [variants, setVariants] = useState<VariantsAnalysis | null>(null);
  const [loadingCases, setLoadingCases] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [animationSpeed, setAnimationSpeed] = useState(1000);
  const [activeNodes, setActiveNodes] = useState<Set<string>>(new Set());
  const [activeEdges, setActiveEdges] = useState<Set<string>>(new Set());
  const [visitedNodes, setVisitedNodes] = useState<Set<string>>(new Set());
  const [visitedEdges, setVisitedEdges] = useState<Set<string>>(new Set());
  const [currentCaseIndex, setCurrentCaseIndex] = useState(0);

  const animationRef = useRef<NodeJS.Timeout | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const [activityNodes, setActivityNodes] = useState<ActivityNode[]>([]);
  const [transitionEdges, setTransitionEdges] = useState<TransitionEdge[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [logsData, historyData] = await Promise.all([
        getEventLogs(),
        getSimulationHistory(),
      ]);
      setEventLogs(logsData);
      setHistory(historyData.data || []);
      if (logsData.length > 0) {
        setSelectedLogId(logsData[0].id);
      }
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const loadCases = useCallback(async (logId: number) => {
    setLoadingCases(true);
    try {
      const [casesData, variantsData] = await Promise.all([
        getCases(logId),
        getVariants(logId),
      ]);
      setCases(casesData || []);
      setVariants(variantsData);
      setSelectedCases([]);
      setCaseDetails(new Map());
      resetAnimation();
    } catch (error) {
      message.error('加载案例数据失败');
    } finally {
      setLoadingCases(false);
    }
  }, []);

  const loadSelectedCaseDetails = useCallback(async () => {
    if (!selectedLogId || selectedCases.length === 0) return;

    const newCaseDetails = new Map<string, CaseDetail>();
    for (const caseId of selectedCases) {
      try {
        const detail = await getCaseDetail(selectedLogId, caseId);
        newCaseDetails.set(caseId, detail);
      } catch (error) {
        message.error(`加载案例 ${caseId} 详情失败`);
      }
    }
    setCaseDetails(newCaseDetails);
    buildProcessNetwork(newCaseDetails);
  }, [selectedLogId, selectedCases]);

  const buildProcessNetwork = useCallback((details: Map<string, CaseDetail>) => {
    const allActivities = new Set<string>();
    const transitions = new Map<string, Set<string>>();
    const transitionCounts = new Map<string, number>();

    details.forEach((detail) => {
      const events = detail.events;
      for (let i = 0; i < events.length; i++) {
        allActivities.add(events[i].activity);
        if (i < events.length - 1) {
          const from = events[i].activity;
          const to = events[i + 1].activity;
          const key = `${from}->${to}`;
          
          if (!transitions.has(from)) {
            transitions.set(from, new Set());
          }
          transitions.get(from)!.add(to);
          transitionCounts.set(key, (transitionCounts.get(key) || 0) + 1);
        }
      }
    });

    const activityList = Array.from(allActivities);
    const nodes: ActivityNode[] = [];
    const edges: TransitionEdge[] = [];

    const levelMap = new Map<string, number>();
    const visited = new Set<string>();
    
    const startActivities = new Set(activityList);
    transitions.forEach((targets) => {
      targets.forEach((t) => startActivities.delete(t));
    });

    const queue: string[] = Array.from(startActivities);
    queue.forEach((a) => levelMap.set(a, 0));

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current)) continue;
      visited.add(current);

      const targets = transitions.get(current) || new Set();
      targets.forEach((t) => {
        const currentLevel = levelMap.get(current) || 0;
        const existingLevel = levelMap.get(t);
        if (existingLevel === undefined || existingLevel <= currentLevel) {
          levelMap.set(t, currentLevel + 1);
        }
        if (!visited.has(t)) {
          queue.push(t);
        }
      });
    }

    const levels = new Map<number, string[]>();
    levelMap.forEach((level, activity) => {
      if (!levels.has(level)) {
        levels.set(level, []);
      }
      levels.get(level)!.push(activity);
    });

    const maxLevel = Math.max(...Array.from(levels.keys()), 0);
    const nodeWidth = 120;
    const nodeHeight = 40;
    const horizontalSpacing = 60;
    const verticalSpacing = 80;

    levels.forEach((activitiesAtLevel, level) => {
      const totalWidth = activitiesAtLevel.length * nodeWidth + (activitiesAtLevel.length - 1) * horizontalSpacing;
      const startX = (800 - totalWidth) / 2;

      activitiesAtLevel.forEach((activity, index) => {
        nodes.push({
          id: activity,
          name: activity,
          x: startX + index * (nodeWidth + horizontalSpacing),
          y: 50 + level * (nodeHeight + verticalSpacing),
          width: nodeWidth,
          height: nodeHeight,
          isActive: false,
          isVisited: false,
          color: COLORS[nodes.length % COLORS.length],
        });
      });
    });

    transitions.forEach((targets, from) => {
      targets.forEach((to) => {
        edges.push({
          id: `${from}->${to}`,
          from,
          to,
          isActive: false,
          isVisited: false,
          color: '#999',
        });
      });
    });

    setActivityNodes(nodes);
    setTransitionEdges(edges);
  }, []);

  const handleCaseSelect = useCallback((caseIds: string[]) => {
    setSelectedCases(caseIds);
  }, []);

  const resetAnimation = useCallback(() => {
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentStep(0);
    setCurrentCaseIndex(0);
    setActiveNodes(new Set());
    setActiveEdges(new Set());
    setVisitedNodes(new Set());
    setVisitedEdges(new Set());
    if (animationRef.current) {
      clearTimeout(animationRef.current);
      animationRef.current = null;
    }
  }, []);

  const playAnimation = useCallback(() => {
    if (selectedCases.length === 0) {
      message.warning('请先选择要演示的单据');
      return;
    }

    if (caseDetails.size === 0) {
      message.warning('请等待案例详情加载完成');
      return;
    }

    setIsPlaying(true);
    setIsPaused(false);
  }, [selectedCases, caseDetails]);

  const pauseAnimation = useCallback(() => {
    setIsPaused(true);
    if (animationRef.current) {
      clearTimeout(animationRef.current);
      animationRef.current = null;
    }
  }, []);

  const resumeAnimation = useCallback(() => {
    setIsPaused(false);
  }, []);

  const stepForward = useCallback(() => {
    if (selectedCases.length === 0 || caseDetails.size === 0) return;

    const currentCaseId = selectedCases[currentCaseIndex];
    const currentDetail = caseDetails.get(currentCaseId);
    if (!currentDetail) return;

    const events = currentDetail.events;
    
    if (currentStep >= events.length) {
      if (currentCaseIndex < selectedCases.length - 1) {
        setCurrentCaseIndex((prev) => prev + 1);
        setCurrentStep(0);
        setActiveNodes(new Set());
        setActiveEdges(new Set());
      }
      return;
    }

    const newVisitedNodes = new Set(visitedNodes);
    const newVisitedEdges = new Set(visitedEdges);
    const newActiveNodes = new Set<string>();
    const newActiveEdges = new Set<string>();

    const currentActivity = events[currentStep].activity;
    newActiveNodes.add(currentActivity);
    newVisitedNodes.add(currentActivity);

    if (currentStep > 0) {
      const prevActivity = events[currentStep - 1].activity;
      const edgeId = `${prevActivity}->${currentActivity}`;
      newActiveEdges.add(edgeId);
      newVisitedEdges.add(edgeId);
    }

    setVisitedNodes(newVisitedNodes);
    setVisitedEdges(newVisitedEdges);
    setActiveNodes(newActiveNodes);
    setActiveEdges(newActiveEdges);
    setCurrentStep((prev) => prev + 1);
  }, [selectedCases, caseDetails, currentCaseIndex, currentStep, visitedNodes, visitedEdges]);

  useEffect(() => {
    if (!isPlaying || isPaused) return;

    const animate = () => {
      stepForward();
      animationRef.current = setTimeout(animate, animationSpeed);
    };

    animationRef.current = setTimeout(animate, animationSpeed);

    return () => {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
      }
    };
  }, [isPlaying, isPaused, animationSpeed, stepForward]);

  useEffect(() => {
    if (selectedLogId) {
      loadCases(selectedLogId);
    }
  }, [selectedLogId, loadCases]);

  useEffect(() => {
    if (selectedCases.length > 0) {
      loadSelectedCaseDetails();
    } else {
      setCaseDetails(new Map());
      setActivityNodes([]);
      setTransitionEdges([]);
      resetAnimation();
    }
  }, [selectedCases, loadSelectedCaseDetails, resetAnimation]);

  const handleRunSimulation = async (scenarios?: any[]) => {
    if (!selectedLogId) {
      message.warning('请选择事件日志');
      return;
    }

    setRunning(true);
    try {
      const config: Record<string, any> = {
        num_simulations: 1000,
      };

      if (scenarios && scenarios.length > 0) {
        config.scenarios = {};
        for (const scenario of scenarios) {
          config.scenarios[scenario.name] = {
            activity_changes: {},
          };
          if (scenario.activityName && scenario.reductionPercent) {
            config.scenarios[scenario.name].activity_changes[scenario.activityName] = {
              reduction_percent: scenario.reductionPercent,
            };
          }
        }
      }

      const result = await runSimulation(
        selectedLogId,
        'what_if',
        undefined,
        config
      );
      if (result.success) {
        setSimulationResult(result.data);
        message.success('流程模拟完成');
        const historyData = await getSimulationHistory();
        setHistory(historyData.data || []);
      } else {
        message.error(result.message || '模拟失败');
      }
    } catch (error: any) {
      message.error(`模拟失败: ${error.message}`);
    } finally {
      setRunning(false);
    }
  };

  const viewHistoryDetail = (item: SimulationResult) => {
    setSelectedHistoryItem(item);
    setShowDetail(true);
  };

  const getDurationDistributionData = () => {
    if (!simulationResult?.baseline_metrics) return [];
    const metrics = simulationResult.baseline_metrics;
    return [
      { name: '平均', value: metrics.mean_duration_hours },
      { name: '中位数', value: metrics.median_duration_hours },
      { name: '最小', value: metrics.min_duration_hours },
      { name: '最大', value: metrics.max_duration_hours },
    ];
  };

  const getWhatIfComparisonData = () => {
    if (!simulationResult?.what_if_comparison) return [];
    const comparison = simulationResult.what_if_comparison;
    return Object.entries(comparison).map(([name, data]) => ({
      name,
      baseline: (data as ScenarioComparison).baseline_mean_hours,
      scenario: (data as ScenarioComparison).scenario_mean_hours,
      improvement: (data as ScenarioComparison).improvement_percent,
    }));
  };

  const getActivityStatsData = () => {
    if (!simulationResult?.activity_statistics) return [];
    const stats = simulationResult.activity_statistics;
    return Object.entries(stats).map(([name, data]: [string, any]) => ({
      name,
      mean_duration_hours: data.mean_duration_hours,
      occurrence_count: data.occurrence_count,
    }));
  };

  const getSampleSimulationData = () => {
    if (!simulationResult?.baseline_metrics) return [];
    const metrics = simulationResult.baseline_metrics;
    const data = [];
    for (let i = 0; i < 20; i++) {
      data.push({
        case: `案例 ${i + 1}`,
        duration: metrics.mean_duration_hours + (Math.random() - 0.5) * metrics.std_duration_hours * 2,
      });
    }
    return data;
  };

  const historyColumns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '模拟类型',
      dataIndex: 'simulation_type',
      key: 'simulation_type',
      width: 120,
      render: (type: string) => {
        const names: Record<string, string> = {
          what_if: 'What-If分析',
          baseline: '基准分析',
          optimization: '优化分析',
        };
        return <Tag color="blue">{names[type] || type}</Tag>;
      },
    },
    {
      title: '事件日志ID',
      dataIndex: 'event_log_id',
      key: 'event_log_id',
      width: 120,
    },
    {
      title: '模拟时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: SimulationResult) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => viewHistoryDetail(record)}
        >
          查看
        </Button>
      ),
    },
  ];

  if (loading && !eventLogs.length) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <Card
        title={
          <Space>
            <RocketOutlined style={{ color: '#1890ff' }} />
            <span>流程模拟</span>
          </Space>
        }
        extra={
          <Button icon={<HistoryOutlined />} onClick={() => setShowHistory(true)}>
            模拟历史
          </Button>
        }
      >
        <Tabs defaultActiveKey="simulation" type="card">
          <TabPane tab={<span><BarChartOutlined /> 流程模拟</span>} key="simulation">
            <Row gutter={[16, 16]}>
              <Col span={24}>
                <Card
                  size="small"
                  style={{ background: 'linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%)', border: '1px solid #e8e8e8', borderRadius: 8 }}
                >
                  <Row gutter={[16, 16]} align="middle">
                    <Col flex="none">
                      <Text strong>选择事件日志：</Text>
                    </Col>
                    <Col flex="auto" style={{ maxWidth: 300 }}>
                      <Select
                        style={{ width: '100%' }}
                        placeholder="请选择事件日志"
                        value={selectedLogId}
                        onChange={(value) => setSelectedLogId(value)}
                        options={eventLogs.map((log) => ({
                          value: log.id,
                          label: log.name,
                        }))}
                        size="large"
                      />
                    </Col>
                    <Col flex="none">
                      <Button
                        type="primary"
                        size="large"
                        icon={<PlayCircleOutlined />}
                        onClick={() => handleRunSimulation()}
                        loading={running}
                        style={{ height: 40 }}
                      >
                        基准模拟
                      </Button>
                    </Col>
                    <Col flex="none">
                      <Button
                        size="large"
                        icon={<BarChartOutlined />}
                        onClick={() => setShowScenarioConfig(true)}
                        style={{ height: 40 }}
                      >
                        What-If分析
                      </Button>
                    </Col>
                  </Row>
                </Card>
              </Col>

              {simulationResult && (
            <>
              <Col span={24}>
                <Title level={4} style={{ marginBottom: 16 }}>
                  <BarChartOutlined style={{ color: '#1890ff', marginRight: 8 }} />
                  模拟结果
                </Title>
              </Col>

              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="平均耗时"
                    value={simulationResult.baseline_metrics?.mean_duration_hours || 0}
                    precision={2}
                    suffix="小时"
                    prefix={<BarChartOutlined />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="中位数耗时"
                    value={simulationResult.baseline_metrics?.median_duration_hours || 0}
                    precision={2}
                    suffix="小时"
                    valueStyle={{ color: '#52c41a' }}
                    prefix={<CheckCircleOutlined />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="最小耗时"
                    value={simulationResult.baseline_metrics?.min_duration_hours || 0}
                    precision={2}
                    suffix="小时"
                    valueStyle={{ color: '#1890ff' }}
                    prefix={<ArrowDownOutlined />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="最大耗时"
                    value={simulationResult.baseline_metrics?.max_duration_hours || 0}
                    precision={2}
                    suffix="小时"
                    valueStyle={{ color: '#ff4d4f' }}
                    prefix={<ArrowUpOutlined />}
                  />
                </Card>
              </Col>

              <Col xs={24} lg={12}>
                <Card title="耗时分布">
                  <div style={{ height: 350 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={getDurationDistributionData()}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis label={{ value: '小时', angle: -90, position: 'insideLeft' }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="value" name="耗时(小时)" fill="#1890ff">
                          {getDurationDistributionData().map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </Col>

              <Col xs={24} lg={12}>
                <Card title="模拟案例耗时趋势">
                  <div style={{ height: 350 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={getSampleSimulationData()}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="case" />
                        <YAxis label={{ value: '小时', angle: -90, position: 'insideLeft' }} />
                        <Tooltip />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="duration"
                          stroke="#1890ff"
                          fill="#1890ff"
                          fillOpacity={0.3}
                          name="耗时(小时)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </Col>

              {getActivityStatsData().length > 0 && (
                <Col span={24}>
                  <Card title="活动耗时统计">
                    <div style={{ height: 350 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={getActivityStatsData()} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis type="number" label={{ value: '平均耗时(小时)', position: 'insideBottom' }} />
                          <YAxis dataKey="name" type="category" width={100} />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="mean_duration_hours" name="平均耗时(小时)" fill="#52c41a" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </Col>
              )}

              {getWhatIfComparisonData().length > 0 && (
                <Col span={24}>
                  <Card title="What-If场景对比">
                    <div style={{ height: 350 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={getWhatIfComparisonData()}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis label={{ value: '小时', angle: -90, position: 'insideLeft' }} />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="baseline" name="基准耗时(小时)" fill="#1890ff" />
                          <Bar dataKey="scenario" name="场景耗时(小时)" fill="#52c41a" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <Divider />
                    <List
                      dataSource={Object.entries(simulationResult.what_if_comparison || {})}
                      renderItem={([name, data]: [string, any]) => (
                        <List.Item>
                          <Card size="small" style={{ width: '100%' }}>
                            <Row justify="space-between" align="middle">
                              <Col>
                                <Text strong style={{ fontSize: 16 }}>{name}</Text>
                              </Col>
                              <Col>
                                <Space size="middle">
                                  <div>
                                    <Text type="secondary">基准耗时: </Text>
                                    <Text strong>{data.baseline_mean_hours.toFixed(2)} 小时</Text>
                                  </div>
                                  <div>
                                    <Text type="secondary">场景耗时: </Text>
                                    <Text strong style={{ color: '#52c41a' }}>
                                      {data.scenario_mean_hours.toFixed(2)} 小时
                                    </Text>
                                  </div>
                                  <div>
                                    <Text type="secondary">改进: </Text>
                                    <Tag color={data.improvement_percent > 0 ? 'green' : 'red'}>
                                      {data.improvement_percent > 0 ? '+' : ''}{data.improvement_percent.toFixed(2)}%
                                    </Tag>
                                  </div>
                                  <div>
                                    <Text type="secondary">预计节省: </Text>
                                    <Text strong style={{ color: '#1890ff' }}>
                                      {data.expected_savings_per_case_hours.toFixed(2)} 小时/案例
                                    </Text>
                                  </div>
                                </Space>
                              </Col>
                            </Row>
                          </Card>
                        </List.Item>
                      )}
                    />
                  </Card>
                </Col>
              )}

              <Col span={24}>
                <Card title="什么是流程模拟？">
                  <Timeline>
                    <Timeline.Item color="blue">
                      <Text strong>流程模拟的作用</Text>
                      <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                        流程模拟通过基于历史数据建立统计模型，预测在不同场景下的流程性能表现。
                        这帮助您在实际实施变更之前，评估潜在优化措施的效果。
                      </Paragraph>
                    </Timeline.Item>
                    <Timeline.Item color="green">
                      <Text strong>基准模拟 (Baseline)</Text>
                      <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                        基于现有数据生成基准性能指标，包括平均耗时、中位数、标准差等统计量，
                        作为后续优化对比的基础。
                      </Paragraph>
                    </Timeline.Item>
                    <Timeline.Item color="orange">
                      <Text strong>What-If分析</Text>
                      <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                        通过模拟不同的优化场景（如减少特定活动的处理时间、增加资源等），
                        预测这些变更对整体流程性能的影响，帮助做出数据驱动的决策。
                      </Paragraph>
                    </Timeline.Item>
                    <Timeline.Item color="purple">
                      <Text strong>如何使用模拟结果</Text>
                      <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                        1. 识别瓶颈活动，优先优化耗时最长的活动<br />
                        2. 评估优化方案的预期收益，选择投入产出比最高的方案<br />
                        3. 设定合理的性能目标和KPI<br />
                        4. 预测资源需求变化
                      </Paragraph>
                    </Timeline.Item>
                  </Timeline>
                </Card>
              </Col>
            </>
          )}

          {!simulationResult && (
            <Col span={24}>
              <Card>
                <div style={{ textAlign: 'center', padding: 48 }}>
                  <RocketOutlined style={{ fontSize: 64, color: '#d9d9d9', marginBottom: 16 }} />
                  <Text type="secondary">请选择事件日志并点击"基准模拟"或"What-If分析"开始流程模拟</Text>
                </div>
              </Card>
            </Col>
          )}
            </Row>
          </TabPane>

          <TabPane tab={<span><SwapRightOutlined /> 轨迹演示</span>} key="trace">
            <Row gutter={[16, 16]}>
              <Col span={24}>
                <Card
                  size="small"
                  style={{ background: 'linear-gradient(135deg, #f0f9ff 0%, #e6f7ff 100%)', border: '1px solid #91d5ff', borderRadius: 8 }}
                >
                  <Row gutter={[16, 16]} align="middle">
                    <Col flex="none">
                      <Text strong>选择事件日志：</Text>
                    </Col>
                    <Col flex="auto" style={{ maxWidth: 300 }}>
                      <Select
                        style={{ width: '100%' }}
                        placeholder="请选择事件日志"
                        value={selectedLogId}
                        onChange={(value) => setSelectedLogId(value)}
                        options={eventLogs.map((log) => ({
                          value: log.id,
                          label: log.name,
                        }))}
                        size="large"
                      />
                    </Col>
                    <Col flex="none">
                      <Text type="secondary">
                        {variants && `共 ${variants.total_variants} 种流程变体，${variants.total_cases} 个案例`}
                      </Text>
                    </Col>
                  </Row>
                </Card>
              </Col>

              <Col xs={24} lg={8}>
                <Card 
                  title={
                    <Space>
                      <EyeOutlined />
                      <span>选择单据（案例）</span>
                    </Space>
                  }
                  style={{ height: '100%' }}
                >
                  {loadingCases ? (
                    <div style={{ textAlign: 'center', padding: 24 }}>
                      <Spin size="small" />
                      <div style={{ marginTop: 8 }}>加载案例列表...</div>
                    </div>
                  ) : cases.length > 0 ? (
                    <div style={{ maxHeight: 400, overflow: 'auto' }}>
                      <Checkbox.Group
                        style={{ width: '100%' }}
                        value={selectedCases}
                        onChange={handleCaseSelect}
                      >
                        {cases.slice(0, 50).map((caseItem, index) => (
                          <div
                            key={caseItem.case_id}
                            style={{
                              padding: '8px 12px',
                              borderBottom: '1px solid #f0f0f0',
                              cursor: 'pointer',
                              background: selectedCases.includes(caseItem.case_id) ? '#e6f7ff' : 'transparent',
                            }}
                          >
                            <Checkbox value={caseItem.case_id}>
                              <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <Text strong>{caseItem.case_id}</Text>
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                  {caseItem.event_count} 个事件 | {new Date(caseItem.start_time).toLocaleDateString('zh-CN')}
                                </Text>
                              </div>
                            </Checkbox>
                          </div>
                        ))}
                      </Checkbox.Group>
                      {cases.length > 50 && (
                        <div style={{ textAlign: 'center', padding: 8, color: '#999' }}>
                          仅显示前 50 个案例，共 {cases.length} 个
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: 48 }}>
                      <Empty description="暂无案例数据" />
                    </div>
                  )}
                </Card>
              </Col>

              <Col xs={24} lg={16}>
                <Card 
                  title={
                    <Space>
                      <PlayCircleOutlined />
                      <span>流程轨迹动态演示</span>
                      {selectedCases.length > 0 && (
                        <Tag color="blue">{selectedCases.length} 个单据已选择</Tag>
                      )}
                    </Space>
                  }
                >
                  {selectedCases.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 64 }}>
                      <SwapRightOutlined style={{ fontSize: 64, color: '#d9d9d9', marginBottom: 16 }} />
                      <Text type="secondary">请从左侧选择要演示的单据（案例）</Text>
                      <div style={{ marginTop: 16, color: '#999' }}>
                        <Paragraph>
                          选择一个或多个单据后，系统将在下方展示：
                        </Paragraph>
                        <List size="small">
                          <List.Item>• 所有可能的流程路径（作为背景）</List.Item>
                          <List.Item>• 选中单据的实际流走过程（动态动画）</List.Item>
                          <List.Item>• 每个活动的详细信息</List.Item>
                        </List>
                      </div>
                    </div>
                  ) : (
                    <>
                      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                        <Col flex="none">
                          <Space>
                            {!isPlaying ? (
                              <Button
                                type="primary"
                                icon={<PlayCircleOutlined />}
                                onClick={playAnimation}
                                disabled={caseDetails.size === 0}
                              >
                                播放
                              </Button>
                            ) : isPaused ? (
                              <Button
                                type="primary"
                                icon={<PlayCircleOutlined />}
                                onClick={resumeAnimation}
                              >
                                继续
                              </Button>
                            ) : (
                              <Button
                                icon={<PauseCircleOutlined />}
                                onClick={pauseAnimation}
                              >
                                暂停
                              </Button>
                            )}
                            <Button
                              icon={<ReloadOutlined />}
                              onClick={resetAnimation}
                            >
                              重置
                            </Button>
                            <Button
                              icon={<FastForwardOutlined />}
                              onClick={stepForward}
                              disabled={!isPlaying && currentStep === 0}
                            >
                              单步
                            </Button>
                          </Space>
                        </Col>
                        <Col flex="auto" style={{ maxWidth: 300 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Text type="secondary">速度:</Text>
                            <Slider
                              min={200}
                              max={2000}
                              step={100}
                              value={animationSpeed}
                              onChange={(value) => setAnimationSpeed(value)}
                              style={{ flex: 1 }}
                              tooltip={{ formatter: (value) => `${2200 - value}ms` }}
                            />
                          </div>
                        </Col>
                      </Row>

                      {activityNodes.length > 0 && (
                        <Card 
                          size="small" 
                          title="流程可视化"
                          style={{ marginBottom: 16 }}
                        >
                          <div 
                            ref={canvasRef}
                            style={{ 
                              width: '100%', 
                              minHeight: 400, 
                              position: 'relative',
                              background: 'linear-gradient(180deg, #fafafa 0%, #f5f5f5 100%)',
                              borderRadius: 8,
                              overflow: 'auto'
                            }}
                          >
                            <svg 
                              width="100%" 
                              height="500"
                              viewBox="0 0 800 500"
                              style={{ display: 'block' }}
                            >
                              <defs>
                                <marker
                                  id="arrowhead"
                                  markerWidth="10"
                                  markerHeight="7"
                                  refX="9"
                                  refY="3.5"
                                  orient="auto"
                                >
                                  <polygon points="0 0, 10 3.5, 0 7" fill="#999" />
                                </marker>
                                <marker
                                  id="arrowhead-active"
                                  markerWidth="10"
                                  markerHeight="7"
                                  refX="9"
                                  refY="3.5"
                                  orient="auto"
                                >
                                  <polygon points="0 0, 10 3.5, 0 7" fill="#1890ff" />
                                </marker>
                                <marker
                                  id="arrowhead-visited"
                                  markerWidth="10"
                                  markerHeight="7"
                                  refX="9"
                                  refY="3.5"
                                  orient="auto"
                                >
                                  <polygon points="0 0, 10 3.5, 0 7" fill="#52c41a" />
                                </marker>
                                <filter id="glow">
                                  <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                                  <feMerge>
                                    <feMergeNode in="coloredBlur" />
                                    <feMergeNode in="SourceGraphic" />
                                  </feMerge>
                                </filter>
                              </defs>

                              {transitionEdges.map((edge) => {
                                const fromNode = activityNodes.find((n) => n.id === edge.from);
                                const toNode = activityNodes.find((n) => n.id === edge.to);
                                if (!fromNode || !toNode) return null;

                                const x1 = fromNode.x + fromNode.width / 2;
                                const y1 = fromNode.y + fromNode.height;
                                const x2 = toNode.x + toNode.width / 2;
                                const y2 = toNode.y;

                                let strokeColor = '#d9d9d9';
                                let strokeWidth = 2;
                                let markerEnd = 'url(#arrowhead)';
                                let dashArray = 'none';

                                if (activeEdges.has(edge.id)) {
                                  strokeColor = '#1890ff';
                                  strokeWidth = 4;
                                  markerEnd = 'url(#arrowhead-active)';
                                } else if (visitedEdges.has(edge.id)) {
                                  strokeColor = '#52c41a';
                                  strokeWidth = 3;
                                  markerEnd = 'url(#arrowhead-visited)';
                                }

                                return (
                                  <g key={edge.id}>
                                    <line
                                      x1={x1}
                                      y1={y1}
                                      x2={x2}
                                      y2={y2}
                                      stroke={strokeColor}
                                      strokeWidth={strokeWidth}
                                      strokeDasharray={dashArray}
                                      markerEnd={markerEnd}
                                      filter={activeEdges.has(edge.id) ? 'url(#glow)' : undefined}
                                      style={{
                                        transition: 'all 0.3s ease-in-out',
                                      }}
                                    />
                                  </g>
                                );
                              })}

                              {activityNodes.map((node) => {
                                let fillColor = '#fff';
                                let strokeColor = '#d9d9d9';
                                let textColor = '#666';
                                let strokeWidth = 2;

                                if (activeNodes.has(node.id)) {
                                  fillColor = '#e6f7ff';
                                  strokeColor = '#1890ff';
                                  textColor = '#1890ff';
                                  strokeWidth = 3;
                                } else if (visitedNodes.has(node.id)) {
                                  fillColor = '#f6ffed';
                                  strokeColor = '#52c41a';
                                  textColor = '#52c41a';
                                  strokeWidth = 2.5;
                                }

                                return (
                                  <g key={node.id}>
                                    <rect
                                      x={node.x}
                                      y={node.y}
                                      width={node.width}
                                      height={node.height}
                                      rx={8}
                                      ry={8}
                                      fill={fillColor}
                                      stroke={strokeColor}
                                      strokeWidth={strokeWidth}
                                      filter={activeNodes.has(node.id) ? 'url(#glow)' : undefined}
                                      style={{
                                        transition: 'all 0.3s ease-in-out',
                                      }}
                                    />
                                    <text
                                      x={node.x + node.width / 2}
                                      y={node.y + node.height / 2 + 5}
                                      textAnchor="middle"
                                      fill={textColor}
                                      fontSize={14}
                                      fontWeight={activeNodes.has(node.id) ? 'bold' : 'normal'}
                                      style={{
                                        transition: 'all 0.3s ease-in-out',
                                      }}
                                    >
                                      {node.name}
                                    </text>
                                  </g>
                                );
                              })}
                            </svg>
                          </div>
                        </Card>
                      )}

                      {selectedCases.length > 0 && (
                        <Card size="small" title="播放状态">
                          <Row gutter={[16, 16]}>
                            <Col xs={12} sm={6}>
                              <Statistic
                                title="当前单据"
                                value={
                                  selectedCases.length > 0 
                                    ? selectedCases[currentCaseIndex] || '-' 
                                    : '-'
                                }
                                valueStyle={{ fontSize: 14 }}
                              />
                            </Col>
                            <Col xs={12} sm={6}>
                              <Statistic
                                title="当前步骤"
                                value={`${currentStep}`}
                                suffix={
                                  caseDetails.size > 0 && selectedCases[currentCaseIndex]
                                    ? `/ ${caseDetails.get(selectedCases[currentCaseIndex])?.events.length || 0}`
                                    : ''
                                }
                              />
                            </Col>
                            <Col xs={12} sm={6}>
                              <Statistic
                                title="已访问节点"
                                value={visitedNodes.size}
                              />
                            </Col>
                            <Col xs={12} sm={6}>
                              <Statistic
                                title="播放状态"
                                value={
                                  isPlaying 
                                    ? (isPaused ? '已暂停' : '播放中') 
                                    : '已停止'
                                }
                                valueStyle={{ 
                                  color: isPlaying && !isPaused ? '#52c41a' : isPaused ? '#faad14' : '#999',
                                  fontSize: 16
                                }}
                              />
                            </Col>
                          </Row>

                          {caseDetails.size > 0 && selectedCases[currentCaseIndex] && (
                            <div style={{ marginTop: 16 }}>
                              <Divider />
                              <Title level={5}>当前单据详情</Title>
                              {(() => {
                                const currentCaseId = selectedCases[currentCaseIndex];
                                const caseDetail = caseDetails.get(currentCaseId);
                                if (!caseDetail) return null;

                                return (
                                  <div>
                                    <Descriptions column={3} size="small">
                                      <Descriptions.Item label="单据ID">
                                        <Tag color="blue">{caseDetail.case_id}</Tag>
                                      </Descriptions.Item>
                                      <Descriptions.Item label="耗时">
                                        {caseDetail.duration_hours.toFixed(2)} 小时
                                      </Descriptions.Item>
                                      <Descriptions.Item label="事件数">
                                        {caseDetail.event_count}
                                      </Descriptions.Item>
                                    </Descriptions>
                                    <Divider />
                                    <Title level={5}>事件序列</Title>
                                    <Timeline mode="left">
                                      {caseDetail.events.map((event, index) => (
                                        <Timeline.Item
                                          key={index}
                                          color={
                                            index < currentStep 
                                              ? 'green' 
                                              : index === currentStep - 1 
                                                ? 'blue' 
                                                : 'gray'
                                          }
                                          dot={
                                            index === currentStep - 1 
                                              ? <PlayCircleOutlined style={{ fontSize: 16, color: '#1890ff' }} /> 
                                              : undefined
                                          }
                                        >
                                          <Card 
                                            size="small" 
                                            style={{ 
                                              marginBottom: 0,
                                              background: index === currentStep - 1 ? '#e6f7ff' : '#fafafa',
                                              border: index === currentStep - 1 ? '1px solid #91d5ff' : '1px solid #f0f0f0'
                                            }}
                                          >
                                            <Row justify="space-between" align="middle">
                                              <Col>
                                                <Text strong>{event.activity}</Text>
                                                <div style={{ marginTop: 4 }}>
                                                  <Tag color="default">{event.status || '完成'}</Tag>
                                                  {event.resource && (
                                                    <Tag color="blue" style={{ marginLeft: 4 }}>
                                                      {event.resource}
                                                    </Tag>
                                                  )}
                                                </div>
                                              </Col>
                                              <Col style={{ textAlign: 'right' }}>
                                                <Text type="secondary" style={{ fontSize: 12 }}>
                                                  {new Date(event.timestamp).toLocaleString('zh-CN')}
                                                </Text>
                                                {event.amount && (
                                                  <div style={{ marginTop: 4 }}>
                                                    <Text strong style={{ color: '#fa8c16' }}>
                                                      ¥{event.amount.toLocaleString()}
                                                    </Text>
                                                  </div>
                                                )}
                                              </Col>
                                            </Row>
                                          </Card>
                                        </Timeline.Item>
                                      ))}
                                    </Timeline>
                                  </div>
                                );
                              })()}
                            </div>
                          )}
                        </Card>
                      )}
                    </>
                  )}
                </Card>
              </Col>
            </Row>
          </TabPane>
        </Tabs>
      </Card>

      <Modal
        title="What-If场景配置"
        open={showScenarioConfig}
        onCancel={() => setShowScenarioConfig(false)}
        footer={null}
        width={800}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(values) => {
            handleRunSimulation(values.scenarios);
            setShowScenarioConfig(false);
          }}
          initialValues={{
            scenarios: [
              { name: '优化制单环节', activityName: '制单', reductionPercent: 20 },
              { name: '优化审核环节', activityName: '部门审核', reductionPercent: 30 },
            ],
          }}
        >
          <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
            配置优化场景，模拟减少特定活动处理时间的效果。例如：减少制单时间20%会带来什么影响？
          </Text>

          <Form.List name="scenarios">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Card
                    key={key}
                    size="small"
                    style={{ marginBottom: 16 }}
                    title={`场景 ${name + 1}`}
                    extra={
                      fields.length > 1 ? (
                        <MinusCircleOutlined onClick={() => remove(name)} style={{ color: '#ff4d4f' }} />
                      ) : null
                    }
                  >
                    <Row gutter={[16, 16]}>
                      <Col span={8}>
                        <Form.Item
                          {...restField}
                          name={[name, 'name']}
                          label="场景名称"
                          rules={[{ required: true, message: '请输入场景名称' }]}
                        >
                          <Input placeholder="例如：优化制单环节" />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item
                          {...restField}
                          name={[name, 'activityName']}
                          label="目标活动"
                          rules={[{ required: true, message: '请选择活动' }]}
                        >
                          <Select placeholder="选择活动">
                            <Option value="制单">制单</Option>
                            <Option value="部门审核">部门审核</Option>
                            <Option value="财务审核">财务审核</Option>
                            <Option value="总经理审批">总经理审批</Option>
                            <Option value="支付">支付</Option>
                            <Option value="归档">归档</Option>
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item
                          {...restField}
                          name={[name, 'reductionPercent']}
                          label="时间减少百分比"
                          rules={[{ required: true, message: '请输入减少百分比' }]}
                        >
                          <InputNumber
                            min={0}
                            max={100}
                            placeholder="0-100"
                            style={{ width: '100%' }}
                            addonAfter="%"
                          />
                        </Form.Item>
                      </Col>
                    </Row>
                  </Card>
                ))}
                <Form.Item>
                  <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                    添加场景
                  </Button>
                </Form.Item>
              </>
            )}
          </Form.List>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setShowScenarioConfig(false)}>取消</Button>
              <Button type="primary" htmlType="submit" loading={running}>
                运行模拟
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="模拟历史"
        open={showHistory}
        onCancel={() => setShowHistory(false)}
        footer={null}
        width={1000}
      >
        {history.length === 0 ? (
          <Empty description="暂无模拟历史记录" />
        ) : (
          <Table
            columns={historyColumns}
            dataSource={history}
            rowKey="id"
            pagination={{
              pageSize: 10,
              showTotal: (total) => `共 ${total} 条记录`,
            }}
          />
        )}
      </Modal>

      <Modal
        title="模拟详情"
        open={showDetail && !!selectedHistoryItem}
        onCancel={() => {
          setShowDetail(false);
          setSelectedHistoryItem(null);
        }}
        footer={null}
        width={800}
      >
        {selectedHistoryItem && (
          <div>
            <Row gutter={[16, 16]}>
              <Col span={12}>
                <Card size="small" title="基本信息">
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="名称">
                      {selectedHistoryItem.name}
                    </Descriptions.Item>
                    <Descriptions.Item label="模拟类型">
                      <Tag color="blue">
                        {selectedHistoryItem.simulation_type === 'what_if' ? 'What-If分析' :
                         selectedHistoryItem.simulation_type === 'baseline' ? '基准分析' :
                         selectedHistoryItem.simulation_type}
                      </Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="事件日志ID">
                      {selectedHistoryItem.event_log_id || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="模拟时间">
                      {new Date(selectedHistoryItem.created_at).toLocaleString('zh-CN')}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              {selectedHistoryItem.baseline_comparison &&
                Object.keys(selectedHistoryItem.baseline_comparison).length > 0 && (
                  <Col span={24}>
                    <Card size="small" title="场景对比">
                      <List
                        dataSource={Object.entries(selectedHistoryItem.baseline_comparison)}
                        renderItem={([name, data]: [string, any]) => (
                          <List.Item>
                            <Row justify="space-between" style={{ width: '100%' }}>
                              <Col>
                                <Text strong>{name}</Text>
                              </Col>
                              <Col>
                                <Space>
                                  <Text>改进: </Text>
                                  <Tag color={data.improvement_percent > 0 ? 'green' : 'red'}>
                                    {data.improvement_percent > 0 ? '+' : ''}{data.improvement_percent.toFixed(2)}%
                                  </Tag>
                                  <Text type="secondary">
                                    (节省 {data.expected_savings_per_case_hours?.toFixed(2) || 0} 小时/案例)
                                  </Text>
                                </Space>
                              </Col>
                            </Row>
                          </List.Item>
                        )}
                      />
                    </Card>
                  </Col>
                )}
            </Row>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ProcessSimulation;