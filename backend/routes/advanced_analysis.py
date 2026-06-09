from flask import Blueprint, jsonify, request
from services.advanced_analysis_service import AdvancedAnalysisService
from models import EventLog
from extensions import db

advanced_analysis_bp = Blueprint('advanced_analysis', __name__)
advanced_analysis_service = AdvancedAnalysisService()


@advanced_analysis_bp.route('/conformance/check', methods=['POST'])
def perform_conformance_check():
    """
    执行一致性检查
    
    请求体参数:
    - event_log_id: 事件日志ID (必填)
    - process_model_id: 流程模型ID (可选)
    - name: 检查结果名称 (可选)
    """
    data = request.get_json() or {}
    
    event_log_id = data.get('event_log_id')
    if not event_log_id:
        return jsonify({
            'success': False,
            'error': '请提供事件日志ID'
        }), 400
    
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    try:
        result = advanced_analysis_service.perform_conformance_check(
            event_log_id=event_log_id,
            process_model_id=data.get('process_model_id'),
            name=data.get('name')
        )
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '一致性检查完成',
            'data': result
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@advanced_analysis_bp.route('/conformance/history', methods=['GET'])
def get_conformance_history():
    """
    获取一致性检查历史记录
    
    查询参数:
    - event_log_id: 事件日志ID (可选)
    """
    event_log_id = request.args.get('event_log_id', type=int)
    
    try:
        results = advanced_analysis_service.get_conformance_check_history(event_log_id)
        return jsonify({
            'success': True,
            'count': len(results),
            'data': results
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@advanced_analysis_bp.route('/compliance/rules', methods=['GET'])
def get_compliance_rules():
    """
    获取合规规则列表
    
    查询参数:
    - event_log_id: 事件日志ID (可选)
    """
    event_log_id = request.args.get('event_log_id', type=int)
    
    try:
        rules = advanced_analysis_service.get_compliance_rules(event_log_id)
        return jsonify({
            'success': True,
            'count': len(rules),
            'data': rules
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@advanced_analysis_bp.route('/compliance/rules', methods=['POST'])
def create_compliance_rule():
    """
    创建合规规则
    
    请求体参数:
    - name: 规则名称 (必填)
    - rule_type: 规则类型 (flow, temporal, resource, data) (必填)
    - config: 规则配置 (必填)
    - description: 规则描述 (可选)
    - event_log_id: 关联的事件日志ID (可选)
    """
    data = request.get_json() or {}
    
    required_fields = ['name', 'rule_type', 'config']
    for field in required_fields:
        if field not in data:
            return jsonify({
                'success': False,
                'error': f'缺少必填字段: {field}'
            }), 400
    
    try:
        result = advanced_analysis_service.create_compliance_rule(
            name=data['name'],
            rule_type=data['rule_type'],
            config=data['config'],
            description=data.get('description'),
            event_log_id=data.get('event_log_id')
        )
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '合规规则创建成功',
            'data': result
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@advanced_analysis_bp.route('/compliance/rules/defaults', methods=['GET'])
def get_default_rules():
    """
    获取财务单据流程的默认合规规则模板
    """
    try:
        rules = advanced_analysis_service.get_default_compliance_rules()
        return jsonify({
            'success': True,
            'count': len(rules),
            'data': rules,
            'description': '这些是针对财务单据审批流程的默认合规规则模板，可以直接使用或修改后使用'
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@advanced_analysis_bp.route('/compliance/check', methods=['POST'])
def check_compliance():
    """
    检查合规性
    
    请求体参数:
    - event_log_id: 事件日志ID (必填)
    - rule_ids: 要检查的规则ID列表 (可选，为空则检查所有适用规则)
    """
    data = request.get_json() or {}
    
    event_log_id = data.get('event_log_id')
    if not event_log_id:
        return jsonify({
            'success': False,
            'error': '请提供事件日志ID'
        }), 400
    
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    try:
        result = advanced_analysis_service.check_compliance(
            event_log_id=event_log_id,
            rule_ids=data.get('rule_ids')
        )
        
        return jsonify({
            'success': True,
            'message': '合规检查完成',
            'data': result
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@advanced_analysis_bp.route('/compliance/violations', methods=['GET'])
def get_violations():
    """
    获取合规违规记录
    
    查询参数:
    - event_log_id: 事件日志ID (可选)
    - is_resolved: 是否已解决 (可选，true/false)
    """
    event_log_id = request.args.get('event_log_id', type=int)
    is_resolved = request.args.get('is_resolved')
    
    if is_resolved is not None:
        is_resolved = is_resolved.lower() == 'true'
    
    try:
        violations = advanced_analysis_service.get_compliance_violations(
            event_log_id=event_log_id,
            is_resolved=is_resolved
        )
        return jsonify({
            'success': True,
            'count': len(violations),
            'data': violations
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@advanced_analysis_bp.route('/compliance/violations/<int:violation_id>/resolve', methods=['POST'])
def resolve_violation(violation_id):
    """
    标记违规为已解决
    
    请求体参数:
    - resolution_notes: 解决说明 (必填)
    """
    data = request.get_json() or {}
    
    resolution_notes = data.get('resolution_notes')
    if not resolution_notes:
        return jsonify({
            'success': False,
            'error': '请提供解决说明'
        }), 400
    
    try:
        result = advanced_analysis_service.resolve_violation(
            violation_id=violation_id,
            resolution_notes=resolution_notes
        )
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 404
        
        return jsonify({
            'success': True,
            'message': '违规记录已标记为已解决',
            'data': result
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@advanced_analysis_bp.route('/root-cause/analyze', methods=['POST'])
def perform_root_cause_analysis():
    """
    执行根本原因分析
    
    请求体参数:
    - event_log_id: 事件日志ID (必填)
    - target_kpi: 目标KPI (duration, cost, compliance) (可选，默认duration)
    - name: 分析结果名称 (可选)
    - filter_conditions: 过滤条件 (可选)
    """
    data = request.get_json() or {}
    
    event_log_id = data.get('event_log_id')
    if not event_log_id:
        return jsonify({
            'success': False,
            'error': '请提供事件日志ID'
        }), 400
    
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    try:
        result = advanced_analysis_service.perform_root_cause_analysis(
            event_log_id=event_log_id,
            target_kpi=data.get('target_kpi', 'duration'),
            name=data.get('name'),
            filter_conditions=data.get('filter_conditions')
        )
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '根本原因分析完成',
            'data': result
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@advanced_analysis_bp.route('/root-cause/history', methods=['GET'])
def get_root_cause_history():
    """
    获取根本原因分析历史记录
    
    查询参数:
    - event_log_id: 事件日志ID (可选)
    """
    event_log_id = request.args.get('event_log_id', type=int)
    
    try:
        results = advanced_analysis_service.get_root_cause_analysis_history(event_log_id)
        return jsonify({
            'success': True,
            'count': len(results),
            'data': results
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@advanced_analysis_bp.route('/simulation/run', methods=['POST'])
def run_simulation():
    """
    运行流程模拟
    
    请求体参数:
    - event_log_id: 事件日志ID (必填)
    - simulation_type: 模拟类型 (what_if, baseline, optimization) (可选，默认what_if)
    - name: 模拟名称 (可选)
    - config: 模拟配置 (可选)
      - num_simulations: 模拟次数 (默认1000)
      - scenarios: What-if场景配置 (可选)
    """
    data = request.get_json() or {}
    
    event_log_id = data.get('event_log_id')
    if not event_log_id:
        return jsonify({
            'success': False,
            'error': '请提供事件日志ID'
        }), 400
    
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    try:
        result = advanced_analysis_service.run_process_simulation(
            event_log_id=event_log_id,
            simulation_type=data.get('simulation_type', 'what_if'),
            name=data.get('name'),
            config=data.get('config')
        )
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '流程模拟完成',
            'data': result
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@advanced_analysis_bp.route('/simulation/history', methods=['GET'])
def get_simulation_history():
    """
    获取模拟历史记录
    
    查询参数:
    - event_log_id: 事件日志ID (可选)
    """
    event_log_id = request.args.get('event_log_id', type=int)
    
    try:
        results = advanced_analysis_service.get_simulation_history(event_log_id)
        return jsonify({
            'success': True,
            'count': len(results),
            'data': results
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500
