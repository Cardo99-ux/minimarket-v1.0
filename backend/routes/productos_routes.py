from flask import Blueprint, request, jsonify
from dao.productos import Productos

productos_bp = Blueprint('productos_bp', __name__)

def _json_object():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else None

# ======================
# ENDPOINTS NORMALES
# ======================

@productos_bp.route('/', methods=['GET'])
def obtener_todos():
    include_inactivos = request.args.get("inactivos", "").lower() in ("1", "true", "si", "yes")
    return jsonify(Productos().obtener_todos_con_detalle(include_inactivos))

@productos_bp.route('/buscar', methods=['GET'])
def buscar_por_codigo():
    codigo = request.args.get('codigo_barra')
    if not codigo:
        return jsonify({"error": "Falta el parámetro 'codigo_barra'"}), 400
    return jsonify(Productos().busqueda_por_lector(codigo))

@productos_bp.route('/tipos', methods=['GET'])
def obtener_tipos():
    return jsonify(Productos().obtener_tipos())

@productos_bp.route('/tipos', methods=['POST'])
def agregar_tipo():
    data = _json_object()
    if data is None or not str(data.get("detalle", "")).strip():
        return jsonify({"error": "Se requiere el nombre de la categoria"}), 400
    resultado = Productos().agregar_tipo(str(data["detalle"]))
    status = 400 if "error" in resultado else 201
    return jsonify(resultado), status

@productos_bp.route('/distribuidores', methods=['GET'])
def obtener_distribuidores():
    return jsonify(Productos().obtener_distribuidores_completo())

@productos_bp.route('/distribuidores', methods=['POST'])
def agregar_distribuidor():
    data = _json_object()
    if data is None or not str(data.get("nombre", "")).strip():
        return jsonify({"error": "Se requiere el nombre"}), 400
    resultado = Productos().agregar_distribuidor(
        str(data["nombre"]),
        str(data.get("cuit", "") or ""),
        str(data.get("telefono", "") or ""),
        str(data.get("direccion", "") or ""),
        str(data.get("email", "") or ""),
    )
    if resultado.get("error") == "distribuidor_inactivo":
        return jsonify(resultado), 409
    status = 400 if "error" in resultado else 201
    return jsonify(resultado), status

@productos_bp.route('/distribuidores/<int:id_distribuidor>', methods=['PUT'])
def actualizar_distribuidor(id_distribuidor):
    data = _json_object()
    if data is None or not str(data.get("nombre", "")).strip():
        return jsonify({"error": "Se requiere el nombre"}), 400
    resultado = Productos().actualizar_distribuidor(
        id_distribuidor,
        str(data["nombre"]),
        str(data.get("cuit", "") or ""),
        str(data.get("telefono", "") or ""),
        str(data.get("direccion", "") or ""),
        str(data.get("email", "") or ""),
    )
    status = 404 if "no existe" in resultado.get("error", "") else (400 if "error" in resultado else 200)
    return jsonify(resultado), status

@productos_bp.route('/distribuidores/<int:id_distribuidor>', methods=['DELETE'])
def eliminar_distribuidor(id_distribuidor):
    resultado = Productos().eliminar_distribuidor(id_distribuidor)
    status = 404 if "no existe" in resultado.get("error", "") else (400 if "error" in resultado else 200)
    return jsonify(resultado), status

@productos_bp.route('/distribuidores/<int:id_distribuidor>/reactivar', methods=['PUT'])
def reactivar_distribuidor(id_distribuidor):
    data = _json_object()
    resultado = Productos().reactivar_distribuidor(id_distribuidor, data)
    status = 404 if "no existe" in resultado.get("error", "") else (400 if "error" in resultado else 200)
    return jsonify(resultado), status

@productos_bp.route('/', methods=['POST'])
def agregar_producto():
    data = _json_object()
    campos = ("nombre", "codigo_barra", "unidad_medida", "precio_venta", "stock", "id_tipo_producto", "id_distribuidora")
    if data is None or any(campo not in data for campo in campos):
        return jsonify({"error": "Faltan campos requeridos"}), 400
    try:
        precio_venta = float(data["precio_venta"])
        precio_costo = float(data.get("precio_costo", 0))
        stock = float(data["stock"]) if str(data["unidad_medida"]).strip().lower() == "kg" else int(data["stock"])
    except (TypeError, ValueError, OverflowError):
        return jsonify({"error": "Los valores numericos del producto no son validos"}), 400
    if precio_venta < 0 or precio_costo < 0:
        return jsonify({"error": "Los precios no pueden ser negativos"}), 400
    if str(data["unidad_medida"]).strip().lower() == "unidad" and (stock < 0 or not float(stock).is_integer()):
        return jsonify({"error": "El stock de productos por unidad debe ser un numero entero mayor o igual a cero"}), 400
    if stock < 0:
        return jsonify({"error": "El stock no puede ser negativo"}), 400
    nuevo_producto = Productos().agregar_producto(
        data["nombre"], data["codigo_barra"], data["unidad_medida"], precio_venta,
        stock, data["id_tipo_producto"], data["id_distribuidora"], precio_costo,
    )
    if isinstance(nuevo_producto, dict):
        if nuevo_producto.get("error") == "producto_inactivo":
            return jsonify(nuevo_producto), 409
        return jsonify(nuevo_producto), 400
    if nuevo_producto is None:
        return jsonify({"error": "No se pudo agregar el producto"}), 400
    return jsonify({"id": nuevo_producto}), 201

@productos_bp.route('/<int:id_producto>', methods=['PUT'])
def actualizar_producto(id_producto):
    data = _json_object()
    campos = ("nombre", "codigo_barra", "unidad_medida", "precio_venta", "stock", "id_tipo_producto", "id_distribuidora")
    if data is None or any(campo not in data for campo in campos):
        return jsonify({"error": "Faltan campos requeridos"}), 400
    try:
        precio_venta = float(data["precio_venta"])
        precio_costo = float(data.get("precio_costo", 0))
        stock = float(data["stock"]) if str(data["unidad_medida"]).strip().lower() == "kg" else int(data["stock"])
    except (TypeError, ValueError, OverflowError):
        return jsonify({"error": "Los valores numericos del producto no son validos"}), 400
    if precio_venta < 0 or precio_costo < 0:
        return jsonify({"error": "Los precios no pueden ser negativos"}), 400
    if str(data["unidad_medida"]).strip().lower() == "unidad" and (stock < 0 or not float(stock).is_integer()):
        return jsonify({"error": "El stock de productos por unidad debe ser un numero entero mayor o igual a cero"}), 400
    if stock < 0:
        return jsonify({"error": "El stock no puede ser negativo"}), 400
    filas_afectadas = Productos().actualizar_producto(
        id_producto, data["nombre"], data["codigo_barra"], data["unidad_medida"],
        precio_venta, stock, data["id_tipo_producto"], data["id_distribuidora"], precio_costo,
    )
    if filas_afectadas is None:
        return jsonify({"error": "No se pudo actualizar el producto"}), 400
    if filas_afectadas == 0:
        return jsonify({"error": "El producto no existe"}), 404
    return jsonify({"actualizados": filas_afectadas})

@productos_bp.route('/<int:id_producto>/reactivar', methods=['PUT'])
def reactivar_producto(id_producto):
    data = _json_object()
    resultado = Productos().reactivar_producto(id_producto, data)
    status = 404 if "no existe" in resultado.get("error", "") else (400 if "error" in resultado else 200)
    return jsonify(resultado), status

@productos_bp.route('/entrada-stock', methods=['POST'])
def entrada_stock():
    data = _json_object()
    if data is None or "id_producto" not in data or "cantidad" not in data:
        return jsonify({"error": "Se requieren los campos 'id_producto' y 'cantidad'"}), 400
    resultado = Productos().registrar_entrada_stock(data["id_producto"], data["cantidad"])
    status = 400 if "error" in resultado else 200
    return jsonify(resultado), status

@productos_bp.route('/actualizar-precios-masivo', methods=['POST'])
def actualizar_precios_masivo():
    data = _json_object()
    if data is None:
        return jsonify({"error": "Se requiere un objeto JSON"}), 400

    try:
        porcentaje = float(data["porcentaje"])
        alcance = str(data["alcance"]).strip().lower()
        aplicar_a = str(data["aplicar_a"]).strip().lower()
        redondeo = str(data["redondeo"]).strip().lower()
        id_filtro = data.get("id_filtro")
        preview = bool(data.get("preview", True))

        resultado = Productos().actualizar_precios_masivo(
            porcentaje,
            alcance,
            id_filtro,
            aplicar_a,
            redondeo,
            preview,
        )
        return jsonify(resultado), 200
    except KeyError as exc:
        return jsonify({"error": f"Falta el campo requerido: {exc.args[0]}"}), 400
    except (TypeError, ValueError) as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        return jsonify({"error": f"No se pudieron actualizar los precios: {exc}"}), 500

@productos_bp.route('/ajuste-stock', methods=['POST'])
def ajuste_stock_negativo():
    data = _json_object()
    if data is None:
        return jsonify({"error": "Se requiere un objeto JSON"}), 400
    faltantes = [
        campo
        for campo in ("id_producto", "cantidad", "tipo_movimiento", "motivo")
        if campo not in data
    ]
    if faltantes:
        return jsonify({"error": f"Faltan campos: {', '.join(faltantes)}"}), 400
    resultado = Productos().ajustar_stock_negativo(
        data["id_producto"],
        data["cantidad"],
        data["tipo_movimiento"],
        data["motivo"],
    )
    status = 400 if "error" in resultado else 200
    return jsonify(resultado), status

@productos_bp.route('/movimientos/<int:id_producto>', methods=['GET'])
def historial_movimientos(id_producto):
    return jsonify(Productos().obtener_historial_movimientos(id_producto))

@productos_bp.route('/resumen-diario', methods=['GET'])
def resumen_diario():
    return jsonify(Productos().obtener_resumen_diario())

@productos_bp.route('/historial-cajas', methods=['GET'])
def historial_cajas():
    return jsonify(Productos().obtener_historial_cajas())

@productos_bp.route('/mas-vendidos-hoy', methods=['GET'])
def mas_vendidos_hoy():
    return jsonify(Productos().obtener_mas_vendidos_hoy())


# ======================
# ELIMINAR PRODUCTO
# ======================

@productos_bp.route('/<int:id_producto>', methods=['DELETE'])
def eliminar_producto(id_producto):
    resultado = Productos().eliminar_producto(id_producto)
    status = 404 if "no existe" in resultado.get("error", "") else (400 if "error" in resultado else 200)
    return jsonify(resultado), status

# ===========================
# ORDENADOS (FUNCIONA OK)
# ===========================

@productos_bp.route('/ordenados', methods=['GET'])
def productos_ordenados():
    orden = request.args.get('orden', 'stock_asc')
    tipo = request.args.get('tipo')
    busqueda = request.args.get('busqueda')
    return jsonify(Productos().obtener_productos_ordenados(orden, tipo, busqueda))
