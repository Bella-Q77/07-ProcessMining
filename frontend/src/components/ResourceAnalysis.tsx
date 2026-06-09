import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Select, Table, Descriptions, message, Spin, Tag, Typography } from 'antd';
import { TeamOutlined } from '@ant-design/icons';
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
import { getEventLogs, getResourceAnalysis } from '../services/api';
import type { EventLog, ResourceAnalysis as ResourceAnalysisType, ResourceStat } from '../types';

const { Text } = Typography;

const COLORS = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16'];

const ResourceAnalysis: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ResourceAnalysisType | null>(null);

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
        loadResourceData(logs[0].id);
      }
    } catch (error) {
      message.error('加载事件日志列表失败');
    } finally {
      setLoading(false);
    }
  };

  const loadResourceData = async (logId: number) => {
    setLoading(true);
    try {
      const result = await getResourceAnalysis(logId);
      setData(result);
    } catch (error) {
      message.error('加载资源分析数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleLogChange = (logId: number) => {
    setSelectedLogId(logId);
    loadResourceData(logId);
  };

  const getChartData = () => {
    if (!data?.resource_statistics) return [];
    return data.resource_statistics.slice(0, 10).map((stat) => ({
      name: stat.org_resource || '未知',
      case_count: stat.case_count,
      activity_count: stat.activity_count,
    }));
  };

  const columns = [
    {
      title: '资源名称',
      dataIndex: 'org_resource',
      key: 'org_resource',
      render: (text: string) => (
        <Text strong>{text || '未知资源'}</Text>
      ),
    },
    {
      title: '处理案例数',
      dataIndex: 'case_count',
      key: 'case_count',
      sorter: (a: ResourceStat, b: ResourceStat) => a.case_count - b.case_count,
    },
    {
      title: '执行活动数',
      dataIndex: 'activity_count',
      key: 'activity_count',
      sorter: (a: ResourceStat, b: ResourceStat) => a.activity_count - b.activity_count,
    },
    {
      title: '平均活动数/案例',
      key: 'avg_activity',
      render: (record: ResourceStat) => (
        <Tag color="blue">
          {record.case_count > 0 ? (record.activity_count / record.case_count).toFixed(2) : 0}
        </Tag>
      ),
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
      <Card title="资源分析" extra={<TeamOutlined style={{ fontSize: '20px' }} />}>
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
                    <Descriptions.Item label="资源总数">
                      <Text style={{ fontSize: '24px', fontWeight: 'bold', color: '#1890ff' }}>
                        {data.resource_statistics.length}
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
                        {data.resource_statistics.reduce((sum, r) => sum + r.case_count, 0)}
                      </Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="总执行活动">
                      <Text style={{ fontSize: '24px', fontWeight: 'bold', color: '#faad14' }}>
                        {data.resource_statistics.reduce((sum, r) => sum + r.activity_count, 0)}
                      </Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="最活跃资源">
                      <Tag color="purple">
                        {data.resource_statistics.length > 0
                          ? data.resource_statistics.reduce((max, r) =>
                              r.activity_count > max.activity_count ? r : max
                            ).org_resource || '未知'
                          : '无'}
                      </Tag>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              <Col span={24}>
                <Card title="资源工作负载对比" className="chart-container">
                  <div style={{ height: 400 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={getChartData()}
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
                        <Bar dataKey="case_count" fill="#1890ff" name="处理案例数" />
                        <Bar dataKey="activity_count" fill="#52c41a" name="执行活动数" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </Col>

              <Col span={24}>
                <Card title="资源统计详情">
                  <Table
                    columns={columns}
                    dataSource={data.resource_statistics}
                    rowKey="org_resource"
                    pagination={{
                      pageSize: 10,
                      showTotal: (total) => `共 ${total} 条记录`,
                    }}
                  />
                </Card>
              </Col>

              {data.resource_activity_distribution &&
                Object.keys(data.resource_activity_distribution).length > 0 && (
                  <Col span={24}>
                    <Card title="资源-活动分布详情">
                      <Table
                        columns={[
                          {
                            title: '资源名称',
                            dataIndex: 'resource',
                            key: 'resource',
                            render: (text: string) => (
                              <Text strong>{text || '未知资源'}</Text>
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
                        dataSource={Object.entries(data.resource_activity_distribution).map(
                          ([resource, activities]) => ({
                            resource,
                            activities,
                          })
                        )}
                        rowKey="resource"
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
                  <Text type="secondary">请选择事件日志以查看资源分析数据</Text>
                </div>
              </Card>
            </Col>
          )}
        </Row>
      </Card>
    </div>
  );
};

export default ResourceAnalysis;
