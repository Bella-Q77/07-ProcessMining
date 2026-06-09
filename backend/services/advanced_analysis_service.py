import pandas as pd
import numpy as np
import json
import os
from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime
from collections import defaultdict, Counter
from itertools import combinations

from models import EventLog, Event, ProcessModel
from extensions import db
from config import Config

_pm4py_loaded = False
_pm4py_modules = {}

def _load_pm4py():
    global _pm4py_loaded, _pm4py_modules
    if _pm4py_loaded:
        return _pm4py_modules
    
    try:
        import pm4py
        from pm4py.objects.log.util import dataframe_utils
        from pm4py.algo.discovery.alpha import algorithm as alpha_miner
        from pm4py.algo.discovery.inductive import algorithm as inductive_miner
        from pm4py.algo.discovery.heuristics import algorithm as heuristics_miner
        from pm4py.algo.evaluation.replay_fitness import algorithm as replay_fitness_evaluator
        from pm4py.algo.evaluation.precision import algorithm as precision_evaluator
        from pm4py.algo.evaluation.generalization import algorithm as generalization_evaluator
        from pm4py.algo.evaluation.simplicity import algorithm as simplicity_evaluator
        from pm4py.algo.filtering.log.variants import variants_filter
        from pm4py.objects.conversion.log import converter as log_converter
        from pm4py.visualization.petri_net import visualizer as pn_visualizer
        
        _pm4py_modules = {
            'pm4py': pm4py,
            'dataframe_utils': dataframe_utils,
            'alpha_miner': alpha_miner,
            'inductive_miner': inductive_miner,
            'heuristics_miner': heuristics_miner,
            'replay_fitness_evaluator': replay_fitness_evaluator,
            'precision_evaluator': precision_evaluator,
            'generalization_evaluator': generalization_evaluator,
            'simplicity_evaluator': simplicity_evaluator,
            'variants_filter': variants_filter,
            'log_converter': log_converter,
            'pn_visualizer': pn_visualizer
        }
        
        _pm4py_loaded = True
        return _pm4py_modules
        
    except ImportError as e:
        raise ImportError(
            "pm4py 模块未安装。请运行: pip install pm4py\n"
            "或使用 install.bat 安装所有依赖。"
        ) from e

class ConformanceCheckingService:
    """一致性检查服务"""
    
    def __init__(self):
        self.upload_folder = Config.UPLOAD_FOLDER
        if not os.path.exists(self.upload_folder):
            os.makedirs(self.upload_folder)
    
    def _load_events_to_dataframe(self, event_log_id: int) -> pd.DataFrame:
        events = Event.query.filter_by(event_log_id=event_log_id).order_by(Event.timestamp).all()
        
        if not events:
            return pd.DataFrame()
        
        data = []
        for event in events:
            data.append({
                'case:concept:name': event.case_id,
                'concept:name': event.activity,
                'time:timestamp': event.timestamp,
                'org:resource': event.resource or '',
                'document_type': event.document_type or '',
                'department': event.department or '',
                'amount': event.amount or 0,
                'status': event.status or ''
            })
        
        df = pd.DataFrame(data)
        return df
    
    def _dataframe_to_log(self, df: pd.DataFrame):
        pm = _load_pm4py()
        pm4py = pm['pm4py']
        log_converter = pm['log_converter']
        
        if df.empty:
            return None
        
        df['time:timestamp'] = pd.to_datetime(df['time:timestamp'])
        
        log = pm4py.format_dataframe(
            df,
            case_id='case:concept:name',
            activity_key='concept:name',
            timestamp_key='time:timestamp'
        )
        
        event_log = log_converter.apply(log, variant=log_converter.Variants.TO_EVENT_LOG)
        return event_log
    
    def _get_process_model_from_db(self, process_model_id: int):
        pm = _load_pm4py()
        pm4py = pm['pm4py']
        alpha_miner = pm['alpha_miner']
        inductive_miner = pm['inductive_miner']
        heuristics_miner = pm['heuristics_miner']
        
        process_model = ProcessModel.query.get(process_model_id)
        if not process_model:
            return None, None, None
        
        event_log = self._dataframe_to_log(self._load_events_to_dataframe(process_model.event_log_id))
        if not event_log:
            return None, None, None
        
        algorithm = process_model.algorithm
        net = None
        initial_marking = None
        final_marking = None
        
        try:
            if algorithm == 'alpha':
                net, initial_marking, final_marking = alpha_miner.apply(event_log)
            elif algorithm == 'inductive':
                process_tree = inductive_miner.apply(event_log)
                from pm4py.objects.conversion.process_tree import converter as pt_converter
                net, initial_marking, final_marking = pt_converter.apply(process_tree)
            elif algorithm == 'heuristics':
                result = heuristics_miner.apply(event_log)
                if isinstance(result, tuple) and len(result) == 3:
                    net, initial_marking, final_marking = result
                else:
                    try:
                        from pm4py.objects.conversion.heuristics_net import converter as hn_converter
                        net, initial_marking, final_marking = hn_converter.apply(result)
                    except ImportError:
                        try:
                            from pm4py.algo.discovery.heuristics.variants.classic import apply_petri_net
                            net, initial_marking, final_marking = apply_petri_net(event_log)
                        except ImportError:
                            return None, None, None
        except Exception:
            return None, None, None
        
        return net, initial_marking, final_marking
    
    def token_based_replay(self, event_log_id: int, process_model_id: int) -> Dict[str, Any]:
        """基于令牌的重放一致性检查"""
        pm = _load_pm4py()
        replay_fitness_evaluator = pm['replay_fitness_evaluator']
        
        df = self._load_events_to_dataframe(event_log_id)
        if df.empty:
            return {'error': '没有找到事件数据'}
        
        event_log = self._dataframe_to_log(df)
        if not event_log:
            return {'error': '无法转换为事件日志'}
        
        net, initial_marking, final_marking = self._get_process_model_from_db(process_model_id)
        if net is None:
            return {'error': '无法加载流程模型'}
        
        try:
            fitness = replay_fitness_evaluator.apply(
                event_log, net, initial_marking, final_marking,
                variant=replay_fitness_evaluator.Variants.TOKEN_BASED
            )
            
            return {
                'fitness': fitness.get('log_fitness', 0) if isinstance(fitness, dict) else fitness,
                'method': 'token_based',
                'details': self._analyze_deviations(event_log, net, initial_marking, final_marking)
            }
        except Exception as e:
            return {'error': f'令牌重放失败: {str(e)}'}
    
    def alignment_based_replay(self, event_log_id: int, process_model_id: int) -> Dict[str, Any]:
        """基于对齐的重放一致性检查"""
        pm = _load_pm4py()
        replay_fitness_evaluator = pm['replay_fitness_evaluator']
        
        df = self._load_events_to_dataframe(event_log_id)
        if df.empty:
            return {'error': '没有找到事件数据'}
        
        event_log = self._dataframe_to_log(df)
        if not event_log:
            return {'error': '无法转换为事件日志'}
        
        net, initial_marking, final_marking = self._get_process_model_from_db(process_model_id)
        if net is None:
            return {'error': '无法加载流程模型'}
        
        try:
            fitness = replay_fitness_evaluator.apply(
                event_log, net, initial_marking, final_marking,
                variant=replay_fitness_evaluator.Variants.ALIGNMENT_BASED
            )
            
            return {
                'fitness': fitness.get('log_fitness', 0) if isinstance(fitness, dict) else fitness,
                'method': 'alignment_based',
                'details': self._analyze_deviations(event_log, net, initial_marking, final_marking)
            }
        except Exception as e:
            return {'error': f'对齐重放失败: {str(e)}'}
    
    def _analyze_deviations(self, event_log, net, initial_marking, final_marking) -> Dict[str, Any]:
        """分析偏差"""
        deviations = {
            'missing_activities': [],
            'unexpected_activities': [],
            'rework_activities': [],
            'case_deviations': []
        }
        
        activity_counts = Counter()
        for trace in event_log:
            activities_in_trace = [event['concept:name'] for event in trace]
            seen = set()
            for activity in activities_in_trace:
                if activity in seen:
                    deviations['rework_activities'].append({
                        'activity': activity,
                        'case_id': trace.attributes.get('concept:name', 'unknown')
                    })
                seen.add(activity)
                activity_counts[activity] += 1
        
        deviations['rework_summary'] = dict(Counter(
            [d['activity'] for d in deviations['rework_activities']]
        ).most_common(10))
        
        return deviations
    
    def get_compliance_check(self, event_log_id: int, rules: List[Dict[str, Any]] = None) -> Dict[str, Any]:
        """合规性检查"""
        df = self._load_events_to_dataframe(event_log_id)
        if df.empty:
            return {'error': '没有找到事件数据'}
        
        case_groups = df.groupby('case:concept:name')
        
        compliance_results = {
            'total_cases': len(case_groups),
            'compliant_cases': 0,
            'non_compliant_cases': 0,
            'violations': [],
            'summary': {}
        }
        
        default_rules = [
            {
                'id': 'order_flow',
                'name': '流程顺序合规',
                'description': '检查活动是否按正确顺序执行',
                'check': lambda activities: self._check_activity_order(activities)
            },
            {
                'id': 'required_activities',
                'name': '必需活动检查',
                'description': '检查是否包含所有必需活动',
                'check': lambda activities: self._check_required_activities(activities)
            },
            {
                'id': 'no_skip',
                'name': '无跳过检查',
                'description': '检查是否有跳过关键审核步骤',
                'check': lambda activities: self._check_no_skip(activities)
            }
        ]
        
        rules_to_use = rules or default_rules
        
        for case_id, group in case_groups:
            activities = group.sort_values('time:timestamp')['concept:name'].tolist()
            case_violations = []
            
            for rule in rules_to_use:
                result = rule['check'](activities)
                if not result['compliant']:
                    case_violations.append({
                        'rule_id': rule['id'],
                        'rule_name': rule['name'],
                        'details': result.get('details', '')
                    })
            
            if case_violations:
                compliance_results['non_compliant_cases'] += 1
                compliance_results['violations'].append({
                    'case_id': case_id,
                    'violations': case_violations,
                    'activities': activities
                })
            else:
                compliance_results['compliant_cases'] += 1
        
        compliance_results['compliance_rate'] = round(
            compliance_results['compliant_cases'] / compliance_results['total_cases'] * 100
            if compliance_results['total_cases'] > 0 else 0, 2
        )
        
        return compliance_results
    
    def _check_activity_order(self, activities: List[str]) -> Dict[str, Any]:
        """检查活动顺序"""
        expected_order = ['制单', '部门审核', '财务审核', '总经理审批', '支付', '归档']
        
        activity_indices = {act: idx for idx, act in enumerate(expected_order)}
        
        current_idx = -1
        for activity in activities:
            if activity in activity_indices:
                if activity_indices[activity] < current_idx:
                    return {
                        'compliant': False,
                        'details': f'活动 {activity} 出现在错误的顺序位置'
                    }
                current_idx = activity_indices[activity]
        
        return {'compliant': True}
    
    def _check_required_activities(self, activities: List[str]) -> Dict[str, Any]:
        """检查必需活动"""
        required = ['制单', '部门审核', '财务审核', '支付']
        missing = [act for act in required if act not in activities]
        
        if missing:
            return {
                'compliant': False,
                'details': f'缺少必需活动: {", ".join(missing)}'
            }
        return {'compliant': True}
    
    def _check_no_skip(self, activities: List[str]) -> Dict[str, Any]:
        """检查是否跳过审核步骤"""
        if '制单' in activities and '支付' in activities:
            maker_idx = activities.index('制单')
            payment_idx = activities.index('支付')
            
            between_activities = activities[maker_idx + 1:payment_idx]
            if '部门审核' not in between_activities or '财务审核' not in between_activities:
                return {
                    'compliant': False,
                    'details': '制单后支付前缺少审核步骤'
                }
        
        return {'compliant': True}

class PredictiveMonitoringService:
    """预测性监控服务"""
    
    def __init__(self):
        self.upload_folder = Config.UPLOAD_FOLDER
        if not os.path.exists(self.upload_folder):
            os.makedirs(self.upload_folder)
    
    def _load_events_to_dataframe(self, event_log_id: int) -> pd.DataFrame:
        events = Event.query.filter_by(event_log_id=event_log_id).order_by(Event.timestamp).all()
        
        if not events:
            return pd.DataFrame()
        
        data = []
        for event in events:
            data.append({
                'case:concept:name': event.case_id,
                'concept:name': event.activity,
                'time:timestamp': event.timestamp,
                'org:resource': event.resource or '',
                'document_type': event.document_type or '',
                'department': event.department or '',
                'amount': event.amount or 0,
                'status': event.status or ''
            })
        
        df = pd.DataFrame(data)
        return df
    
    def predict_remaining_time(self, event_log_id: int, partial_trace: List[str] = None) -> Dict[str, Any]:
        """预测剩余时间"""
        df = self._load_events_to_dataframe(event_log_id)
        if df.empty:
            return {'error': '没有找到事件数据'}
        
        case_groups = df.groupby('case:concept:name')
        
        case_durations = []
        activity_transitions = defaultdict(list)
        
        for case_id, group in case_groups:
            group_sorted = group.sort_values('time:timestamp')
            start_time = group_sorted['time:timestamp'].iloc[0]
            end_time = group_sorted['time:timestamp'].iloc[-1]
            duration_hours = (end_time - start_time).total_seconds() / 3600
            case_durations.append(duration_hours)
            
            activities = group_sorted['concept:name'].tolist()
            timestamps = group_sorted['time:timestamp'].tolist()
            
            for i in range(len(activities) - 1):
                transition = (activities[i], activities[i + 1])
                transition_time = (timestamps[i + 1] - timestamps[i]).total_seconds() / 3600
                activity_transitions[transition].append(transition_time)
        
        if not case_durations:
            return {'error': '没有足够的历史数据进行预测'}
        
        avg_total_duration = np.mean(case_durations)
        median_total_duration = np.median(case_durations)
        
        transition_stats = {}
        for transition, times in activity_transitions.items():
            transition_stats[f"{transition[0]}->{transition[1]}"] = {
                'mean': round(np.mean(times), 2),
                'median': round(np.median(times), 2),
                'min': round(min(times), 2),
                'max': round(max(times), 2),
                'count': len(times)
            }
        
        prediction = {
            'historical_statistics': {
                'avg_total_duration_hours': round(avg_total_duration, 2),
                'median_total_duration_hours': round(median_total_duration, 2),
                'min_duration_hours': round(min(case_durations), 2),
                'max_duration_hours': round(max(case_durations), 2),
                'total_cases': len(case_durations)
            },
            'transition_statistics': transition_stats
        }
        
        if partial_trace:
            remaining_time = self._estimate_remaining_time(partial_trace, transition_stats, avg_total_duration)
            prediction['partial_trace_prediction'] = {
                'partial_trace': partial_trace,
                'estimated_remaining_hours': round(remaining_time, 2),
                'estimated_total_hours': round(self._estimate_current_progress(partial_trace, transition_stats) + remaining_time, 2)
            }
        
        return prediction
    
    def _estimate_remaining_time(self, partial_trace: List[str], transition_stats: Dict, avg_total: float) -> float:
        """估算剩余时间"""
        if not partial_trace:
            return avg_total
        
        current_activity = partial_trace[-1]
        
        remaining_transitions = []
        for (from_act, to_act), stats in transition_stats.items():
            if from_act == current_activity:
                remaining_transitions.append(stats['mean'])
        
        if remaining_transitions:
            return sum(remaining_transitions) * 0.5
        
        return avg_total * 0.3
    
    def _estimate_current_progress(self, partial_trace: List[str], transition_stats: Dict) -> float:
        """估算当前进度耗时"""
        if len(partial_trace) <= 1:
            return 0
        
        total_time = 0
        for i in range(len(partial_trace) - 1):
            transition_key = f"{partial_trace[i]}->{partial_trace[i + 1]}"
            if transition_key in transition_stats:
                total_time += transition_stats[transition_key]['mean']
        
        return total_time
    
    def predict_case_outcome(self, event_log_id: int, case_features: Dict[str, Any] = None) -> Dict[str, Any]:
        """预测案例结果"""
        df = self._load_events_to_dataframe(event_log_id)
        if df.empty:
            return {'error': '没有找到事件数据'}
        
        case_groups = df.groupby('case:concept:name')
        
        case_stats = []
        for case_id, group in case_groups:
            group_sorted = group.sort_values('time:timestamp')
            activities = group_sorted['concept:name'].tolist()
            
            has_rework = len(activities) != len(set(activities))
            duration = (group_sorted['time:timestamp'].iloc[-1] - 
                       group_sorted['time:timestamp'].iloc[0]).total_seconds() / 3600
            
            skipped_audit = ('制单' in activities and '支付' in activities and
                           ('部门审核' not in activities or '财务审核' not in activities))
            
            case_stats.append({
                'case_id': case_id,
                'activity_count': len(activities),
                'has_rework': has_rework,
                'duration_hours': duration,
                'skipped_audit': skipped_audit,
                'is_compliant': not skipped_audit and not has_rework
            })
        
        stats_df = pd.DataFrame(case_stats)
        
        if len(stats_df) == 0:
            return {'error': '没有足够的历史数据'}
        
        compliant_cases = stats_df[stats_df['is_compliant']]
        non_compliant_cases = stats_df[~stats_df['is_compliant']]
        
        prediction = {
            'historical_summary': {
                'total_cases': len(stats_df),
                'compliant_cases': len(compliant_cases),
                'non_compliant_cases': len(non_compliant_cases),
                'compliance_rate': round(len(compliant_cases) / len(stats_df) * 100, 2) if len(stats_df) > 0 else 0
            },
            'risk_factors': {
                'rework_rate': round(stats_df['has_rework'].mean() * 100, 2),
                'audit_skip_rate': round(stats_df['skipped_audit'].mean() * 100, 2)
            },
            'duration_analysis': {
                'avg_compliant_duration': round(compliant_cases['duration_hours'].mean(), 2) if len(compliant_cases) > 0 else 0,
                'avg_non_compliant_duration': round(non_compliant_cases['duration_hours'].mean(), 2) if len(non_compliant_cases) > 0 else 0
            }
        }
        
        if case_features:
            risk_score = self._calculate_risk_score(case_features, stats_df)
            prediction['case_prediction'] = {
                'features': case_features,
                'risk_score': round(risk_score, 2),
                'risk_level': 'high' if risk_score > 70 else 'medium' if risk_score > 30 else 'low',
                'compliance_probability': round(100 - risk_score, 2)
            }
        
        return prediction
    
    def _calculate_risk_score(self, features: Dict[str, Any], stats_df: pd.DataFrame) -> float:
        """计算风险分数"""
        score = 0
        
        if features.get('has_rework', False):
            score += 40
        
        if features.get('skipped_audit', False):
            score += 50
        
        avg_duration = stats_df['duration_hours'].mean()
        if features.get('duration_hours', 0) > avg_duration * 1.5:
            score += 20
        
        return min(score, 100)
    
    def get_real_time_monitoring_dashboard(self, event_log_id: int) -> Dict[str, Any]:
        """获取实时监控仪表板数据"""
        df = self._load_events_to_dataframe(event_log_id)
        if df.empty:
            return {'error': '没有找到事件数据'}
        
        case_groups = df.groupby('case:concept:name')
        
        active_cases = []
        completed_cases = []
        
        for case_id, group in case_groups:
            group_sorted = group.sort_values('time:timestamp')
            activities = group_sorted['concept:name'].tolist()
            last_activity = activities[-1]
            
            case_info = {
                'case_id': case_id,
                'current_activity': last_activity,
                'activity_count': len(activities),
                'start_time': group_sorted['time:timestamp'].iloc[0].isoformat(),
                'last_update': group_sorted['time:timestamp'].iloc[-1].isoformat()
            }
            
            if '归档' in activities:
                completed_cases.append(case_info)
            else:
                active_cases.append(case_info)
        
        activity_distribution = df['concept:name'].value_counts().to_dict()
        resource_distribution = df['org:resource'].value_counts().to_dict()
        
        return {
            'monitoring_summary': {
                'total_cases': len(case_groups),
                'active_cases': len(active_cases),
                'completed_cases': len(completed_cases),
                'active_case_rate': round(len(active_cases) / len(case_groups) * 100, 2) if len(case_groups) > 0 else 0
            },
            'active_cases': active_cases[:20],
            'activity_distribution': activity_distribution,
            'resource_distribution': dict(list(resource_distribution.items())[:10]),
            'recent_activities': self._get_recent_activities(df)
        }
    
    def _get_recent_activities(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        """获取最近的活动"""
        recent = df.sort_values('time:timestamp', ascending=False).head(20)
        
        return [
            {
                'case_id': row['case:concept:name'],
                'activity': row['concept:name'],
                'resource': row['org:resource'],
                'timestamp': row['time:timestamp'].isoformat(),
                'department': row['department']
            }
            for _, row in recent.iterrows()
        ]

class OrganizationalMiningService:
    """组织挖掘服务"""
    
    def __init__(self):
        self.upload_folder = Config.UPLOAD_FOLDER
        if not os.path.exists(self.upload_folder):
            os.makedirs(self.upload_folder)
    
    def _load_events_to_dataframe(self, event_log_id: int) -> pd.DataFrame:
        events = Event.query.filter_by(event_log_id=event_log_id).order_by(Event.timestamp).all()
        
        if not events:
            return pd.DataFrame()
        
        data = []
        for event in events:
            data.append({
                'case:concept:name': event.case_id,
                'concept:name': event.activity,
                'time:timestamp': event.timestamp,
                'org:resource': event.resource or '',
                'document_type': event.document_type or '',
                'department': event.department or '',
                'amount': event.amount or 0,
                'status': event.status or ''
            })
        
        df = pd.DataFrame(data)
        return df
    
    def build_resource_collaboration_network(self, event_log_id: int) -> Dict[str, Any]:
        """构建资源协作网络"""
        df = self._load_events_to_dataframe(event_log_id)
        if df.empty:
            return {'error': '没有找到事件数据'}
        
        case_groups = df.groupby('case:concept:name')
        
        resource_collaborations = defaultdict(Counter)
        resource_activities = defaultdict(Counter)
        resource_departments = {}
        
        for case_id, group in case_groups:
            group_sorted = group.sort_values('time:timestamp')
            resources = group_sorted['org:resource'].tolist()
            activities = group_sorted['concept:name'].tolist()
            departments = group_sorted['department'].tolist()
            
            for i in range(len(resources)):
                if resources[i]:
                    resource_activities[resources[i]][activities[i]] += 1
                    if departments[i] and resources[i] not in resource_departments:
                        resource_departments[resources[i]] = departments[i]
            
            for (r1, r2) in combinations([r for r in resources if r], 2):
                if r1 != r2:
                    resource_collaborations[r1][r2] += 1
                    resource_collaborations[r2][r1] += 1
        
        nodes = []
        edges = []
        
        all_resources = set(resource_activities.keys())
        for resource in all_resources:
            total_activities = sum(resource_activities[resource].values())
            top_activities = resource_activities[resource].most_common(3)
            
            nodes.append({
                'id': resource,
                'name': resource,
                'department': resource_departments.get(resource, '未知'),
                'total_activities': total_activities,
                'top_activities': [act for act, _ in top_activities],
                'collaboration_count': sum(resource_collaborations[resource].values())
            })
        
        added_edges = set()
        for r1, collaborators in resource_collaborations.items():
            for r2, count in collaborators.items():
                edge_key = tuple(sorted([r1, r2]))
                if edge_key not in added_edges and count > 0:
                    edges.append({
                        'source': r1,
                        'target': r2,
                        'weight': count,
                        'source_department': resource_departments.get(r1, '未知'),
                        'target_department': resource_departments.get(r2, '未知')
                    })
                    added_edges.add(edge_key)
        
        return {
            'network': {
                'nodes': nodes,
                'edges': edges
            },
            'statistics': {
                'total_resources': len(nodes),
                'total_collaborations': len(edges),
                'avg_collaborations_per_resource': round(len(edges) * 2 / len(nodes), 2) if nodes else 0
            }
        }
    
    def identify_roles(self, event_log_id: int) -> Dict[str, Any]:
        """识别角色"""
        df = self._load_events_to_dataframe(event_log_id)
        if df.empty:
            return {'error': '没有找到事件数据'}
        
        resource_activity_matrix = defaultdict(lambda: defaultdict(int))
        
        for _, row in df.iterrows():
            resource = row['org:resource']
            activity = row['concept:name']
            if resource:
                resource_activity_matrix[resource][activity] += 1
        
        activity_roles = {
            '制单': '制单员',
            '部门审核': '部门经理',
            '财务审核': '财务人员',
            '总经理审批': '总经理',
            '支付': '出纳',
            '归档': '档案管理员'
        }
        
        roles = defaultdict(list)
        role_activities = defaultdict(set)
        
        for resource, activities in resource_activity_matrix.items():
            main_activity = max(activities.items(), key=lambda x: x[1])[0]
            role = activity_roles.get(main_activity, '其他角色')
            roles[role].append({
                'resource': resource,
                'activity_counts': dict(activities),
                'total_activities': sum(activities.values())
            })
            role_activities[role].update(activities.keys())
        
        role_summary = []
        for role, members in roles.items():
            role_summary.append({
                'role': role,
                'member_count': len(members),
                'total_activities': sum(m['total_activities'] for m in members),
                'activities': list(role_activities[role]),
                'members': members[:10]
            })
        
        return {
            'roles': role_summary,
            'total_roles': len(role_summary),
            'activity_role_mapping': activity_roles
        }
    
    def analyze_work_distribution(self, event_log_id: int) -> Dict[str, Any]:
        """分析工作分配"""
        df = self._load_events_to_dataframe(event_log_id)
        if df.empty:
            return {'error': '没有找到事件数据'}
        
        resource_stats = df.groupby('org:resource').agg({
            'case:concept:name': 'nunique',
            'concept:name': 'count'
        }).rename(columns={
            'case:concept:name': 'case_count',
            'concept:name': 'activity_count'
        }).reset_index()
        
        resource_stats = resource_stats[resource_stats['org:resource'] != '']
        
        activity_resource_dist = df.groupby(['concept:name', 'org:resource']).size().unstack(fill_value=0)
        
        gini_coefficient = self._calculate_gini(resource_stats['activity_count'].values)
        
        return {
            'resource_workload': resource_stats.to_dict('records'),
            'activity_resource_distribution': activity_resource_dist.to_dict('index'),
            'workload_balance': {
                'gini_coefficient': round(gini_coefficient, 3),
                'interpretation': self._interpret_gini(gini_coefficient)
            },
            'top_performers': resource_stats.nlargest(5, 'activity_count').to_dict('records'),
            'least_active': resource_stats.nsmallest(5, 'activity_count').to_dict('records')
        }
    
    def _calculate_gini(self, values: np.ndarray) -> float:
        """计算基尼系数"""
        if len(values) == 0:
            return 0
        
        values = np.sort(values)
        n = len(values)
        cumulative = np.cumsum(values)
        return (n + 1 - 2 * np.sum(cumulative) / cumulative[-1]) / n if cumulative[-1] > 0 else 0
    
    def _interpret_gini(self, gini: float) -> str:
        """解释基尼系数"""
        if gini < 0.2:
            return '非常平均'
        elif gini < 0.3:
            return '相对平均'
        elif gini < 0.4:
            return '比较合理'
        elif gini < 0.5:
            return '差距较大'
        else:
            return '差距悬殊'
    
    def get_social_network_analysis(self, event_log_id: int) -> Dict[str, Any]:
        """获取社会网络分析"""
        collaboration_network = self.build_resource_collaboration_network(event_log_id)
        roles = self.identify_roles(event_log_id)
        work_distribution = self.analyze_work_distribution(event_log_id)
        
        return {
            'collaboration_network': collaboration_network,
            'role_identification': roles,
            'work_distribution': work_distribution,
            'summary': {
                'total_resources': collaboration_network.get('statistics', {}).get('total_resources', 0),
                'total_roles': roles.get('total_roles', 0),
                'workload_balance': work_distribution.get('workload_balance', {})
            }
        }
