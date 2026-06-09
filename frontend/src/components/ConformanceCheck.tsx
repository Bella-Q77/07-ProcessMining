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
  Progress,
  Space,
  Modal,
  Timeline,
} from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  WarningOutlined,
  FileSearchOutlined,
  HistoryOutlined,
  PlayCircleOutlined,
  EyeOutlined,
  PieChartOutlined,
} from '@ant-design/icons';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import {
  getEventLogs,
  getProcessModels,
  performConformanceCheck,
  getConformanceHistory,
} from '../services/api';
import type { EventLog, ProcessModel, ConformanceCheckResult } from '../types';

const { Title, Text } = Typography;

const COLORS = ['#52c41a', '#ff4d4f', '#1890ff', '#722ed1', '#faad14', '#eb2f96'];

const ConformanceCheck: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [processModels, setProcessModels] = useState<ProcessModel[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<any>(null);
  const [history, setHistory] = useState<ConformanceCheckResult[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<ConformanceCheckResult | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [logsData, modelsData, historyData] = await Promise.all([
        getEventLogs(),
        getProcessModels(),
        getConformanceHistory(),
      ]);
      setEventLogs(logsData);
      setProcessModels(modelsData);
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

  const handleCheck = async () => {
    if (!selectedLogId) {
      message.warning('请选择事件日志');
      return;
    }

    setChecking(true);
    try {
      const result = await performConformanceCheck(
        selectedLogId,
        selectedModelId || undefined
      );
      if (result.success) {
        setCheckResult(result.data);
        message.success('一致性检查完成');
        const historyData = await getConformanceHistory();
        setHistory(historyData.data || []);
      } else {
        message.error(result.message || '检查失败');
      }
    } catch (error: any) {
      message.error(`检查失败: ${error.message}`);
    } finally {
      setChecking(false);
    }
  };

  const getMetricsRadarData = () => {
    if (!checkResult?.metrics) return [];
    return [
      { metric: '适应度', value: checkResult.metrics.fitness * 100, fullMark: 100 },
      { metric: '精确度', value: checkResult.metrics.precision * 100, fullMark: 100 },
      { metric: '泛化度', value: checkResult.metrics.generalization * 100, fullMark: 100 },
      { metric: '简洁度', value: checkResult.metrics.simplicity * 100, fullMark: 100 },
    ];
  };

  const getCasePieData = () => {
    if (!checkResult?.case_statistics) return [];
    const stats = checkResult.case_statistics;
    return [
      { name: '合规案例', value: stats.compliant_cases },
      { name: '违规案例', value: stats.non_compliant_cases },
    ];
  };

  const viewHistoryDetail = (item: ConformanceCheckResult) => {
    setSelectedHistoryItem(item);
    setShowDetail(true);
  };

  const deviationColumns = [
    {
      title: '案例ID',
      dataIndex: 'case_id',
      key: 'case_id',
      width: 120,
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '是否合规',
      dataIndex: 'is_fit',
      key: 'is_fit',
      width: 100,
      render: (fit: boolean) => (
        <Tag color={fit ? 'green' : 'red'}>
          {fit ? '合规' : '违规'}
        </Tag>
      ),
    },
    {
      title: '偏差详情',
      dataIndex: 'deviations',
      key: 'deviations',
      render: (deviations: any[]) => (
        <div style={{ maxWidth: 400 }}>
          {deviations?.map((d, idx) => (
            <div key={idx} style={{ marginBottom: 4, padding: 4, background: '#fff2f0', borderRadius: 4 }}>
              <Space>
                <WarningOutlined style={{ color: '#ff4d4f' }} />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  [{d.type}] {d.description}
                </Text>
              </Space>
            </div>
          )) || <Text type="secondary">无偏差</Text>}
        </div>
      ),
    },
  ];

  const historyColumns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '事件日志ID',
      dataIndex: 'event_log_id',
      key: 'event_log_id',
      width: 120,
    },
    {
      title: '合规率',
      dataIndex: 'compliance_rate',
      key: 'compliance_rate',
      width: 120,
      render: (rate: number) => (
        <Tag color={rate >= 80 ? 'green' : rate >= 50 ? 'orange' : 'red'}>
          {rate.toFixed(2)}%
        </Tag>
      ),
    },
    {
      title: '适应度',
      dataIndex: 'fitness',
      key: 'fitness',
      width: 100,
      render: (val: number) => (
        <Progress percent={Math.round(val * 100)} size="small" />
      ),
    },
    {
      title: '总案例数',
      dataIndex: 'total_cases',
      key: 'total_cases',
      width: 100,
    },
    {
      title: '检查时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: ConformanceCheckResult) => (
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
            <FileSearchOutlined style={{ color: '#1890ff' }} />
            <span>一致性检查</span>
          </Space>
        }
        extra={
          <Button icon={<HistoryOutlined />} onClick={() => setShowHistory(true)}>
            检查历史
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
                  <Text strong>选择流程模型（可选）：</Text>
                </Col>
                <Col flex="auto" style={{ maxWidth: 300 }}>
                  <Select
                    style={{ width: '100%' }}
                    placeholder="使用自动发现的模型"
                    value={selectedModelId || undefined}
                    onChange={(value) => setSelectedModelId(value)}
                    options={[
                      { value: null, label: '使用自动发现的模型' },
                      ...processModels.map((m) => ({
                        value: m.id,
                        label: m.name,
                      })),
                    ]}
                    size="large"
                    allowClear
                  />
                </Col>
                <Col flex="none">
                  <Button
                    type="primary"
                    size="large"
                    icon={<PlayCircleOutlined />}
                    onClick={handleCheck}
                    loading={checking}
                    style={{ height: 40 }}
                  >
                    开始检查
                  </Button>
                </Col>
              </Row>
            </Card>
          </Col>

          {checkResult && (
            <>
              <Col span={24}>
                <Title level={4} style={{ marginBottom: 16 }}>
                  <PieChartOutlined style={{ color: '#1890ff', marginRight: 8 }} />
                  检查结果
                </Title>
              </Col>

              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="总案例数"
                    value={checkResult.case_statistics?.total_cases || 0}
                    prefix={<PieChartOutlined />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="合规案例"
                    value={checkResult.case_statistics?.compliant_cases || 0}
                    valueStyle={{ color: '#52c41a' }}
                    prefix={<CheckCircleOutlined />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="违规案例"
                    value={checkResult.case_statistics?.non_compliant_cases || 0}
                    valueStyle={{ color: '#ff4d4f' }}
                    prefix={<CloseCircleOutlined />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="合规率"
                    value={checkResult.case_statistics?.compliance_rate || 0}
                    suffix="%"
                    valueStyle={{ color: checkResult.case_statistics?.compliance_rate >= 80 ? '#52c41a' : '#ff4d4f' }}
                    prefix={
                      checkResult.case_statistics?.compliance_rate >= 80 ? (
                        <CheckCircleOutlined />
                      ) : (
                        <WarningOutlined />
                      )
                    }
                  />
                </Card>
              </Col>

              <Col xs={24} lg={12}>
                <Card title="质量指标雷达图">
                  <div style={{ height: 350 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={getMetricsRadarData()}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="metric" />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} />
                        <Radar
                          name="指标值"
                          dataKey="value"
                          stroke="#1890ff"
                          fill="#1890ff"
                          fillOpacity={0.6}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </Col>

              <Col xs={24} lg={12}>
                <Card title="案例合规分布">
                  <div style={{ height: 350 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={getCasePieData()}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) =>
                            `${name}: ${(percent * 100).toFixed(0)}%`
                          }
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {getCasePieData().map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </Col>

              <Col xs={24} lg={12}>
                <Card title="质量指标详情">
                  <Descriptions bordered column={2} size="small">
                    <Descriptions.Item label="适应度 (Fitness)">
                      <Space>
                        <Progress
                          percent={Math.round(checkResult.metrics?.fitness * 100 || 0)}
                          size="small"
                          style={{ width: 150 }}
                        />
                        <Text strong>
                          {(checkResult.metrics?.fitness * 100 || 0).toFixed(2)}%
                        </Text>
                      </Space>
                    </Descriptions.Item>
                    <Descriptions.Item label="精确度 (Precision)">
                      <Space>
                        <Progress
                          percent={Math.round(checkResult.metrics?.precision * 100 || 0)}
                          size="small"
                          style={{ width: 150 }}
                        />
                        <Text strong>
                          {(checkResult.metrics?.precision * 100 || 0).toFixed(2)}%
                        </Text>
                      </Space>
                    </Descriptions.Item>
                    <Descriptions.Item label="泛化度 (Generalization)">
                      <Space>
                        <Progress
                          percent={Math.round(checkResult.metrics?.generalization * 100 || 0)}
                          size="small"
                          style={{ width: 150 }}
                        />
                        <Text strong>
                          {(checkResult.metrics?.generalization * 100 || 0).toFixed(2)}%
                        </Text>
                      </Space>
                    </Descriptions.Item>
                    <Descriptions.Item label="简洁度 (Simplicity)">
                      <Space>
                        <Progress
                          percent={Math.round(checkResult.metrics?.simplicity * 100 || 0)}
                          size="small"
                          style={{ width: 150 }}
                        />
                        <Text strong>
                          {(checkResult.metrics?.simplicity * 100 || 0).toFixed(2)}%
                        </Text>
                      </Space>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              <Col xs={24} lg={12}>
                <Card title="指标说明">
                  <Timeline>
                    <Timeline.Item color="blue">
                      <Text strong>适应度 (Fitness):</Text>
                      <Text type="secondary">衡量事件日志与流程模型的匹配程度，值越高表示模型越能重现日志中的行为</Text>
                    </Timeline.Item>
                    <Timeline.Item color="green">
                      <Text strong>精确度 (Precision):</Text>
                      <Text type="secondary">衡量模型是否允许日志中不存在的行为，值越高表示模型越精确</Text>
                    </Timeline.Item>
                    <Timeline.Item color="orange">
                      <Text strong>泛化度 (Generalization):</Text>
                      <Text type="secondary">衡量模型是否能适用于未见过的案例，值越高表示模型越通用</Text>
                    </Timeline.Item>
                    <Timeline.Item color="purple">
                      <Text strong>简洁度 (Simplicity):</Text>
                      <Text type="secondary">衡量模型的复杂程度，值越高表示模型越简洁易懂</Text>
                    </Timeline.Item>
                  </Timeline>
                </Card>
              </Col>

              {checkResult.deviations && checkResult.deviations.length > 0 && (
                <Col span={24}>
                  <Card title="偏差详情（前100条）">
                    <Table
                      columns={deviationColumns}
                      dataSource={checkResult.deviations.slice(0, 100)}
                      rowKey="case_id"
                      pagination={{
                        pageSize: 10,
                        showTotal: (total) => `共 ${total} 条偏差记录`,
                      }}
                      scroll={{ x: 800 }}
                    />
                  </Card>
                </Col>
              )}
            </>
          )}

          {!checkResult && (
            <Col span={24}>
              <Card>
                <div style={{ textAlign: 'center', padding: 48 }}>
                  <FileSearchOutlined style={{ fontSize: 64, color: '#d9d9d9', marginBottom: 16 }} />
                  <Text type="secondary">请选择事件日志并点击"开始检查"进行一致性检查</Text>
                </div>
              </Card>
            </Col>
          )}
        </Row>
      </Card>

      <Modal
        title="检查历史"
        open={showHistory}
        onCancel={() => setShowHistory(false)}
        footer={null}
        width={1000}
      >
        <Table
          columns={historyColumns}
          dataSource={history}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showTotal: (total) => `共 ${total} 条记录`,
          }}
        />
      </Modal>

      <Modal
        title="检查详情"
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
                    <Descriptions.Item label="事件日志ID">
                      {selectedHistoryItem.event_log_id}
                    </Descriptions.Item>
                    <Descriptions.Item label="检查时间">
                      {new Date(selectedHistoryItem.created_at).toLocaleString('zh-CN')}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small" title="案例统计">
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="总案例数">
                      {selectedHistoryItem.total_cases}
                    </Descriptions.Item>
                    <Descriptions.Item label="合规案例">
                      <Tag color="green">{selectedHistoryItem.compliant_cases}</Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="违规案例">
                      <Tag color="red">{selectedHistoryItem.non_compliant_cases}</Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="合规率">
                      <Tag color={selectedHistoryItem.compliance_rate >= 80 ? 'green' : 'orange'}>
                        {selectedHistoryItem.compliance_rate.toFixed(2)}%
                      </Tag>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
              <Col span={24}>
                <Card size="small" title="质量指标">
                  <Row gutter={[16, 16]}>
                    <Col span={6}>
                      <div style={{ textAlign: 'center' }}>
                        <Progress
                          type="circle"
                          percent={Math.round(selectedHistoryItem.fitness * 100)}
                        />
                        <div style={{ marginTop: 8 }}>
                          <Text strong>适应度</Text>
                        </div>
                      </div>
                    </Col>
                    <Col span={6}>
                      <div style={{ textAlign: 'center' }}>
                        <Progress
                          type="circle"
                          percent={Math.round(selectedHistoryItem.precision * 100)}
                        />
                        <div style={{ marginTop: 8 }}>
                          <Text strong>精确度</Text>
                        </div>
                      </div>
                    </Col>
                    <Col span={6}>
                      <div style={{ textAlign: 'center' }}>
                        <Progress
                          type="circle"
                          percent={Math.round(selectedHistoryItem.generalization * 100)}
                        />
                        <div style={{ marginTop: 8 }}>
                          <Text strong>泛化度</Text>
                        </div>
                      </div>
                    </Col>
                    <Col span={6}>
                      <div style={{ textAlign: 'center' }}>
                        <Progress
                          type="circle"
                          percent={Math.round(selectedHistoryItem.simplicity * 100)}
                        />
                        <div style={{ marginTop: 8 }}>
                          <Text strong>简洁度</Text>
                        </div>
                      </div>
                    </Col>
                  </Row>
                </Card>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ConformanceCheck;