from flask import Blueprint, jsonify, request
from models import EventLog, ProcessModel
from extensions import db

advanced_analysis_bp = Blueprint('advanced_analysis', __name__)

_conformance_service = None
_predictive_service = None
_organizational_service = None

def get_conformance_service():
    global _conformance_service
    if _conformance_service is None:
        from services.advanced_analysis_service import ConformanceCheckingService
        _conformance_service = ConformanceCheckingService()
    return _conformance_service

def get_predictive_service():
    global _predictive_service
    if _predictive_service is None:
        from services.advanced_analysis_service import PredictiveMonitoringService
        _predictive_service = PredictiveMonitoringService()
    return _predictive_service

def get_organizational_service():
    global _organizational_service
    if _organizational_service is None:
        from services.advanced_analysis_service import OrganizationalMiningService
        _organizational_service = OrganizationalMiningService()
    return _organizational_service

@advanced_analysis_bp.route('/conformance/token-based', methods=['POST'])
def token_based_conformance():
    """
    基于令牌的一致性检查
    
    请求体参数:
    - event_log_id: 事件日志ID
    - process_model_id: 流程模型ID
    """
    data = request.get_json() or {}
    
    event_log_id = data.get('event_log_id')
    process_model_id = data.get('process_model_id')
    
    if not event_log_id or not process_model_id:
        return jsonify({
            'success': False,
            'error': '请提供事件日志ID和流程模型ID'
        }), 400
    
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    process_model = ProcessModel.query.get(process_model_id)
    if not process_model:
        return jsonify({
            'success': False,
            'error': '流程模型不存在'
        }), 404
    
    try:
        result = get_conformance_service().token_based_replay(event_log_id, process_model_id)
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '一致性检查完成',
            'event_log_id': event_log_id,
            'event_log_name': event_log.name,
            'process_model_id': process_model_id,
            'process_model_name': process_model.name,
            'data': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@advanced_analysis_bp.route('/conformance/alignment-based', methods=['POST'])
def alignment_based_conformance():
    """
    基于对齐的一致性检查
    
    请求体参数:
    - event_log_id: 事件日志ID
    - process_model_id: 流程模型ID
    """
    data = request.get_json() or {}
    
    event_log_id = data.get('event_log_id')
    process_model_id = data.get('process_model_id')
    
    if not event_log_id or not process_model_id:
        return jsonify({
            'success': False,
            'error': '请提供事件日志ID和流程模型ID'
        }), 400
    
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    process_model = ProcessModel.query.get(process_model_id)
    if not process_model:
        return jsonify({
            'success': False,
            'error': '流程模型不存在'
        }), 404
    
    try:
        result = get_conformance_service().alignment_based_replay(event_log_id, process_model_id)
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '对齐一致性检查完成',
            'event_log_id': event_log_id,
            'event_log_name': event_log.name,
            'process_model_id': process_model_id,
            'process_model_name': process_model.name,
            'data': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@advanced_analysis_bp.route('/conformance/compliance/<int:event_log_id>', methods=['GET', 'POST'])
def compliance_check(event_log_id: int):
    """
    合规性检查
    
    参数:
    - event_log_id: 事件日志ID
    
    请求体参数（可选）:
    - rules: 自定义合规规则
    """
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    rules = None
    if request.method == 'POST':
        data = request.get_json() or {}
        rules = data.get('rules')
    
    try:
        result = get_conformance_service().get_compliance_check(event_log_id, rules)
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '合规性检查完成',
            'event_log_id': event_log_id,
            'event_log_name': event_log.name,
            'data': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@advanced_analysis_bp.route('/predictive/remaining-time/<int:event_log_id>', methods=['GET', 'POST'])
def predict_remaining_time(event_log_id: int):
    """
    预测剩余时间
    
    参数:
    - event_log_id: 事件日志ID
    
    请求体参数（可选）:
    - partial_trace: 部分活动轨迹
    """
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    partial_trace = None
    if request.method == 'POST':
        data = request.get_json() or {}
        partial_trace = data.get('partial_trace')
    
    try:
        result = get_predictive_service().predict_remaining_time(event_log_id, partial_trace)
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '剩余时间预测完成',
            'event_log_id': event_log_id,
            'event_log_name': event_log.name,
            'data': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@advanced_analysis_bp.route('/predictive/outcome/<int:event_log_id>', methods=['GET', 'POST'])
def predict_case_outcome(event_log_id: int):
    """
    预测案例结果
    
    参数:
    - event_log_id: 事件日志ID
    
    请求体参数（可选）:
    - case_features: 案例特征
    """
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    case_features = None
    if request.method == 'POST':
        data = request.get_json() or {}
        case_features = data.get('case_features')
    
    try:
        result = get_predictive_service().predict_case_outcome(event_log_id, case_features)
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '案例结果预测完成',
            'event_log_id': event_log_id,
            'event_log_name': event_log.name,
            'data': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@advanced_analysis_bp.route('/predictive/monitoring/<int:event_log_id>', methods=['GET'])
def real_time_monitoring(event_log_id: int):
    """
    实时监控仪表板
    
    参数:
    - event_log_id: 事件日志ID
    """
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    try:
        result = get_predictive_service().get_real_time_monitoring_dashboard(event_log_id)
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '实时监控数据获取完成',
            'event_log_id': event_log_id,
            'event_log_name': event_log.name,
            'data': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@advanced_analysis_bp.route('/organizational/collaboration-network/<int:event_log_id>', methods=['GET'])
def collaboration_network(event_log_id: int):
    """
    资源协作网络
    
    参数:
    - event_log_id: 事件日志ID
    """
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    try:
        result = get_organizational_service().build_resource_collaboration_network(event_log_id)
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '资源协作网络构建完成',
            'event_log_id': event_log_id,
            'event_log_name': event_log.name,
            'data': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@advanced_analysis_bp.route('/organizational/roles/<int:event_log_id>', methods=['GET'])
def identify_roles(event_log_id: int):
    """
    角色识别
    
    参数:
    - event_log_id: 事件日志ID
    """
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    try:
        result = get_organizational_service().identify_roles(event_log_id)
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '角色识别完成',
            'event_log_id': event_log_id,
            'event_log_name': event_log.name,
            'data': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@advanced_analysis_bp.route('/organizational/work-distribution/<int:event_log_id>', methods=['GET'])
def work_distribution(event_log_id: int):
    """
    工作分配分析
    
    参数:
    - event_log_id: 事件日志ID
    """
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    try:
        result = get_organizational_service().analyze_work_distribution(event_log_id)
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '工作分配分析完成',
            'event_log_id': event_log_id,
            'event_log_name': event_log.name,
            'data': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@advanced_analysis_bp.route('/organizational/social-network/<int:event_log_id>', methods=['GET'])
def social_network_analysis(event_log_id: int):
    """
    社会网络分析（综合）
    
    参数:
    - event_log_id: 事件日志ID
    """
    event_log = EventLog.query.get(event_log_id)
    if not event_log:
        return jsonify({
            'success': False,
            'error': '事件日志不存在'
        }), 404
    
    try:
        result = get_organizational_service().get_social_network_analysis(event_log_id)
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 400
        
        return jsonify({
            'success': True,
            'message': '社会网络分析完成',
            'event_log_id': event_log_id,
            'event_log_name': event_log.name,
            'data': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500
