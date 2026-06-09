import React, { useState, useEffect } from 'react';
import { Layout, Menu, message, Spin } from 'antd';
import {
  DatabaseOutlined,
  ProjectOutlined,
  BarChartOutlined,
  ForkOutlined,
  TeamOutlined,
  ApartmentOutlined,
  SettingOutlined,
  SafetyOutlined,
  FileSearchOutlined,
  BulbOutlined,
  RocketOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { healthCheck } from './services/api';
import EventLogList from './components/EventLogList';
import ProcessModelList from './components/ProcessModelList';
import AlgorithmSelector from './components/AlgorithmSelector';
import PerformanceAnalysis from './components/PerformanceAnalysis';
import VariantsAnalysis from './components/VariantsAnalysis';
import ResourceAnalysis from './components/ResourceAnalysis';
import DepartmentAnalysis from './components/DepartmentAnalysis';
import ConformanceCheck from './components/ConformanceCheck';
import ComplianceCenter from './components/ComplianceCenter';
import RootCauseAnalysis from './components/RootCauseAnalysis';
import ProcessSimulation from './components/ProcessSimulation';

const { Header, Sider, Content } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

const menuItems: MenuItem[] = [
  {
    key: '/event-logs',
    icon: <DatabaseOutlined />,
    label: '事件日志管理',
  },
  {
    key: '/process-models',
    icon: <ProjectOutlined />,
    label: '流程模型管理',
  },
  {
    key: '/algorithm-selector',
    icon: <SettingOutlined />,
    label: '选择算法',
  },
  {
    key: '/conformance-check',
    icon: <FileSearchOutlined />,
    label: '一致性检查',
  },
  {
    key: '/compliance-center',
    icon: <SafetyOutlined />,
    label: '合规中心',
  },
  {
    key: '/performance',
    icon: <BarChartOutlined />,
    label: '性能分析',
  },
  {
    key: '/variants',
    icon: <ForkOutlined />,
    label: '流程变体分析',
  },
  {
    key: '/root-cause',
    icon: <BulbOutlined />,
    label: '根本原因分析',
  },
  {
    key: '/simulation',
    icon: <RocketOutlined />,
    label: '流程模拟',
  },
  {
    key: '/resources',
    icon: <TeamOutlined />,
    label: '资源分析',
  },
  {
    key: '/departments',
    icon: <ApartmentOutlined />,
    label: '部门分析',
  },
];

const App: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkHealth = async () => {
      try {
        await healthCheck();
        message.success('后端服务连接成功');
      } catch (error) {
        message.error('无法连接到后端服务，请确保后端已启动');
      } finally {
        setLoading(false);
      }
    };
    checkHealth();
  }, []);

  const handleMenuClick: MenuProps['onClick'] = (e) => {
    navigate(e.key);
  };

  if (loading) {
    return (
      <div className="loading-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <Spin size="large" />
        <div style={{ marginTop: '16px', color: '#666' }}>正在初始化系统...</div>
      </div>
    );
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
        <div style={{ color: '#fff', fontSize: '20px', fontWeight: 'bold' }}>
          财务单据流程挖掘系统
        </div>
      </Header>
      <Layout>
        <Sider
          width={220}
          theme="light"
          collapsible
          collapsed={collapsed}
          onCollapse={(value) => setCollapsed(value)}
          style={{ overflow: 'auto', height: 'calc(100vh - 64px)', position: 'sticky', top: 0, left: 0 }}
        >
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems}
            onClick={handleMenuClick}
            style={{ height: '100%', borderRight: 0 }}
          />
        </Sider>
        <Layout style={{ padding: '24px', background: '#f5f5f5' }}>
          <Content
            style={{
              background: '#fff',
              padding: '24px',
              margin: 0,
              minHeight: 280,
              borderRadius: '8px',
            }}
          >
            <Routes>
              <Route path="/" element={<EventLogList />} />
              <Route path="/event-logs" element={<EventLogList />} />
              <Route path="/process-models" element={<ProcessModelList />} />
              <Route path="/algorithm-selector" element={<AlgorithmSelector />} />
              <Route path="/conformance-check" element={<ConformanceCheck />} />
              <Route path="/compliance-center" element={<ComplianceCenter />} />
              <Route path="/performance" element={<PerformanceAnalysis />} />
              <Route path="/variants" element={<VariantsAnalysis />} />
              <Route path="/root-cause" element={<RootCauseAnalysis />} />
              <Route path="/simulation" element={<ProcessSimulation />} />
              <Route path="/resources" element={<ResourceAnalysis />} />
              <Route path="/departments" element={<DepartmentAnalysis />} />
            </Routes>
          </Content>
        </Layout>
      </Layout>
    </Layout>
  );
};

export default App;
