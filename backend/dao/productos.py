from db.connection import get_connection

class Productos:
    def __init__(self, conexion=None):
        self.conexion = conexion

    def _get_connection(self):
        if self.conexion is None:
            self.conexion = get_connection()
        if self.conexion is None:
            raise ConnectionError("Error al conectar con la Base de Datos")
        return self.conexion

    def _ejecutar_consulta(self, query, params=None):
        try:
            conexion = self._get_connection()
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(query, params)
                return cursor.fetchall()
        except Exception:
            return []

    def obtener_todos_con_detalle(self):
        query = """
            SELECT p.id, p.nombre, p.codigo_barra, p.unidad_medida, p.precio_venta, p.stock,
                   p.id_tipo_producto, p.id_distribuidora,
                   tp.detalle AS tipo_producto, d.nombre AS distribuidora
            FROM productos p
            LEFT JOIN tipos_productos tp ON p.id_tipo_producto = tp.id
            LEFT JOIN distribuidores d ON p.id_distribuidora = d.id
            ORDER BY p.nombre;
        """
        return self._ejecutar_consulta(query)

    def obtener_tipos(self):
        return self._ejecutar_consulta("SELECT id, detalle FROM tipos_productos ORDER BY detalle;")

    def agregar_tipo(self, detalle):
        detalle = detalle.strip()
        if not detalle:
            return {"error": "El nombre de la categoria es requerido"}
        try:
            conexion = self._get_connection()
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(
                    "SELECT id FROM tipos_productos WHERE LOWER(detalle) = LOWER(%s) LIMIT 1;",
                    (detalle,),
                )
                existente = cursor.fetchone()
                if existente:
                    return {"error": "La categoria ya existe"}
                cursor.execute(
                    "INSERT INTO tipos_productos (detalle) VALUES (%s);",
                    (detalle,),
                )
                conexion.commit()
                return {"id": cursor.lastrowid, "detalle": detalle}
        except Exception as e:
            if 'conexion' in locals():
                conexion.rollback()
            return {"error": str(e)}

    def obtener_distribuidores(self):
        return self._ejecutar_consulta("SELECT id, nombre FROM distribuidores ORDER BY nombre;")

    def obtener_distribuidores_completo(self):
        return self._ejecutar_consulta(
            "SELECT id, nombre, cuit, telefono, direccion, email FROM distribuidores ORDER BY nombre;"
        )

    def agregar_distribuidor(self, nombre, cuit, telefono, direccion, email):
        nombre = nombre.strip()
        if not nombre:
            return {"error": "El nombre es requerido"}
        try:
            conexion = self._get_connection()
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(
                    "SELECT id FROM distribuidores WHERE LOWER(nombre) = LOWER(%s) LIMIT 1;",
                    (nombre,),
                )
                if cursor.fetchone():
                    return {"error": "Ya existe un distribuidor con ese nombre"}
                cursor.execute(
                    """INSERT INTO distribuidores (nombre, cuit, telefono, direccion, email)
                    VALUES (%s, %s, %s, %s, %s);""",
                    (nombre, cuit or None, telefono or None, direccion or None, email or None),
                )
                conexion.commit()
                return {"id": cursor.lastrowid}
        except Exception as e:
            if 'conexion' in locals():
                conexion.rollback()
            return {"error": str(e)}

    def actualizar_distribuidor(self, id_distribuidor, nombre, cuit, telefono, direccion, email):
        nombre = nombre.strip()
        if not nombre:
            return {"error": "El nombre es requerido"}
        try:
            conexion = self._get_connection()
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(
                    "SELECT id FROM distribuidores WHERE LOWER(nombre) = LOWER(%s) AND id <> %s LIMIT 1;",
                    (nombre, id_distribuidor),
                )
                if cursor.fetchone():
                    return {"error": "Ya existe un distribuidor con ese nombre"}
                cursor.execute(
                    """UPDATE distribuidores
                    SET nombre = %s, cuit = %s, telefono = %s, direccion = %s, email = %s
                    WHERE id = %s;""",
                    (nombre, cuit or None, telefono or None, direccion or None, email or None, id_distribuidor),
                )
                conexion.commit()
                if cursor.rowcount == 0:
                    return {"error": "El distribuidor no existe"}
                return {"actualizados": cursor.rowcount}
        except Exception as e:
            if 'conexion' in locals():
                conexion.rollback()
            return {"error": str(e)}

    def eliminar_distribuidor(self, id_distribuidor):
        try:
            conexion = self._get_connection()
            with conexion.cursor() as cursor:
                cursor.execute("DELETE FROM distribuidores WHERE id = %s;", (id_distribuidor,))
                conexion.commit()
                if cursor.rowcount == 0:
                    return {"error": "El distribuidor no existe"}
                return {"eliminado": True}
        except Exception as e:
            if 'conexion' in locals():
                conexion.rollback()
            return {"error": str(e)}

    def busqueda_por_lector(self, codigo_barra):
        query = """
            SELECT id, nombre, precio_venta, stock, unidad_medida
            FROM productos
            WHERE codigo_barra = %s;
        """
        return self._ejecutar_consulta(query, (codigo_barra,))

    def agregar_producto(self, nombre, codigo_barra, unidad_medida, precio_venta, stock, id_tipo_producto, id_distribuidora):
        query = """
            INSERT INTO productos (nombre, codigo_barra, unidad_medida, precio_venta, stock, id_tipo_producto, id_distribuidora)
            VALUES (%s, %s, %s, %s, %s, %s, %s);
        """
        try:
            conexion = self._get_connection()
            with conexion.cursor() as cursor:
                cursor.execute(query, (nombre, codigo_barra, unidad_medida, precio_venta, stock, id_tipo_producto, id_distribuidora))
                conexion.commit()
                return cursor.lastrowid
        except Exception as e:
            if 'conexion' in locals():
                conexion.rollback()
            return None

    def actualizar_producto(self, id_producto, nombre, codigo_barra, unidad_medida, precio_venta, stock, id_tipo_producto, id_distribuidora):
        query = """
            UPDATE productos
            SET nombre = %s, codigo_barra = %s, unidad_medida = %s, precio_venta = %s,
                stock = %s, id_tipo_producto = %s, id_distribuidora = %s
            WHERE id = %s;
        """
        try:
            conexion = self._get_connection()
            with conexion.cursor() as cursor:
                cursor.execute(query, (nombre, codigo_barra, unidad_medida, precio_venta, stock, id_tipo_producto, id_distribuidora, id_producto))
                conexion.commit()
                return cursor.rowcount
        except Exception as e:
            if 'conexion' in locals():
                conexion.rollback()
            return None

    def registrar_entrada_stock(self, id_producto, cantidad):
        try:
            id_producto = int(id_producto)
            cantidad = int(cantidad)
            if id_producto <= 0 or cantidad <= 0:
                raise ValueError("El producto y la cantidad deben ser valores positivos")
            conexion = self._get_connection()
            with conexion.cursor() as cursor:
                cursor.execute("SELECT id FROM productos WHERE id = %s;", (id_producto,))
                if cursor.fetchone() is None:
                    raise ValueError("El producto no existe")
                cursor.execute("UPDATE productos SET stock = stock + %s WHERE id = %s;", (cantidad, id_producto))
                cursor.execute("INSERT INTO movimientos_stock (tipo_movimiento, cantidad, fecha, id_producto) VALUES ('ENTRADA_COMPRA', %s, CURDATE(), %s);", (cantidad, id_producto))
                conexion.commit()
                return {"status": "ok"}
        except Exception as e:
            if 'conexion' in locals():
                conexion.rollback()
            return {"error": str(e)}

    def obtener_historial_movimientos(self, id_producto):
        query = """
            SELECT ms.id, ms.tipo_movimiento, ms.cantidad, ms.fecha,
                   CASE WHEN ms.tipo_movimiento LIKE 'ENTRADA%' THEN 'success'
                        WHEN ms.tipo_movimiento LIKE 'SALIDA%' THEN 'danger'
                        ELSE 'info' END AS tipo_color
            FROM movimientos_stock ms
            WHERE ms.id_producto = %s
            ORDER BY ms.fecha DESC;
        """
        return self._ejecutar_consulta(query, (id_producto,))

    def obtener_resumen_diario(self):
        try:
            conexion = self._get_connection()
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute("""
                    SELECT COALESCE(SUM(v.total), 0) AS total_ventas, 
                           COUNT(v.id) AS cantidad_ventas
                    FROM ventas v 
                    WHERE v.fecha = CURDATE();
                """)
                resumen_ventas = cursor.fetchone()
                cursor.execute("""
                    SELECT COUNT(*) AS productos_bajo_stock
                    FROM productos
                    WHERE stock <= 5;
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

    def obtener_historial_cajas(self):
        query = """
            SELECT c.id, c.fecha_apertura, c.fecha_cierre, c.saldo_inicial,
                   c.saldo_final, c.estado,
                   COALESCE(SUM(v.total), 0) AS total_ventas
            FROM caja c
            LEFT JOIN ventas v ON v.id_caja = c.id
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
            WHERE v.fecha = CURDATE()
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

            WHERE 1=1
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
        try:
            conexion = self._get_connection()
            with conexion.cursor() as cursor:
                cursor.execute("DELETE FROM productos WHERE id = %s;", (id_producto,))
                conexion.commit()
                if cursor.rowcount == 0:
                    return {"error": "El producto no existe"}
                return {"status": "ok"}
        except Exception as e:
            if 'conexion' in locals():
                conexion.rollback()
            return {"error": str(e)}
