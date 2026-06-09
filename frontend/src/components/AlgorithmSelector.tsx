import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Button,
  Select,
  Descriptions,
  Tag,
  message,
  Spin,
  Image,
  Space,
  Typography,
  Badge,
} from 'antd';
import {
  ExperimentOutlined,
  CodeOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  PlayCircleOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import { getAlgorithms, getEventLogs, discoverProcess } from '../services/api';
import type { Algorithm, AlgorithmRecommendation, EventLog, ProcessDiscoveryResult } from '../types';

const { Title, Text, Paragraph } = Typography;

interface AlgorithmCardProps {
  algorithm: Algorithm;
  isSelected: boolean;
  onSelect: () => void;
}

const AlgorithmCard: React.FC<AlgorithmCardProps> = ({ algorithm, isSelected, onSelect }) => {
  const getIconAndColors = () => {
    switch (algorithm.id) {
      case 'alpha':
        return {
          icon: <ExperimentOutlined />,
          primaryColor: '#1890ff',
          lightBg: '#e6f7ff',
          lightBorder: '#91d5ff',
        };
      case 'inductive':
        return {
          icon: <CodeOutlined />,
          primaryColor: '#52c41a',
          lightBg: '#f6ffed',
          lightBorder: '#b7eb8f',
        };
      case 'heuristics':
        return {
          icon: <ThunderboltOutlined />,
          primaryColor: '#faad14',
          lightBg: '#fffbe6',
          lightBorder: '#ffe58f',
        };
      default:
        return {
          icon: <ExperimentOutlined />,
          primaryColor: '#1890ff',
          lightBg: '#e6f7ff',
          lightBorder: '#91d5ff',
        };
    }
  };

  const { icon, primaryColor, lightBg, lightBorder } = getIconAndColors();

  const cardStyle: React.CSSProperties = {
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    border: isSelected ? `3px solid ${primaryColor}` : '2px solid #f0f0f0',
    background: isSelected ? lightBg : '#fff',
    boxShadow: isSelected
      ? `0 8px 24px rgba(24, 144, 255, 0.15), 0 2px 8px rgba(0, 0, 0, 0.08)`
      : '0 2px 8px rgba(0, 0, 0, 0.06)',
    borderRadius: '12px',
    overflow: 'hidden',
  };

  const iconContainerStyle: React.CSSProperties = {
    width: '72px',
    height: '72px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '36px',
    margin: '0 auto 16px',
    background: isSelected ? primaryColor : lightBg,
    color: isSelected ? '#fff' : primaryColor,
    transition: 'all 0.3s ease',
    boxShadow: isSelected
      ? `0 4px 16px rgba(24, 144, 255, 0.3)`
      : 'none',
  };

  return (
    <Card
      hoverable
      style={cardStyle}
      onClick={onSelect}
      bodyStyle={{ padding: '24px' }}
    >
      <div style={{ position: 'relative' }}>
        {isSelected && (
          <Badge.Ribbon text="已选择" color={primaryColor} style={{ position: 'absolute', top: -24, right: -24 }}>
            <div />
          </Badge.Ribbon>
        )}

        <div style={iconContainerStyle}>{icon}</div>

        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <Title
            level={4}
            style={{
              marginBottom: '8px',
              color: isSelected ? primaryColor : '#262626',
              fontWeight: 600,
            }}
          >
            {algorithm.name}
          </Title>
          <Paragraph
            type="secondary"
            style={{
              marginBottom: 0,
              fontSize: '13px',
              lineHeight: '1.8',
              color: '#595959',
              minHeight: '65px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {algorithm.description}
          </Paragraph>
        </div>

        <div
          style={{
            height: '1px',
            background: isSelected ? lightBorder : '#f0f0f0',
            margin: '20px 0',
          }}
        />

        <Row gutter={[16, 16]}>
          <Col span={12}>
            <div
              style={{
                background: isSelected ? 'rgba(82, 196, 26, 0.08)' : '#fafafa',
                borderRadius: '8px',
                padding: '16px 12px',
                height: '100%',
              }}
            >
              <Space size={4} style={{ marginBottom: '12px' }}>
                <CheckCircleOutlined style={{ color: '#52c41a', fontSize: '16px' }} />
                <Text strong style={{ color: '#52c41a', fontSize: '13px' }}>
                  优点
                </Text>
              </Space>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {algorithm.advantages.map((item, index) => (
                  <div
                    key={index}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      fontSize: '12px',
                      lineHeight: '1.6',
                      color: '#595959',
                    }}
                  >
                    <div
                      style={{
                        width: '4px',
                        height: '4px',
                        borderRadius: '50%',
                        background: '#52c41a',
                        marginRight: '8px',
                        marginTop: '6px',
                        flexShrink: 0,
                      }}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </Col>

          <Col span={12}>
            <div
              style={{
                background: isSelected ? 'rgba(255, 77, 79, 0.08)' : '#fafafa',
                borderRadius: '8px',
                padding: '16px 12px',
                height: '100%',
              }}
            >
              <Space size={4} style={{ marginBottom: '12px' }}>
                <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: '16px' }} />
                <Text strong style={{ color: '#ff4d4f', fontSize: '13px' }}>
                  缺点
                </Text>
              </Space>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {algorithm.disadvantages.map((item, index) => (
                  <div
                    key={index}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      fontSize: '12px',
                      lineHeight: '1.6',
                      color: '#595959',
                    }}
                  >
                    <div
                      style={{
                        width: '4px',
                        height: '4px',
                        borderRadius: '50%',
                        background: '#ff4d4f',
                        marginRight: '8px',
                        marginTop: '6px',
                        flexShrink: 0,
                      }}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </Col>
        </Row>
      </div>
    </Card>
  );
};

const AlgorithmSelector: React.FC = () => {
  const [algorithms, setAlgorithms] = useState<Algorithm[]>([]);
  const [recommendation, setRecommendation] = useState<AlgorithmRecommendation | null>(null);
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<string>('alpha');
  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [discoveryResult, setDiscoveryResult] = useState<ProcessDiscoveryResult | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [algorithmsData, logsData] = await Promise.all([
        getAlgorithms(),
        getEventLogs(),
      ]);
      setAlgorithms(algorithmsData.algorithms);
      setRecommendation(algorithmsData.recommendation);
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

  const handleDiscover = async () => {
    if (!selectedLogId) {
      message.warning('请先选择事件日志');
      return;
    }

    setDiscovering(true);
    try {
      const result = await discoverProcess(
        selectedLogId,
        selectedAlgorithm,
        `模型_${selectedAlgorithm}_${new Date().toISOString().slice(0, 10)}`
      );
      setDiscoveryResult(result);
      message.success('流程模型发现成功！');
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.message || '未知错误';
      message.error(`流程模型发现失败: ${errorMessage}`);
    } finally {
      setDiscovering(false);
    }
  };

  const getAlgorithmColor = (algorithmId: string) => {
    switch (algorithmId) {
      case 'alpha':
        return 'blue';
      case 'inductive':
        return 'green';
      case 'heuristics':
        return 'orange';
      default:
        return 'default';
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
        <Spin size="large" />
        <div style={{ marginTop: '16px', color: '#666' }}>加载中...</div>
      </div>
    );
  }

  return (
    <div>
      <Card
        title={
          <Space>
            <InfoCircleOutlined style={{ color: '#1890ff' }} />
            <span>选择算法</span>
          </Space>
        }
        styles={{ body: { padding: '24px' } }}
      >
        <Row gutter={[24, 24]}>
          <Col span={24}>
            <Card
              size="small"
              style={{
                background: 'linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%)',
                border: '1px solid #e8e8e8',
                borderRadius: '8px',
              }}
            >
              <Row gutter={[16, 16]} align="middle">
                <Col flex="none">
                  <Text strong style={{ fontSize: '14px', color: '#262626' }}>
                    选择事件日志：
                  </Text>
                </Col>
                <Col flex="auto">
                  <Select
                    style={{ width: '100%', maxWidth: '400px' }}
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
            </Card>
          </Col>

          <Col span={24}>
            <Row gutter={[24, 24]}>
              {algorithms.map((algo) => (
                <Col xs={24} md={8} key={algo.id}>
                  <AlgorithmCard
                    algorithm={algo}
                    isSelected={selectedAlgorithm === algo.id}
                    onSelect={() => setSelectedAlgorithm(algo.id)}
                  />
                </Col>
              ))}
            </Row>
          </Col>

          {recommendation && (
            <Col span={24}>
              <Card
                title={
                  <Space>
                    <InfoCircleOutlined style={{ color: '#1890ff' }} />
                    <span>算法建议</span>
                  </Space>
                }
                size="small"
                style={{
                  background: 'linear-gradient(135deg, #e6f7ff 0%, #f0f5ff 100%)',
                  border: '1px solid #91d5ff',
                  borderRadius: '8px',
                }}
              >
                <Row gutter={[24, 16]}>
                  <Col xs={24} md={8}>
                    <Space size={8}>
                      <Tag color="blue" style={{ margin: 0, fontSize: '12px', padding: '4px 12px' }}>
                        首次使用
                      </Tag>
                      <Text style={{ fontSize: '13px' }}>{recommendation.first_use}</Text>
                    </Space>
                  </Col>
                  <Col xs={24} md={8}>
                    <Space size={8}>
                      <Tag color="green" style={{ margin: 0, fontSize: '12px', padding: '4px 12px' }}>
                        结构化流程
                      </Tag>
                      <Text style={{ fontSize: '13px' }}>{recommendation.structured_process}</Text>
                    </Space>
                  </Col>
                  <Col xs={24} md={8}>
                    <Space size={8}>
                      <Tag color="orange" style={{ margin: 0, fontSize: '12px', padding: '4px 12px' }}>
                        复杂流程
                      </Tag>
                      <Text style={{ fontSize: '13px' }}>{recommendation.complex_process}</Text>
                    </Space>
                  </Col>
                </Row>
              </Card>
            </Col>
          )}

          <Col span={24}>
            <div style={{ textAlign: 'center' }}>
              <Button
                type="primary"
                size="large"
                icon={<PlayCircleOutlined />}
                onClick={handleDiscover}
                loading={discovering}
                style={{
                  height: '52px',
                  fontSize: '16px',
                  fontWeight: 500,
                  borderRadius: '8px',
                  padding: '0 48px',
                  boxShadow: '0 4px 12px rgba(24, 144, 255, 0.3)',
                }}
              >
                开始挖掘流程模型
              </Button>
            </div>
          </Col>
        </Row>
      </Card>

      {discoveryResult && (
        <Card
          title={
            <Space>
              <InfoCircleOutlined style={{ color: '#1890ff' }} />
              <span>流程模型图</span>
            </Space>
          }
          style={{ marginTop: '24px' }}
          styles={{ body: { padding: '24px' } }}
        >
          <Row gutter={[24, 24]}>
            <Col xs={24} lg={16}>
              <div
                style={{
                  background: '#fafafa',
                  borderRadius: '12px',
                  padding: '24px',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  minHeight: '500px',
                  border: '1px solid #e8e8e8',
                }}
              >
                <Image
                  src={discoveryResult.image_path}
                  alt={discoveryResult.name}
                  style={{ maxWidth: '100%', maxHeight: '450px' }}
                  preview
                />
              </div>
            </Col>
            <Col xs={24} lg={8}>
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <Card
                  title="模型信息"
                  size="small"
                  style={{ borderRadius: '8px' }}
                >
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="模型名称">
                      {discoveryResult.name}
                    </Descriptions.Item>
                    <Descriptions.Item label="使用算法">
                      <Tag color={getAlgorithmColor(discoveryResult.algorithm)}>
                        {discoveryResult.algorithm_name}
                      </Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="创建时间">
                      {new Date(discoveryResult.created_at).toLocaleString('zh-CN')}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>

                <Card
                  title="评估指标"
                  size="small"
                  style={{ borderRadius: '8px' }}
                >
                  <Row gutter={[16, 16]}>
                    <Col span={12}>
                      <div
                        style={{
                          textAlign: 'center',
                          padding: '12px',
                          background: 'rgba(24, 144, 255, 0.05)',
                          borderRadius: '8px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: '#1890ff',
                          }}
                        >
                          {(discoveryResult.metrics.fitness * 100).toFixed(2)}%
                        </div>
                        <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                          适应度
                        </div>
                      </div>
                    </Col>
                    <Col span={12}>
                      <div
                        style={{
                          textAlign: 'center',
                          padding: '12px',
                          background: 'rgba(82, 196, 26, 0.05)',
                          borderRadius: '8px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: '#52c41a',
                          }}
                        >
                          {(discoveryResult.metrics.precision * 100).toFixed(2)}%
                        </div>
                        <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                          精确度
                        </div>
                      </div>
                    </Col>
                    <Col span={12}>
                      <div
                        style={{
                          textAlign: 'center',
                          padding: '12px',
                          background: 'rgba(250, 173, 20, 0.05)',
                          borderRadius: '8px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: '#faad14',
                          }}
                        >
                          {(discoveryResult.metrics.generalization * 100).toFixed(2)}%
                        </div>
                        <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                          泛化度
                        </div>
                      </div>
                    </Col>
                    <Col span={12}>
                      <div
                        style={{
                          textAlign: 'center',
                          padding: '12px',
                          background: 'rgba(114, 46, 209, 0.05)',
                          borderRadius: '8px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: '#722ed1',
                          }}
                        >
                          {(discoveryResult.metrics.simplicity * 100).toFixed(2)}%
                        </div>
                        <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                          简洁度
                        </div>
                      </div>
                    </Col>
                  </Row>
                </Card>

                <Card
                  title="活动列表"
                  size="small"
                  style={{ borderRadius: '8px' }}
                >
                  <div style={{ maxHeight: '200px', overflow: 'auto' }}>
                    {discoveryResult.activities.slice(0, 8).map((activity, index) => (
                      <div
                        key={index}
                        style={{
                          padding: '8px 0',
                          borderBottom: index < 7 ? '1px solid #f0f0f0' : 'none',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <Text strong>{activity.name}</Text>
                        <Space size={8}>
                          <Tag>{activity.count} 次</Tag>
                          <Tag color="blue">
                            {(activity.trace_coverage * 100).toFixed(2)}%
                          </Tag>
                        </Space>
                      </div>
                    ))}
                  </div>
                </Card>
              </Space>
            </Col>
          </Row>
        </Card>
      )}
    </div>
  );
};

export default AlgorithmSelector;
