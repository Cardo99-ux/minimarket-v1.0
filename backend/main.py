import os
import re

from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

from routes.productos_routes import productos_bp
from routes.ventas_routes import ventas_bp

app = Flask(__name__)

@app.route("/")
def home():
    return "Servidor Flask funcionando"

frontend_origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")
CORS(
    app,
    supports_credentials=True,
    resources={
        r"/*": {
            "origins": re.compile(
                r"^http://("
                r"localhost|127\.0\.0\.1|"
                r"(?:192\.168\.\d{1,3}\.\d{1,3})|"
                r"(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3})|"
                r"(?:172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})"
                r"):3000$"
            )
        }
    },
)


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
    app.run(
        host="0.0.0.0",
        debug=os.getenv("FLASK_DEBUG", "0") == "1",
        port=int(os.getenv("PORT", "5000")),
    )