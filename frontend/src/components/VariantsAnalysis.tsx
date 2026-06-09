import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Select, Table, Descriptions, message, Spin, Tag, Typography, List } from 'antd';
import { ForkOutlined } from '@ant-design/icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { getEventLogs, getVariants } from '../services/api';
import type { EventLog, VariantsAnalysis as VariantsAnalysisType, Variant } from '../types';

const { Title, Text } = Typography;

const COLORS = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16'];

const VariantsAnalysis: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<VariantsAnalysisType | null>(null);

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

  const getChartData = () => {
    if (!data?.variants) return [];
    return data.variants.slice(0, 10).map((variant, index) => ({
      name: `变体 ${index + 1}`,
      case_count: variant.case_count,
      percentage: parseFloat(variant.percentage.toFixed(2)),
      activities: variant.variant.length,
    }));
  };

  const renderVariantPath = (variant: string[]) => {
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px' }}>
        {variant.map((activity, index) => (
          <React.Fragment key={index}>
            <Tag color="blue">{activity}</Tag>
            {index < variant.length - 1 && <Text type="secondary">→</Text>}
          </React.Fragment>
        ))}
      </div>
    );
  };

  const columns = [
    {
      title: '变体编号',
      key: 'index',
      width: 100,
      render: (_: unknown, __: unknown, index: number) => (
        <Tag color="blue">{index + 1}</Tag>
      ),
    },
    {
      title: '活动路径',
      key: 'variant',
      width: 500,
      render: (record: Variant) => renderVariantPath(record.variant),
    },
    {
      title: '案例数',
      dataIndex: 'case_count',
      key: 'case_count',
      sorter: (a: Variant, b: Variant) => a.case_count - b.case_count,
    },
    {
      title: '占比',
      dataIndex: 'percentage',
      key: 'percentage',
      render: (val: number) => (
        <Tag color={val > 20 ? 'green' : val > 10 ? 'orange' : 'default'}>
          {val.toFixed(2)}%
        </Tag>
      ),
      sorter: (a: Variant, b: Variant) => a.percentage - b.percentage,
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
      <Card title="流程变体分析" extra={<ForkOutlined style={{ fontSize: '20px' }} />}>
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
                    <Descriptions.Item label="总变体数">
                      <Text style={{ fontSize: '24px', fontWeight: 'bold', color: '#1890ff' }}>
                        {data.total_variants}
                      </Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="总案例数">
                      <Text style={{ fontSize: '24px', fontWeight: 'bold', color: '#52c41a' }}>
                        {data.total_cases}
                      </Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="平均变体长度">
                      <Text style={{ fontSize: '24px', fontWeight: 'bold', color: '#faad14' }}>
                        {data.variants.length > 0
                          ? (
                              data.variants.reduce((sum, v) => sum + v.variant.length, 0) /
                              data.variants.length
                            ).toFixed(1)
                          : 0}
                      </Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="主流变体占比">
                      <Text style={{ fontSize: '24px', fontWeight: 'bold', color: '#722ed1' }}>
                        {data.variants.length > 0 ? data.variants[0].percentage.toFixed(2) : 0}%
                      </Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              <Col xs={24} lg={14}>
                <Card title="变体案例数分布" className="chart-container">
                  <div style={{ height: 350 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={getChartData()}
                        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="case_count" fill="#1890ff" name="案例数">
                          {getChartData().map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </Col>

              <Col xs={24} lg={10}>
                <Card title="主流变体详情">
                  <List
                    dataSource={data.variants.slice(0, 5)}
                    renderItem={(variant, index) => (
                      <List.Item>
                        <Card size="small" style={{ width: '100%' }}>
                          <Row justify="space-between" align="middle">
                            <Col>
                              <Tag color="blue" style={{ marginBottom: 8 }}>
                                变体 {index + 1}
                              </Tag>
                              <div style={{ marginBottom: 8 }}>
                                {renderVariantPath(variant.variant)}
                              </div>
                            </Col>
                            <Col>
                              <div style={{ textAlign: 'right' }}>
                                <div>
                                  <Text strong style={{ fontSize: '18px', color: '#1890ff' }}>
                                    {variant.case_count}
                                  </Text>
                                  <Text type="secondary" style={{ marginLeft: 4 }}>
                                    案例
                                  </Text>
                                </div>
                                <div>
                                  <Tag color={variant.percentage > 20 ? 'green' : 'orange'}>
                                    {variant.percentage.toFixed(2)}%
                                  </Tag>
                                </div>
                              </div>
                            </Col>
                          </Row>
                        </Card>
                      </List.Item>
                    )}
                  />
                </Card>
              </Col>

              <Col span={24}>
                <Card title="变体详情列表">
                  <Table
                    columns={columns}
                    dataSource={data.variants}
                    rowKey={(_, index) => index.toString()}
                    pagination={{
                      pageSize: 10,
                      showTotal: (total) => `共 ${total} 条记录`,
                    }}
                  />
                </Card>
              </Col>
            </>
          )}

          {!data && !loading && (
            <Col span={24}>
              <Card>
                <div style={{ textAlign: 'center', padding: '48px' }}>
                  <Text type="secondary">请选择事件日志以查看流程变体分析数据</Text>
                </div>
              </Card>
            </Col>
          )}
        </Row>
      </Card>
    </div>
  );
};

export default VariantsAnalysis;
