from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

from db.connection import get_connection


def monto_decimal(valor):
    return Decimal(str(valor)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def cantidad_decimal(valor):
    return Decimal(str(valor)).quantize(Decimal("0.001"), rounding=ROUND_HALF_UP)


class Ventas:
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

    def ejecutar_consulta(self, query, params=None, fetchone=False):
        conexion = None
        try:
            conexion = self._get_connection()
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(query, params)
                return cursor.fetchone() if fetchone else cursor.fetchall()
        except Exception as exc:
            return {"error": str(exc)} if fetchone else []
        finally:
            self._close_if_owned(conexion)

    def _ejecutar_consulta(self, query, params=None, fetchone=False):
        return self.ejecutar_consulta(query, params, fetchone)

    def obtener_medios_pago(self):
        return self.ejecutar_consulta(
            "SELECT id, nombre FROM medios_pago ORDER BY id;"
        )

    # =========================
    # REGISTRAR VENTA
    # =========================
    def registrar_venta(self, total_venta, id_medio_pago=None, items=None):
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
            total = monto_decimal(total_venta)
            if not total.is_finite() or total <= 0:
                raise ValueError("Los datos de la venta no son validos")
            if isinstance(id_medio_pago, bool):
                raise ValueError("El medio de pago debe ser un entero positivo")
            if isinstance(id_medio_pago, float) and not id_medio_pago.is_integer():
                raise ValueError("El medio de pago debe ser un entero positivo")
            medio = int(id_medio_pago) if id_medio_pago is not None else 0
            if medio <= 0:
                raise ValueError("Debe indicar un medio de pago")
        except (InvalidOperation, TypeError, ValueError) as exc:
            return {"error": str(exc)}

        cantidades = {}
        precios_costo = {}
        items_normalizados = []
        try:
            for item in items:
                id_producto = int(item["id_producto"])
                cantidad = Decimal(str(item["cantidad"]))
                precio = monto_decimal(item["precio_unitario"])
                subtotal = monto_decimal(item["subtotal"]) if "subtotal" in item else monto_decimal(precio * cantidad)
                iva = monto_decimal(item["iva"]) if "iva" in item else Decimal("0")
                if id_producto <= 0 or cantidad <= 0 or not cantidad.is_finite():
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

                cursor.execute(
                    "SELECT id FROM medios_pago WHERE id = %s;",
                    (medio,),
                )
                if cursor.fetchone() is None:
                    raise ValueError("El medio de pago no existe")

                # 2️⃣ Verificar stock
                for id_producto, cantidad in cantidades.items():
                    cursor.execute(
                        "SELECT nombre, stock, unidad_medida, precio_costo FROM productos "
                        "WHERE id = %s AND activo = 1 FOR UPDATE;",
                        (id_producto,)
                    )
                    registro = cursor.fetchone()
                    if registro is None:
                        raise ValueError(f"Producto inexistente: ID {id_producto}")
                    if isinstance(registro, tuple):
                        nombre_producto, stock_disponible, unidad_medida, precio_costo = registro
                    else:
                        nombre_producto = registro["nombre"]
                        stock_disponible = registro["stock"]
                        unidad_medida = registro["unidad_medida"]
                        precio_costo = registro["precio_costo"]
                    stock_disponible = Decimal(str(stock_disponible))
                    if str(unidad_medida).strip().lower() == "unidad":
                        if cantidad != cantidad.to_integral_value():
                            raise ValueError(
                                f"La cantidad de {nombre_producto} debe ser un numero entero"
                            )
                    else:
                        cantidad = cantidad_decimal(cantidad)
                        for item_normalizado in items_normalizados:
                            if item_normalizado["id_producto"] == id_producto:
                                item_normalizado["cantidad"] = cantidad
                        cantidades[id_producto] = cantidad
                    if stock_disponible < cantidad:
                        raise ValueError(
                            f"Stock insuficiente para {nombre_producto}: "
                            f"solo existen {stock_disponible} unidad(es)"
                        )
                    precios_costo[id_producto] = monto_decimal(precio_costo)

                # 3️⃣ Registrar venta
                cursor.execute(
                    "INSERT INTO ventas (fecha, total, id_medio_pago, id_caja, estado) "
                    "VALUES (CURDATE(), %s, %s, %s, 'COMPLETADA');",
                    (total, medio, id_caja)
                )
                id_venta = cursor.lastrowid

                # 4️⃣ Registrar detalle de venta y movimientos de stock
                for item in items_normalizados:
                    cursor.execute(
                        """
                        INSERT INTO detalle_ventas
                        (precio_unitario, precio_costo, cantidad, subtotal, iva, id_venta, id_producto)
                        VALUES (%s, %s, %s, %s, %s, %s, %s);
                        """,
                        (
                            item['precio_unitario'],
                            precios_costo[item['id_producto']],
                            item['cantidad'],
                            item['subtotal'],
                            item['iva'],
                            id_venta,
                            item['id_producto']
                        )
                    )

                    cursor.execute(
                        """
                        UPDATE productos
                        SET stock = CASE WHEN LOWER(unidad_medida) = 'kg'
                                         THEN round(stock - ?, 3)
                                         ELSE stock - ? END
                        WHERE id = ?;
                        """,
                        (item['cantidad'], item['cantidad'], item['id_producto'])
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
            self._close_if_owned(conexion)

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
                    """
                    SELECT v.id, v.estado, c.estado AS estado_caja
                    FROM ventas v
                    JOIN caja c ON c.id = v.id_caja
                    WHERE v.id = %s
                    FOR UPDATE;
                    """,
                    (id_venta,)
                )
                venta = cursor.fetchone()
                if venta is None:
                    raise ValueError("La venta no existe")
                estado = venta[1] if isinstance(venta, tuple) else venta["estado"]
                estado_caja = venta[2] if isinstance(venta, tuple) else venta["estado_caja"]
                if estado == "ANULADA":
                    raise ValueError("La venta ya esta anulada")
                if estado_caja != "ABIERTA":
                    raise ValueError("No se puede anular una venta perteneciente a una caja ya cerrada")

                cursor.execute(
                    "SELECT id_producto, cantidad FROM detalle_ventas WHERE id_venta = %s;",
                    (id_venta,)
                )
                items = cursor.fetchall()

                for item in items:
                    id_producto = item[0] if isinstance(item, tuple) else item["id_producto"]
                    cantidad = item[1] if isinstance(item, tuple) else item["cantidad"]
                    cursor.execute(
                        """
                        UPDATE productos
                        SET stock = CASE WHEN LOWER(unidad_medida) = 'kg'
                                         THEN round(stock + ?, 3)
                                         ELSE stock + ? END
                        WHERE id = ?;
                        """,
                        (cantidad, cantidad, id_producto)
                    )
                    cursor.execute(
                        "INSERT INTO movimientos_stock (tipo_movimiento, cantidad, fecha, id_producto) "
                        "VALUES ('ANULACION_VENTA', %s, CURDATE(), %s);",
                        (cantidad, id_producto)
                    )

                cursor.execute(
                    "UPDATE ventas SET estado = 'ANULADA' WHERE id = %s;",
                    (id_venta,),
                )
                conexion.commit()
                return {"status": "venta anulada"}

        except Exception as exc:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(exc)}
        finally:
            if conexion is not None:
                conexion.autocommit = True
            self._close_if_owned(conexion)

    # =========================
    # OBTENER CAJA DEL DÍA
    # =========================
    def obtener_caja_del_dia(self):
        conexion = None
        try:
            conexion = self._get_connection()
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(
                    """
                    SELECT c.id, c.fecha_apertura, c.fecha_cierre, c.saldo_inicial,
                           c.saldo_final, c.estado, c.saldo_esperado, c.diferencia
                    FROM caja c
                    WHERE c.estado = 'ABIERTA'
                       OR DATE(c.fecha_apertura) = CURDATE()
                    ORDER BY c.estado = 'ABIERTA' DESC, c.fecha_apertura DESC
                    LIMIT 1;
                    """
                )
                caja = cursor.fetchone()
                if caja is None:
                    return None

                id_caja = caja["id"]
                datos = self._calcular_arqueo(cursor, id_caja)
                caja.update(datos)
                return caja
        except Exception as exc:
            return {"error": str(exc)}
        finally:
            self._close_if_owned(conexion)

    def _calcular_arqueo(self, cursor, id_caja):
        cursor.execute(
            """
            SELECT mp.nombre AS medio_pago, COALESCE(SUM(v.total), 0) AS total
            FROM ventas v
            JOIN medios_pago mp ON mp.id = v.id_medio_pago
            WHERE v.id_caja = %s AND v.estado = 'COMPLETADA'
            GROUP BY mp.id, mp.nombre
            ORDER BY mp.nombre;
            """,
            (id_caja,),
        )
        filas_medios = cursor.fetchall()
        desglose_medios_pago = {}
        ventas_efectivo = Decimal("0")
        for fila in filas_medios:
            nombre = fila["medio_pago"] if isinstance(fila, dict) else fila[0]
            total = fila["total"] if isinstance(fila, dict) else fila[1]
            total_decimal = Decimal(str(total))
            desglose_medios_pago[nombre] = float(total_decimal)
            if str(nombre).strip().lower() == "efectivo":
                ventas_efectivo += total_decimal

        cursor.execute(
            """
            SELECT tipo, COALESCE(SUM(monto), 0) AS total
            FROM movimientos_caja
            WHERE id_caja = %s
            GROUP BY tipo;
            """,
            (id_caja,),
        )
        movimientos = cursor.fetchall()
        total_ingresos_extra = Decimal("0")
        total_egresos = Decimal("0")
        for movimiento in movimientos:
            tipo = movimiento["tipo"] if isinstance(movimiento, dict) else movimiento[0]
            monto = movimiento["total"] if isinstance(movimiento, dict) else movimiento[1]
            if tipo == "INGRESO":
                total_ingresos_extra += Decimal(str(monto))
            elif tipo == "EGRESO":
                total_egresos += Decimal(str(monto))

        cursor.execute(
            """
            SELECT COALESCE(SUM((dv.precio_unitario - dv.precio_costo) * dv.cantidad), 0)
                   AS ganancia_estimada
            FROM detalle_ventas dv
            JOIN ventas v ON v.id = dv.id_venta
            WHERE v.id_caja = %s AND v.estado = 'COMPLETADA';
            """,
            (id_caja,),
        )
        ganancia_row = cursor.fetchone()
        ganancia = ganancia_row[0] if isinstance(ganancia_row, tuple) else ganancia_row["ganancia_estimada"]
        ganancia_estimada = Decimal(str(ganancia))

        cursor.execute("SELECT saldo_inicial FROM caja WHERE id = %s;", (id_caja,))
        caja_row = cursor.fetchone()
        saldo_inicial = Decimal(
            str(caja_row["saldo_inicial"] if isinstance(caja_row, dict) else caja_row[0])
        )
        efectivo_esperado = (
            saldo_inicial
            + ventas_efectivo
            + total_ingresos_extra
            - total_egresos
        )

        cursor.execute(
            "SELECT COALESCE(SUM(v.total), 0) FROM ventas v "
            "WHERE v.id_caja = %s AND v.estado = 'COMPLETADA';",
            (id_caja,),
        )
        total_row = cursor.fetchone()
        total_ventas = Decimal(
            str(total_row[0] if isinstance(total_row, tuple) else next(iter(total_row.values())))
        )

        return {
            "total_ventas": float(monto_decimal(total_ventas)),
            "desglose_medios_pago": {
                medio: float(monto_decimal(monto))
                for medio, monto in desglose_medios_pago.items()
            },
            "total_ingresos_extra": float(monto_decimal(total_ingresos_extra)),
            "total_egresos": float(monto_decimal(total_egresos)),
            "efectivo_esperado": float(monto_decimal(efectivo_esperado)),
            "ganancia_estimada": float(monto_decimal(ganancia_estimada)),
        }

    def abrir_caja(self, saldo_inicial):
        conexion = None
        try:
            saldo_inicial = Decimal(str(saldo_inicial))
            if saldo_inicial < 0:
                raise ValueError("El saldo inicial no puede ser negativo")

            conexion = self._get_connection()
            self._begin_write(conexion)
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
            if conexion is not None:
                conexion.rollback()
            return {"error": str(exc)}
        finally:
            self._close_if_owned(conexion)

    def registrar_movimiento_caja(self, tipo, monto, motivo):
        conexion = None
        try:
            tipo = str(tipo or "").strip().upper()
            motivo = str(motivo or "").strip()
            monto = Decimal(str(monto))
            if tipo not in ("INGRESO", "EGRESO"):
                raise ValueError("El tipo de movimiento debe ser INGRESO o EGRESO")
            if not monto.is_finite() or monto <= 0:
                raise ValueError("El monto debe ser mayor que cero")
            if not motivo:
                raise ValueError("El motivo es requerido")

            conexion = self._get_connection()
            self._begin_write(conexion)
            with conexion.cursor() as cursor:
                cursor.execute(
                    "SELECT id FROM caja WHERE estado = 'ABIERTA' "
                    "ORDER BY fecha_apertura DESC LIMIT 1;"
                )
                caja = cursor.fetchone()
                if caja is None:
                    raise ValueError("Debe existir una caja abierta")
                id_caja = caja[0] if isinstance(caja, tuple) else caja["id"]
                cursor.execute(
                    """
                    INSERT INTO movimientos_caja
                    (id_caja, tipo, monto, motivo, fecha)
                    VALUES (%s, %s, %s, %s, NOW());
                    """,
                    (id_caja, tipo, monto, motivo),
                )
                conexion.commit()
                return {"id_movimiento": cursor.lastrowid, "id_caja": id_caja}
        except Exception as exc:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(exc)}
        finally:
            self._close_if_owned(conexion)

    def obtener_movimientos_caja(self, id_caja):
        try:
            id_caja = int(id_caja)
            if id_caja <= 0:
                raise ValueError("El ID de caja no es valido")
            return self.ejecutar_consulta(
                """
                SELECT id, id_caja, tipo, monto, motivo, fecha
                FROM movimientos_caja
                WHERE id_caja = %s
                ORDER BY fecha DESC, id DESC;
                """,
                (id_caja,),
            )
        except Exception as exc:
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
            saldo_final = monto_decimal(saldo_final)
            if id_caja <= 0 or saldo_final < 0:
                raise ValueError("Los datos de cierre no son validos")

            self._begin_write(conexion)
            with conexion.cursor(dictionary=True) as cursor:
                cursor.execute(
                    "SELECT id, estado FROM caja WHERE id = %s;",
                    (id_caja,),
                )
                caja = cursor.fetchone()
                if caja is None:
                    raise ValueError("La caja no existe")
                estado = caja["estado"] if isinstance(caja, dict) else caja[1]
                if estado != "ABIERTA":
                    raise ValueError("La caja no existe o ya esta cerrada")

                arqueo = self._calcular_arqueo(cursor, id_caja)
                saldo_esperado = monto_decimal(arqueo["efectivo_esperado"])
                diferencia = monto_decimal(saldo_final - saldo_esperado)
                cursor.execute(
                    "UPDATE caja SET fecha_cierre = NOW(), saldo_final = %s, "
                    "saldo_esperado = %s, diferencia = %s, estado = 'CERRADA' "
                    "WHERE id = %s AND estado = 'ABIERTA';",
                    (saldo_final, saldo_esperado, diferencia, id_caja)
                )
                if cursor.rowcount == 0:
                    raise ValueError("La caja no existe o ya esta cerrada")
                conexion.commit()
                return {
                    "status": "ok",
                    "saldo_esperado": float(saldo_esperado),
                    "saldo_final": float(saldo_final),
                    "diferencia": float(diferencia),
                }
        except Exception as exc:
            if conexion is not None:
                conexion.rollback()
            return {"error": str(exc)}
        finally:
            self._close_if_owned(conexion)

    # =========================
    # HISTORIAL DE CAJAS COMPLETO
    # =========================
    def obtener_historial_cajas_completo(self, periodo="diario"):
        filtros = {
            "diario": "WHERE DATE(c.fecha_apertura) = CURDATE()",
            "semanal": "WHERE c.fecha_apertura >= date('now', '-7 days')",
            "anual": "WHERE strftime('%Y', c.fecha_apertura) = strftime('%Y', 'now', 'localtime')",
        }
        filtro = filtros.get(periodo, filtros["diario"])
        query = """
            SELECT c.id, c.fecha_apertura, c.fecha_cierre, c.saldo_inicial, c.saldo_final,
                   c.saldo_esperado, c.diferencia, c.estado,
                   COALESCE(SUM(v.total),0) AS total_ventas
            FROM caja c
            LEFT JOIN ventas v ON v.id_caja = c.id AND v.estado = 'COMPLETADA'
        """ + filtro + """
            GROUP BY c.id, c.fecha_apertura, c.fecha_cierre, c.saldo_inicial, c.saldo_final,
                     c.saldo_esperado, c.diferencia, c.estado
            ORDER BY c.fecha_apertura DESC;
        """
        return self._ejecutar_consulta(query)
