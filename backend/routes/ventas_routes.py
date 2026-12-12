from flask import Blueprint, request, jsonify
from dao.ventas import Ventas

ventas_bp = Blueprint('ventas_bp', __name__)

def _json_object():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else None

# =============================
# GET medios de pago
# =============================
@ventas_bp.route('/medios-pago', methods=['GET'])
def obtener_medios_pago():
    return jsonify(Ventas().obtener_medios_pago())

# =============================
# ✅ Registrar una venta con validación de stock
# =============================
@ventas_bp.route('/', methods=['POST'])
def registrar_venta():
    data = _json_object()
    if data is None:
        return jsonify({"error": "Se requiere un objeto JSON"}), 400
    faltantes = [campo for campo in ("total_venta", "id_medio_pago", "items") if campo not in data]
    if faltantes:
        return jsonify({"error": f"Faltan campos: {', '.join(faltantes)}"}), 400
    resultado = Ventas().registrar_venta(
        total_venta=data["total_venta"],
        id_medio_pago=data.get("id_medio_pago"),
        items=data["items"],
    )
    status = 400 if "error" in resultado else 200
    return jsonify(resultado), status

# =============================
# GET carrito actual
# =============================
@ventas_bp.route('/carrito-actual', methods=['GET'])
def carrito_actual():
    query = """
        SELECT dv.*, p.nombre AS producto
        FROM detalle_ventas dv
        LEFT JOIN productos p ON dv.id_producto = p.id
        WHERE dv.id_venta = (
            SELECT id FROM ventas
            WHERE estado = 'COMPLETADA'
            ORDER BY id DESC LIMIT 1
        );
    """
    resultado = Ventas().ejecutar_consulta(query)
    return jsonify(resultado)

# =============================
# GET caja del dia
# =============================
@ventas_bp.route('/caja-del-dia', methods=['GET'])
def caja_del_dia():
    resultado = Ventas().obtener_caja_del_dia()
    return jsonify(resultado)

# =============================
# POST abrir caja
# =============================
@ventas_bp.route('/abrir-caja', methods=['POST'])
def abrir_caja():
    data = _json_object()
    if data is None or "saldo_inicial" not in data:
        return jsonify({"error": "Se requiere el campo 'saldo_inicial'"}), 400
    resultado = Ventas().abrir_caja(data["saldo_inicial"])
    status = 400 if "error" in resultado else 200
    return jsonify(resultado), status

# =============================
# GET ventas del dia
# =============================
@ventas_bp.route('/ventas-del-dia', methods=['GET'])
def ventas_del_dia():
    query = """
        SELECT v.id, v.fecha, v.total, v.estado,
               CASE
                 WHEN v.estado = 'ANULADA' THEN 'ANULADA'
                 ELSE mp.nombre
               END AS medio_pago,
               v.id_caja,
               (SELECT COUNT(*) FROM detalle_ventas dv WHERE dv.id_venta = v.id) AS cantidad_items
        FROM ventas v
        LEFT JOIN medios_pago mp ON mp.id = v.id_medio_pago
        WHERE v.fecha = CURDATE()
        ORDER BY v.id DESC;
    """
    resultado = Ventas().ejecutar_consulta(query)
    return jsonify(resultado)

# =============================
# GET totales de una venta
# =============================
@ventas_bp.route('/totales/<int:id_venta>', methods=['GET'])
def calcular_totales(id_venta):
    query = """
        SELECT
            CASE WHEN v.estado = 'ANULADA' THEN 0
                 ELSE COALESCE(SUM(dv.subtotal),0) END AS total_subtotal,
            CASE WHEN v.estado = 'ANULADA' THEN 0
                 ELSE COALESCE(SUM(dv.iva),0) END AS total_iva,
            CASE WHEN v.estado = 'ANULADA' THEN 0
                 ELSE COALESCE(SUM(dv.subtotal + dv.iva),0) END AS total_general
        FROM ventas v
        LEFT JOIN detalle_ventas dv ON dv.id_venta = v.id
        WHERE v.id = %s
        GROUP BY v.estado;
    """
    resultado = Ventas().ejecutar_consulta(query, (id_venta,), fetchone=True)
    return jsonify(resultado)

# =============================
# POST calcular cambio y desglose
# =============================
@ventas_bp.route('/calcular-cambio', methods=['POST'])
def calcular_cambio():
    data = _json_object()
    if data is None or "total" not in data or "pago" not in data:
        return jsonify({"error": "Se requieren los campos 'total' y 'pago'"}), 400
    resultado = Ventas().calcular_cambio(data["total"], data["pago"])
    status = 400 if "error" in resultado else 200
    return jsonify(resultado), status

# =============================
# GET historial completo de cajas
# =============================
@ventas_bp.route('/historial-cajas-completo', methods=['GET'])
def historial_cajas_completo():
    periodo = request.args.get('periodo', 'diario')
    resultado = Ventas().obtener_historial_cajas_completo(periodo)
    return jsonify(resultado)


# =============================
# DELETE anular venta
# =============================
@ventas_bp.route('/anular-venta/<int:id_venta>', methods=['DELETE'])
def anular_venta(id_venta):
    resultado = Ventas().anular_venta(id_venta)
    status = 400 if "error" in resultado else 200
    return jsonify(resultado), status

# =============================
# POST cerrar caja
# =============================
@ventas_bp.route('/cerrar-caja', methods=['POST'])
def cerrar_caja():
    data = _json_object()
    if data is None or "id_caja" not in data or "saldo_final" not in data:
        return jsonify({"error": "Se requieren los campos 'id_caja' y 'saldo_final'"}), 400
    resultado = Ventas().cerrar_caja(data["id_caja"], data["saldo_final"])
    status = 400 if "error" in resultado else 200
    return jsonify(resultado), status

@ventas_bp.route('/caja/movimiento', methods=['POST'])
def registrar_movimiento_caja():
    data = _json_object()
    if data is None:
        return jsonify({"error": "Se requiere un objeto JSON"}), 400
    faltantes = [campo for campo in ("tipo", "monto", "motivo") if campo not in data]
    if faltantes:
        return jsonify({"error": f"Faltan campos: {', '.join(faltantes)}"}), 400
    resultado = Ventas().registrar_movimiento_caja(
        data["tipo"],
        data["monto"],
        data["motivo"],
    )
    status = 400 if "error" in resultado else 201
    return jsonify(resultado), status

@ventas_bp.route('/caja/<int:id_caja>/movimientos', methods=['GET'])
def obtener_movimientos_caja(id_caja):
    resultado = Ventas().obtener_movimientos_caja(id_caja)
    status = 400 if isinstance(resultado, dict) and "error" in resultado else 200
    return jsonify(resultado), status

# =============================
# GET detalle de venta
# =============================
@ventas_bp.route('/detalle-venta/<int:id_venta>', methods=['GET'])
def detalle_venta(id_venta):
    resultado = Ventas().obtener_detalle_venta(id_venta)
    return jsonify(resultado)
