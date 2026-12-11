import os

from flask import Flask, jsonify
from flask_cors import CORS
from routes.productos_routes import productos_bp
from routes.ventas_routes import ventas_bp

app = Flask(__name__)

@app.route("/")
def home():
    return "Servidor Flask funcionando"

frontend_origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")
CORS(app, supports_credentials=True, resources={r"/*": {"origins": frontend_origin}})


# Registrar los blueprints con prefijos
app.register_blueprint(productos_bp, url_prefix='/api/productos')
app.register_blueprint(ventas_bp, url_prefix='/api/ventas')

@app.errorhandler(405)
def method_not_allowed(_error):
    return jsonify({"error": "Metodo no permitido"}), 405

@app.errorhandler(404)
def not_found(_error):
    return jsonify({"error": "Ruta no encontrada"}), 404

# Ejecutar la app en el puerto 5000
if __name__ == '__main__':
    app.run(debug=os.getenv("FLASK_DEBUG", "0") == "1", port=int(os.getenv("PORT", "5000")))