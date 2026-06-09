import React, { useState, useEffect } from 'react';
import { Table, Button, Card, Space, Tag, Modal, Descriptions, List, message, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { getEventLogs, getEventLogDetail, deleteEventLog } from '../services/api';
import type { EventLog, EventLogDetail } from '../types';

const EventLogList: React.FC = () => {
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState<EventLogDetail | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  const loadEventLogs = async () => {
    setLoading(true);
    try {
      const logs = await getEventLogs();
      setEventLogs(logs);
    } catch (error) {
      message.error('加载事件日志列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEventLogs();
  }, []);

  const handleViewDetail = async (log: EventLog) => {
    try {
      const detail = await getEventLogDetail(log.id);
      setSelectedLog(detail);
      setDetailModalVisible(true);
    } catch (error) {
      message.error('加载日志详情失败');
    }
  };

  const handleDelete = async (logId: number) => {
    try {
      await deleteEventLog(logId);
      message.success('删除成功');
      loadEventLogs();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const columns: ColumnsType<EventLog> = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: '日志名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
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
            title="确定要删除这个事件日志吗？"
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
    <Card
      title="事件日志管理"
      extra={
        <Button type="primary" icon={<PlusOutlined />}>
          导入事件日志
        </Button>
      }
    >
      <Table
        columns={columns}
        dataSource={eventLogs}
        rowKey="id"
        loading={loading}
        pagination={{
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条记录`,
        }}
      />

      <Modal
        title="事件日志详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={null}
        width={800}
      >
        {selectedLog && (
          <div>
            <Descriptions bordered column={2}>
              <Descriptions.Item label="日志名称">{selectedLog.name}</Descriptions.Item>
              <Descriptions.Item label="ID">{selectedLog.id}</Descriptions.Item>
              <Descriptions.Item label="描述" span={2}>
                {selectedLog.description || '无'}
              </Descriptions.Item>
              <Descriptions.Item label="总事件数">
                <Tag color="blue">{selectedLog.statistics.total_events}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="总案例数">
                <Tag color="green">{selectedLog.statistics.total_cases}</Tag>
              </Descriptions.Item>
            </Descriptions>

            <Card title="活动统计" style={{ marginTop: 16 }}>
              <List
                grid={{ gutter: 16, column: 3 }}
                dataSource={selectedLog.statistics.activity_statistics}
                renderItem={(item) => (
                  <List.Item>
                    <Card size="small">
                      <div style={{ fontWeight: 'bold' }}>{item.activity}</div>
                      <div style={{ color: '#666', marginTop: 4 }}>
                        出现次数: {item.count}
                      </div>
                    </Card>
                  </List.Item>
                )}
              />
            </Card>
          </div>
        )}
      </Modal>
    </Card>
  );
};

export default EventLogList;
