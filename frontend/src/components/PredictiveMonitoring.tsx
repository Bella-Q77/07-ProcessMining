import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Select,
  Table,
  Descriptions,
  message,
  Spin,
  Statistic,
  Typography,
  Tabs,
  Tag,
  Progress,
  Alert,
  Divider,
  List,
  Timeline,
  Input,
  Button,
  Space,
  Badge,
  Empty,
} from 'antd';
import {
  ClockCircleOutlined,
  DashboardOutlined,
  WarningOutlined,
  BarChartOutlined,
  RiseOutlined,
  FallOutlined,
  SafetyOutlined,
  SearchOutlined,
  PlusOutlined,
  DeleteOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  getEventLogs,
  getRemainingTimePrediction,
  getOutcomePrediction,
  getMonitoringDashboard,
} from '../services/api';
import type {
  EventLog,
  RemainingTimePrediction,
  OutcomePrediction,
  MonitoringDashboard,
  ActiveCase,
  RecentActivity,
} from '../types';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;

const COLORS = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1'];

const PredictiveMonitoring: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [timePrediction, setTimePrediction] = useState<RemainingTimePrediction | null>(null);
  const [outcomePrediction, setOutcomePrediction] = useState<OutcomePrediction | null>(null);
  const [monitoringData, setMonitoringData] = useState<MonitoringDashboard | null>(null);
  const [activeTab, setActiveTab] = useState('monitoring');
  const [partialTrace, setPartialTrace] = useState<string[]>([]);
  const [selectedActivity, setSelectedActivity] = useState<string>('');

  const availableActivities = [
    '制单', '部门审核', '财务审核', '总经理审批', '支付', '归档'
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const logsData = await getEventLogs();
      setEventLogs(logsData);
      if (logsData.length > 0) {
        setSelectedLogId(logsData[0].id);
      }
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const loadTimePrediction = async () => {
    if (!selectedLogId) {
      message.warning('请先选择事件日志');
      return;
    }

    setLoading(true);
    try {
      const result = await getRemainingTimePrediction(
        selectedLogId,
        partialTrace.length > 0 ? partialTrace : undefined
      );
      setTimePrediction(result);
      message.success('剩余时间预测完成');
    } catch (error: any) {
      message.error(`预测失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const loadOutcomePrediction = async () => {
    if (!selectedLogId) {
      message.warning('请先选择事件日志');
      return;
    }

    setLoading(true);
    try {
      const result = await getOutcomePrediction(selectedLogId);
      setOutcomePrediction(result);
      message.success('案例结果预测完成');
    } catch (error: any) {
      message.error(`预测失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const loadMonitoringDashboard = async () => {
    if (!selectedLogId) {
      message.warning('请先选择事件日志');
      return;
    }

    setLoading(true);
    try {
      const result = await getMonitoringDashboard(selectedLogId);
      setMonitoringData(result);
      message.success('实时监控数据加载完成');
    } catch (error: any) {
      message.error(`加载失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const addActivityToTrace = () => {
    if (selectedActivity) {
      setPartialTrace([...partialTrace, selectedActivity]);
      setSelectedActivity('');
    }
  };

  const removeActivityFromTrace = (index: number) => {
    const newTrace = [...partialTrace];
    newTrace.splice(index, 1);
    setPartialTrace(newTrace);
  };

  const clearTrace = () => {
    setPartialTrace([]);
  };

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'high': return '#ff4d4f';
      case 'medium': return '#faad14';
      case 'low': return '#52c41a';
      default: return '#1890ff';
    }
  };

  const getRiskLevelText = (level: string) => {
    switch (level) {
      case 'high': return '高风险';
      case 'medium': return '中风险';
      case 'low': return '低风险';
      default: return '未知';
    }
  };

  const transitionChartData = () => {
    if (!timePrediction?.transition_statistics) return [];
    return Object.entries(timePrediction.transition_statistics)
      .slice(0, 8)
      .map(([transition, stats]) => ({
        name: transition,
        mean: stats.mean,
        median: stats.median,
      }));
  };

  const riskDistributionData = () => {
    if (!outcomePrediction) return [];
    return [
      { name: '合规案例', value: outcomePrediction.historical_summary.compliant_cases, color: '#52c41a' },
      { name: '违规案例', value: outcomePrediction.historical_summary.non_compliant_cases, color: '#ff4d4f' },
    ];
  };

  const activeCaseColumns = [
    {
      title: '案例ID',
      dataIndex: 'case_id',
      key: 'case_id',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '当前活动',
      dataIndex: 'current_activity',
      key: 'current_activity',
      render: (text: string) => <Tag color="blue">{text}</Tag>,
    },
    {
      title: '活动数',
      dataIndex: 'activity_count',
      key: 'activity_count',
    },
    {
      title: '开始时间',
      dataIndex: 'start_time',
      key: 'start_time',
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '最后更新',
      dataIndex: 'last_update',
      key: 'last_update',
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
  ];

  if (loading && !eventLogs.length) {
    return (
      <div className="loading-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
        <Spin size="large" />
        <div style={{ marginTop: '16px', color: '#666' }}>加载中...</div>
      </div>
    );
  }

  return (
    <div>
      <Card title="预测性监控">
        <Row gutter={[16, 16]}>
          <Col span={24}>
            <Card
              size="small"
              style={{
                background: 'linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%)',
                border: '1px solid #e8e8e8',
                borderRadius: '8px',
              }}
            >
              <Row gutter={[16, 16]} align="middle">
                <Col flex="none">
                  <Text strong style={{ fontSize: '14px', color: '#262626' }}>
                    选择事件日志：
                  </Text>
                </Col>
                <Col flex="300px">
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
              </Row>
            </Card>
          </Col>

          <Col span={24}>
            <Tabs activeKey={activeTab} onChange={setActiveTab}>
              <TabPane
                tab={
                  <span>
                    <DashboardOutlined /> 实时监控仪表板
                  </span>
                }
                key="monitoring"
              >
                <Row gutter={[16, 16]}>
                  {monitoringData ? (
                    <>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="总案例数"
                            value={monitoringData.monitoring_summary.total_cases}
                            prefix={<BarChartOutlined />}
                          />
                        </Card>
                      </Col>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="活跃案例"
                            value={monitoringData.monitoring_summary.active_cases}
                            valueStyle={{ color: '#1890ff' }}
                            prefix={<Badge status="processing" />}
                          />
                        </Card>
                      </Col>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="已完成案例"
                            value={monitoringData.monitoring_summary.completed_cases}
                            valueStyle={{ color: '#52c41a' }}
                            prefix={<SafetyOutlined />}
                          />
                        </Card>
                      </Col>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="活跃案例率"
                            value={monitoringData.monitoring_summary.active_case_rate}
                            suffix="%"
                            valueStyle={{ color: '#faad14' }}
                          />
                        </Card>
                      </Col>

                      <Divider />

                      <Col xs={24} lg={12}>
                        <Card title="活跃案例列表">
                          {monitoringData.active_cases.length > 0 ? (
                            <Table
                              columns={activeCaseColumns}
                              dataSource={monitoringData.active_cases}
                              rowKey="case_id"
                              pagination={{
                                pageSize: 5,
                                showTotal: (total) => `共 ${total} 个活跃案例`,
                              }}
                              size="small"
                            />
                          ) : (
                            <Empty description="暂无活跃案例" />
                          )}
                        </Card>
                      </Col>
                      <Col xs={24} lg={12}>
                        <Card title="最近活动时间线">
                          <Timeline mode="left">
                            {monitoringData.recent_activities.slice(0, 8).map((activity, index) => (
                              <Timeline.Item
                                key={index}
                                color={
                                  activity.activity === '制单' ? 'blue' :
                                  activity.activity === '支付' ? 'green' :
                                  activity.activity === '归档' ? 'gray' : 'orange'
                                }
                              >
                                <div>
                                  <Text strong>{activity.activity}</Text>
                                  <Tag color="blue" style={{ marginLeft: 8 }}>
                                    {activity.case_id}
                                  </Tag>
                                </div>
                                <div>
                                  <Text type="secondary">
                                    资源: {activity.resource || '未知'} | 
                                    部门: {activity.department || '未知'}
                                  </Text>
                                </div>
                                <Text type="secondary" style={{ fontSize: '12px' }}>
                                  {new Date(activity.timestamp).toLocaleString('zh-CN')}
                                </Text>
                              </Timeline.Item>
                            ))}
                          </Timeline>
                        </Card>
                      </Col>
                    </>
                  ) : (
                    <Col span={24}>
                      <Card>
                        <div style={{ textAlign: 'center', padding: '48px' }}>
                          <DashboardOutlined style={{ fontSize: '48px', color: '#1890ff', marginBottom: 16 }} />
                          <Paragraph type="secondary" style={{ marginBottom: 24 }}>
                            点击下方按钮加载实时监控数据
                          </Paragraph>
                          <Button
                            type="primary"
                            icon={<PlayCircleOutlined />}
                            onClick={loadMonitoringDashboard}
                            loading={loading}
                            size="large"
                          >
                            加载监控数据
                          </Button>
                        </div>
                      </Card>
                    </Col>
                  )}
                </Row>
              </TabPane>

              <TabPane
                tab={
                  <span>
                    <ClockCircleOutlined /> 剩余时间预测
                  </span>
                }
                key="time"
              >
                <Row gutter={[16, 16]}>
                  <Col span={24}>
                    <Card title="部分轨迹输入（可选）">
                      <Alert
                        message="输入部分活动轨迹可以预测该案例的剩余时间"
                        type="info"
                        showIcon
                        style={{ marginBottom: 16 }}
                      />
                      
                      <Row gutter={[16, 16]} align="middle">
                        <Col flex="200px">
                          <Select
                            style={{ width: '100%' }}
                            placeholder="选择活动"
                            value={selectedActivity}
                            onChange={setSelectedActivity}
                            options={availableActivities.map((act) => ({
                              value: act,
                              label: act,
                            }))}
                          />
                        </Col>
                        <Col flex="none">
                          <Button
                            icon={<PlusOutlined />}
                            onClick={addActivityToTrace}
                            disabled={!selectedActivity}
                          >
                            添加
                          </Button>
                        </Col>
                        <Col flex="none">
                          <Button icon={<DeleteOutlined />} onClick={clearTrace}>
                            清空
                          </Button>
                        </Col>
                      </Row>

                      {partialTrace.length > 0 && (
                        <div style={{ marginTop: 16 }}>
                          <Text strong>当前轨迹：</Text>
                          <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                            {partialTrace.map((activity, index) => (
                              <React.Fragment key={index}>
                                <Tag
                                  color="blue"
                                  closable
                                  onClose={() => removeActivityFromTrace(index)}
                                  style={{ fontSize: '14px', padding: '4px 12px' }}
                                >
                                  {activity}
                                </Tag>
                                {index < partialTrace.length - 1 && (
                                  <Text type="secondary">→</Text>
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                        </div>
                      )}

                      <Divider />

                      <Row gutter={[16, 16]} justify="center">
                        <Col>
                          <Button
                            type="primary"
                            icon={<ClockCircleOutlined />}
                            onClick={loadTimePrediction}
                            loading={loading}
                            size="large"
                          >
                            预测剩余时间
                          </Button>
                        </Col>
                      </Row>
                    </Card>
                  </Col>

                  {timePrediction && (
                    <>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="平均总时长"
                            value={timePrediction.historical_statistics.avg_total_duration_hours}
                            suffix="小时"
                            prefix={<ClockCircleOutlined style={{ color: '#1890ff' }} />}
                          />
                        </Card>
                      </Col>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="中位数时长"
                            value={timePrediction.historical_statistics.median_total_duration_hours}
                            suffix="小时"
                            prefix={<BarChartOutlined style={{ color: '#52c41a' }} />}
                          />
                        </Card>
                      </Col>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="最小时长"
                            value={timePrediction.historical_statistics.min_duration_hours}
                            suffix="小时"
                            prefix={<FallOutlined style={{ color: '#faad14' }} />}
                          />
                        </Card>
                      </Col>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="最大时长"
                            value={timePrediction.historical_statistics.max_duration_hours}
                            suffix="小时"
                            prefix={<RiseOutlined style={{ color: '#ff4d4f' }} />}
                          />
                        </Card>
                      </Col>

                      {timePrediction.partial_trace_prediction && (
                        <Col span={24}>
                          <Alert
                            message={
                              <span>
                                预测结果：预计剩余 <Text strong style={{ color: '#1890ff' }}>
                                  {timePrediction.partial_trace_prediction.estimated_remaining_hours}
                                </Text> 小时，预计总时长 <Text strong style={{ color: '#52c41a' }}>
                                  {timePrediction.partial_trace_prediction.estimated_total_hours}
                                </Text> 小时
                              </span>
                            }
                            type="success"
                            showIcon
                          />
                        </Col>
                      )}

                      <Col xs={24} lg={12}>
                        <Card title="活动转换时间统计">
                          <div style={{ height: 350 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={transitionChartData()}
                                margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis
                                  dataKey="name"
                                  angle={-45}
                                  textAnchor="end"
                                  height={80}
                                />
                                <YAxis label={{ value: '时间 (小时)', angle: -90, position: 'insideLeft' }} />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="mean" fill="#1890ff" name="平均时间" />
                                <Bar dataKey="median" fill="#52c41a" name="中位数时间" />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>
                      </Col>
                      <Col xs={24} lg={12}>
                        <Card title="历史时长分布">
                          <div style={{ height: 350 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart
                                data={[
                                  { name: '最小值', value: timePrediction.historical_statistics.min_duration_hours },
                                  { name: '中位数', value: timePrediction.historical_statistics.median_total_duration_hours },
                                  { name: '平均值', value: timePrediction.historical_statistics.avg_total_duration_hours },
                                  { name: '最大值', value: timePrediction.historical_statistics.max_duration_hours },
                                ]}
                                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis label={{ value: '小时', angle: -90, position: 'insideLeft' }} />
                                <Tooltip />
                                <Legend />
                                <Line type="monotone" dataKey="value" stroke="#1890ff" strokeWidth={2} dot={{ r: 6 }} name="时长" />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>
                      </Col>
                    </>
                  )}
                </Row>
              </TabPane>

              <TabPane
                tab={
                  <span>
                    <WarningOutlined /> 案例结果预测
                  </span>
                }
                key="outcome"
              >
                <Row gutter={[16, 16]}>
                  {outcomePrediction ? (
                    <>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="总案例数"
                            value={outcomePrediction.historical_summary.total_cases}
                            prefix={<BarChartOutlined />}
                          />
                        </Card>
                      </Col>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="合规案例"
                            value={outcomePrediction.historical_summary.compliant_cases}
                            valueStyle={{ color: '#52c41a' }}
                            prefix={<SafetyOutlined />}
                          />
                        </Card>
                      </Col>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="违规案例"
                            value={outcomePrediction.historical_summary.non_compliant_cases}
                            valueStyle={{ color: '#ff4d4f' }}
                            prefix={<WarningOutlined />}
                          />
                        </Card>
                      </Col>
                      <Col xs={12} sm={6}>
                        <Card>
                          <Statistic
                            title="合规率"
                            value={outcomePrediction.historical_summary.compliance_rate}
                            suffix="%"
                            valueStyle={{ 
                              color: outcomePrediction.historical_summary.compliance_rate >= 80 ? '#52c41a' : '#ff4d4f' 
                            }}
                          />
                        </Card>
                      </Col>

                      <Divider />

                      <Col xs={24} lg={10}>
                        <Card title="合规性分布">
                          <div style={{ height: 300 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={riskDistributionData()}
                                  cx="50%"
                                  cy="50%"
                                  labelLine={false}
                                  label={({ name, percent }) =>
                                    `${name}: ${(percent * 100).toFixed(0)}%`
                                  }
                                  outerRadius={100}
                                  dataKey="value"
                                >
                                  {riskDistributionData().map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                  ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>
                      </Col>
                      <Col xs={24} lg={14}>
                        <Card title="风险因素分析">
                          <Descriptions bordered column={1} size="small">
                            <Descriptions.Item label="返工率">
                              <Progress
                                percent={outcomePrediction.risk_factors.rework_rate}
                                status={outcomePrediction.risk_factors.rework_rate > 20 ? 'exception' : 'normal'}
                                strokeColor={outcomePrediction.risk_factors.rework_rate > 20 ? '#ff4d4f' : '#1890ff'}
                              />
                            </Descriptions.Item>
                            <Descriptions.Item label="审核跳过率">
                              <Progress
                                percent={outcomePrediction.risk_factors.audit_skip_rate}
                                status={outcomePrediction.risk_factors.audit_skip_rate > 10 ? 'exception' : 'normal'}
                                strokeColor={outcomePrediction.risk_factors.audit_skip_rate > 10 ? '#ff4d4f' : '#1890ff'}
                              />
                            </Descriptions.Item>
                          </Descriptions>

                          <Divider />

                          <Descriptions bordered column={2} size="small">
                            <Descriptions.Item label="合规案例平均时长">
                              <Text strong>{outcomePrediction.duration_analysis.avg_compliant_duration} 小时</Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="违规案例平均时长">
                              <Text strong style={{ color: '#ff4d4f' }}>
                                {outcomePrediction.duration_analysis.avg_non_compliant_duration} 小时
                              </Text>
                            </Descriptions.Item>
                          </Descriptions>
                        </Card>
                      </Col>

                      <Col span={24}>
                        <Alert
                          message={
                            <span>
                              历史合规率：<Text strong style={{ 
                                color: outcomePrediction.historical_summary.compliance_rate >= 80 ? '#52c41a' : '#ff4d4f' 
                              }}>
                                {outcomePrediction.historical_summary.compliance_rate}%
                              </Text>
                              {outcomePrediction.historical_summary.compliance_rate >= 80 ? (
                                <Tag color="green" style={{ marginLeft: 8 }}>流程整体健康</Tag>
                              ) : (
                                <Tag color="red" style={{ marginLeft: 8 }}>需要关注流程风险</Tag>
                              )}
                            </span>
                          }
                          type={outcomePrediction.historical_summary.compliance_rate >= 80 ? 'success' : 'warning'}
                          showIcon
                        />
                      </Col>
                    </>
                  ) : (
                    <Col span={24}>
                      <Card>
                        <div style={{ textAlign: 'center', padding: '48px' }}>
                          <WarningOutlined style={{ fontSize: '48px', color: '#faad14', marginBottom: 16 }} />
                          <Paragraph type="secondary" style={{ marginBottom: 24 }}>
                            点击下方按钮加载案例结果预测数据
                          </Paragraph>
                          <Button
                            type="primary"
                            icon={<SearchOutlined />}
                            onClick={loadOutcomePrediction}
                            loading={loading}
                            size="large"
                          >
                            预测案例结果
                          </Button>
                        </div>
                      </Card>
                    </Col>
                  )}
                </Row>
              </TabPane>
            </Tabs>
          </Col>
        </Row>
      </Card>
    </div>
  );
};

export default PredictiveMonitoring;
