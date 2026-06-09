import React, { useState, useEffect } from 'react';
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
} from 'antd';
import {
  BarChartOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  HistoryOutlined,
  PlayCircleOutlined,
  EyeOutlined,
  BulbOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';
import {
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  getEventLogs,
  performRootCauseAnalysis,
  getRootCauseHistory,
} from '../services/api';
import type { EventLog, RootCauseAnalysisResultType, RootCause, Insight } from '../types';

const { Title, Text, Paragraph } = Typography;

const COLORS = ['#ff4d4f', '#faad14', '#fa8c16', '#52c41a', '#1890ff', '#722ed1'];

const IMPACT_COLORS: Record<string, string> = {
  low: 'default',
  medium: 'warning',
  high: 'orange',
  critical: 'error',
};

const IMPACT_NAMES: Record<string, string> = {
  low: '低',
  medium: '中',
  high: '高',
  critical: '严重',
};

const RootCauseAnalysis: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [history, setHistory] = useState<RootCauseAnalysisResultType[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [targetKpi, setTargetKpi] = useState<string>('duration');
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<RootCauseAnalysisResultType | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [logsData, historyData] = await Promise.all([
        getEventLogs(),
        getRootCauseHistory(),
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

  const handleAnalyze = async () => {
    if (!selectedLogId) {
      message.warning('请选择事件日志');
      return;
    }

    setAnalyzing(true);
    try {
      const result = await performRootCauseAnalysis(
        selectedLogId,
        targetKpi
      );
      if (result.success) {
        setAnalysisResult(result.data);
        message.success('根本原因分析完成');
        const historyData = await getRootCauseHistory();
        setHistory(historyData.data || []);
      } else {
        message.error(result.message || '分析失败');
      }
    } catch (error: any) {
      message.error(`分析失败: ${error.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const viewHistoryDetail = (item: RootCauseAnalysisResultType) => {
    setSelectedHistoryItem(item);
    setShowDetail(true);
  };

  const getRootCauseChartData = () => {
    if (!analysisResult?.root_causes) return [];
    return analysisResult.root_causes.map((cause: RootCause) => ({
      name: cause.factor.substring(0, 20),
      value: cause.risk_ratio || cause.slow_rate || 50,
      fullName: cause.factor,
      impact: cause.impact,
    }));
  };

  const getKpiOptions = () => [
    { label: '处理时间', value: 'duration' },
    { label: '成本', value: 'cost' },
    { label: '合规性', value: 'compliance' },
  ];

  const historyColumns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '目标KPI',
      dataIndex: 'target_kpi',
      key: 'target_kpi',
      width: 120,
      render: (kpi: string) => {
        const names: Record<string, string> = {
          duration: '处理时间',
          cost: '成本',
          compliance: '合规性',
        };
        return <Tag color="blue">{names[kpi] || kpi}</Tag>;
      },
    },
    {
      title: '案例数',
      dataIndex: 'total_cases_analyzed',
      key: 'total_cases_analyzed',
      width: 100,
    },
    {
      title: '发现的根本原因',
      dataIndex: 'root_causes',
      key: 'root_causes_count',
      width: 120,
      render: (causes: RootCause[]) => (
        <Tag color={causes?.length > 0 ? 'orange' : 'green'}>
          {causes?.length || 0} 个
        </Tag>
      ),
    },
    {
      title: '发现的洞察',
      dataIndex: 'insights',
      key: 'insights_count',
      width: 100,
      render: (insights: Insight[]) => (
        <Tag color="blue">
          {insights?.length || 0} 个
        </Tag>
      ),
    },
    {
      title: '分析时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: RootCauseAnalysisResultType) => (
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
            <BulbOutlined style={{ color: '#1890ff' }} />
            <span>根本原因分析</span>
          </Space>
        }
        extra={
          <Button icon={<HistoryOutlined />} onClick={() => setShowHistory(true)}>
            分析历史
          </Button>
        }
      >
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
                  <Text strong>目标KPI：</Text>
                </Col>
                <Col flex="auto" style={{ maxWidth: 200 }}>
                  <Select
                    style={{ width: '100%' }}
                    value={targetKpi}
                    onChange={(value) => setTargetKpi(value)}
                    options={getKpiOptions()}
                    size="large"
                  />
                </Col>
                <Col flex="none">
                  <Button
                    type="primary"
                    size="large"
                    icon={<PlayCircleOutlined />}
                    onClick={handleAnalyze}
                    loading={analyzing}
                    style={{ height: 40 }}
                  >
                    开始分析
                  </Button>
                </Col>
              </Row>
            </Card>
          </Col>

          {analysisResult && (
            <>
              <Col span={24}>
                <Title level={4} style={{ marginBottom: 16 }}>
                  <BulbOutlined style={{ color: '#1890ff', marginRight: 8 }} />
                  分析结果
                </Title>
              </Col>

              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="分析案例数"
                    value={analysisResult.summary?.total_cases || 0}
                    prefix={<BarChartOutlined />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="发现根本原因"
                    value={analysisResult.summary?.root_causes_found || 0}
                    valueStyle={{ color: '#faad14' }}
                    prefix={<WarningOutlined />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="发现洞察"
                    value={analysisResult.summary?.insights_found || 0}
                    valueStyle={{ color: '#1890ff' }}
                    prefix={<BulbOutlined />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="目标KPI"
                    value={
                      targetKpi === 'duration' ? '处理时间' :
                      targetKpi === 'cost' ? '成本' : '合规性'
                    }
                    valueStyle={{ color: '#722ed1' }}
                    prefix={<QuestionCircleOutlined />}
                  />
                </Card>
              </Col>

              <Col span={24}>
                <Card title="根本原因详情">
                  {analysisResult.root_causes?.length === 0 ? (
                    <Empty description="未发现明显的根本原因" />
                  ) : (
                    <List
                      dataSource={analysisResult.root_causes as RootCause[]}
                      renderItem={(cause: RootCause, index: number) => (
                        <List.Item>
                          <Card size="small" style={{ width: '100%' }}>
                            <Row justify="space-between" align="middle">
                              <Col flex="auto">
                                <Space direction="vertical" size="small" style={{ width: '100%' }}>
                                  <Space>
                                    <Tag color={IMPACT_COLORS[cause.impact] || 'default'}>
                                      影响: {IMPACT_NAMES[cause.impact] || cause.impact}
                                    </Tag>
                                    <Text strong style={{ fontSize: 16 }}>
                                      {index + 1}. {cause.factor}
                                    </Text>
                                  </Space>
                                  <Text type="secondary">{cause.description}</Text>
                                  <Space size="middle">
                                    {cause.risk_ratio !== undefined && (
                                      <Text>
                                        风险比率: <Tag color="red">{cause.risk_ratio.toFixed(2)}x</Tag>
                                      </Text>
                                    )}
                                    {cause.slow_rate !== undefined && (
                                      <Text>
                                        慢案例比例: <Tag color="orange">{cause.slow_rate}%</Tag>
                                      </Text>
                                    )}
                                    {cause.case_count !== undefined && (
                                      <Text>
                                        影响案例数: <Tag color="blue">{cause.case_count}</Tag>
                                      </Text>
                                    )}
                                    {cause.avg_duration_hours !== undefined && (
                                      <Text>
                                        平均耗时: <Tag color="purple">{cause.avg_duration_hours.toFixed(2)} 小时</Tag>
                                      </Text>
                                    )}
                                  </Space>
                                </Space>
                              </Col>
                            </Row>
                          </Card>
                        </List.Item>
                      )}
                    />
                  )}
                </Card>
              </Col>

              {analysisResult.insights?.length > 0 && (
                <Col span={24}>
                  <Card title="业务洞察">
                    <List
                      dataSource={analysisResult.insights as Insight[]}
                      renderItem={(insight: Insight) => (
                        <List.Item>
                          <Card
                            size="small"
                            style={{
                              width: '100%',
                              background: insight.severity === 'high' ? '#fff2f0' :
                                           insight.severity === 'medium' ? '#fffbe6' : '#f0f5ff',
                              borderLeft: `4px solid ${
                                insight.severity === 'high' ? '#ff4d4f' :
                                insight.severity === 'medium' ? '#faad14' : '#1890ff'
                              }`,
                            }}
                          >
                            <Row>
                              <Col span={24}>
                                <Space direction="vertical" size="small" style={{ width: '100%' }}>
                                  <Space>
                                    <BulbOutlined style={{
                                      color: insight.severity === 'high' ? '#ff4d4f' :
                                             insight.severity === 'medium' ? '#faad14' : '#1890ff',
                                      fontSize: 18,
                                    }} />
                                    <Text strong style={{ fontSize: 16 }}>
                                      {insight.title}
                                    </Text>
                                    <Tag color={
                                      insight.severity === 'high' ? 'error' :
                                      insight.severity === 'medium' ? 'warning' : 'processing'
                                    }>
                                      {insight.severity === 'high' ? '高优先级' :
                                       insight.severity === 'medium' ? '中优先级' : '低优先级'}
                                    </Tag>
                                  </Space>
                                  <Text>{insight.description}</Text>
                                  <Divider style={{ margin: '8px 0' }} />
                                  <Space>
                                    <CheckCircleOutlined style={{ color: '#52c41a' }} />
                                    <Text strong style={{ color: '#52c41a' }}>建议：</Text>
                                    <Text>{insight.recommendation}</Text>
                                  </Space>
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

              {getRootCauseChartData().length > 0 && (
                <Col xs={24} lg={12}>
                  <Card title="根本原因影响分布">
                    <div style={{ height: 350 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={getRootCauseChartData()}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis label={{ value: '影响程度', angle: -90, position: 'insideLeft' }} />
                          <Tooltip
                            formatter={(value: any, _name: any, props: any) => {
                              const payload = props.payload;
                              return [
                                `${value} (${IMPACT_NAMES[payload.impact] || payload.impact}影响)`,
                                payload.fullName
                              ];
                            }}
                          />
                          <Legend />
                          <Bar dataKey="value" name="影响程度">
                            {getRootCauseChartData().map((_item: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </Col>
              )}

              {analysisResult.root_causes && (
                <Col xs={24} lg={12}>
                  <Card title="分析说明">
                    <Timeline>
                      <Timeline.Item color="blue">
                        <Text strong>根本原因分析是什么？</Text>
                        <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                          根本原因分析(RCA)是一种系统性的方法，用于识别问题或偏差的根本原因，
                          而不仅仅是表面症状。通过分析事件日志数据，我们可以发现导致流程低效、
                          成本增加或合规违规的关键因素。
                        </Paragraph>
                      </Timeline.Item>
                      <Timeline.Item color="green">
                        <Text strong>如何解读分析结果？</Text>
                        <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                          - <Text strong>风险比率</Text>：表示该因素导致问题的相对风险
                          <br />
                          - <Text strong>慢案例比例</Text>：受该因素影响的慢案例占比
                          <br />
                          - <Text strong>影响程度</Text>：评估该因素对整体流程的影响级别
                        </Paragraph>
                      </Timeline.Item>
                      <Timeline.Item color="orange">
                        <Text strong>如何使用业务洞察？</Text>
                        <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                          业务洞察提供了可操作的建议，帮助您：
                          <br />
                          1. 识别流程瓶颈和改进机会
                          <br />
                          2. 优化资源配置和工作流程
                          <br />
                          3. 减少返工和延迟
                          <br />
                          4. 提高整体流程效率和合规性
                        </Paragraph>
                      </Timeline.Item>
                    </Timeline>
                  </Card>
                </Col>
              )}
            </>
          )}

          {!analysisResult && (
            <Col span={24}>
              <Card>
                <div style={{ textAlign: 'center', padding: 48 }}>
                  <BulbOutlined style={{ fontSize: 64, color: '#d9d9d9', marginBottom: 16 }} />
                  <Text type="secondary">请选择事件日志和目标KPI，然后点击"开始分析"进行根本原因分析</Text>
                </div>
              </Card>
            </Col>
          )}
        </Row>
      </Card>

      <Modal
        title="分析历史"
        open={showHistory}
        onCancel={() => setShowHistory(false)}
        footer={null}
        width={1200}
      >
        {history.length === 0 ? (
          <Empty description="暂无分析历史记录" />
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
        title="分析详情"
        open={showDetail && !!selectedHistoryItem}
        onCancel={() => {
          setShowDetail(false);
          setSelectedHistoryItem(null);
        }}
        footer={null}
        width={900}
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
                    <Descriptions.Item label="事件日志ID">
                      {selectedHistoryItem.event_log_id}
                    </Descriptions.Item>
                    <Descriptions.Item label="目标KPI">
                      <Tag color="blue">
                        {selectedHistoryItem.target_kpi === 'duration' ? '处理时间' :
                         selectedHistoryItem.target_kpi === 'cost' ? '成本' : '合规性'}
                      </Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="分析时间">
                      {new Date(selectedHistoryItem.created_at).toLocaleString('zh-CN')}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small" title="统计信息">
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="总案例数">
                      {selectedHistoryItem.total_cases_analyzed}
                    </Descriptions.Item>
                    <Descriptions.Item label="正面案例">
                      <Tag color="green">{selectedHistoryItem.positive_cases}</Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="负面案例">
                      <Tag color="red">{selectedHistoryItem.negative_cases}</Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="发现的根本原因">
                      <Tag color="orange">{selectedHistoryItem.root_causes?.length || 0} 个</Tag>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              {selectedHistoryItem.root_causes?.length > 0 && (
                <Col span={24}>
                  <Card size="small" title="根本原因">
                    <List
                      dataSource={selectedHistoryItem.root_causes as RootCause[]}
                      renderItem={(cause: RootCause) => (
                        <List.Item>
                          <Space>
                            <Tag color={IMPACT_COLORS[cause.impact] || 'default'}>
                              {IMPACT_NAMES[cause.impact] || cause.impact}
                            </Tag>
                            <Text strong>{cause.factor}</Text>
                            <Text type="secondary">- {cause.description}</Text>
                          </Space>
                        </List.Item>
                      )}
                    />
                  </Card>
                </Col>
              )}

              {selectedHistoryItem.insights?.length > 0 && (
                <Col span={24}>
                  <Card size="small" title="业务洞察">
                    <List
                      dataSource={selectedHistoryItem.insights as Insight[]}
                      renderItem={(insight: Insight) => (
                        <List.Item>
                          <Space direction="vertical" style={{ width: '100%' }}>
                            <Space>
                              <Text strong>{insight.title}</Text>
                              <Tag color={
                                insight.severity === 'high' ? 'error' :
                                insight.severity === 'medium' ? 'warning' : 'processing'
                              }>
                                {insight.severity === 'high' ? '高' :
                                 insight.severity === 'medium' ? '中' : '低'}
                              </Tag>
                            </Space>
                            <Text>{insight.description}</Text>
                            <Text type="secondary">建议: {insight.recommendation}</Text>
                          </Space>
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

export default RootCauseAnalysis;