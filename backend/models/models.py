from datetime import datetime
from extensions import db

class EventLog(db.Model):
    """事件日志模型"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    case_count = db.Column(db.Integer, default=0)
    event_count = db.Column(db.Integer, default=0)
    
    # 关系
    events = db.relationship('Event', backref='event_log', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'case_count': self.case_count,
            'event_count': self.event_count
        }

class Event(db.Model):
    """事件模型"""
    id = db.Column(db.Integer, primary_key=True)
    event_log_id = db.Column(db.Integer, db.ForeignKey('event_log.id'), nullable=False)
    
    # 标准事件日志属性
    case_id = db.Column(db.String(100), nullable=False)  # 案例ID
    activity = db.Column(db.String(100), nullable=False)  # 活动名称
    timestamp = db.Column(db.DateTime, nullable=False)     # 时间戳
    resource = db.Column(db.String(100), nullable=True)    # 资源/负责人
    lifecycle_transition = db.Column(db.String(50), default='complete')  # 生命周期状态
    
    # 财务单据特定属性
    document_type = db.Column(db.String(50), nullable=True)   # 单据类型
    department = db.Column(db.String(100), nullable=True)       # 部门
    amount = db.Column(db.Float, nullable=True)                 # 金额
    status = db.Column(db.String(50), nullable=True)            # 状态
    
    def to_dict(self):
        return {
            'id': self.id,
            'event_log_id': self.event_log_id,
            'case_id': self.case_id,
            'activity': self.activity,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            'resource': self.resource,
            'lifecycle_transition': self.lifecycle_transition,
            'document_type': self.document_type,
            'department': self.department,
            'amount': self.amount,
            'status': self.status
        }

class ProcessModel(db.Model):
    """流程模型"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=True)
    algorithm = db.Column(db.String(50), default='alpha')  # 使用的算法
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    event_log_id = db.Column(db.Integer, db.ForeignKey('event_log.id'), nullable=True)
    
    # 存储流程模型的序列化数据
    model_data = db.Column(db.Text, nullable=True)  # JSON格式存储模型数据
    image_path = db.Column(db.String(255), nullable=True)  # 生成的流程图路径
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'algorithm': self.algorithm,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'event_log_id': self.event_log_id,
            'image_path': self.image_path
        }

class AnalysisResult(db.Model):
    """分析结果"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    analysis_type = db.Column(db.String(50), nullable=False)  # discovery, conformance, enhancement
    event_log_id = db.Column(db.Integer, db.ForeignKey('event_log.id'), nullable=False)
    process_model_id = db.Column(db.Integer, db.ForeignKey('process_model.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # 分析结果数据
    result_data = db.Column(db.Text, nullable=True)  # JSON格式存储分析结果
    metrics = db.Column(db.Text, nullable=True)       # JSON格式存储指标
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'analysis_type': self.analysis_type,
            'event_log_id': self.event_log_id,
            'process_model_id': self.process_model_id,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class ConformanceCheckResult(db.Model):
    """一致性检查结果"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    event_log_id = db.Column(db.Integer, db.ForeignKey('event_log.id'), nullable=False)
    process_model_id = db.Column(db.Integer, db.ForeignKey('process_model.id'), nullable=True)
    
    # 整体指标
    fitness = db.Column(db.Float, default=0.0)
    precision = db.Column(db.Float, default=0.0)
    generalization = db.Column(db.Float, default=0.0)
    simplicity = db.Column(db.Float, default=0.0)
    
    # 详细统计
    total_cases = db.Column(db.Integer, default=0)
    compliant_cases = db.Column(db.Integer, default=0)
    non_compliant_cases = db.Column(db.Integer, default=0)
    
    # 偏差统计
    deviations = db.Column(db.Text, nullable=True)  # JSON格式存储偏差详情
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        import json
        return {
            'id': self.id,
            'name': self.name,
            'event_log_id': self.event_log_id,
            'process_model_id': self.process_model_id,
            'fitness': self.fitness,
            'precision': self.precision,
            'generalization': self.generalization,
            'simplicity': self.simplicity,
            'total_cases': self.total_cases,
            'compliant_cases': self.compliant_cases,
            'non_compliant_cases': self.non_compliant_cases,
            'compliance_rate': round(self.compliant_cases / self.total_cases * 100, 2) if self.total_cases > 0 else 0,
            'deviations': json.loads(self.deviations) if self.deviations else [],
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class ComplianceRule(db.Model):
    """合规规则"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=True)
    
    # 规则类型: flow, temporal, resource, data
    rule_type = db.Column(db.String(20), nullable=False)
    
    # 规则配置 (JSON格式)
    config = db.Column(db.Text, nullable=False)
    
    # 状态
    is_active = db.Column(db.Boolean, default=True)
    
    # 关联的事件日志（可选，空则适用于所有日志）
    event_log_id = db.Column(db.Integer, db.ForeignKey('event_log.id'), nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        import json
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'rule_type': self.rule_type,
            'config': json.loads(self.config) if self.config else {},
            'is_active': self.is_active,
            'event_log_id': self.event_log_id,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }


class ComplianceViolation(db.Model):
    """合规违规记录"""
    id = db.Column(db.Integer, primary_key=True)
    compliance_rule_id = db.Column(db.Integer, db.ForeignKey('compliance_rule.id'), nullable=False)
    event_log_id = db.Column(db.Integer, db.ForeignKey('event_log.id'), nullable=False)
    case_id = db.Column(db.String(100), nullable=False)
    
    # 违规详情
    violation_type = db.Column(db.String(50), nullable=False)
    description = db.Column(db.Text, nullable=True)
    severity = db.Column(db.String(20), default='medium')  # low, medium, high, critical
    
    # 涉及的活动
    affected_activities = db.Column(db.Text, nullable=True)  # JSON格式
    
    # 状态
    is_resolved = db.Column(db.Boolean, default=False)
    resolved_at = db.Column(db.DateTime, nullable=True)
    resolution_notes = db.Column(db.Text, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        import json
        return {
            'id': self.id,
            'compliance_rule_id': self.compliance_rule_id,
            'event_log_id': self.event_log_id,
            'case_id': self.case_id,
            'violation_type': self.violation_type,
            'description': self.description,
            'severity': self.severity,
            'affected_activities': json.loads(self.affected_activities) if self.affected_activities else [],
            'is_resolved': self.is_resolved,
            'resolved_at': self.resolved_at.isoformat() if self.resolved_at else None,
            'resolution_notes': self.resolution_notes,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class RootCauseAnalysisResult(db.Model):
    """根本原因分析结果"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    event_log_id = db.Column(db.Integer, db.ForeignKey('event_log.id'), nullable=False)
    
    # 分析配置
    target_kpi = db.Column(db.String(50), nullable=False)  # duration, cost, compliance, etc.
    filter_conditions = db.Column(db.Text, nullable=True)  # JSON格式
    
    # 分析结果
    root_causes = db.Column(db.Text, nullable=True)  # JSON格式存储根本原因列表
    insights = db.Column(db.Text, nullable=True)     # JSON格式存储洞察
    
    # 统计指标
    total_cases_analyzed = db.Column(db.Integer, default=0)
    positive_cases = db.Column(db.Integer, default=0)
    negative_cases = db.Column(db.Integer, default=0)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        import json
        return {
            'id': self.id,
            'name': self.name,
            'event_log_id': self.event_log_id,
            'target_kpi': self.target_kpi,
            'filter_conditions': json.loads(self.filter_conditions) if self.filter_conditions else {},
            'root_causes': json.loads(self.root_causes) if self.root_causes else [],
            'insights': json.loads(self.insights) if self.insights else [],
            'total_cases_analyzed': self.total_cases_analyzed,
            'positive_cases': self.positive_cases,
            'negative_cases': self.negative_cases,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class ProcessSimulationResult(db.Model):
    """流程模拟结果"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    event_log_id = db.Column(db.Integer, db.ForeignKey('event_log.id'), nullable=True)
    process_model_id = db.Column(db.Integer, db.ForeignKey('process_model.id'), nullable=True)
    
    # 模拟配置
    simulation_type = db.Column(db.String(20), default='what_if')  # what_if, baseline, optimization
    config = db.Column(db.Text, nullable=False)  # JSON格式存储模拟配置
    
    # 模拟结果
    result_data = db.Column(db.Text, nullable=True)  # JSON格式存储模拟结果数据
    metrics = db.Column(db.Text, nullable=True)       # JSON格式存储指标
    
    # 与基准比较
    baseline_comparison = db.Column(db.Text, nullable=True)  # JSON格式存储比较结果
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        import json
        return {
            'id': self.id,
            'name': self.name,
            'event_log_id': self.event_log_id,
            'process_model_id': self.process_model_id,
            'simulation_type': self.simulation_type,
            'config': json.loads(self.config) if self.config else {},
            'result_data': json.loads(self.result_data) if self.result_data else {},
            'metrics': json.loads(self.metrics) if self.metrics else {},
            'baseline_comparison': json.loads(self.baseline_comparison) if self.baseline_comparison else {},
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
