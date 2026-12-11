from decimal import Decimal, InvalidOperation

from db.connection import get_connection


class Ventas:
    def __init__(self, conexion=None):
        self.conexion = conexion

    def _get_connection(self):
        if self.conexion is None:
            self.conexion = get_connection()
        if self.conexion is None:
            raise ConnectionError("Error al conectar con la Base de Datos")
        return self.conexion

    def ejecutar_consulta(self, query, params=None, fetchone=False):
        try:
            conexion = self._get_connection()
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(query, params)
                return cursor.fetchone() if fetchone else cursor.fetchall()
        except Exception as exc:
            return {"error": str(exc)} if fetchone else []

    def _ejecutar_consulta(self, query, params=None, fetchone=False):
        return self.ejecutar_consulta(query, params, fetchone)

    def obtener_medios_pago(self):
        return self.ejecutar_consulta(
            "SELECT id, nombre FROM medios_pago ORDER BY id;"
        )

    # =========================
    # REGISTRAR VENTA
    # =========================
    def registrar_venta(self, total_venta, id_medio_pago, items):
        """
        items = [
            {
                'id_producto': int,
                'precio_unitario': float,
                'cantidad': int,
                'subtotal': float,
                'iva': float
            },
            ...
        ]
        """
        if not isinstance(items, list) or not items:
            return {"error": "Debe incluir al menos un item"}

        try:
            total = Decimal(str(total_venta))
            medio_pago = int(id_medio_pago)
            if total < 0 or medio_pago <= 0:
                raise ValueError("Los datos de la venta no son validos")
        except (InvalidOperation, TypeError, ValueError) as exc:
            return {"error": str(exc)}

        cantidades = {}
        items_normalizados = []
        try:
            for item in items:
                id_producto = int(item["id_producto"])
                cantidad = int(item["cantidad"])
                precio = Decimal(str(item["precio_unitario"]))
                subtotal = Decimal(str(item["subtotal"])) if "subtotal" in item else precio * cantidad
                iva = Decimal(str(item["iva"])) if "iva" in item else Decimal("0")
                if id_producto <= 0 or cantidad <= 0:
                    raise ValueError("Los items tienen datos invalidos")
                if precio < 0 or subtotal < 0 or iva < 0:
                    raise ValueError("Los precios no pueden ser negativos")
                cantidades[id_producto] = cantidades.get(id_producto, 0) + cantidad
                items_normalizados.append({
                    "id_producto": id_producto,
                    "precio_unitario": precio,
                    "cantidad": cantidad,
                    "subtotal": subtotal,
                    "iva": iva,
                })
        except (KeyError, InvalidOperation, TypeError, ValueError) as exc:
            return {"error": str(exc)}

        conexion = None
        try:
            conexion = self._get_connection()
            conexion.autocommit = False
            with conexion.cursor() as cursor:
                # 1️⃣ Exigir caja abierta
                cursor.execute(
                    "SELECT id FROM caja WHERE estado='ABIERTA' ORDER BY fecha_apertura DESC LIMIT 1;"
                )
                caja = cursor.fetchone()
                if caja is None:
                    raise ValueError("Debe abrir la caja antes de registrar ventas")
                id_caja = caja[0]

                # 2️⃣ Verificar stock
                for id_producto, cantidad in cantidades.items():
                    cursor.execute(
                        "SELECT nombre, stock FROM productos WHERE id = %s FOR UPDATE;",
                        (id_producto,)
                    )
                    registro = cursor.fetchone()
                    if registro is None:
                        raise ValueError(f"Producto inexistente: ID {id_producto}")
                    nombre_producto, stock_disponible = registro
                    if stock_disponible < cantidad:
                        raise ValueError(
                            f"Stock insuficiente para {nombre_producto}: "
                            f"solo existen {stock_disponible} unidad(es)"
                        )

                # 3️⃣ Registrar venta
                cursor.execute(
                    "INSERT INTO ventas (fecha, total, id_medio_pago, id_caja) VALUES (CURDATE(), %s, %s, %s);",
                    (total, medio_pago, id_caja)
                )
                id_venta = cursor.lastrowid

                # 4️⃣ Registrar detalle de venta y movimientos de stock
                for item in items_normalizados:
                    cursor.execute(
                        """
                        INSERT INTO detalle_ventas
                        (precio_unitario, cantidad, subtotal, iva, id_venta, id_producto)
                        VALUES (%s, %s, %s, %s, %s, %s);
                        """,
                        (
                            item['precio_unitario'],
                            item['cantidad'],
                            item['subtotal'],
                            item['iva'],
                            id_venta,
                            item['id_producto']
                        )
                    )

                    cursor.execute(
                        "UPDATE productos SET stock = stock - %s WHERE id = %s;",
                        (item['cantidad'], item['id_producto'])
                    )

                    cursor.execute(
                        "INSERT INTO movimientos_stock (tipo_movimiento, cantidad, fecha, id_producto) "
                        "VALUES ('SALIDA_VENTA', %s, CURDATE(), %s);",
                        (item['cantidad'], item['id_producto'])
                    )

                conexion.commit()
                return {"id_venta": id_venta}

        except Exception as exc:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(exc)}
        finally:
            if conexion is not None:
                conexion.autocommit = True

    # =========================
    # OBTENER VENTA POR ID
    # =========================
    def obtener_detalle_venta(self, id_venta):
        query = """
            SELECT dv.id, dv.precio_unitario, dv.cantidad, dv.subtotal, dv.iva,
                   p.nombre AS producto
            FROM detalle_ventas dv
            LEFT JOIN productos p ON dv.id_producto = p.id
            WHERE dv.id_venta = %s;
        """
        return self._ejecutar_consulta(query, (id_venta,))

    # =========================
    # ANULAR VENTA
    # =========================
    def anular_venta(self, id_venta):
        conexion = None
        try:
            conexion = self._get_connection()
            conexion.autocommit = False
            with conexion.cursor() as cursor:
                cursor.execute(
                    "SELECT id FROM ventas WHERE id = %s FOR UPDATE;",
                    (id_venta,)
                )
                if cursor.fetchone() is None:
                    raise ValueError("La venta no existe")

                cursor.execute(
                    "SELECT id_producto, cantidad FROM detalle_ventas WHERE id_venta = %s;",
                    (id_venta,)
                )
                items = cursor.fetchall()

                for item in items:
                    cursor.execute(
                        "UPDATE productos SET stock = stock + %s WHERE id = %s;",
                        (item[1], item[0])
                    )
                    cursor.execute(
                        "INSERT INTO movimientos_stock (tipo_movimiento, cantidad, fecha, id_producto) "
                        "VALUES ('ANULACION_VENTA', %s, CURDATE(), %s);",
                        (item[1], item[0])
                    )

                cursor.execute("DELETE FROM detalle_ventas WHERE id_venta = %s;", (id_venta,))
                cursor.execute("DELETE FROM ventas WHERE id = %s;", (id_venta,))
                conexion.commit()
                return {"status": "venta anulada"}

        except Exception as exc:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(exc)}
        finally:
            if conexion is not None:
                conexion.autocommit = True

    # =========================
    # OBTENER CAJA DEL DÍA
    # =========================
    def obtener_caja_del_dia(self):
        query = """
            SELECT c.id, c.fecha_apertura, c.fecha_cierre, c.saldo_inicial, c.saldo_final, c.estado,
                   COALESCE(SUM(v.total),0) AS total_ventas
            FROM caja c
            LEFT JOIN ventas v ON v.id_caja = c.id
            WHERE c.estado = 'ABIERTA'
               OR DATE(c.fecha_apertura) = CURDATE()
            GROUP BY c.id, c.fecha_apertura, c.fecha_cierre, c.saldo_inicial, c.saldo_final, c.estado
            ORDER BY c.estado = 'ABIERTA' DESC, c.fecha_apertura DESC
            LIMIT 1;
        """
        return self._ejecutar_consulta(query, fetchone=True)

    def abrir_caja(self, saldo_inicial):
        try:
            saldo_inicial = Decimal(str(saldo_inicial))
            if saldo_inicial < 0:
                raise ValueError("El saldo inicial no puede ser negativo")

            conexion = self._get_connection()
            with conexion.cursor() as cursor:
                cursor.execute(
                    "SELECT id FROM caja WHERE estado='ABIERTA' LIMIT 1;"
                )
                if cursor.fetchone() is not None:
                    raise ValueError("Ya existe una caja abierta")

                cursor.execute(
                    "INSERT INTO caja (fecha_apertura, saldo_inicial, estado) "
                    "VALUES (NOW(), %s, 'ABIERTA');",
                    (saldo_inicial,)
                )
                conexion.commit()
                return {"id_caja": cursor.lastrowid}
        except Exception as exc:
            if "conexion" in locals():
                conexion.rollback()
            return {"error": str(exc)}

    # =========================
    # CALCULAR CAMBIO
    # =========================
    def calcular_cambio(self, total, pago):
        try:
            total = Decimal(str(total))
            pago = Decimal(str(pago))
            if total < 0 or pago < 0:
                raise ValueError("Los montos no pueden ser negativos")
            if pago < total:
                raise ValueError("El pago debe ser mayor o igual al total")

            cambio = pago - total
            billetes = [10000, 5000, 2000, 1000, 500, 200, 100]
            desglose = {}
            for b in billetes:
                cantidad = int(cambio // Decimal(b))
                if cantidad:
                    desglose[f"${b}"] = int(cantidad)
                    cambio -= Decimal(b) * cantidad
            return {"cambio": float(pago - total), "billetes": desglose}
        except (InvalidOperation, TypeError, ValueError) as exc:
            return {"error": str(exc)}

    # =========================
    # CERRAR CAJA
    # =========================
    def cerrar_caja(self, id_caja, saldo_final):
        conexion = None
        try:
            conexion = self._get_connection()
            id_caja = int(id_caja)
            saldo_final = Decimal(str(saldo_final))
            if id_caja <= 0 or saldo_final < 0:
                raise ValueError("Los datos de cierre no son validos")

            with conexion.cursor() as cursor:
                cursor.execute(
                    "UPDATE caja SET fecha_cierre = NOW(), saldo_final = %s, estado = 'CERRADA' "
                    "WHERE id = %s AND estado = 'ABIERTA';",
                    (saldo_final, id_caja)
                )
                if cursor.rowcount == 0:
                    raise ValueError("La caja no existe o ya esta cerrada")
                conexion.commit()
                return {"status": "ok"}
        except Exception as exc:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(exc)}

    # =========================
    # HISTORIAL DE CAJAS COMPLETO
    # =========================
    def obtener_historial_cajas_completo(self, periodo="diario"):
        filtros = {
            "diario": "WHERE DATE(c.fecha_apertura) = CURDATE()",
            "semanal": "WHERE c.fecha_apertura >= DATE_SUB(CURDATE(), INTERVAL IF(DAYOFWEEK(CURDATE()) = 1, 6, DAYOFWEEK(CURDATE()) - 2) DAY)",
            "anual": "WHERE YEAR(c.fecha_apertura) = YEAR(CURDATE())",
        }
        filtro = filtros.get(periodo, filtros["diario"])
        query = """
            SELECT c.id, c.fecha_apertura, c.fecha_cierre, c.saldo_inicial, c.saldo_final, c.estado,
                   COALESCE(SUM(v.total),0) AS total_ventas
            FROM caja c
            LEFT JOIN ventas v ON v.id_caja = c.id
        """ + filtro + """
            GROUP BY c.id, c.fecha_apertura, c.fecha_cierre, c.saldo_inicial, c.saldo_final, c.estado
            ORDER BY c.fecha_apertura DESC;
        """
        return self._ejecutar_consulta(query)
