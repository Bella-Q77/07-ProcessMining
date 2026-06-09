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
} from 'antd';
import {
  ClockCircleOutlined,
  BarChartOutlined,
  RiseOutlined,
  FallOutlined,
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
  HorizontalBarChart,
} from 'recharts';
import { getEventLogs, getPerformanceAnalysis } from '../services/api';
import type { EventLog, PerformanceAnalysis as PerformanceAnalysisType, ActivityWaitTime } from '../types';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

const COLORS = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16'];

const PerformanceAnalysis: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<PerformanceAnalysisType | null>(null);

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

  const getWaitTimeChartData = () => {
    if (!data?.activity_wait_times) return [];
    return data.activity_wait_times.slice(0, 8).map((item) => ({
      name: item.path,
      平均等待时间: parseFloat(item.mean.toFixed(2)),
      最大等待时间: parseFloat(item.max.toFixed(2)),
      最小等待时间: parseFloat(item.min.toFixed(2)),
    }));
  };

  const getActivityCountChartData = () => {
    if (!data?.activity_counts) return [];
    return Object.entries(data.activity_counts)
      .slice(0, 10)
      .map(([name, count]) => ({
        name,
        value: count,
      }));
  };

  const waitTimeColumns = [
    {
      title: '活动路径',
      dataIndex: 'path',
      key: 'path',
      width: 200,
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '最小等待时间',
      dataIndex: 'min',
      key: 'min',
      render: (val: number) => formatDuration(val),
    },
    {
      title: '最大等待时间',
      dataIndex: 'max',
      key: 'max',
      render: (val: number) => formatDuration(val),
    },
    {
      title: '平均等待时间',
      dataIndex: 'mean',
      key: 'mean',
      render: (val: number) => (
        <Text strong style={{ color: '#1890ff' }}>
          {formatDuration(val)}
        </Text>
      ),
    },
    {
      title: '中位数',
      dataIndex: 'median',
      key: 'median',
      render: (val: number) => formatDuration(val),
    },
    {
      title: '出现次数',
      dataIndex: 'count',
      key: 'count',
    },
  ];

  if (loading && !data) {
    return (
      <div className="loading-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
        <Spin size="large" />
        <div style={{ marginTop: '16px', color: '#666' }}>加载中...</div>
      </div>
    );
  }

  return (
    <div>
      <Card title="性能分析">
        <Row gutter={[16, 16]}>
          <Col span={24}>
            <Select
              style={{ width: 300 }}
              placeholder="请选择事件日志"
              value={selectedLogId}
              onChange={handleLogChange}
              options={eventLogs.map((log) => ({
                value: log.id,
                label: log.name,
              }))}
            />
          </Col>

          {data && (
            <>
              <Col span={24}>
                <Row gutter={[16, 16]}>
                  <Col xs={12} sm={6}>
                    <Card>
                      <Statistic
                        title="总案例数"
                        value={data.total_cases}
                        prefix={<BarChartOutlined />}
                      />
                    </Card>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Card>
                      <Statistic
                        title="最小案例耗时"
                        value={formatDuration(data.case_duration_statistics.min)}
                        valueStyle={{ fontSize: '16px' }}
                        prefix={<FallOutlined style={{ color: '#52c41a' }} />}
                      />
                    </Card>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Card>
                      <Statistic
                        title="平均案例耗时"
                        value={formatDuration(data.case_duration_statistics.mean)}
                        valueStyle={{ fontSize: '16px' }}
                        prefix={<ClockCircleOutlined style={{ color: '#1890ff' }} />}
                      />
                    </Card>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Card>
                      <Statistic
                        title="最大案例耗时"
                        value={formatDuration(data.case_duration_statistics.max)}
                        valueStyle={{ fontSize: '16px' }}
                        prefix={<RiseOutlined style={{ color: '#ff4d4f' }} />}
                      />
                    </Card>
                  </Col>
                </Row>
              </Col>

              <Col span={24}>
                <Card title="案例耗时统计">
                  <Descriptions bordered column={4} size="small">
                    <Descriptions.Item label="最小耗时">
                      {formatDuration(data.case_duration_statistics.min)}
                    </Descriptions.Item>
                    <Descriptions.Item label="最大耗时">
                      {formatDuration(data.case_duration_statistics.max)}
                    </Descriptions.Item>
                    <Descriptions.Item label="平均耗时">
                      <Text strong style={{ color: '#1890ff' }}>
                        {formatDuration(data.case_duration_statistics.mean)}
                      </Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="中位数">
                      {formatDuration(data.case_duration_statistics.median)}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              <Col span={24}>
                <Tabs defaultActiveKey="waitTime">
                  <TabPane tab="活动等待时间分析" key="waitTime">
                    <Row gutter={[16, 16]}>
                      <Col xs={24} lg={14}>
                        <Card title="等待时间分布图表" className="chart-container">
                          <div style={{ height: 350 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={getWaitTimeChartData()}
                                margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis
                                  dataKey="name"
                                  angle={-45}
                                  textAnchor="end"
                                  height={80}
                                  interval={0}
                                />
                                <YAxis label={{ value: '等待时间 (小时)', angle: -90, position: 'insideLeft' }} />
                                <Tooltip
                                  formatter={(value: number) => [`${value} 小时`, '']}
                                />
                                <Legend />
                                <Bar dataKey="平均等待时间" fill="#1890ff" />
                                <Bar dataKey="最大等待时间" fill="#ff4d4f" />
                                <Bar dataKey="最小等待时间" fill="#52c41a" />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>
                      </Col>
                      <Col xs={24} lg={10}>
                        <Card title="等待时间分布占比">
                          <div style={{ height: 350 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={getWaitTimeChartData()}
                                  cx="50%"
                                  cy="50%"
                                  labelLine={false}
                                  label={({ name, percent }) =>
                                    `${name}: ${(percent * 100).toFixed(0)}%`
                                  }
                                  outerRadius={100}
                                  fill="#8884d8"
                                  dataKey="平均等待时间"
                                >
                                  {getWaitTimeChartData().map((_, index) => (
                                    <Cell
                                      key={`cell-${index}`}
                                      fill={COLORS[index % COLORS.length]}
                                    />
                                  ))}
                                </Pie>
                                <Tooltip />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>
                      </Col>
                    </Row>
                    <Card title="活动等待时间详情" style={{ marginTop: 16 }}>
                      <Table
                        columns={waitTimeColumns}
                        dataSource={data.activity_wait_times}
                        rowKey="path"
                        pagination={{
                          pageSize: 10,
                          showTotal: (total) => `共 ${total} 条记录`,
                        }}
                        className="wait-time-table"
                      />
                    </Card>
                  </TabPane>

                  <TabPane tab="活动频率统计" key="frequency">
                    <Row gutter={[16, 16]}>
                      <Col xs={24} lg={14}>
                        <Card title="活动频率柱状图" className="chart-container">
                          <div style={{ height: 400 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={getActivityCountChartData()}
                                layout="vertical"
                                margin={{ top: 20, right: 30, left: 80, bottom: 5 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" />
                                <YAxis
                                  dataKey="name"
                                  type="category"
                                  width={80}
                                />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="value" fill="#1890ff" name="出现次数">
                                  {getActivityCountChartData().map((_, index) => (
                                    <Cell
                                      key={`cell-${index}`}
                                      fill={COLORS[index % COLORS.length]}
                                    />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>
                      </Col>
                      <Col xs={24} lg={10}>
                        <Card title="活动频率占比">
                          <div style={{ height: 400 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={getActivityCountChartData()}
                                  cx="50%"
                                  cy="50%"
                                  labelLine={false}
                                  label={({ name, percent, value }) =>
                                    `${name}: ${value}次 (${(percent * 100).toFixed(0)}%)`
                                  }
                                  outerRadius={120}
                                  fill="#8884d8"
                                  dataKey="value"
                                >
                                  {getActivityCountChartData().map((_, index) => (
                                    <Cell
                                      key={`cell-${index}`}
                                      fill={COLORS[index % COLORS.length]}
                                    />
                                  ))}
                                </Pie>
                                <Tooltip />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>
                      </Col>
                    </Row>
                    <Card title="活动频率详情" style={{ marginTop: 16 }}>
                      <Table
                        columns={[
                          {
                            title: '活动名称',
                            dataIndex: 'name',
                            key: 'name',
                            render: (text: string) => <Text strong>{text}</Text>,
                          },
                          {
                            title: '出现次数',
                            dataIndex: 'value',
                            key: 'value',
                            sorter: (a: any, b: any) => a.value - b.value,
                          },
                          {
                            title: '占比',
                            dataIndex: 'value',
                            key: 'percentage',
                            render: (val: number) => {
                              const total = Object.values(data.activity_counts).reduce(
                                (sum, count) => sum + count,
                                0
                              );
                              return (
                                <Tag color="blue">
                                  {total > 0 ? ((val / total) * 100).toFixed(2) : 0}%
                                </Tag>
                              );
                            },
                          },
                        ]}
                        dataSource={getActivityCountChartData()}
                        rowKey="name"
                        pagination={{
                          pageSize: 10,
                          showTotal: (total) => `共 ${total} 条记录`,
                        }}
                      />
                    </Card>
                  </TabPane>
                </Tabs>
              </Col>
            </>
          )}

          {!data && !loading && (
            <Col span={24}>
              <Card>
                <div style={{ textAlign: 'center', padding: '48px' }}>
                  <Text type="secondary">请选择事件日志以查看性能分析数据</Text>
                </div>
              </Card>
            </Col>
          )}
        </Row>
      </Card>
    </div>
  );
};

export default PerformanceAnalysis;
