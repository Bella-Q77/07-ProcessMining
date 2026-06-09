import React, { useState, useEffect } from 'react';
import { Table, Button, Card, Space, Tag, Modal, Descriptions, Image, message, Popconfirm } from 'antd';
import { DeleteOutlined, EyeOutlined, DownloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { getProcessModels, deleteProcessModel } from '../services/api';
import type { ProcessModel, Metrics } from '../types';

interface ModelData {
  algorithm: string;
  metrics: Metrics;
  generated_at: string;
}

const ProcessModelList: React.FC = () => {
  const [processModels, setProcessModels] = useState<ProcessModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ProcessModel | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  const loadProcessModels = async () => {
    setLoading(true);
    try {
      const models = await getProcessModels();
      setProcessModels(models);
    } catch (error) {
      message.error('加载流程模型列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProcessModels();
  }, []);

  const handleViewDetail = (model: ProcessModel) => {
    setSelectedModel(model);
    setDetailModalVisible(true);
  };

  const handleDelete = async (modelId: number) => {
    try {
      await deleteProcessModel(modelId);
      message.success('删除成功');
      loadProcessModels();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const parseModelData = (modelData?: string): ModelData | null => {
    if (!modelData) return null;
    try {
      return JSON.parse(modelData);
    } catch {
      return null;
    }
  };

  const getAlgorithmTag = (algorithm: string) => {
    const colors: Record<string, string> = {
      alpha: 'blue',
      inductive: 'green',
      heuristics: 'orange',
    };
    const names: Record<string, string> = {
      alpha: 'Alpha算法',
      inductive: '归纳挖掘算法',
      heuristics: '启发式挖掘算法',
    };
    return <Tag color={colors[algorithm] || 'default'}>{names[algorithm] || algorithm}</Tag>;
  };

  const columns: ColumnsType<ProcessModel> = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: '模型名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '算法类型',
      dataIndex: 'algorithm',
      key: 'algorithm',
      render: (algorithm: string) => getAlgorithmTag(algorithm),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text: string) => new Date(text).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
          >
            查看
          </Button>
          <Popconfirm
            title="确定要删除这个流程模型吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card title="流程模型管理">
      <Table
        columns={columns}
        dataSource={processModels}
        rowKey="id"
        loading={loading}
        pagination={{
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条记录`,
        }}
      />

      <Modal
        title="流程模型详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={
          selectedModel && (
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={() => {
                const link = document.createElement('a');
                link.href = `/api/mining/model-image/${selectedModel.image_path.split('/').pop()}`;
                link.download = selectedModel.name + '.png';
                link.click();
              }}
            >
              下载模型图
            </Button>
          )
        }
        width={900}
      >
        {selectedModel && (
          <div>
            <Descriptions bordered column={2}>
              <Descriptions.Item label="模型名称">{selectedModel.name}</Descriptions.Item>
              <Descriptions.Item label="算法类型">
                {getAlgorithmTag(selectedModel.algorithm)}
              </Descriptions.Item>
              <Descriptions.Item label="描述" span={2}>
                {selectedModel.description || '无'}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间" span={2}>
                {new Date(selectedModel.created_at).toLocaleString('zh-CN')}
              </Descriptions.Item>
            </Descriptions>

            {parseModelData(selectedModel.model_data)?.metrics && (
              <Card title="模型评估指标" style={{ marginTop: 16 }}>
                <Descriptions column={4}>
                  <Descriptions.Item label="适应度">
                    <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1890ff' }}>
                      {(parseModelData(selectedModel.model_data)!.metrics.fitness * 100).toFixed(2)}%
                    </div>
                  </Descriptions.Item>
                  <Descriptions.Item label="精确度">
                    <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#52c41a' }}>
                      {(parseModelData(selectedModel.model_data)!.metrics.precision * 100).toFixed(2)}%
                    </div>
                  </Descriptions.Item>
                  <Descriptions.Item label="泛化度">
                    <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#faad14' }}>
                      {(parseModelData(selectedModel.model_data)!.metrics.generalization * 100).toFixed(2)}%
                    </div>
                  </Descriptions.Item>
                  <Descriptions.Item label="简洁度">
                    <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#722ed1' }}>
                      {(parseModelData(selectedModel.model_data)!.metrics.simplicity * 100).toFixed(2)}%
                    </div>
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            )}

            <Card title="流程模型图" style={{ marginTop: 16 }}>
              <div className="model-image-container">
                <Image
                  src={`/api/mining/model-image/${selectedModel.image_path.split('/').pop()}`}
                  alt={selectedModel.name}
                  style={{ maxWidth: '100%' }}
                />
              </div>
            </Card>
          </div>
        )}
      </Modal>
    </Card>
  );
};

export default ProcessModelList;
