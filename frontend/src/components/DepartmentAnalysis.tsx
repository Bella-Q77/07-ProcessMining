import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Select, Table, Descriptions, message, Spin, Tag, Typography } from 'antd';
import { ApartmentOutlined } from '@ant-design/icons';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { getEventLogs, getDepartmentAnalysis } from '../services/api';
import type { EventLog, DepartmentAnalysis as DepartmentAnalysisType, DepartmentCase, DepartmentAmount } from '../types';

const { Text } = Typography;

const COLORS = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16'];

const DepartmentAnalysis: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<DepartmentAnalysisType | null>(null);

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
        loadDepartmentData(logs[0].id);
      }
    } catch (error) {
      message.error('加载事件日志列表失败');
    } finally {
      setLoading(false);
    }
  };

  const loadDepartmentData = async (logId: number) => {
    setLoading(true);
    try {
      const result = await getDepartmentAnalysis(logId);
      setData(result);
    } catch (error) {
      message.error('加载部门分析数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleLogChange = (logId: number) => {
    setSelectedLogId(logId);
    loadDepartmentData(logId);
  };

  const getCaseChartData = () => {
    if (!data?.department_cases) return [];
    return data.department_cases.slice(0, 10).map((dept) => ({
      name: dept.department || '未知',
      case_count: dept.case_count,
    }));
  };

  const getAmountChartData = () => {
    if (!data?.department_amounts) return [];
    return data.department_amounts.slice(0, 10).map((dept) => ({
      name: dept.department || '未知',
      total_amount: parseFloat(dept.total_amount.toFixed(2)),
      avg_amount: parseFloat(dept.avg_amount.toFixed(2)),
    }));
  };

  const caseColumns = [
    {
      title: '部门名称',
      dataIndex: 'department',
      key: 'department',
      render: (text: string) => (
        <Text strong>{text || '未知部门'}</Text>
      ),
    },
    {
      title: '处理案例数',
      dataIndex: 'case_count',
      key: 'case_count',
      sorter: (a: DepartmentCase, b: DepartmentCase) => a.case_count - b.case_count,
    },
  ];

  const amountColumns = [
    {
      title: '部门名称',
      dataIndex: 'department',
      key: 'department',
      render: (text: string) => (
        <Text strong>{text || '未知部门'}</Text>
      ),
    },
    {
      title: '总金额',
      dataIndex: 'total_amount',
      key: 'total_amount',
      render: (val: number) => (
        <Text strong style={{ color: '#faad14' }}>
          ¥{val.toFixed(2)}
        </Text>
      ),
      sorter: (a: DepartmentAmount, b: DepartmentAmount) => a.total_amount - b.total_amount,
    },
    {
      title: '平均金额',
      dataIndex: 'avg_amount',
      key: 'avg_amount',
      render: (val: number) => <Text>¥{val.toFixed(2)}</Text>,
      sorter: (a: DepartmentAmount, b: DepartmentAmount) => a.avg_amount - b.avg_amount,
    },
    {
      title: '最小金额',
      dataIndex: 'min_amount',
      key: 'min_amount',
      render: (val: number) => <Text>¥{val.toFixed(2)}</Text>,
    },
    {
      title: '最大金额',
      dataIndex: 'max_amount',
      key: 'max_amount',
      render: (val: number) => <Text>¥{val.toFixed(2)}</Text>,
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
      <Card title="部门分析" extra={<ApartmentOutlined style={{ fontSize: '20px' }} />}>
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
              <Col xs={12} sm={6}>
                <Card>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="部门总数">
                      <Text style={{ fontSize: '24px', fontWeight: 'bold', color: '#1890ff' }}>
                        {data.department_cases.length}
                      </Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="总处理案例">
                      <Text style={{ fontSize: '24px', fontWeight: 'bold', color: '#52c41a' }}>
                        {data.department_cases.reduce((sum, d) => sum + d.case_count, 0)}
                      </Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="总制单金额">
                      <Text style={{ fontSize: '24px', fontWeight: 'bold', color: '#faad14' }}>
                        ¥
                        {data.department_amounts
                          .reduce((sum, d) => sum + d.total_amount, 0)
                          .toFixed(2)}
                      </Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="最活跃部门">
                      <Tag color="purple">
                        {data.department_cases.length > 0
                          ? data.department_cases.reduce((max, d) =>
                              d.case_count > max.case_count ? d : max
                            ).department || '未知'
                          : '无'}
                      </Tag>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              <Col xs={24} lg={12}>
                <Card title="部门案例数分布" className="chart-container">
                  <div style={{ height: 350 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={getCaseChartData()}
                        margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="name"
                          angle={-45}
                          textAnchor="end"
                          height={80}
                        />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="case_count" fill="#1890ff" name="案例数">
                          {getCaseChartData().map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </Col>

              {data.department_amounts.length > 0 && (
                <Col xs={24} lg={12}>
                  <Card title="部门金额分布" className="chart-container">
                    <div style={{ height: 350 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={getAmountChartData()}
                          margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis
                            dataKey="name"
                            angle={-45}
                            textAnchor="end"
                            height={80}
                          />
                          <YAxis />
                          <Tooltip formatter={(value: number) => [`¥${value.toFixed(2)}`, '']} />
                          <Legend />
                          <Bar dataKey="total_amount" fill="#faad14" name="总金额" />
                          <Bar dataKey="avg_amount" fill="#52c41a" name="平均金额" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </Col>
              )}

              <Col span={24}>
                <Card title="部门案例统计">
                  <Table
                    columns={caseColumns}
                    dataSource={data.department_cases}
                    rowKey="department"
                    pagination={{
                      pageSize: 10,
                      showTotal: (total) => `共 ${total} 条记录`,
                    }}
                  />
                </Card>
              </Col>

              {data.department_amounts.length > 0 && (
                <Col span={24}>
                  <Card title="部门金额统计（制单金额）">
                    <Table
                      columns={amountColumns}
                      dataSource={data.department_amounts}
                      rowKey="department"
                      pagination={{
                        pageSize: 10,
                        showTotal: (total) => `共 ${total} 条记录`,
                      }}
                    />
                  </Card>
                </Col>
              )}

              {data.department_activity_distribution &&
                Object.keys(data.department_activity_distribution).length > 0 && (
                  <Col span={24}>
                    <Card title="部门-活动分布详情">
                      <Table
                        columns={[
                          {
                            title: '部门名称',
                            dataIndex: 'department',
                            key: 'department',
                            render: (text: string) => (
                              <Text strong>{text || '未知部门'}</Text>
                            ),
                          },
                          {
                            title: '活动分布',
                            dataIndex: 'activities',
                            key: 'activities',
                            render: (activities: Record<string, number>) => (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                {Object.entries(activities).map(([activity, count], index) => (
                                  <Tag key={index} color={COLORS[index % COLORS.length]}>
                                    {activity}: {count}
                                  </Tag>
                                ))}
                              </div>
                            ),
                          },
                        ]}
                        dataSource={Object.entries(data.department_activity_distribution).map(
                          ([department, activities]) => ({
                            department,
                            activities,
                          })
                        )}
                        rowKey="department"
                        pagination={{
                          pageSize: 10,
                          showTotal: (total) => `共 ${total} 条记录`,
                        }}
                      />
                    </Card>
                  </Col>
                )}
            </>
          )}

          {!data && !loading && (
            <Col span={24}>
              <Card>
                <div style={{ textAlign: 'center', padding: '48px' }}>
                  <Text type="secondary">请选择事件日志以查看部门分析数据</Text>
                </div>
              </Card>
            </Col>
          )}
        </Row>
      </Card>
    </div>
  );
};

export default DepartmentAnalysis;
