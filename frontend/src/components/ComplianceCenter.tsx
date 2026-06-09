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
  Form,
  Input,
  Radio,
  Tabs,
  Badge,
  Empty,
  Divider,
} from 'antd';
import {
  SafetyOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  PlusOutlined,
  FileSearchOutlined,
  ReloadOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import {
  PieChart,
  Pie,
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
  getComplianceRules,
  createComplianceRule,
  getDefaultComplianceRules,
  checkCompliance,
  getComplianceViolations,
  resolveViolation,
} from '../services/api';
import type { EventLog, ComplianceRule, ComplianceViolation } from '../types';

const { Text } = Typography;
const { TabPane } = Tabs;
const { TextArea } = Input;

const COLORS = ['#ff4d4f', '#faad14', '#fa8c16', '#52c41a', '#1890ff', '#722ed1'];

const SEVERITY_COLORS: Record<string, string> = {
  low: 'default',
  medium: 'warning',
  high: 'orange',
  critical: 'error',
};

const SEVERITY_NAMES: Record<string, string> = {
  low: '低',
  medium: '中',
  high: '高',
  critical: '严重',
};

const RULE_TYPE_NAMES: Record<string, string> = {
  flow: '流程规则',
  temporal: '时间规则',
  resource: '资源规则',
  data: '数据规则',
};

const RULE_TYPE_COLORS: Record<string, string> = {
  flow: 'blue',
  temporal: 'purple',
  resource: 'cyan',
  data: 'orange',
};

const ComplianceCenter: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [rules, setRules] = useState<ComplianceRule[]>([]);
  const [violations, setViolations] = useState<ComplianceViolation[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<any>(null);
  const [showCreateRule, setShowCreateRule] = useState(false);
  const [showViolationDetail, setShowViolationDetail] = useState(false);
  const [selectedViolation, setSelectedViolation] = useState<ComplianceViolation | null>(null);
  const [form] = Form.useForm();
  const [activeTab, setActiveTab] = useState('rules');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [logsData, rulesData, violationsData] = await Promise.all([
        getEventLogs(),
        getComplianceRules(),
        getComplianceViolations(),
      ]);
      setEventLogs(logsData);
      setRules(rulesData.data || []);
      setViolations(violationsData.data || []);
      if (logsData.length > 0) {
        setSelectedLogId(logsData[0].id);
      }
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDefaultRules = async () => {
    setLoading(true);
    try {
      const defaultRules = await getDefaultComplianceRules();
      let createdCount = 0;
      for (const rule of defaultRules.data) {
        try {
          const result = await createComplianceRule(
            rule.name,
            rule.rule_type as any,
            rule.config,
            rule.description
          );
          if (result.success) {
            createdCount++;
          }
        } catch (e) {
          console.error('创建规则失败:', e);
        }
      }
      message.success(`成功创建 ${createdCount} 条默认规则`);
      loadData();
    } catch (error) {
      message.error('获取默认规则失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRule = async (values: any) => {
    try {
      let config: Record<string, any> = {};
      
      if (values.rule_type === 'flow') {
        if (values.required_sequence) {
          config.required_sequence = values.required_sequence.split(',').map((s: string) => s.trim());
        }
        if (values.required_activities) {
          config.required_activities = values.required_activities.split(',').map((s: string) => s.trim());
        }
      } else if (values.rule_type === 'temporal') {
        if (values.max_duration_hours) {
          config.max_duration = { hours: parseFloat(values.max_duration_hours) };
        }
      } else if (values.rule_type === 'resource') {
        if (values.activity1 && values.activity2) {
          config.segregation_of_duties = {
            activity1: values.activity1,
            activity2: values.activity2,
          };
        }
      } else if (values.rule_type === 'data') {
        if (values.max_amount) {
          config.amount_threshold = {
            activity: values.amount_activity || '制单',
            max_amount: parseFloat(values.max_amount),
            requires_approval_activity: values.approval_activity,
          };
        }
      }

      const result = await createComplianceRule(
        values.name,
        values.rule_type,
        config,
        values.description,
        values.event_log_id
      );

      if (result.success) {
        message.success('规则创建成功');
        setShowCreateRule(false);
        form.resetFields();
        loadData();
      } else {
        message.error(result.message || '创建失败');
      }
    } catch (error: any) {
      message.error(`创建失败: ${error.message}`);
    }
  };

  const handleCheckCompliance = async () => {
    if (!selectedLogId) {
      message.warning('请选择事件日志');
      return;
    }

    setChecking(true);
    try {
      const result = await checkCompliance(selectedLogId);
      if (result.success) {
        setCheckResult(result.data);
        message.success('合规检查完成');
        const violationsData = await getComplianceViolations(selectedLogId);
        setViolations(violationsData.data || []);
      } else {
        message.error(result.message || '检查失败');
      }
    } catch (error: any) {
      message.error(`检查失败: ${error.message}`);
    } finally {
      setChecking(false);
    }
  };

  const handleResolveViolation = async (violationId: number, notes: string) => {
    try {
      const result = await resolveViolation(violationId, notes);
      if (result.success) {
        message.success('违规已标记为已解决');
        loadData();
        setShowViolationDetail(false);
      } else {
        message.error(result.message || '操作失败');
      }
    } catch (error: any) {
      message.error(`操作失败: ${error.message}`);
    }
  };

  const getViolationByRuleChartData = () => {
    if (!checkResult?.violation_by_rule) return [];
    return Object.entries(checkResult.violation_by_rule).map(([name, count]) => ({
      name,
      value: count,
    }));
  };

  const getViolationByTypeChartData = () => {
    if (!checkResult?.violation_by_type) return [];
    return Object.entries(checkResult.violation_by_type).map(([name, count]) => ({
      name,
      value: count,
    }));
  };

  const ruleColumns = [
    {
      title: '规则名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '规则类型',
      dataIndex: 'rule_type',
      key: 'rule_type',
      width: 120,
      render: (type: string) => (
        <Tag color={RULE_TYPE_COLORS[type] || 'default'}>
          {RULE_TYPE_NAMES[type] || type}
        </Tag>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (text: string) => text || <Text type="secondary">-</Text>,
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 100,
      render: (active: boolean) => (
        <Tag color={active ? 'green' : 'default'}>
          {active ? '启用' : '禁用'}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
  ];

  const violationColumns = [
    {
      title: '案例ID',
      dataIndex: 'case_id',
      key: 'case_id',
      width: 120,
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: '违规类型',
      dataIndex: 'violation_type',
      key: 'violation_type',
      width: 120,
    },
    {
      title: '严重程度',
      dataIndex: 'severity',
      key: 'severity',
      width: 100,
      render: (severity: string) => (
        <Tag color={SEVERITY_COLORS[severity] || 'default'}>
          {SEVERITY_NAMES[severity] || severity}
        </Tag>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'is_resolved',
      key: 'is_resolved',
      width: 100,
      render: (resolved: boolean) => (
        <Tag color={resolved ? 'green' : 'red'}>
          {resolved ? '已解决' : '未解决'}
        </Tag>
      ),
    },
    {
      title: '发现时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: ComplianceViolation) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => {
            setSelectedViolation(record);
            setShowViolationDetail(true);
          }}
        >
          查看
        </Button>
      ),
    },
  ];

  const getRuleTypeOptions = () => [
    { label: '流程规则', value: 'flow' },
    { label: '时间规则', value: 'temporal' },
    { label: '资源规则', value: 'resource' },
    { label: '数据规则', value: 'data' },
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
            <SafetyOutlined style={{ color: '#1890ff' }} />
            <span>合规中心</span>
          </Space>
        }
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={loadData}>
              刷新
            </Button>
            <Button icon={<PlusOutlined />} onClick={handleCreateDefaultRules}>
              创建默认规则
            </Button>
          </Space>
        }
      >
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="合规规则" key="rules">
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
                      <Button
                        type="primary"
                        size="large"
                        icon={<FileSearchOutlined />}
                        onClick={handleCheckCompliance}
                        loading={checking}
                        style={{ height: 40 }}
                      >
                        执行合规检查
                      </Button>
                    </Col>
                    <Col flex="none">
                      <Button
                        size="large"
                        icon={<PlusOutlined />}
                        onClick={() => setShowCreateRule(true)}
                        style={{ height: 40 }}
                      >
                        新建规则
                      </Button>
                    </Col>
                  </Row>
                </Card>
              </Col>

              {checkResult && (
                <>
                  <Col xs={12} sm={6}>
                    <Card>
                      <Statistic
                        title="总案例数"
                        value={checkResult.total_cases || 0}
                        prefix={<SafetyOutlined />}
                      />
                    </Card>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Card>
                      <Statistic
                        title="违规案例数"
                        value={checkResult.violating_cases || 0}
                        valueStyle={{ color: '#ff4d4f' }}
                        prefix={<WarningOutlined />}
                      />
                    </Card>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Card>
                      <Statistic
                        title="违规总数"
                        value={checkResult.total_violations || 0}
                        valueStyle={{ color: '#faad14' }}
                        prefix={<CloseCircleOutlined />}
                      />
                    </Card>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Card>
                      <Statistic
                        title="合规率"
                        value={checkResult.compliance_rate || 0}
                        suffix="%"
                        valueStyle={{ color: checkResult.compliance_rate >= 80 ? '#52c41a' : '#ff4d4f' }}
                        prefix={
                          checkResult.compliance_rate >= 80 ? (
                            <CheckCircleOutlined />
                          ) : (
                            <WarningOutlined />
                          )
                        }
                      />
                    </Card>
                  </Col>

                  {getViolationByRuleChartData().length > 0 && (
                    <Col xs={24} lg={12}>
                      <Card title="按规则的违规分布">
                        <div style={{ height: 300 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={getViolationByRuleChartData()}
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
                                {getViolationByRuleChartData().map((_, index) => (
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
                  )}

                  {getViolationByTypeChartData().length > 0 && (
                    <Col xs={24} lg={12}>
                      <Card title="按类型的违规分布">
                        <div style={{ height: 300 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={getViolationByTypeChartData()}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="name" />
                              <YAxis />
                              <Tooltip />
                              <Legend />
                              <Bar dataKey="value" name="违规数" fill="#ff4d4f" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </Card>
                    </Col>
                  )}
                </>
              )}

              <Col span={24}>
                <Card title="规则列表">
                  {rules.length === 0 ? (
                    <Empty description="暂无规则，请点击'创建默认规则'或'新建规则'">
                      <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateDefaultRules}>
                        创建默认规则
                      </Button>
                    </Empty>
                  ) : (
                    <Table
                      columns={ruleColumns}
                      dataSource={rules}
                      rowKey="id"
                      pagination={{
                        pageSize: 10,
                        showTotal: (total) => `共 ${total} 条规则`,
                      }}
                      scroll={{ x: 800 }}
                    />
                  )}
                </Card>
              </Col>
            </Row>
          </TabPane>

          <TabPane tab={
            <Space>
              违规记录
              {violations.filter(v => !v.is_resolved).length > 0 && (
                <Badge count={violations.filter(v => !v.is_resolved).length} />
              )}
            </Space>
          } key="violations">
            <Card title="违规记录列表">
              {violations.length === 0 ? (
                <Empty description="暂无违规记录" />
              ) : (
                <Table
                  columns={violationColumns}
                  dataSource={violations}
                  rowKey="id"
                  pagination={{
                    pageSize: 10,
                    showTotal: (total) => `共 ${total} 条记录`,
                  }}
                  scroll={{ x: 1000 }}
                />
              )}
            </Card>
          </TabPane>
        </Tabs>
      </Card>

      <Modal
        title="新建合规规则"
        open={showCreateRule}
        onCancel={() => setShowCreateRule(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreateRule}
        >
          <Form.Item
            name="name"
            label="规则名称"
            rules={[{ required: true, message: '请输入规则名称' }]}
          >
            <Input placeholder="例如：标准审批流程顺序" />
          </Form.Item>

          <Form.Item
            name="rule_type"
            label="规则类型"
            rules={[{ required: true, message: '请选择规则类型' }]}
          >
            <Radio.Group options={getRuleTypeOptions()} optionType="button" />
          </Form.Item>

          <Form.Item
            name="description"
            label="规则描述"
          >
            <TextArea rows={2} placeholder="请输入规则描述" />
          </Form.Item>

          <Form.Item
            noStyle
            shouldUpdate={(prev, curr) => prev.rule_type !== curr.rule_type}
          >
            {({ getFieldValue }) => {
              const ruleType = getFieldValue('rule_type');

              if (ruleType === 'flow') {
                return (
                  <>
                    <Form.Item
                      name="required_sequence"
                      label="必需的活动顺序"
                      help="用逗号分隔，例如：制单,部门审核,财务审核,支付"
                    >
                      <Input placeholder="制单,部门审核,财务审核,支付" />
                    </Form.Item>
                    <Form.Item
                      name="required_activities"
                      label="必需的活动"
                      help="用逗号分隔，每个案例必须包含这些活动"
                    >
                      <Input placeholder="部门审核,财务审核" />
                    </Form.Item>
                  </>
                );
              }

              if (ruleType === 'temporal') {
                return (
                  <Form.Item
                    name="max_duration_hours"
                    label="最大处理时间（小时）"
                    help="整个流程必须在指定时间内完成"
                  >
                    <Input type="number" placeholder="72" />
                  </Form.Item>
                );
              }

              if (ruleType === 'resource') {
                return (
                  <>
                    <Form.Item
                      name="activity1"
                      label="活动1"
                      help="职责分离：第一个活动"
                    >
                      <Input placeholder="制单" />
                    </Form.Item>
                    <Form.Item
                      name="activity2"
                      label="活动2"
                      help="职责分离：不能由同一人执行的第二个活动"
                    >
                      <Input placeholder="部门审核" />
                    </Form.Item>
                  </>
                );
              }

              if (ruleType === 'data') {
                return (
                  <>
                    <Form.Item
                      name="amount_activity"
                      label="金额活动"
                      help="用于判断金额的活动"
                      initialValue="制单"
                    >
                      <Input placeholder="制单" />
                    </Form.Item>
                    <Form.Item
                      name="max_amount"
                      label="最大金额"
                      help="超过此金额需要额外审批"
                    >
                      <Input type="number" placeholder="50000" />
                    </Form.Item>
                    <Form.Item
                      name="approval_activity"
                      label="审批活动"
                      help="大额需要执行的审批活动"
                    >
                      <Input placeholder="总经理审批" />
                    </Form.Item>
                  </>
                );
              }

              return null;
            }}
          </Form.Item>

          <Form.Item
            name="event_log_id"
            label="适用的事件日志（可选）"
            help="留空则适用于所有事件日志"
          >
            <Select
              placeholder="选择事件日志"
              options={eventLogs.map((log) => ({
                value: log.id,
                label: log.name,
              }))}
              allowClear
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setShowCreateRule(false)}>取消</Button>
              <Button type="primary" htmlType="submit">创建</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="违规详情"
        open={showViolationDetail && !!selectedViolation}
        onCancel={() => {
          setShowViolationDetail(false);
          setSelectedViolation(null);
        }}
        footer={null}
        width={600}
      >
        {selectedViolation && (
          <div>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="案例ID">
                {selectedViolation.case_id}
              </Descriptions.Item>
              <Descriptions.Item label="违规类型">
                {selectedViolation.violation_type}
              </Descriptions.Item>
              <Descriptions.Item label="严重程度">
                <Tag color={SEVERITY_COLORS[selectedViolation.severity] || 'default'}>
                  {SEVERITY_NAMES[selectedViolation.severity] || selectedViolation.severity}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="描述">
                {selectedViolation.description}
              </Descriptions.Item>
              <Descriptions.Item label="涉及活动">
                {selectedViolation.affected_activities?.join(', ') || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={selectedViolation.is_resolved ? 'green' : 'red'}>
                  {selectedViolation.is_resolved ? '已解决' : '未解决'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="发现时间">
                {new Date(selectedViolation.created_at).toLocaleString('zh-CN')}
              </Descriptions.Item>
              {selectedViolation.resolved_at && (
                <Descriptions.Item label="解决时间">
                  {new Date(selectedViolation.resolved_at).toLocaleString('zh-CN')}
                </Descriptions.Item>
              )}
              {selectedViolation.resolution_notes && (
                <Descriptions.Item label="解决说明">
                  {selectedViolation.resolution_notes}
                </Descriptions.Item>
              )}
            </Descriptions>

            {!selectedViolation.is_resolved && (
              <>
                <Divider />
                <Form
                  onFinish={(values) => handleResolveViolation(selectedViolation.id, values.notes)}
                >
                  <Form.Item
                    name="notes"
                    label="解决说明"
                    rules={[{ required: true, message: '请输入解决说明' }]}
                  >
                    <TextArea rows={3} placeholder="请输入解决说明" />
                  </Form.Item>
                  <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
                    <Button type="primary" htmlType="submit">
                      标记为已解决
                    </Button>
                  </Form.Item>
                </Form>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ComplianceCenter;