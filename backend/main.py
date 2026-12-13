import os
import re
import sqlite3
import tempfile
from datetime import datetime

from flask import Flask, jsonify, send_file, after_this_request
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

from routes.productos_routes import productos_bp
from routes.ventas_routes import ventas_bp
from db.connection import BACKEND_DIR, PROJECT_DIR, get_connection

app = Flask(__name__)

@app.route("/")
def home():
    return "Servidor Flask funcionando"


@app.route("/api/health", methods=["GET"])
def health():
    conexion = get_connection()
    if conexion is None:
        return jsonify({"status": "error", "database": "unavailable"}), 503
    try:
        with conexion.cursor() as cursor:
            cursor.execute("SELECT 1;")
            cursor.fetchone()
        return jsonify({"status": "ok", "database": "sqlite"}), 200
    except Exception as exc:
        return jsonify({"status": "error", "error": str(exc)}), 503
    finally:
        conexion.close()

@app.route("/api/sistema/backup", methods=["GET"])
def descargar_backup():
    db_path = os.getenv("DB_PATH")
    if not db_path:
        db_path = os.path.join(PROJECT_DIR, "database", "minimarket.sqlite3")
    elif not os.path.isabs(db_path):
        db_path = os.path.normpath(os.path.join(BACKEND_DIR, db_path))

    if not os.path.isfile(db_path):
        return jsonify({"error": "No existe la base de datos SQLite"}), 404

    descriptor, backup_path = tempfile.mkstemp(
        prefix="backup_minimarket_",
        suffix=".sqlite3",
    )
    os.close(descriptor)

    try:
        source = sqlite3.connect(db_path)
        destination = sqlite3.connect(backup_path)
        try:
            source.backup(destination)
        finally:
            destination.close()
            source.close()
    except sqlite3.Error as exc:
        if os.path.exists(backup_path):
            os.unlink(backup_path)
        return jsonify({"error": f"No se pudo crear el backup: {exc}"}), 500

    fecha_hora = datetime.now().strftime("%Y%m%d_%H%M%S")

    @after_this_request
    def limpiar_backup(response):
        try:
            if os.path.exists(backup_path):
                os.unlink(backup_path)
        except OSError:
            pass
        return response

    return send_file(
        backup_path,
        as_attachment=True,
        download_name=f"backup_minimarket_{fecha_hora}.sqlite3",
        mimetype="application/vnd.sqlite3",
    )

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