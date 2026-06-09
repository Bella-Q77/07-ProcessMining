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
  Tag,
  Typography,
  List,
  Progress,
  Empty,
  Badge,
  Collapse,
  Space,
  Divider,
  Tooltip,
  Button,
} from 'antd';
import {
  ForkOutlined,
  BarChartOutlined,
  PieChartOutlined,
  FileTextOutlined,
  ClockCircleOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  AreaChart,
  Area,
  LineChart,
  Line,
} from 'recharts';
import { getEventLogs, getVariants } from '../services/api';
import type { EventLog, VariantsAnalysis as VariantsAnalysisType, Variant } from '../types';

const { Title, Text, Paragraph } = Typography;
const { Panel } = Collapse;

const COLORS = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16'];

// 模拟数据生成
const generateMockVariantData = () => {
  const activities = ['制单', '部门审核', '财务审核', '支付', '归档', '退回修改', '重新提交', '审批'];
  
  const variants = [
    {
      id: 1,
      name: '标准流程',
      variant: ['制单', '部门审核', '财务审核', '支付', '归档'],
      case_count: 156,
      percentage: 40.1,
      avg_duration: 3.2,
      min_duration: 1.5,
      max_duration: 8.6,
      status: 'normal',
    },
    {
      id: 2,
      name: '快速审批',
      variant: ['制单', '部门审核', '支付', '归档'],
      case_count: 98,
      percentage: 25.2,
      avg_duration: 2.1,
      min_duration: 0.8,
      max_duration: 5.2,
      status: 'fast',
    },
    {
      id: 3,
      name: '退回修改流程',
      variant: ['制单', '部门审核', '退回修改', '重新提交', '部门审核', '财务审核', '支付', '归档'],
      case_count: 67,
      percentage: 17.2,
      avg_duration: 6.8,
      min_duration: 3.2,
      max_duration: 15.4,
      status: 'slow',
    },
    {
      id: 4,
      name: '异常终止',
      variant: ['制单', '部门审核', '财务审核', '异常终止'],
      case_count: 23,
      percentage: 5.9,
      avg_duration: 1.8,
      min_duration: 0.5,
      max_duration: 4.2,
      status: 'exception',
    },
    {
      id: 5,
      name: '多级审批流程',
      variant: ['制单', '部门审核', '财务审核', '审批', '支付', '归档'],
      case_count: 45,
      percentage: 11.6,
      avg_duration: 4.5,
      min_duration: 2.1,
      max_duration: 12.3,
      status: 'normal',
    },
  ];

  // 变体趋势数据
  const trendData = [];
  for (let i = 1; i <= 12; i++) {
    trendData.push({
      month: `${i}月`,
      标准流程: Math.floor(Math.random() * 50) + 30,
      快速审批: Math.floor(Math.random() * 40) + 20,
      退回修改: Math.floor(Math.random() * 20) + 10,
    });
  }

  // 时长分布数据
  const durationDistribution = [];
  const bins = ['0-1天', '1-3天', '3-7天', '7-14天', '14-30天', '30天以上'];
  bins.forEach((bin, idx) => {
    durationDistribution.push({
      range: bin,
      count: Math.floor(Math.random() * 80) + 20,
      standard: Math.floor(Math.random() * 40) + 10,
      fast: Math.floor(Math.random() * 30) + 5,
      slow: Math.floor(Math.random() * 20) + 5,
    });
  });

  return {
    variants,
    trendData,
    durationDistribution,
  };
};

const mockVariantData = generateMockVariantData();

const VariantsAnalysis: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<VariantsAnalysisType | null>(null);
  const [activeVariant, setActiveVariant] = useState<number | null>(null);

  useEffect(() => {
    loadEventLogs();
  }, []);

  const loadEventLogs = async () => {
    setLoading(true);
    try {
      const logs = await getEventLogs();
      setEventLogs(logs);
      if (logs.length > 0) {
        setSelectedLogId(logs[0].id);
        loadVariantsData(logs[0].id);
      }
    } catch (error) {
      message.error('加载事件日志列表失败');
    } finally {
      setLoading(false);
    }
  };

  const loadVariantsData = async (logId: number) => {
    setLoading(true);
    try {
      const result = await getVariants(logId);
      setData(result);
    } catch (error) {
      message.error('加载流程变体分析数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleLogChange = (logId: number) => {
    setSelectedLogId(logId);
    loadVariantsData(logId);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'fast':
        return <Badge status="success" text="快速" />;
      case 'slow':
        return <Badge status="warning" text="较慢" />;
      case 'exception':
        return <Badge status="error" text="异常" />;
      default:
        return <Badge status="processing" text="正常" />;
    }
  };

  const formatDuration = (hours: number): string => {
    if (hours < 1) {
      return `${(hours * 60).toFixed(1)} 分钟`;
    } else if (hours < 24) {
      return `${hours.toFixed(1)} 小时`;
    } else {
      return `${(hours / 24).toFixed(1)} 天`;
    }
  };

  // 获取统计数据
  const getStats = () => {
    if (data) {
      return {
        totalVariants: data.total_variants,
        totalCases: data.total_cases,
        avgVariantLength: data.variants.length > 0
          ? (data.variants.reduce((sum, v) => sum + v.variant.length, 0) / data.variants.length).toFixed(1)
          : '0',
        topVariantPercentage: data.variants.length > 0 ? data.variants[0].percentage.toFixed(1) : '0',
      };
    }
    return {
      totalVariants: mockVariantData.variants.length,
      totalCases: mockVariantData.variants.reduce((sum, v) => sum + v.case_count, 0),
      avgVariantLength: '5.2',
      topVariantPercentage: mockVariantData.variants[0].percentage.toFixed(1),
    };
  };

  const stats = getStats();

  // 渲染变体路径
  const renderVariantPath = (variant: string[], highlightDeviation?: boolean) => {
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '2px' }}>
        {variant.map((activity, index) => (
          <React.Fragment key={index}>
            <Tag 
              color={
                activity === '退回修改' || activity === '异常终止' || activity === '重新提交'
                  ? 'red' 
                  : activity === '审批'
                    ? 'purple'
                    : 'blue'
              }
            >
              {activity}
            </Tag>
            {index < variant.length - 1 && (
              <Text type="secondary" style={{ fontSize: '12px' }}>
                →
              </Text>
            )}
          </React.Fragment>
        ))}
      </div>
    );
  };

  // 获取饼图数据
  const getPieData = () => {
    return mockVariantData.variants.map((v, idx) => ({
      name: v.name,
      value: v.case_count,
      color: COLORS[idx % COLORS.length],
    }));
  };

  // 表格列
  const columns = [
    {
      title: '变体编号',
      key: 'index',
      width: 100,
      render: (_: unknown, __: unknown, index: number) => (
        <Tag color="blue" style={{ fontWeight: 'bold' }}>
          #{index + 1}
        </Tag>
      ),
    },
    {
      title: '变体名称',
      dataIndex: 'name',
      key: 'name',
      width: 140,
      render: (text: string, record: any) => (
        <Space>
          <Text strong>{text}</Text>
          {getStatusBadge(record.status)}
        </Space>
      ),
    },
    {
      title: '活动路径',
      key: 'variant',
      width: 400,
      render: (record: any) => renderVariantPath(record.variant),
    },
    {
      title: '案例数',
      dataIndex: 'case_count',
      key: 'case_count',
      width: 100,
      sorter: (a: any, b: any) => a.case_count - b.case_count,
      render: (val: number) => (
        <Text strong style={{ color: '#1890ff' }}>{val}</Text>
      ),
    },
    {
      title: '占比',
      dataIndex: 'percentage',
      key: 'percentage',
      width: 120,
      render: (val: number) => (
        <div>
          <Progress 
            percent={val} 
            size="small" 
            status={val > 20 ? 'success' : val > 10 ? 'normal' : 'exception'}
            format={() => `${val.toFixed(1)}%`}
          />
        </div>
      ),
      sorter: (a: any, b: any) => a.percentage - b.percentage,
    },
    {
      title: '平均时长',
      dataIndex: 'avg_duration',
      key: 'avg_duration',
      width: 120,
      render: (val: number) => (
        <Space>
          <ClockCircleOutlined style={{ color: '#faad14' }} />
          <Text>{formatDuration(val)}</Text>
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: any) => (
        <Tooltip title="查看详情">
          <Button 
            type="link" 
            icon={<EyeOutlined />}
            onClick={() => setActiveVariant(activeVariant === record.id ? null : record.id)}
          >
            详情
          </Button>
        </Tooltip>
      ),
    },
  ];

  if (loading && !data) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
        <Spin size="large" />
        <div style={{ marginTop: '16px', color: '#666' }}>加载中...</div>
      </div>
    );
  }

  return (
    <div style={{ background: '#fff', minHeight: '100%' }}>
      {/* 页面头部 */}
      <Row gutter={[16, 16]} justify="space-between" align="middle" style={{ padding: '16px 24px', borderBottom: '1px solid #f0f0f0' }}>
        <Col>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ForkOutlined style={{ fontSize: '20px', color: '#722ed1' }} />
            <Title level={4} style={{ margin: 0 }}>样本案例分析</Title>
          </div>
        </Col>
        <Col>
          <Select
            style={{ width: 280 }}
            placeholder="请选择事件日志"
            value={selectedLogId}
            onChange={handleLogChange}
            options={eventLogs.map((log) => ({
              value: log.id,
              label: log.name,
            }))}
            size="middle"
          />
        </Col>
      </Row>

      {/* 统计卡片区域 */}
      <Row gutter={[16, 16]} style={{ padding: '24px', background: '#fafafa' }}>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}>
            <Statistic
              title="总变体数"
              value={stats.totalVariants}
              prefix={<ForkOutlined style={{ color: '#722ed1' }} />}
              valueStyle={{ fontSize: '24px' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}>
            <Statistic
              title="总案例数"
              value={stats.totalCases}
              prefix={<FileTextOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ fontSize: '24px' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}>
            <Statistic
              title="平均变体长度"
              value={stats.avgVariantLength}
              suffix="个活动"
              prefix={<BarChartOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ fontSize: '24px' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}>
            <Statistic
              title="主流变体占比"
              value={stats.topVariantPercentage}
              suffix="%"
              prefix={<PieChartOutlined style={{ color: '#faad14' }} />}
              valueStyle={{ fontSize: '24px' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 图表区域 */}
      <Row gutter={[16, 16]} style={{ padding: '0 24px 24px' }}>
        {/* 饼图 - 变体分布 */}
        <Col xs={24} lg={8}>
          <Card 
            size="small"
            title={
              <Space>
                <PieChartOutlined />
                <Text strong>案例变体分布</Text>
              </Space>
            }
            style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
          >
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={getPieData()}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={90}
                    dataKey="value"
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    labelLine={{ stroke: '#ccc' }}
                  >
                    {getPieData().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <Divider style={{ margin: '12px 0' }} />
            <List
              size="small"
              dataSource={mockVariantData.variants.slice(0, 3)}
              renderItem={(item, idx) => (
                <List.Item>
                  <Row justify="space-between" style={{ width: '100%' }}>
                    <Col>
                      <Space>
                        <Badge color={COLORS[idx % COLORS.length]} />
                        <Text>{item.name}</Text>
                      </Space>
                    </Col>
                    <Col>
                      <Text strong>{item.case_count} 例 ({item.percentage.toFixed(1)}%)</Text>
                    </Col>
                  </Row>
                </List.Item>
              )}
            />
          </Card>
        </Col>

        {/* 柱状图 - 案例数分布 */}
        <Col xs={24} lg={8}>
          <Card 
            size="small"
            title={
              <Space>
                <BarChartOutlined />
                <Text strong>变体案例数分布</Text>
              </Space>
            }
            style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
          >
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mockVariantData.variants}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <RechartsTooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="case_count" name="案例数" fill="#1890ff" radius={[4, 4, 0, 0]}>
                    {mockVariantData.variants.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <Divider style={{ margin: '12px 0' }} />
            <Descriptions size="small" column={2}>
              <Descriptions.Item label="最大变体">
                <Tag color="blue">{mockVariantData.variants[0].name}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="最小变体">
                <Tag color="default">{mockVariantData.variants[mockVariantData.variants.length - 1].name}</Tag>
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        {/* 趋势图 */}
        <Col xs={24} lg={8}>
          <Card 
            size="small"
            title={
              <Space>
                <EyeOutlined />
                <Text strong>变体趋势变化</Text>
              </Space>
            }
            style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
          >
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockVariantData.trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <RechartsTooltip />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Area type="monotone" dataKey="标准流程" stroke="#1890ff" fill="#e6f7ff" strokeWidth={2} />
                  <Area type="monotone" dataKey="快速审批" stroke="#52c41a" fill="#f6ffed" strokeWidth={2} />
                  <Area type="monotone" dataKey="退回修改" stroke="#faad14" fill="#fffbe6" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <Divider style={{ margin: '12px 0' }} />
            <Row gutter={[8, 8]}>
              <Col span={12}>
                <Card size="small" style={{ background: '#f6ffed' }}>
                  <Statistic
                    title="上升趋势"
                    value={2}
                    prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
                  />
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small" style={{ background: '#fff1f0' }}>
                  <Statistic
                    title="下降趋势"
                    value={1}
                    prefix={<CloseCircleOutlined style={{ color: '#ff4d4f' }} />}
                  />
                </Card>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>

      {/* 变体详情表格 */}
      <Row gutter={[16, 16]} style={{ padding: '0 24px 24px' }}>
        <Col span={24}>
          <Card 
            size="small"
            title={
              <Space>
                <FileTextOutlined />
                <Text strong>变体详情列表</Text>
              </Space>
            }
            extra={
              <Space>
                <Tag color="green">
                  <CheckCircleOutlined /> 正常: {mockVariantData.variants.filter(v => v.status === 'normal' || v.status === 'fast').length}
                </Tag>
                <Tag color="orange">
                  <WarningOutlined /> 较慢: {mockVariantData.variants.filter(v => v.status === 'slow').length}
                </Tag>
                <Tag color="red">
                  <CloseCircleOutlined /> 异常: {mockVariantData.variants.filter(v => v.status === 'exception').length}
                </Tag>
              </Space>
            }
            style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
          >
            <Table
              columns={columns}
              dataSource={mockVariantData.variants}
              rowKey="id"
              pagination={{
                pageSize: 10,
                showTotal: (total) => `共 ${total} 个变体`,
              }}
              size="small"
              expandable={{
                expandedRowRender: (record) => (
                  <Card size="small" style={{ background: '#fafafa', margin: '8px 0' }}>
                    <Row gutter={[16, 16]}>
                      <Col xs={24} lg={12}>
                        <Descriptions title="活动路径详情" column={1} size="small" bordered>
                          <Descriptions.Item label="完整路径">
                            {renderVariantPath(record.variant)}
                          </Descriptions.Item>
                          <Descriptions.Item label="路径长度">
                            <Tag color="blue">{record.variant.length} 个活动</Tag>
                          </Descriptions.Item>
                          <Descriptions.Item label="是否有返工">
                            {record.variant.includes('退回修改') || record.variant.includes('重新提交') 
                              ? <Tag color="red">是</Tag> 
                              : <Tag color="green">否</Tag>
                            }
                          </Descriptions.Item>
                        </Descriptions>
                      </Col>
                      <Col xs={24} lg={12}>
                        <Descriptions title="性能指标详情" column={1} size="small" bordered>
                          <Descriptions.Item label="最小时长">
                            <Text type="success">{formatDuration(record.min_duration)}</Text>
                          </Descriptions.Item>
                          <Descriptions.Item label="平均时长">
                            <Text strong>{formatDuration(record.avg_duration)}</Text>
                          </Descriptions.Item>
                          <Descriptions.Item label="最大时长">
                            <Text type="danger">{formatDuration(record.max_duration)}</Text>
                          </Descriptions.Item>
                          <Descriptions.Item label="案例分布">
                            <Progress 
                              percent={record.percentage} 
                              size="small"
                              format={() => `${record.case_count} 例 (${record.percentage.toFixed(1)}%)`}
                            />
                          </Descriptions.Item>
                        </Descriptions>
                      </Col>
                    </Row>
                  </Card>
                ),
                rowExpandable: (record) => true,
              }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default VariantsAnalysis;
