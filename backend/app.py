import os
import sys
import webbrowser
from threading import Timer
from flask import Flask, send_from_directory
from flask_cors import CORS
from config import config, Config
from extensions import db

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
from pm4py.visualization.process_tree import visualizer as pt_visualizer
from pm4py.visualization.heuristics_net import visualizer as hn_visualizer

def create_app(config_name='default'):
    app = Flask(
        __name__,
        static_folder=Config.STATIC_FOLDER,
        static_url_path=Config.STATIC_URL_PATH
    )
    app.config.from_object(config[config_name])
    config[config_name].init_app(app)
    
    CORS(app)
    db.init_app(app)
    
    from routes.api import api_bp
    from routes.process_mining import mining_bp
    from routes.simulation import simulation_bp
    
    app.register_blueprint(api_bp, url_prefix='/api')
    app.register_blueprint(mining_bp, url_prefix='/api/mining')
    app.register_blueprint(simulation_bp, url_prefix='/api/simulation')
    
    @app.route('/')
    def index():
        return send_from_directory(app.static_folder, 'index.html')
    
    @app.route('/<path:path>')
    def serve_static(path):
        if path.startswith('api/'):
            return '', 404
        static_path = os.path.join(app.static_folder, path)
        if os.path.exists(static_path):
            return send_from_directory(app.static_folder, path)
        return send_from_directory(app.static_folder, 'index.html')
    
    with app.app_context():
        db.create_all()
    
    return app

def open_browser():
    webbrowser.open_new('http://localhost:5000/')

def run_app():
    app = create_app('production')
    
    upload_folder = app.config.get('UPLOAD_FOLDER', 'uploads')
    if not os.path.exists(upload_folder):
        os.makedirs(upload_folder)
    
    if getattr(sys, 'frozen', False):
        Timer(1.5, open_browser).start()
    
    app.run(debug=False, port=5000, host='127.0.0.1')

if __name__ == '__main__':
    run_app()
