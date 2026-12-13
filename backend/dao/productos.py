from db.connection import get_connection
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP


def redondear_decimal(valor, decimales):
    quantum = Decimal("0.001") if decimales == 3 else Decimal("0.01")
    return Decimal(str(valor)).quantize(quantum, rounding=ROUND_HALF_UP)

class Productos:
    def __init__(self, conexion=None):
        self.conexion = conexion
        self._owns_connection = conexion is None

    def _get_connection(self):
        if self.conexion is None:
            self.conexion = get_connection()
            self._owns_connection = True
        if self.conexion is None:
            raise ConnectionError("Error al conectar con la Base de Datos")
        return self.conexion

    def _close_if_owned(self, conexion):
        if conexion is not None and self._owns_connection:
            try:
                conexion.close()
            finally:
                if self.conexion is conexion:
                    self.conexion = None

    def _begin_write(self, conexion):
        if hasattr(conexion, "begin_immediate"):
            conexion.begin_immediate()
        else:
            conexion.autocommit = False

    def _ejecutar_consulta(self, query, params=None):
        conexion = None
        try:
            conexion = self._get_connection()
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(query, params)
                return cursor.fetchall()
        except Exception:
            return []
        finally:
            self._close_if_owned(conexion)

    @staticmethod
    def _precio_no_negativo(valor, campo="precio"):
        try:
            numero = Decimal(str(valor))
        except (InvalidOperation, TypeError, ValueError):
            raise ValueError(f"El {campo} debe ser un valor numerico")
        if numero < 0:
            raise ValueError(f"El {campo} no puede ser negativo")
        return redondear_decimal(numero, 2)

    @staticmethod
    def _validar_stock(unidad_medida, stock, permitir_cero=True):
        unidad = str(unidad_medida or "").strip()
        try:
            numero = Decimal(str(stock))
        except (InvalidOperation, TypeError, ValueError):
            raise ValueError("El stock debe ser un valor numerico")
        if numero < 0:
            raise ValueError("El stock no puede ser negativo")
        if unidad.lower() == "unidad" and numero != numero.to_integral_value():
            raise ValueError("El stock de productos por unidad debe ser un numero entero")
        if str(unidad_medida or "").strip().lower() == "kg":
            return redondear_decimal(numero, 3)
        return int(numero)

    @staticmethod
    def _validar_cantidad_entrada(unidad_medida, cantidad):
        unidad = str(unidad_medida or "").strip()
        try:
            numero = Decimal(str(cantidad))
        except (InvalidOperation, TypeError, ValueError):
            raise ValueError("La cantidad debe ser un valor numerico")
        if numero <= 0:
            raise ValueError("La cantidad debe ser mayor que cero")
        if unidad.lower() == "unidad" and numero != numero.to_integral_value():
            raise ValueError("La cantidad de productos por unidad debe ser un numero entero")
        if unidad.lower() == "kg":
            return redondear_decimal(numero, 3)
        if unidad.lower() == "kg":
            return redondear_decimal(numero, 3)
        return numero

    def obtener_todos_con_detalle(self, include_inactivos=False):
        where_clause = "WHERE p.activo IN (0, 1)" if include_inactivos else "WHERE p.activo = 1"
        query = """
            SELECT p.id, p.nombre, p.codigo_barra, p.unidad_medida, p.precio_venta, p.precio_costo, p.stock,
                   p.id_tipo_producto, p.id_distribuidora,
                   p.activo,
                   tp.detalle AS tipo_producto, d.nombre AS distribuidora
            FROM productos p
            LEFT JOIN tipos_productos tp ON p.id_tipo_producto = tp.id
            LEFT JOIN distribuidores d ON p.id_distribuidora = d.id
            """ + where_clause + """
            ORDER BY p.nombre;
        """
        return self._ejecutar_consulta(query)

    def obtener_tipos(self):
        return self._ejecutar_consulta("SELECT id, detalle FROM tipos_productos ORDER BY detalle;")

    def agregar_tipo(self, detalle):
        detalle = detalle.strip()
        if not detalle:
            return {"error": "El nombre de la categoria es requerido"}
        conexion = None
        try:
            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(
                    "SELECT id FROM tipos_productos WHERE LOWER(detalle) = LOWER(%s) LIMIT 1;",
                    (detalle,),
                )
                existente = cursor.fetchone()
                if existente:
                    conexion.rollback()
                    return {"error": "La categoria ya existe"}
                cursor.execute(
                    "INSERT INTO tipos_productos (detalle) VALUES (%s);",
                    (detalle,),
                )
                conexion.commit()
                return {"id": cursor.lastrowid, "detalle": detalle}
        except Exception as e:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(e)}
        finally:
            self._close_if_owned(conexion)

    def obtener_distribuidores(self):
        return self._ejecutar_consulta(
            "SELECT id, nombre FROM distribuidores WHERE activo = 1 ORDER BY nombre;"
        )

    def obtener_distribuidores_completo(self):
        return self._ejecutar_consulta(
            "SELECT id, nombre, cuit, telefono, direccion, email FROM distribuidores "
            "WHERE activo = 1 ORDER BY nombre;"
        )

    def agregar_distribuidor(self, nombre, cuit, telefono, direccion, email):
        nombre = nombre.strip()
        if not nombre:
            return {"error": "El nombre es requerido"}
        conexion = None
        try:
            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(
                    "SELECT id, nombre FROM distribuidores "
                    "WHERE activo = 0 AND LOWER(nombre) = LOWER(%s) LIMIT 1;",
                    (nombre,),
                )
                inactivo = cursor.fetchone()
                if inactivo:
                    conexion.rollback()
                    return {
                        "error": "distribuidor_inactivo",
                        "id_distribuidor": inactivo["id"],
                        "nombre": inactivo["nombre"],
                        "mensaje": "Ya existe un distribuidor dado de baja con ese nombre.",
                    }
                cursor.execute(
                    "SELECT id FROM distribuidores WHERE activo = 1 AND LOWER(nombre) = LOWER(%s) LIMIT 1;",
                    (nombre,),
                )
                if cursor.fetchone():
                    conexion.rollback()
                    return {"error": "Ya existe un distribuidor con ese nombre"}
                cursor.execute(
                    """INSERT INTO distribuidores (nombre, cuit, telefono, direccion, email)
                    VALUES (%s, %s, %s, %s, %s);""",
                    (nombre, cuit or None, telefono or None, direccion or None, email or None),
                )
                conexion.commit()
                return {"id": cursor.lastrowid}
        except Exception as e:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(e)}
        finally:
            self._close_if_owned(conexion)

    def actualizar_distribuidor(self, id_distribuidor, nombre, cuit, telefono, direccion, email):
        nombre = nombre.strip()
        if not nombre:
            return {"error": "El nombre es requerido"}
        conexion = None
        try:
            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(
                    "SELECT id FROM distribuidores "
                    "WHERE activo = 1 AND LOWER(nombre) = LOWER(%s) AND id <> %s LIMIT 1;",
                    (nombre, id_distribuidor),
                )
                if cursor.fetchone():
                    conexion.rollback()
                    return {"error": "Ya existe un distribuidor con ese nombre"}
                cursor.execute(
                    """UPDATE distribuidores
                    SET nombre = %s, cuit = %s, telefono = %s, direccion = %s, email = %s
                    WHERE id = %s AND activo = 1;""",
                    (nombre, cuit or None, telefono or None, direccion or None, email or None, id_distribuidor),
                )
                conexion.commit()
                if cursor.rowcount == 0:
                    return {"error": "El distribuidor no existe"}
                return {"actualizados": cursor.rowcount}
        except Exception as e:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(e)}
        finally:
            self._close_if_owned(conexion)

    def eliminar_distribuidor(self, id_distribuidor):
        conexion = None
        try:
            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor() as cursor:
                cursor.execute(
                    "UPDATE distribuidores SET activo = 0 WHERE id = %s AND activo = 1;",
                    (id_distribuidor,),
                )
                conexion.commit()
                if cursor.rowcount == 0:
                    return {"error": "El distribuidor no existe"}
                return {"eliminado": True}
        except Exception as e:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(e)}
        finally:
            self._close_if_owned(conexion)

    def busqueda_por_lector(self, codigo_barra):
        query = """
            SELECT id, nombre, precio_venta, precio_costo, stock, unidad_medida
            FROM productos
            WHERE activo = 1 AND codigo_barra = %s;
        """
        return self._ejecutar_consulta(query, (codigo_barra,))

    def agregar_producto(
        self,
        nombre,
        codigo_barra,
        unidad_medida,
        precio_venta,
        stock,
        id_tipo_producto,
        id_distribuidora,
        precio_costo=0,
    ):
        try:
            precio_venta = self._precio_no_negativo(precio_venta, "precio de venta")
            precio_costo = self._precio_no_negativo(precio_costo, "precio de costo")
            stock = self._validar_stock(unidad_medida, stock)
        except ValueError as e:
            return None
        query = """
            INSERT INTO productos
            (nombre, codigo_barra, unidad_medida, precio_venta, precio_costo, stock,
             id_tipo_producto, id_distribuidora, activo)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 1);
        """
        conexion = None
        try:
            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor() as cursor:
                cursor.execute(
                    "SELECT id, nombre FROM productos "
                    "WHERE activo = 0 AND codigo_barra = %s LIMIT 1;",
                    (codigo_barra,),
                )
                inactivo = cursor.fetchone()
                if inactivo:
                    conexion.rollback()
                    id_inactivo = inactivo[0] if isinstance(inactivo, tuple) else inactivo["id"]
                    nombre_inactivo = inactivo[1] if isinstance(inactivo, tuple) else inactivo["nombre"]
                    return {
                        "error": "producto_inactivo",
                        "id_producto": id_inactivo,
                        "nombre": nombre_inactivo,
                        "mensaje": "El código de barras pertenece a un producto dado de baja. ¿Deseás reactivarlo?",
                    }
                cursor.execute(
                    query,
                    (
                        nombre,
                        codigo_barra,
                        unidad_medida,
                        precio_venta,
                        precio_costo,
                        stock,
                        id_tipo_producto,
                        id_distribuidora,
                    ),
                )
                conexion.commit()
                return cursor.lastrowid
        except Exception as e:
            if conexion is not None:
                conexion.rollback()
            return None
        finally:
            self._close_if_owned(conexion)

    def actualizar_producto(
        self,
        id_producto,
        nombre,
        codigo_barra,
        unidad_medida,
        precio_venta,
        stock,
        id_tipo_producto,
        id_distribuidora,
        precio_costo=0,
    ):
        try:
            precio_venta = self._precio_no_negativo(precio_venta, "precio de venta")
            precio_costo = self._precio_no_negativo(precio_costo, "precio de costo")
            stock = self._validar_stock(unidad_medida, stock)
        except ValueError:
            return None
        query = """
            UPDATE productos
            SET nombre = %s, codigo_barra = %s, unidad_medida = %s, precio_venta = %s,
                precio_costo = %s, stock = %s, id_tipo_producto = %s, id_distribuidora = %s
            WHERE id = %s AND activo = 1;
        """
        conexion = None
        try:
            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor() as cursor:
                cursor.execute(
                    query,
                    (
                        nombre,
                        codigo_barra,
                        unidad_medida,
                        precio_venta,
                        precio_costo,
                        stock,
                        id_tipo_producto,
                        id_distribuidora,
                        id_producto,
                    ),
                )
                conexion.commit()
                return cursor.rowcount
        except Exception as e:
            if conexion is not None:
                conexion.rollback()
            return None
        finally:
            self._close_if_owned(conexion)

    def registrar_entrada_stock(self, id_producto, cantidad):
        conexion = None
        try:
            id_producto = int(id_producto)
            if id_producto <= 0:
                raise ValueError("El producto y la cantidad deben ser valores positivos")
            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor() as cursor:
                cursor.execute(
                    "SELECT unidad_medida FROM productos WHERE id = %s AND activo = 1;",
                    (id_producto,),
                )
                registro = cursor.fetchone()
                if registro is None:
                    raise ValueError("El producto no existe")
                unidad_medida = registro[0] if isinstance(registro, tuple) else registro["unidad_medida"]
                cantidad = self._validar_cantidad_entrada(unidad_medida, cantidad)
                if unidad_medida.strip().lower() == "kg":
                    cantidad = redondear_decimal(cantidad, 3)
                    cursor.execute(
                        "UPDATE productos SET stock = round(stock + ?, 3) WHERE id = ?;",
                        (cantidad, id_producto),
                    )
                else:
                    cursor.execute(
                        "UPDATE productos SET stock = stock + ? WHERE id = ?;",
                        (int(cantidad), id_producto),
                    )
                cursor.execute("INSERT INTO movimientos_stock (tipo_movimiento, cantidad, fecha, id_producto) VALUES ('ENTRADA_COMPRA', %s, CURDATE(), %s);", (cantidad, id_producto))
                conexion.commit()
                return {"status": "ok"}
        except Exception as e:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(e)}
        finally:
            self._close_if_owned(conexion)

    def ajustar_stock_negativo(self, id_producto, cantidad, tipo_movimiento, motivo):
        conexion = None
        try:
            id_producto = int(id_producto)
            tipo_movimiento = str(tipo_movimiento or "").strip().upper()
            motivo = str(motivo or "").strip()
            if id_producto <= 0:
                raise ValueError("El producto no es valido")
            if tipo_movimiento not in ("MERMA", "AJUSTE_NEGATIVO"):
                raise ValueError("El tipo de movimiento no es valido")
            if not motivo:
                raise ValueError("El motivo es requerido")

            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor() as cursor:
                cursor.execute(
                    "SELECT id, unidad_medida, stock FROM productos "
                    "WHERE id = %s AND activo = 1;",
                    (id_producto,),
                )
                registro = cursor.fetchone()
                if registro is None:
                    raise ValueError("El producto no existe o esta dado de baja")

                unidad_medida = registro[1] if isinstance(registro, tuple) else registro["unidad_medida"]
                stock_actual = registro[2] if isinstance(registro, tuple) else registro["stock"]
                if unidad_medida.strip().lower() == "kg":
                    cantidad = self._validar_cantidad_entrada(unidad_medida, cantidad)
                else:
                    cantidad = self._validar_cantidad_entrada(unidad_medida, cantidad)
                    if cantidad != cantidad.to_integral_value():
                        raise ValueError("La cantidad de productos por unidad debe ser un numero entero")

                stock_actual = Decimal(str(stock_actual))
                if stock_actual < cantidad:
                    raise ValueError("El ajuste supera el stock disponible")

                if unidad_medida.strip().lower() == "kg":
                    cursor.execute(
                        "UPDATE productos SET stock = round(stock - %s, 3) "
                        "WHERE id = %s AND activo = 1;",
                        (cantidad, id_producto),
                    )
                else:
                    cursor.execute(
                        "UPDATE productos SET stock = stock - %s "
                        "WHERE id = %s AND activo = 1;",
                        (int(cantidad), id_producto),
                    )
                cursor.execute(
                    """
                    INSERT INTO movimientos_stock
                    (tipo_movimiento, cantidad, motivo, fecha, id_producto)
                    VALUES (%s, %s, %s, date('now', 'localtime'), %s);
                    """,
                    (tipo_movimiento, cantidad, motivo, id_producto),
                )
                conexion.commit()
                return {"status": "ok", "tipo_movimiento": tipo_movimiento}
        except Exception as exc:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(exc)}
        finally:
            self._close_if_owned(conexion)

    @staticmethod
    def _redondear_precio_masivo(valor, redondeo):
        numero = Decimal(str(valor))
        if redondeo == "ninguno":
            return numero.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        multiplo = {
            "decena": Decimal("10"),
            "cincuenta": Decimal("50"),
            "centena": Decimal("100"),
        }.get(redondeo)
        if multiplo is None:
            raise ValueError("El tipo de redondeo no es valido")
        return (numero / multiplo).quantize(Decimal("1"), rounding=ROUND_HALF_UP) * multiplo

    def actualizar_precios_masivo(
        self,
        porcentaje,
        alcance,
        id_filtro,
        aplicar_a,
        redondeo,
        preview,
    ):
        try:
            porcentaje_decimal = Decimal(str(porcentaje))
        except (InvalidOperation, TypeError, ValueError):
            raise ValueError("El porcentaje debe ser numerico")
        if porcentaje_decimal == 0 or porcentaje_decimal <= Decimal("-100"):
            raise ValueError("El porcentaje debe ser distinto de 0 y mayor que -100")
        if alcance not in ("todos", "categoria", "distribuidor"):
            raise ValueError("El alcance no es valido")
        if alcance in ("categoria", "distribuidor") and (
            id_filtro is None or int(id_filtro) <= 0
        ):
            raise ValueError("Se requiere un id_filtro valido")
        if aplicar_a not in ("venta", "costo", "ambos"):
            raise ValueError("El tipo de precio a actualizar no es valido")
        if redondeo not in ("ninguno", "decena", "cincuenta", "centena"):
            raise ValueError("El tipo de redondeo no es valido")

        where = "WHERE p.activo = 1"
        params = []
        if alcance == "categoria":
            where += " AND p.id_tipo_producto = %s"
            params.append(int(id_filtro))
        elif alcance == "distribuidor":
            where += " AND p.id_distribuidora = %s"
            params.append(int(id_filtro))

        query = (
            "SELECT p.id, p.nombre, p.precio_venta, p.precio_costo "
            "FROM productos p " + where + " ORDER BY p.nombre;"
        )
        conexion = self._get_connection()
        try:
            if not preview:
                self._begin_write(conexion)
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(query, tuple(params))
                filas = cursor.fetchall()

            productos = []
            for fila in filas:
                precio_venta_actual = Decimal(str(fila["precio_venta"] or 0))
                precio_costo_actual = Decimal(str(fila["precio_costo"] or 0))
                precio_venta_nuevo = precio_venta_actual
                precio_costo_nuevo = precio_costo_actual

                if aplicar_a in ("venta", "ambos"):
                    calculado = precio_venta_actual * (
                        Decimal("1") + porcentaje_decimal / Decimal("100")
                    )
                    if calculado < 0:
                        raise ValueError("El porcentaje produciria un precio negativo")
                    precio_venta_nuevo = self._redondear_precio_masivo(
                        calculado, redondeo
                    )

                if aplicar_a in ("costo", "ambos"):
                    calculado = precio_costo_actual * (
                        Decimal("1") + porcentaje_decimal / Decimal("100")
                    )
                    if calculado < 0:
                        raise ValueError("El porcentaje produciria un precio negativo")
                    precio_costo_nuevo = self._redondear_precio_masivo(
                        calculado, redondeo
                    )

                productos.append({
                    "id": fila["id"],
                    "nombre": fila["nombre"],
                    "precio_venta_actual": float(precio_venta_actual.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
                    "precio_venta_nuevo": float(precio_venta_nuevo.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
                    "precio_costo_actual": float(precio_costo_actual.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
                    "precio_costo_nuevo": float(precio_costo_nuevo.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
                })

            if preview:
                return {
                    "cantidad_afectados": len(productos),
                    "productos": productos,
                }

            with conexion.cursor() as cursor:
                for producto in productos:
                    campos = []
                    valores = []
                    if aplicar_a in ("venta", "ambos"):
                        campos.append("precio_venta = %s")
                        valores.append(
                            round(float(producto["precio_venta_nuevo"]), 2)
                        )
                    if aplicar_a in ("costo", "ambos"):
                        campos.append("precio_costo = %s")
                        valores.append(
                            round(float(producto["precio_costo_nuevo"]), 2)
                        )
                    valores.append(producto["id"])
                    cursor.execute(
                        "UPDATE productos SET " + ", ".join(campos)
                        + " WHERE id = %s AND activo = 1;",
                        tuple(valores),
                    )
            conexion.commit()
            return {"actualizados": len(productos)}
        except Exception:
            conexion.rollback()
            raise
        finally:
            self._close_if_owned(conexion)

    def obtener_historial_movimientos(self, id_producto):
        query = """
            SELECT ms.id, ms.tipo_movimiento, ms.cantidad, ms.motivo, ms.fecha,
                   CASE WHEN ms.tipo_movimiento LIKE 'ENTRADA%' THEN 'success'
                        WHEN ms.tipo_movimiento LIKE 'SALIDA%' THEN 'danger'
                        ELSE 'info' END AS tipo_color
            FROM movimientos_stock ms
            WHERE ms.id_producto = %s
            ORDER BY ms.fecha DESC;
        """
        return self._ejecutar_consulta(query, (id_producto,))

    def obtener_resumen_diario(self):
        conexion = None
        try:
            conexion = self._get_connection()
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute("""
                    SELECT COALESCE(SUM(v.total), 0) AS total_ventas, 
                           COUNT(v.id) AS cantidad_ventas
                    FROM ventas v 
                    WHERE v.fecha = CURDATE() AND v.estado = 'COMPLETADA';
                """)
                resumen_ventas = cursor.fetchone()
                cursor.execute("""
                    SELECT COUNT(*) AS productos_bajo_stock
                    FROM productos
                    WHERE activo = 1 AND stock <= 5;
                """)
                resumen_stock = cursor.fetchone()
                return {
                    "total_ventas": resumen_ventas['total_ventas'],
                    "cantidad_ventas": resumen_ventas['cantidad_ventas'],
                    "productos_bajo_stock": resumen_stock['productos_bajo_stock']
                }

        except Exception as e:
            print(f"Error al obtener resumen diario: {e}")
            return {"error": str(e)}
        finally:
            self._close_if_owned(conexion)

    def obtener_historial_cajas(self):
        query = """
            SELECT c.id, c.fecha_apertura, c.fecha_cierre, c.saldo_inicial,
                   c.saldo_final, c.estado,
                   COALESCE(SUM(v.total), 0) AS total_ventas
            FROM caja c
            LEFT JOIN ventas v ON v.id_caja = c.id AND v.estado = 'COMPLETADA'
            GROUP BY c.id, c.fecha_apertura, c.fecha_cierre, c.saldo_inicial,
                     c.saldo_final, c.estado
            ORDER BY c.fecha_apertura DESC;
        """
        return self._ejecutar_consulta(query)

    def obtener_mas_vendidos_hoy(self):
        query = """
            SELECT p.id AS id_producto, p.nombre, SUM(dv.cantidad) AS total_vendido
            FROM detalle_ventas dv
            JOIN ventas v ON dv.id_venta = v.id
            JOIN productos p ON dv.id_producto = p.id
            WHERE v.fecha = CURDATE() AND v.estado = 'COMPLETADA'
            GROUP BY p.id, p.nombre
            ORDER BY total_vendido DESC;
        """
        return self._ejecutar_consulta(query)

    def obtener_productos_ordenados(self, orden="stock_asc", tipo=None, busqueda=None):
        query = """
            SELECT 
                p.*, 
                tp.detalle AS tipo_producto,
                d.nombre AS distribuidor,
                CASE WHEN p.stock <= 5 THEN 1 ELSE 0 END AS alerta_critica
            FROM productos p
            LEFT JOIN tipos_productos tp ON p.id_tipo_producto = tp.id

            -- ------------------------- CAMBIO 2 -------------------------
            -- Estaba "id_distribuidor" pero tu columna real es id_distribuidora
            LEFT JOIN distribuidores d ON p.id_distribuidora = d.id
            -- ------------------------------------------------------------

            WHERE p.activo = 1
        """

        params = {}

        if tipo:
            query += " AND p.id_tipo_producto = %(tipo)s"
            params["tipo"] = tipo

        if busqueda:
            query += " AND (p.nombre LIKE %(busqueda)s OR p.codigo_barra LIKE %(busqueda)s)"
            params["busqueda"] = f"%{busqueda}%"

        orden_map = {
            "stock_asc": "p.stock ASC",
            "stock_desc": "p.stock DESC",
            "nombre_asc": "p.nombre ASC",
            "precio_asc": "p.precio_venta ASC",
            "precio_desc": "p.precio_venta DESC",
            "nuevo": "p.id DESC"
        }

        orden_sql = orden_map.get(orden, "p.stock ASC")
        query += f" ORDER BY {orden_sql}, p.nombre ASC"

        return self._ejecutar_consulta(query, params)

    def eliminar_producto(self, id_producto):
        conexion = None
        try:
            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor() as cursor:
                cursor.execute(
                    "UPDATE productos SET activo = 0 WHERE id = %s AND activo = 1;",
                    (id_producto,),
                )
                conexion.commit()
                if cursor.rowcount == 0:
                    return {"error": "El producto no existe"}
                return {"status": "ok"}
        except Exception as e:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(e)}
        finally:
            self._close_if_owned(conexion)

    def reactivar_producto(self, id_producto, data=None):
        data = data or {}
        conexion = None
        try:
            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor() as cursor:
                cursor.execute(
                    "SELECT id, unidad_medida FROM productos WHERE id = %s;",
                    (id_producto,),
                )
                registro = cursor.fetchone()
                if registro is None:
                    conexion.rollback()
                    return {"error": "El producto no existe"}

                unidad_medida = data.get("unidad_medida")
                if unidad_medida is None:
                    unidad_medida = registro[1] if isinstance(registro, tuple) else registro["unidad_medida"]

                campos = []
                params = []
                for clave, columna in (
                    ("nombre", "nombre"),
                    ("codigo_barra", "codigo_barra"),
                    ("unidad_medida", "unidad_medida"),
                    ("id_tipo_producto", "id_tipo_producto"),
                    ("id_distribuidora", "id_distribuidora"),
                ):
                    if clave in data:
                        campos.append(f"{columna} = %s")
                        params.append(data[clave])

                if "precio_venta" in data:
                    campos.append("precio_venta = %s")
                    params.append(self._precio_no_negativo(data["precio_venta"], "precio de venta"))
                if "precio_costo" in data:
                    campos.append("precio_costo = %s")
                    params.append(self._precio_no_negativo(data["precio_costo"], "precio de costo"))
                if "stock" in data:
                    campos.append("stock = %s")
                    params.append(self._validar_stock(unidad_medida, data["stock"]))

                campos.append("activo = 1")
                set_clause = ", ".join(campos)
                params.append(id_producto)
                cursor.execute(
                    f"UPDATE productos SET {set_clause} WHERE id = %s;",
                    tuple(params),
                )
                conexion.commit()
                if cursor.rowcount == 0:
                    return {"error": "El producto no existe"}
                return {"id_producto": id_producto, "activo": True}
        except Exception as exc:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(exc)}
        finally:
            self._close_if_owned(conexion)

    def reactivar_distribuidor(self, id_distribuidor, data=None):
        data = data or {}
        conexion = None
        try:
            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor() as cursor:
                cursor.execute(
                    "SELECT id FROM distribuidores WHERE id = %s;",
                    (id_distribuidor,),
                )
                if cursor.fetchone() is None:
                    conexion.rollback()
                    return {"error": "El distribuidor no existe"}

                campos = []
                params = []
                for clave, columna in (
                    ("nombre", "nombre"),
                    ("cuit", "cuit"),
                    ("telefono", "telefono"),
                    ("direccion", "direccion"),
                    ("email", "email"),
                ):
                    if clave in data:
                        campos.append(f"{columna} = %s")
                        params.append(data[clave] or None)
                campos.append("activo = 1")
                params.append(id_distribuidor)
                cursor.execute(
                    f"UPDATE distribuidores SET {', '.join(campos)} WHERE id = %s;",
                    tuple(params),
                )
                conexion.commit()
                return {"id_distribuidor": id_distribuidor, "activo": True}
        except Exception as exc:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(exc)}
        finally:
            self._close_if_owned(conexion)
