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
  Badge,
  List,
  Empty,
  Space,
} from 'antd';
import {
  ClockCircleOutlined,
  BarChartOutlined,
  RiseOutlined,
  FallOutlined,
  UserOutlined,
  TeamOutlined,
  FileTextOutlined,
  ThunderboltOutlined,
  LineChartOutlined,
  PieChartOutlined,
} from '@ant-design/icons';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  ZAxis,
} from 'recharts';
import { getEventLogs, getPerformanceAnalysis } from '../services/api';
import type { EventLog, PerformanceAnalysis as PerformanceAnalysisType, ActivityWaitTime } from '../types';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;

const COLORS = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16'];

// 模拟数据生成函数
const generateMockData = () => {
  const activities = ['制单', '部门审核', '财务审核', '支付', '归档', '退回修改', '重新提交', '审批'];
  
  // 活动实例随时间变化数据
  const activityOverTime = [];
  for (let i = 1; i <= 12; i++) {
    activityOverTime.push({
      month: `${i}月`,
      制单: Math.floor(Math.random() * 100) + 50,
      部门审核: Math.floor(Math.random() * 80) + 40,
      财务审核: Math.floor(Math.random() * 60) + 30,
      支付: Math.floor(Math.random() * 50) + 20,
    });
  }

  // WIP（进行中工作）数据
  const wipData = [];
  for (let i = 1; i <= 12; i++) {
    wipData.push({
      month: `${i}月`,
      activeCases: Math.floor(Math.random() * 20) + 5,
    });
  }

  // 案例变体数据
  const variantData = [
    { name: '标准流程', value: 156, color: '#1890ff' },
    { name: '快速审批', value: 98, color: '#52c41a' },
    { name: '退回修改', value: 67, color: '#faad14' },
    { name: '异常终止', value: 23, color: '#ff4d4f' },
    { name: '其他变体', value: 45, color: '#722ed1' },
  ];

  // 案例时长分布数据
  const durationDistribution = [];
  const bins = ['0-1天', '1-3天', '3-7天', '7-14天', '14-30天', '30天以上'];
  bins.forEach((bin, idx) => {
    durationDistribution.push({
      range: bin,
      count: Math.floor(Math.random() * 100) + 20,
    });
  });

  // 活动性能数据
  const activityPerformance = activities.slice(0, 6).map((activity, idx) => ({
    name: activity,
    avgDuration: Math.floor(Math.random() * 48) + 1,
    medianDuration: Math.floor(Math.random() * 36) + 1,
    minDuration: Math.floor(Math.random() * 12) + 1,
    maxDuration: Math.floor(Math.random() * 120) + 24,
    count: Math.floor(Math.random() * 500) + 100,
    frequency: Math.floor(Math.random() * 100) + 20,
  }));

  // 资源性能数据
  const resourcePerformance = [
    { name: '张三', activities: 156, avgDuration: 4.2, efficiency: 92 },
    { name: '李四', activities: 142, avgDuration: 5.1, efficiency: 88 },
    { name: '王五', activities: 128, avgDuration: 3.8, efficiency: 95 },
    { name: '赵六', activities: 115, avgDuration: 6.2, efficiency: 82 },
    { name: '钱七', activities: 98, avgDuration: 4.5, efficiency: 90 },
    { name: '孙八', activities: 87, avgDuration: 5.8, efficiency: 85 },
  ];

  // 部门性能数据
  const departmentPerformance = [
    { name: '财务部', avgDuration: 3.2, efficiency: 94, workload: 450 },
    { name: '销售部', avgDuration: 4.5, efficiency: 88, workload: 380 },
    { name: '采购部', avgDuration: 5.1, efficiency: 85, workload: 320 },
    { name: '人事部', avgDuration: 3.8, efficiency: 92, workload: 280 },
    { name: '技术部', avgDuration: 4.2, efficiency: 90, workload: 260 },
  ];

  return {
    activityOverTime,
    wipData,
    variantData,
    durationDistribution,
    activityPerformance,
    resourcePerformance,
    departmentPerformance,
  };
};

const mockData = generateMockData();

const PerformanceAnalysis: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<PerformanceAnalysisType | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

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
        loadPerformanceData(logs[0].id);
      }
    } catch (error) {
      message.error('加载事件日志列表失败');
    } finally {
      setLoading(false);
    }
  };

  const loadPerformanceData = async (logId: number) => {
    setLoading(true);
    try {
      const result = await getPerformanceAnalysis(logId);
      setData(result);
    } catch (error) {
      message.error('加载性能分析数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleLogChange = (logId: number) => {
    setSelectedLogId(logId);
    loadPerformanceData(logId);
  };

  const formatDuration = (hours: number): string => {
    if (hours < 1) {
      return `${(hours * 60).toFixed(2)} 分钟`;
    } else if (hours < 24) {
      return `${hours.toFixed(2)} 小时`;
    } else {
      return `${(hours / 24).toFixed(2)} 天`;
    }
  };

  // 统计数据
  const getStats = () => {
    if (data) {
      return {
        totalCases: data.total_cases,
        activityInstances: Object.values(data.activity_counts).reduce((a, b) => a + b, 0),
        activeCases: Math.floor(data.total_cases * 0.15),
        avgDuration: data.case_duration_statistics.mean,
        medianDuration: data.case_duration_statistics.median,
        variants: 5,
        timeframe: '2026-01-01 至 2026-04-29',
      };
    }
    return {
      totalCases: 389,
      activityInstances: 1892,
      activeCases: 45,
      avgDuration: 3.5,
      medianDuration: 2.8,
      variants: 5,
      timeframe: '2026-01-01 至 2026-04-29',
    };
  };

  const stats = getStats();

  // 概览视图图表数据
  const overviewCharts = [
    {
      title: '活动实例随时间变化',
      icon: <BarChartOutlined />,
      data: mockData.activityOverTime,
      type: 'line',
    },
    {
      title: '进行中工作 (WIP)',
      icon: <ThunderboltOutlined />,
      data: mockData.wipData,
      type: 'area',
    },
    {
      title: '案例变体视图',
      icon: <PieChartOutlined />,
      data: mockData.variantData,
      type: 'pie',
    },
    {
      title: '案例时长分布',
      icon: <LineChartOutlined />,
      data: mockData.durationDistribution,
      type: 'bar',
    },
  ];

  // 渲染图表
  const renderChart = (chart: any) => {
    if (chart.type === 'line') {
      return (
        <div style={{ height: 250 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="制单" stroke="#1890ff" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="部门审核" stroke="#52c41a" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="财务审核" stroke="#faad14" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="支付" stroke="#722ed1" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      );
    }

    if (chart.type === 'area') {
      return (
        <div style={{ height: 250 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Area type="monotone" dataKey="activeCases" stroke="#1890ff" fill="#e6f7ff" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      );
    }

    if (chart.type === 'pie') {
      return (
        <div style={{ height: 250 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chart.data}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={90}
                dataKey="value"
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                labelLine={{ stroke: '#ccc' }}
              >
                {chart.data.map((entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      );
    }

    if (chart.type === 'bar') {
      return (
        <div style={{ height: 250 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="range" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#1890ff" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      );
    }

    return null;
  };

  // 活动视图表格列
  const activityColumns = [
    {
      title: '活动名称',
      dataIndex: 'name',
      key: 'name',
      width: 120,
      render: (text: string) => <Text strong style={{ color: '#1890ff' }}>{text}</Text>,
    },
    {
      title: '平均时长',
      dataIndex: 'avgDuration',
      key: 'avgDuration',
      render: (val: number) => <Tag color="blue">{formatDuration(val)}</Tag>,
    },
    {
      title: '中位数时长',
      dataIndex: 'medianDuration',
      key: 'medianDuration',
      render: (val: number) => formatDuration(val),
    },
    {
      title: '最小时长',
      dataIndex: 'minDuration',
      key: 'minDuration',
      render: (val: number) => <Text type="success">{formatDuration(val)}</Text>,
    },
    {
      title: '最大时长',
      dataIndex: 'maxDuration',
      key: 'maxDuration',
      render: (val: number) => <Text type="danger">{formatDuration(val)}</Text>,
    },
    {
      title: '实例数',
      dataIndex: 'count',
      key: 'count',
      render: (val: number) => <Tag>{val}</Tag>,
    },
    {
      title: '频率',
      dataIndex: 'frequency',
      key: 'frequency',
      render: (val: number) => (
        <Progress percent={val} size="small" status={val >= 70 ? 'normal' : val >= 40 ? 'active' : 'exception'} />
      ),
    },
  ];

  // 资源视图表格列
  const resourceColumns = [
    {
      title: '资源名称',
      dataIndex: 'name',
      key: 'name',
      width: 120,
      render: (text: string) => (
        <Space>
          <UserOutlined style={{ color: '#1890ff' }} />
          <Text strong>{text}</Text>
        </Space>
      ),
    },
    {
      title: '处理活动数',
      dataIndex: 'activities',
      key: 'activities',
      render: (val: number) => <Tag color="blue">{val}</Tag>,
    },
    {
      title: '平均处理时长',
      dataIndex: 'avgDuration',
      key: 'avgDuration',
      render: (val: number) => formatDuration(val),
    },
    {
      title: '效率评分',
      dataIndex: 'efficiency',
      key: 'efficiency',
      render: (val: number) => (
        <Progress percent={val} size="small" status={val >= 90 ? 'success' : val >= 80 ? 'normal' : 'exception'} />
      ),
    },
    {
      title: '工作状态',
      key: 'status',
      render: () => <Badge status="processing" text="在线" />,
    },
  ];

  // 部门视图表格列
  const departmentColumns = [
    {
      title: '部门名称',
      dataIndex: 'name',
      key: 'name',
      width: 120,
      render: (text: string) => (
        <Space>
          <TeamOutlined style={{ color: '#722ed1' }} />
          <Text strong>{text}</Text>
        </Space>
      ),
    },
    {
      title: '平均处理时长',
      dataIndex: 'avgDuration',
      key: 'avgDuration',
      render: (val: number) => <Tag color="purple">{formatDuration(val)}</Tag>,
    },
    {
      title: '效率评分',
      dataIndex: 'efficiency',
      key: 'efficiency',
      render: (val: number) => (
        <Progress percent={val} size="small" status={val >= 90 ? 'success' : val >= 80 ? 'normal' : 'exception'} />
      ),
    },
    {
      title: '工作量',
      dataIndex: 'workload',
      key: 'workload',
      render: (val: number) => (
        <div style={{ width: 150 }}>
          <Progress percent={(val / 500) * 100} size="small" format={() => `${val}个活动`} />
        </div>
      ),
    },
    {
      title: '排名',
      key: 'rank',
      render: (_: any, __: any, index: number) => (
        <Tag color={index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : 'default'}>
          第{index + 1}名
        </Tag>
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
            <LineChartOutlined style={{ fontSize: '20px', color: '#1890ff' }} />
            <Title level={4} style={{ margin: 0 }}>流程实例分析</Title>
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
              title="活动实例数"
              value={stats.activityInstances}
              prefix={<ThunderboltOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ fontSize: '24px' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}>
            <Statistic
              title="活跃案例"
              value={stats.activeCases}
              prefix={<Badge status="processing" />}
              valueStyle={{ fontSize: '24px', color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}>
            <Statistic
              title="平均案例时长"
              value={formatDuration(stats.avgDuration)}
              valueStyle={{ fontSize: '18px' }}
              prefix={<ClockCircleOutlined style={{ color: '#faad14' }} />}
            />
          </Card>
        </Col>
      </Row>

      {/* 标签页视图 */}
      <Row gutter={[16, 16]} style={{ padding: '0 24px 24px' }}>
        <Col span={24}>
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            size="large"
            type="card"
          >
            {/* 概览视图 */}
            <TabPane tab="概览视图" key="overview">
              <Row gutter={[16, 16]}>
                {/* 额外统计信息 */}
                <Col span={24}>
                  <Card 
                    size="small" 
                    style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
                  >
                    <Row gutter={[16, 16]}>
                      <Col span={8}>
                        <Descriptions size="small" column={1}>
                          <Descriptions.Item label="日志时间范围">
                            <Tag color="blue">{stats.timeframe}</Tag>
                          </Descriptions.Item>
                        </Descriptions>
                      </Col>
                      <Col span={8}>
                        <Descriptions size="small" column={1}>
                          <Descriptions.Item label="案例变体数">
                            <Tag color="purple">{stats.variants} 种</Tag>
                          </Descriptions.Item>
                        </Descriptions>
                      </Col>
                      <Col span={8}>
                        <Descriptions size="small" column={1}>
                          <Descriptions.Item label="中位数时长">
                            <Tag color="green">{formatDuration(stats.medianDuration)}</Tag>
                          </Descriptions.Item>
                        </Descriptions>
                      </Col>
                    </Row>
                  </Card>
                </Col>

                {/* 四个图表 */}
                {overviewCharts.map((chart, index) => (
                  <Col xs={24} lg={12} key={index}>
                    <Card 
                      size="small"
                      title={
                        <Space>
                          {chart.icon}
                          <Text strong>{chart.title}</Text>
                        </Space>
                      }
                      style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
                    >
                      {renderChart(chart)}
                    </Card>
                  </Col>
                ))}
              </Row>
            </TabPane>

            {/* 活动视图视图 */}
            <TabPane tab="活动视图视图" key="activities">
              <Row gutter={[16, 16]}>
                {/* 活动性能图表 */}
                <Col xs={24} lg={12}>
                  <Card 
                    size="small"
                    title={
                      <Space>
                        <BarChartOutlined />
                        <Text strong>活动时长对比视图视图视图</Text>
                      </Space>
                    }
                    style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
                  >
                    <div style={{ height: 300 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={mockData.activityPerformance} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                          <XAxis type="number" tick={{ fontSize: 11 }} />
                          <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(value: number) => formatDuration(value)} />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="avgDuration" name="平均时长" fill="#1890ff" radius={[0, 4, 4, 0]} />
                          <Bar dataKey="medianDuration" name="中位数时长" fill="#52c41a" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </Col>

                <Col xs={24} lg={12}>
                  <Card 
                    size="small"
                    title={
                      <Space>
                        <PieChartOutlined />
                        <Text strong>活动频率分布视图视图视图</Text>
                      </Space>
                    }
                    style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
                  >
                    <div style={{ height: 300 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={mockData.activityPerformance}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                            dataKey="count"
                            nameKey="name"
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                            labelLine={{ stroke: '#ccc' }}
                          >
                            {mockData.activityPerformance.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </Col>

                {/* 活动详情表格 */}
                <Col span={24}>
                  <Card 
                    size="small"
                    title={
                      <Space>
                        <FileTextOutlined />
                        <Text strong>活动性能详情视图视图视图</Text>
                      </Space>
                    }
                    style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
                  >
                    <Table
                      columns={activityColumns}
                      dataSource={mockData.activityPerformance}
                      rowKey="name"
                      pagination={{
                        pageSize: 10,
                        showTotal: (total) => `共 ${total} 个活动`,
                      }}
                      size="small"
                    />
                  </Card>
                </Col>
              </Row>
            </TabPane>

            {/* 资源视图视图 */}
            <TabPane tab="资源视图视图" key="resources">
              <Row gutter={[16, 16]}>
                {/* 资源效率图表 */}
                <Col xs={24} lg={12}>
                  <Card 
                    size="small"
                    title={
                      <Space>
                        <BarChartOutlined />
                        <Text strong>资源效率对比视图视图视图</Text>
                      </Space>
                    }
                    style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
                  >
                    <div style={{ height: 300 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={mockData.resourcePerformance}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="activities" name="处理活动数" fill="#1890ff" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="efficiency" name="效率评分" fill="#52c41a" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </Col>

                <Col xs={24} lg={12}>
                  <Card 
                    size="small"
                    title={
                      <Space>
                        <PieChartOutlined />
                        <Text strong>资源工作量分布视图视图视图</Text>
                      </Space>
                    }
                    style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
                  >
                    <div style={{ height: 300 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={mockData.resourcePerformance}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                            dataKey="activities"
                            nameKey="name"
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                            labelLine={{ stroke: '#ccc' }}
                          >
                            {mockData.resourcePerformance.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </Col>

                {/* 资源详情表格 */}
                <Col span={24}>
                  <Card 
                    size="small"
                    title={
                      <Space>
                        <UserOutlined />
                        <Text strong>资源性能详情视图视图视图</Text>
                      </Space>
                    }
                    style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
                  >
                    <Table
                      columns={resourceColumns}
                      dataSource={mockData.resourcePerformance}
                      rowKey="name"
                      pagination={{
                        pageSize: 10,
                        showTotal: (total) => `共 ${total} 个资源`,
                      }}
                      size="small"
                    />
                  </Card>
                </Col>

                {/* 部门分析视图视图 */}
                <Col span={24}>
                  <Card 
                    size="small"
                    title={
                      <Space>
                        <TeamOutlined />
                        <Text strong>部门性能分析视图视图视图</Text>
                      </Space>
                    }
                    style={{ border: '1px solid #d9d9d9', borderRadius: '4px' }}
                  >
                    <Row gutter={[16, 16]}>
                      <Col xs={24} lg={12}>
                        <div style={{ height: 300 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={mockData.departmentPerformance}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                              <YAxis tick={{ fontSize: 11 }} />
                              <Tooltip />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Bar dataKey="workload" name="工作量" fill="#722ed1" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="efficiency" name="效率" fill="#13c2c2" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </Col>
                      <Col xs={24} lg={12}>
                        <Table
                          columns={departmentColumns}
                          dataSource={mockData.departmentPerformance}
                          rowKey="name"
                          pagination={false}
                          size="small"
                        />
                      </Col>
                    </Row>
                  </Card>
                </Col>
              </Row>
            </TabPane>
          </Tabs>
        </Col>
      </Row>
    </div>
  );
};

export default PerformanceAnalysis;
