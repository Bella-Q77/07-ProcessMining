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
  Empty,
  Badge,
} from 'antd';
import {
  TeamOutlined,
  UserOutlined,
  BarChartOutlined,
  PieChartOutlined,
  SafetyOutlined,
  WarningOutlined,
  SearchOutlined,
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
} from 'recharts';
import {
  getEventLogs,
  getCollaborationNetwork,
  getRoleIdentification,
  getWorkDistribution,
  getSocialNetworkAnalysis,
} from '../services/api';
import type {
  EventLog,
  CollaborationNetwork,
  RoleIdentification,
  WorkDistribution,
  SocialNetworkAnalysis,
  ResourceNode,
  CollaborationEdge,
  RoleSummary,
  ResourceWorkload,
} from '../types';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;

const COLORS = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96'];

const SocialNetworkAnalysis: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [networkData, setNetworkData] = useState<CollaborationNetwork | null>(null);
  const [roleData, setRoleData] = useState<RoleIdentification | null>(null);
  const [workDistribution, setWorkDistribution] = useState<WorkDistribution | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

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

  const loadCollaborationNetwork = async () => {
    if (!selectedLogId) {
      message.warning('请先选择事件日志');
      return;
    }

    setLoading(true);
    try {
      const result = await getCollaborationNetwork(selectedLogId);
      setNetworkData(result);
      message.success('资源协作网络加载完成');
    } catch (error: any) {
      message.error(`加载失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const loadRoleIdentification = async () => {
    if (!selectedLogId) {
      message.warning('请先选择事件日志');
      return;
    }

    setLoading(true);
    try {
      const result = await getRoleIdentification(selectedLogId);
      setRoleData(result);
      message.success('角色识别完成');
    } catch (error: any) {
      message.error(`识别失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const loadWorkDistribution = async () => {
    if (!selectedLogId) {
      message.warning('请先选择事件日志');
      return;
    }

    setLoading(true);
    try {
      const result = await getWorkDistribution(selectedLogId);
      setWorkDistribution(result);
      message.success('工作分配分析完成');
    } catch (error: any) {
      message.error(`分析失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const loadAllSocialNetworkData = async () => {
    if (!selectedLogId) {
      message.warning('请先选择事件日志');
      return;
    }

    setLoading(true);
    try {
      const result = await getSocialNetworkAnalysis(selectedLogId);
      setNetworkData(result.collaboration_network);
      setRoleData(result.role_identification);
      setWorkDistribution(result.work_distribution);
      message.success('社会网络分析完成');
    } catch (error: any) {
      message.error(`分析失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const workloadChartData = () => {
    if (!workDistribution?.resource_workload) return [];
    return workDistribution.resource_workload
      .slice(0, 10)
      .map((r) => ({
        name: r.org_resource || '未知',
        case_count: r.case_count,
        activity_count: r.activity_count,
      }));
  };

  const roleDistributionData = () => {
    if (!roleData?.roles) return [];
    return roleData.roles.map((role) => ({
      name: role.role,
      value: role.member_count,
    }));
  };

  const getGiniStatus = (gini: number) => {
    if (gini < 0.2) return { color: '#52c41a', status: '非常平均' };
    if (gini < 0.3) return { color: '#1890ff', status: '相对平均' };
    if (gini < 0.4) return { color: '#faad14', status: '比较合理' };
    if (gini < 0.5) return { color: '#ff4d4f', status: '差距较大' };
    return { color: '#f5222d', status: '差距悬殊' };
  };

  const resourceColumns = [
    {
      title: '资源名称',
      dataIndex: 'org_resource',
      key: 'org_resource',
      render: (text: string) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <UserOutlined style={{ color: '#1890ff' }} />
          <Text strong>{text || '未知资源'}</Text>
        </div>
      ),
    },
    {
      title: '处理案例数',
      dataIndex: 'case_count',
      key: 'case_count',
      sorter: (a: ResourceWorkload, b: ResourceWorkload) => a.case_count - b.case_count,
    },
    {
      title: '执行活动数',
      dataIndex: 'activity_count',
      key: 'activity_count',
      sorter: (a: ResourceWorkload, b: ResourceWorkload) => a.activity_count - b.activity_count,
    },
    {
      title: '平均活动数/案例',
      key: 'avg_activity',
      render: (_, record: ResourceWorkload) => (
        <Tag color="blue">
          {record.case_count > 0 ? (record.activity_count / record.case_count).toFixed(2) : 0}
        </Tag>
      ),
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
      <Card title="社会网络分析">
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
              <Row gutter={[16, 16]} align="middle" justify="space-between">
                <Col>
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
                </Col>
                <Col>
                  <Button
                    type="primary"
                    icon={<SearchOutlined />}
                    onClick={loadAllSocialNetworkData}
                    loading={loading}
                    size="large"
                  >
                    执行社会网络分析
                  </Button>
                </Col>
              </Row>
            </Card>
          </Col>

          {networkData || roleData || workDistribution ? (
            <>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="资源总数"
                    value={networkData?.statistics?.total_resources || roleData?.roles?.length || 0}
                    prefix={<TeamOutlined style={{ color: '#1890ff' }} />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="角色数"
                    value={roleData?.total_roles || 0}
                    prefix={<UserOutlined style={{ color: '#52c41a' }} />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="协作关系数"
                    value={networkData?.statistics?.total_collaborations || 0}
                    prefix={<SafetyOutlined style={{ color: '#722ed1' }} />}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card>
                  <Statistic
                    title="工作量平衡度"
                    value={workDistribution?.workload_balance?.interpretation || '-'}
                    valueStyle={{ 
                      fontSize: '16px',
                      color: workDistribution?.workload_balance 
                        ? getGiniStatus(workDistribution.workload_balance.gini_coefficient).color 
                        : undefined 
                    }}
                  />
                </Card>
              </Col>

              <Col span={24}>
                <Tabs activeKey={activeTab} onChange={setActiveTab}>
                  <TabPane
                    tab={
                      <span>
                        <PieChartOutlined /> 概览
                      </span>
                    }
                    key="overview"
                  >
                    <Row gutter={[16, 16]}>
                      <Col xs={24} lg={8}>
                        <Card title="角色分布">
                          {roleData?.roles && roleData.roles.length > 0 ? (
                            <div style={{ height: 300 }}>
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie
                                    data={roleDistributionData()}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) =>
                                      `${name}: ${(percent * 100).toFixed(0)}%`
                                    }
                                    outerRadius={100}
                                    dataKey="value"
                                  >
                                    {roleDistributionData().map((_, index) => (
                                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                  </Pie>
                                  <Tooltip />
                                  <Legend />
                                </PieChart>
                              </ResponsiveContainer>
                            </div>
                          ) : (
                            <Empty description="暂无角色数据" />
                          )}
                        </Card>
                      </Col>
                      <Col xs={24} lg={8}>
                        <Card title="资源工作量">
                          {workDistribution?.resource_workload && workDistribution.resource_workload.length > 0 ? (
                            <div style={{ height: 300 }}>
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                  data={workloadChartData()}
                                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                                  layout="vertical"
                                >
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis type="number" />
                                  <YAxis dataKey="name" type="category" width={80} />
                                  <Tooltip />
                                  <Legend />
                                  <Bar dataKey="case_count" fill="#1890ff" name="处理案例数" />
                                  <Bar dataKey="activity_count" fill="#52c41a" name="执行活动数" />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          ) : (
                            <Empty description="暂无工作量数据" />
                          )}
                        </Card>
                      </Col>
                      <Col xs={24} lg={8}>
                        <Card title="工作量平衡分析">
                          {workDistribution?.workload_balance ? (
                            <div>
                              <Descriptions bordered column={1} size="small">
                                <Descriptions.Item label="基尼系数">
                                  <Text
                                    strong
                                    style={{ color: getGiniStatus(workDistribution.workload_balance.gini_coefficient).color }}
                                  >
                                    {workDistribution.workload_balance.gini_coefficient.toFixed(3)}
                                  </Text>
                                </Descriptions.Item>
                                <Descriptions.Item label="评估结果">
                                  <Tag
                                    color={
                                      getGiniStatus(workDistribution.workload_balance.gini_coefficient).color === '#52c41a' ? 'green' :
                                      getGiniStatus(workDistribution.workload_balance.gini_coefficient).color === '#1890ff' ? 'blue' :
                                      getGiniStatus(workDistribution.workload_balance.gini_coefficient).color === '#faad14' ? 'orange' : 'red'
                                    }
                                  >
                                    {getGiniStatus(workDistribution.workload_balance.gini_coefficient).status}
                                  </Tag>
                                </Descriptions.Item>
                              </Descriptions>

                              <Divider />

                              <Alert
                                message="基尼系数说明"
                                description={
                                  <div>
                                    <List size="small">
                                      <List.Item><Tag color="green">0.0 - 0.2</Tag> 非常平均</List.Item>
                                      <List.Item><Tag color="blue">0.2 - 0.3</Tag> 相对平均</List.Item>
                                      <List.Item><Tag color="orange">0.3 - 0.4</Tag> 比较合理</List.Item>
                                      <List.Item><Tag color="red">0.4 - 0.5</Tag> 差距较大</List.Item>
                                      <List.Item><Tag color="red">0.5+</Tag> 差距悬殊</List.Item>
                                    </List>
                                  </div>
                                }
                                type="info"
                                showIcon
                              />
                            </div>
                          ) : (
                            <Empty description="暂无平衡分析数据" />
                          )}
                        </Card>
                      </Col>

                      <Col xs={24} lg={12}>
                        <Card title="最佳表现资源">
                          {workDistribution?.top_performers && workDistribution.top_performers.length > 0 ? (
                            <List
                              dataSource={workDistribution.top_performers}
                              renderItem={(item, index) => (
                                <List.Item>
                                  <Row gutter={[16, 16]} align="middle" style={{ width: '100%' }}>
                                    <Col flex="none">
                                      <Badge count={index + 1} style={{ backgroundColor: index === 0 ? '#faad14' : index === 1 ? '#c0c0c0' : '#cd7f32' }} />
                                    </Col>
                                    <Col flex="auto">
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <UserOutlined style={{ color: '#1890ff' }} />
                                        <Text strong>{item.org_resource || '未知'}</Text>
                                      </div>
                                    </Col>
                                    <Col flex="none">
                                      <Tag color="blue">处理 {item.case_count} 个案例</Tag>
                                      <Tag color="green">执行 {item.activity_count} 个活动</Tag>
                                    </Col>
                                  </Row>
                                </List.Item>
                              )}
                            />
                          ) : (
                            <Empty description="暂无数据" />
                          )}
                        </Card>
                      </Col>
                      <Col xs={24} lg={12}>
                        <Card title="最不活跃资源">
                          {workDistribution?.least_active && workDistribution.least_active.length > 0 ? (
                            <List
                              dataSource={workDistribution.least_active}
                              renderItem={(item) => (
                                <List.Item>
                                  <Row gutter={[16, 16]} align="middle" style={{ width: '100%' }}>
                                    <Col flex="auto">
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <UserOutlined style={{ color: '#666' }} />
                                        <Text>{item.org_resource || '未知'}</Text>
                                      </div>
                                    </Col>
                                    <Col flex="none">
                                      <Tag color="default">处理 {item.case_count} 个案例</Tag>
                                      <Tag color="default">执行 {item.activity_count} 个活动</Tag>
                                    </Col>
                                  </Row>
                                </List.Item>
                              )}
                            />
                          ) : (
                            <Empty description="暂无数据" />
                          )}
                        </Card>
                      </Col>
                    </Row>
                  </TabPane>

                  <TabPane
                    tab={
                      <span>
                        <TeamOutlined /> 协作网络
                      </span>
                    }
                    key="network"
                  >
                    <Row gutter={[16, 16]}>
                      <Col span={24}>
                        <Card title="资源协作网络统计">
                          {networkData?.network?.nodes ? (
                            <div>
                              <Alert
                                message="协作网络信息"
                                description={
                                  <div>
                                    <Text>资源总数：</Text>
                                    <Tag color="blue">{networkData.statistics?.total_resources || 0}</Tag>
                                    <Text style={{ marginLeft: 16 }}>协作关系数：</Text>
                                    <Tag color="green">{networkData.statistics?.total_collaborations || 0}</Tag>
                                    <Text style={{ marginLeft: 16 }}>平均协作数：</Text>
                                    <Tag color="orange">{networkData.statistics?.avg_collaborations_per_resource || 0}</Tag>
                                  </div>
                                }
                                type="info"
                                showIcon
                                style={{ marginBottom: 16 }}
                              />

                              <Card title="资源节点详情" size="small">
                                <Table
                                  columns={[
                                    {
                                      title: '资源名称',
                                      dataIndex: 'name',
                                      key: 'name',
                                      render: (text: string) => (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                          <UserOutlined style={{ color: '#1890ff' }} />
                                          <Text strong>{text}</Text>
                                        </div>
                                      ),
                                    },
                                    {
                                      title: '所属部门',
                                      dataIndex: 'department',
                                      key: 'department',
                                      render: (text: string) => <Tag color="blue">{text || '未知'}</Tag>,
                                    },
                                    {
                                      title: '总活动数',
                                      dataIndex: 'total_activities',
                                      key: 'total_activities',
                                    },
                                    {
                                      title: '协作数',
                                      dataIndex: 'collaboration_count',
                                      key: 'collaboration_count',
                                    },
                                    {
                                      title: '主要活动',
                                      dataIndex: 'top_activities',
                                      key: 'top_activities',
                                      render: (activities: string[]) => (
                                        <div>
                                          {activities.map((act, idx) => (
                                            <Tag key={idx} color="green" style={{ margin: 2 }}>
                                              {act}
                                            </Tag>
                                          ))}
                                        </div>
                                      ),
                                    },
                                  ]}
                                  dataSource={networkData.network.nodes}
                                  rowKey="id"
                                  pagination={{
                                    pageSize: 10,
                                    showTotal: (total) => `共 ${total} 个资源`,
                                  }}
                                  size="small"
                                />
                              </Card>

                              {networkData.network.edges && networkData.network.edges.length > 0 && (
                                <Card title="协作关系详情" size="small" style={{ marginTop: 16 }}>
                                  <Table
                                    columns={[
                                      {
                                        title: '源资源',
                                        dataIndex: 'source',
                                        key: 'source',
                                        render: (text: string) => <Text strong>{text}</Text>,
                                      },
                                      {
                                        title: '目标资源',
                                        dataIndex: 'target',
                                        key: 'target',
                                        render: (text: string) => <Text strong>{text}</Text>,
                                      },
                                      {
                                        title: '协作次数',
                                        dataIndex: 'weight',
                                        key: 'weight',
                                        render: (weight: number) => <Tag color="blue">{weight}</Tag>,
                                      },
                                      {
                                        title: '跨部门协作',
                                        key: 'cross_department',
                                        render: (_, record: CollaborationEdge) => (
                                          record.source_department !== record.target_department ? (
                                            <Tag color="red">是</Tag>
                                          ) : (
                                            <Tag color="green">否</Tag>
                                          )
                                        ),
                                      },
                                    ]}
                                    dataSource={networkData.network.edges.slice(0, 20)}
                                    rowKey={(_, index) => index.toString()}
                                    pagination={{
                                      pageSize: 10,
                                      showTotal: (total) => `共 ${total} 条协作关系`,
                                    }}
                                    size="small"
                                  />
                                </Card>
                              )}
                            </div>
                          ) : (
                            <div style={{ textAlign: 'center', padding: '48px' }}>
                              <Empty description="暂无协作网络数据" />
                              <Button
                                type="primary"
                                icon={<SearchOutlined />}
                                onClick={loadCollaborationNetwork}
                                loading={loading}
                                style={{ marginTop: 16 }}
                              >
                                加载协作网络
                              </Button>
                            </div>
                          )}
                        </Card>
                      </Col>
                    </Row>
                  </TabPane>

                  <TabPane
                    tab={
                      <span>
                        <UserOutlined /> 角色识别
                      </span>
                    }
                    key="roles"
                  >
                    <Row gutter={[16, 16]}>
                      <Col span={24}>
                        <Card title="角色识别结果">
                          {roleData?.roles && roleData.roles.length > 0 ? (
                            <div>
                              <Alert
                                message="活动-角色映射关系"
                                description={
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                    {Object.entries(roleData.activity_role_mapping || {}).map(([activity, role], idx) => (
                                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                        <Tag color="blue">{activity}</Tag>
                                        <Text type="secondary">→</Text>
                                        <Tag color="green">{role}</Tag>
                                      </div>
                                    ))}
                                  </div>
                                }
                                type="info"
                                showIcon
                                style={{ marginBottom: 16 }}
                              />

                              <Row gutter={[16, 16]}>
                                {roleData.roles.map((role, index) => (
                                  <Col xs={24} md={12} key={index}>
                                    <Card
                                      title={
                                        <span>
                                          <UserOutlined style={{ color: COLORS[index % COLORS.length] }} /> {role.role}
                                        </span>
                                      }
                                      size="small"
                                    >
                                      <Descriptions bordered column={2} size="small">
                                        <Descriptions.Item label="成员数">
                                          <Tag color={COLORS[index % COLORS.length]}>{role.member_count}</Tag>
                                        </Descriptions.Item>
                                        <Descriptions.Item label="总活动数">
                                          <Text strong>{role.total_activities}</Text>
                                        </Descriptions.Item>
                                      </Descriptions>

                                      <Divider />

                                      <Text strong>负责活动：</Text>
                                      <div style={{ marginTop: 8, marginBottom: 16 }}>
                                        {role.activities.map((act, idx) => (
                                          <Tag key={idx} color={COLORS[index % COLORS.length]} style={{ margin: 2 }}>
                                            {act}
                                          </Tag>
                                        ))}
                                      </div>

                                      <Text strong>成员列表：</Text>
                                      <List
                                        size="small"
                                        dataSource={role.members}
                                        renderItem={(member) => (
                                          <List.Item>
                                            <Row gutter={[16, 16]} align="middle" style={{ width: '100%' }}>
                                              <Col flex="auto">
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                  <UserOutlined style={{ color: COLORS[index % COLORS.length] }} />
                                                  <Text strong>{member.resource}</Text>
                                                </div>
                                              </Col>
                                              <Col flex="none">
                                                <Tag color={COLORS[index % COLORS.length]}>
                                                  {member.total_activities} 个活动
                                                </Tag>
                                              </Col>
                                            </Row>
                                          </List.Item>
                                        )}
                                      />
                                    </Card>
                                  </Col>
                                ))}
                              </Row>
                            </div>
                          ) : (
                            <div style={{ textAlign: 'center', padding: '48px' }}>
                              <Empty description="暂无角色识别数据" />
                              <Button
                                type="primary"
                                icon={<SearchOutlined />}
                                onClick={loadRoleIdentification}
                                loading={loading}
                                style={{ marginTop: 16 }}
                              >
                                执行角色识别
                              </Button>
                            </div>
                          )}
                        </Card>
                      </Col>
                    </Row>
                  </TabPane>

                  <TabPane
                    tab={
                      <span>
                        <BarChartOutlined /> 工作分配
                      </span>
                    }
                    key="workload"
                  >
                    <Row gutter={[16, 16]}>
                      <Col span={24}>
                        <Card title="工作分配分析">
                          {workDistribution?.resource_workload && workDistribution.resource_workload.length > 0 ? (
                            <div>
                              <Alert
                                message="工作量平衡分析"
                                description={
                                  <div>
                                    <Text>基尼系数：</Text>
                                    <Text
                                      strong
                                      style={{ color: getGiniStatus(workDistribution.workload_balance?.gini_coefficient || 0).color }}
                                    >
                                      {workDistribution.workload_balance?.gini_coefficient.toFixed(3) || 0}
                                    </Text>
                                    <Text style={{ marginLeft: 16 }}>评估结果：</Text>
                                    <Tag
                                      color={
                                        getGiniStatus(workDistribution.workload_balance?.gini_coefficient || 0).color === '#52c41a' ? 'green' :
                                        getGiniStatus(workDistribution.workload_balance?.gini_coefficient || 0).color === '#1890ff' ? 'blue' :
                                        getGiniStatus(workDistribution.workload_balance?.gini_coefficient || 0).color === '#faad14' ? 'orange' : 'red'
                                      }
                                    >
                                      {getGiniStatus(workDistribution.workload_balance?.gini_coefficient || 0).status}
                                    </Tag>
                                  </div>
                                }
                                type="info"
                                showIcon
                                style={{ marginBottom: 16 }}
                              />

                              <Card title="资源工作负载详情" size="small">
                                <Table
                                  columns={resourceColumns}
                                  dataSource={workDistribution.resource_workload}
                                  rowKey="org_resource"
                                  pagination={{
                                    pageSize: 10,
                                    showTotal: (total) => `共 ${total} 个资源`,
                                  }}
                                  size="small"
                                />
                              </Card>

                              {workDistribution.activity_resource_distribution &&
                                Object.keys(workDistribution.activity_resource_distribution).length > 0 && (
                                  <Card
                                    title="活动-资源分布详情"
                                    size="small"
                                    style={{ marginTop: 16 }}
                                  >
                                    <Table
                                      columns={[
                                        {
                                          title: '活动名称',
                                          dataIndex: 'activity',
                                          key: 'activity',
                                          render: (text: string) => <Text strong>{text}</Text>,
                                        },
                                        {
                                          title: '资源分布',
                                          dataIndex: 'resources',
                                          key: 'resources',
                                          render: (resources: Record<string, number>) => (
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                              {Object.entries(resources).map(([resource, count], idx) => (
                                                <Tag key={idx} color={COLORS[idx % COLORS.length]}>
                                                  {resource}: {count}
                                                </Tag>
                                              ))}
                                            </div>
                                          ),
                                        },
                                      ]}
                                      dataSource={Object.entries(workDistribution.activity_resource_distribution).map(
                                        ([activity, resources]) => ({
                                          activity,
                                          resources,
                                        })
                                      )}
                                      rowKey="activity"
                                      pagination={{
                                        pageSize: 10,
                                        showTotal: (total) => `共 ${total} 种活动`,
                                      }}
                                      size="small"
                                    />
                                  </Card>
                                )}
                            </div>
                          ) : (
                            <div style={{ textAlign: 'center', padding: '48px' }}>
                              <Empty description="暂无工作分配数据" />
                              <Button
                                type="primary"
                                icon={<SearchOutlined />}
                                onClick={loadWorkDistribution}
                                loading={loading}
                                style={{ marginTop: 16 }}
                              >
                                分析工作分配
                              </Button>
                            </div>
                          )}
                        </Card>
                      </Col>
                    </Row>
                  </TabPane>
                </Tabs>
              </Col>
            </>
          ) : (
            <Col span={24}>
              <Card>
                <div style={{ textAlign: 'center', padding: '48px' }}>
                  <TeamOutlined style={{ fontSize: '48px', color: '#1890ff', marginBottom: 16 }} />
                  <Paragraph type="secondary" style={{ marginBottom: 24 }}>
                    选择事件日志后，点击上方按钮执行社会网络分析
                  </Paragraph>
                  <Button
                    type="primary"
                    icon={<SearchOutlined />}
                    onClick={loadAllSocialNetworkData}
                    loading={loading}
                    size="large"
                    disabled={!selectedLogId}
                  >
                    执行社会网络分析
                  </Button>
                </div>
              </Card>
            </Col>
          )}
        </Row>
      </Card>
    </div>
  );
};

export default SocialNetworkAnalysis;
