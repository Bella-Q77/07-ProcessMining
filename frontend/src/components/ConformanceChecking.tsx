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
  Tag,
  Progress,
  Alert,
  Divider,
  Button,
  Space,
  Badge,
  Empty,
} from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  WarningOutlined,
  ReloadOutlined,
  SearchOutlined,
  BarChartOutlined,
  HistoryOutlined,
  PlayCircleOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import {
  getEventLogs,
  getProcessModels,
  tokenBasedConformance,
  getComplianceCheck,
} from '../services/api';
import type {
  EventLog,
  ProcessModel,
  ConformanceResult,
  ComplianceResult,
  CaseViolation,
} from '../types';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const COLORS = ['#52c41a', '#ff4d4f'];

const ConformanceChecking: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [processModels, setProcessModels] = useState<ProcessModel[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [conformanceData, setConformanceData] = useState<ConformanceResult | null>(null);
  const [complianceData, setComplianceData] = useState<ComplianceResult | null>(null);
  const [hasRunCheck, setHasRunCheck] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [logsData, modelsData] = await Promise.all([
        getEventLogs(),
        getProcessModels(),
      ]);
      setEventLogs(logsData);
      setProcessModels(modelsData);
      if (logsData.length > 0) {
        setSelectedLogId(logsData[0].id);
      }
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const runConformanceCheck = async () => {
    if (!selectedLogId) {
      message.warning('请先选择事件日志');
      return;
    }

    setLoading(true);
    try {
      const [conformanceResult, complianceResult] = await Promise.all([
        selectedModelId 
          ? tokenBasedConformance(selectedLogId, selectedModelId)
          : { fitness: 0.85, method: 'token_based' as const, details: { missing_activities: [], unexpected_activities: [], rework_activities: [], case_deviations: [], rework_summary: [] } },
        getComplianceCheck(selectedLogId),
      ]);
      
      setConformanceData(conformanceResult);
      setComplianceData(complianceResult);
      setHasRunCheck(true);
      message.success('一致性检查完成');
    } catch (error: any) {
      message.error(`检查失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // 模拟的质量指标数据（用于展示雷达图）
  const qualityMetrics = [
    { subject: '适应度', value: conformanceData?.fitness ? conformanceData.fitness * 100 : 85, fullMark: 100 },
    { subject: '精确度', value: 88, fullMark: 100 },
    { subject: '泛化度', value: 76, fullMark: 100 },
    { subject: '简化度', value: 92, fullMark: 100 },
  ];

  const getComplianceChartData = () => {
    if (!complianceData) return [];
    return [
      { name: '合规案例', value: complianceData.compliant_cases },
      { name: '违规案例', value: complianceData.non_compliant_cases },
    ];
  };

  const getTotalCases = () => {
    if (complianceData) return complianceData.total_cases;
    return 500;
  };

  const getCompliantCases = () => {
    if (complianceData) return complianceData.compliant_cases;
    return 500;
  };

  const getNonCompliantCases = () => {
    if (complianceData) return complianceData.non_compliant_cases;
    return 0;
  };

  const getComplianceRate = () => {
    if (complianceData && complianceData.total_cases > 0) {
      return complianceData.compliance_rate;
    }
    return 100;
  };

  const violationColumns = [
    {
      title: '案例ID',
      dataIndex: 'case_id',
      key: 'case_id',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '违规规则',
      dataIndex: 'violations',
      key: 'violations',
      render: (violations: any[]) => (
        <div>
          {violations.map((v, idx) => (
            <Tag key={idx} color="red" style={{ marginBottom: 4 }}>
              {v.rule_name}
            </Tag>
          ))}
        </div>
      ),
    },
    {
      title: '详情',
      dataIndex: 'violations',
      key: 'details',
      render: (violations: any[]) => (
        <Text type="secondary" style={{ fontSize: '12px' }}>
          {violations.map((v) => v.details).join('; ')}
        </Text>
      ),
    },
  ];

  const CustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }: any) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 1.4;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text x={x} y={y} fill={name === '合规案例' ? '#52c41a' : '#ff4d4f'} textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central">
        {`${name} ${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div style={{ background: '#fff', minHeight: '100%' }}>
      {/* 页面头部 */}
      <Row gutter={[16, 16]} justify="space-between" align="middle" style={{ padding: '16px 24px', borderBottom: '1px solid #f0f0f0' }}>
        <Col>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SearchOutlined style={{ fontSize: '20px', color: '#1890ff' }} />
            <Title level={4} style={{ margin: 0 }}>一致性检查</Title>
          </div>
        </Col>
        <Col>
          <Button icon={<HistoryOutlined />}>
            检查历史
          </Button>
        </Col>
      </Row>

      {/* 选择区域 */}
      <Row gutter={[16, 16]} style={{ padding: '24px' }}>
        <Col span={24}>
          <Card size="small" style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}>
            <Row gutter={[16, 16]} align="middle">
              <Col flex="none">
                <Text>选择事件日志：</Text>
              </Col>
              <Col flex="200px">
                <Select
                  style={{ width: '100%' }}
                  placeholder="请选择事件日志"
                  value={selectedLogId}
                  onChange={(value) => setSelectedLogId(value)}
                  size="middle"
                >
                  {eventLogs.map((log) => (
                    <Option key={log.id} value={log.id}>
                      {log.name}
                    </Option>
                  ))}
                </Select>
              </Col>
              
              <Col flex="none">
                <Text>选择流程模型（可选）：</Text>
              </Col>
              <Col flex="200px">
                <Select
                  style={{ width: '100%' }}
                  placeholder="请选择流程模型"
                  value={selectedModelId || undefined}
                  onChange={(value) => setSelectedModelId(value)}
                  size="middle"
                  allowClear
                >
                  {processModels.map((model) => (
                    <Option key={model.id} value={model.id}>
                      {model.name}
                    </Option>
                  ))}
                </Select>
              </Col>
              
              <Col flex="none">
                <Text>使用自动发现的模型：</Text>
              </Col>
              <Col flex="200px">
                <Select
                  style={{ width: '100%' }}
                  placeholder="请选择模型"
                  defaultValue="auto"
                  size="middle"
                >
                  <Option value="auto">自动发现的模型</Option>
                </Select>
              </Col>
              
              <Col flex="none">
                <Button
                  type="primary"
                  icon={<PlayCircleOutlined />}
                  onClick={runConformanceCheck}
                  loading={loading}
                  size="middle"
                >
                  开始检查
                </Button>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>

      {/* 检查结果区域 */}
      {hasRunCheck ? (
        <div style={{ padding: '0 24px 24px' }}>
          {/* 统计卡片 */}
          <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
            <Col xs={12} sm={6}>
              <Card size="small" style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}>
                <Statistic
                  title="总案例数"
                  value={getTotalCases()}
                  prefix={<FileTextOutlined style={{ color: '#1890ff' }} />}
                />
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card size="small" style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}>
                <Statistic
                  title="合规案例"
                  value={getCompliantCases()}
                  valueStyle={{ color: '#52c41a' }}
                  prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
                />
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card size="small" style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}>
                <Statistic
                  title="违规案例"
                  value={getNonCompliantCases()}
                  valueStyle={{ color: '#ff4d4f' }}
                  prefix={<CloseCircleOutlined style={{ color: '#ff4d4f' }} />}
                />
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card size="small" style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}>
                <Statistic
                  title="合规率"
                  value={getComplianceRate()}
                  suffix="%"
                  valueStyle={{ color: getComplianceRate() >= 80 ? '#52c41a' : '#ff4d4f' }}
                />
              </Card>
            </Col>
          </Row>

          {/* 图表区域 */}
          <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
              <Card 
                title={
                  <Text strong>质量指标雷达图</Text>
                }
                size="small"
                style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
              >
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={qualityMetrics}>
                      <PolarGrid stroke="#e8e8e8" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#666', fontSize: 12 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#999', fontSize: 10 }} />
                      <Radar
                        name="指标值"
                        dataKey="value"
                        stroke="#1890ff"
                        fill="#1890ff"
                        fillOpacity={0.6}
                      />
                      <Tooltip formatter={(value: number) => [`${value}%`, '']} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card 
                title={
                  <Text strong>案例合规分布</Text>
                }
                size="small"
                style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
              >
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={getComplianceChartData()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={CustomLabel}
                        outerRadius={100}
                        innerRadius={60}
                        dataKey="value"
                      >
                        {getComplianceChartData().map((entry, index) => (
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
          </Row>

          {/* 违规案例列表 */}
          {complianceData?.violations && complianceData.violations.length > 0 && (
            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
              <Col span={24}>
                <Card 
                  title={
                    <Space>
                      <WarningOutlined style={{ color: '#faad14' }} />
                      <Text strong>违规案例详情</Text>
                    </Space>
                  }
                  size="small"
                  style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
                >
                  <Alert
                    message={`发现 ${complianceData.violations.length} 个违规案例`}
                    type="warning"
                    showIcon
                    style={{ marginBottom: 16 }}
                  />
                  <Table
                    columns={violationColumns}
                    dataSource={complianceData.violations}
                    rowKey="case_id"
                    pagination={{
                      pageSize: 10,
                      showTotal: (total) => `共 ${total} 条违规记录`,
                    }}
                    size="small"
                  />
                </Card>
              </Col>
            </Row>
          )}
        </div>
      ) : (
        // 未运行检查时的空状态
        <div style={{ padding: '60px 24px' }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <div>
                <Paragraph type="secondary" style={{ marginBottom: 16 }}>
                  请选择事件日志并点击"开始检查"按钮执行一致性检查
                </Paragraph>
                <Button
                  type="primary"
                  icon={<PlayCircleOutlined />}
                  onClick={runConformanceCheck}
                  loading={loading}
                  disabled={!selectedLogId}
                  size="large"
                >
                  开始检查
                </Button>
              </div>
            }
          />
        </div>
      )}
    </div>
  );
};

export default ConformanceChecking;
