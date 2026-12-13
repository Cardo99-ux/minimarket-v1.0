import os
import re
import sqlite3
import threading
from decimal import Decimal

from dotenv import load_dotenv


BACKEND_DIR = os.path.dirname(os.path.dirname(__file__))
PROJECT_DIR = os.path.dirname(BACKEND_DIR)
load_dotenv(os.path.join(BACKEND_DIR, ".env"))

_INIT_LOCK = threading.Lock()
_INITIALIZED_PATHS = set()


SCHEMA_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS tipos_productos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  detalle TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS distribuidores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  cuit TEXT,
  telefono TEXT,
  direccion TEXT,
  email TEXT,
  activo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS medios_pago (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS productos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  codigo_barra TEXT NOT NULL UNIQUE,
  unidad_medida TEXT NOT NULL,
  precio_venta NUMERIC NOT NULL DEFAULT 0,
  precio_costo NUMERIC NOT NULL DEFAULT 0,
  stock REAL NOT NULL DEFAULT 0,
  activo INTEGER NOT NULL DEFAULT 1,
  id_tipo_producto INTEGER,
  id_distribuidora INTEGER,
  FOREIGN KEY (id_tipo_producto) REFERENCES tipos_productos(id) ON DELETE SET NULL,
  FOREIGN KEY (id_distribuidora) REFERENCES distribuidores(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS caja (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha_apertura TEXT NOT NULL,
  fecha_cierre TEXT,
  saldo_inicial NUMERIC NOT NULL DEFAULT 0,
  saldo_final NUMERIC,
  estado TEXT NOT NULL DEFAULT 'ABIERTA',
  saldo_esperado NUMERIC,
  diferencia NUMERIC
);

CREATE TABLE IF NOT EXISTS ventas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha TEXT NOT NULL,
  total NUMERIC NOT NULL,
  id_medio_pago INTEGER,
  id_caja INTEGER NOT NULL,
  estado TEXT NOT NULL DEFAULT 'COMPLETADA',
  FOREIGN KEY (id_medio_pago) REFERENCES medios_pago(id),
  FOREIGN KEY (id_caja) REFERENCES caja(id)
);

CREATE TABLE IF NOT EXISTS detalle_ventas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  precio_unitario NUMERIC NOT NULL,
  precio_costo NUMERIC NOT NULL DEFAULT 0,
  cantidad REAL NOT NULL,
  subtotal NUMERIC NOT NULL,
  iva NUMERIC NOT NULL DEFAULT 0,
  id_venta INTEGER NOT NULL,
  id_producto INTEGER NOT NULL,
  FOREIGN KEY (id_venta) REFERENCES ventas(id) ON DELETE CASCADE,
  FOREIGN KEY (id_producto) REFERENCES productos(id)
);

CREATE TABLE IF NOT EXISTS movimientos_stock (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo_movimiento TEXT NOT NULL,
  cantidad REAL NOT NULL,
  motivo TEXT,
  fecha TEXT NOT NULL,
  id_producto INTEGER NOT NULL,
  FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS venta_pagos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_venta INTEGER NOT NULL,
  id_medio_pago INTEGER NOT NULL,
  monto NUMERIC NOT NULL,
  FOREIGN KEY (id_venta) REFERENCES ventas(id),
  FOREIGN KEY (id_medio_pago) REFERENCES medios_pago(id)
);

CREATE TABLE IF NOT EXISTS movimientos_caja (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_caja INTEGER NOT NULL,
  tipo TEXT NOT NULL,
  monto NUMERIC NOT NULL,
  motivo TEXT NOT NULL,
  fecha TEXT NOT NULL,
  FOREIGN KEY (id_caja) REFERENCES caja(id)
);

CREATE INDEX IF NOT EXISTS idx_ventas_fecha ON ventas(fecha);
CREATE INDEX IF NOT EXISTS idx_caja_fecha_apertura ON caja(fecha_apertura);
CREATE INDEX IF NOT EXISTS idx_movimientos_fecha ON movimientos_stock(fecha);

INSERT OR IGNORE INTO tipos_productos (id, detalle) VALUES
(1, 'Bebidas'), (2, 'Snacks'), (3, 'Lacteos'), (4, 'Limpieza'),
(5, 'Panaderia'), (6, 'Congelados'), (7, 'Frutas y Verduras'),
(8, 'Perfumeria'), (9, 'Golosinas'), (10, 'Hogar'),
(11, 'Bebe'), (12, 'Alimentos');

INSERT OR IGNORE INTO distribuidores
(id, nombre, cuit, telefono, direccion, email) VALUES
(1, 'Distribuidora La Nueva', '30-71234567-8', '3515551111', 'Av. Siempre Viva 123', 'contacto@lanueva.com'),
(2, 'Mayorista Centro', '20-29876543-5', '1122334455', 'Calle Central 456', 'ventas@maycentro.com'),
(3, 'Distribuidora Norte', '27-33445566-9', '3794123456', 'Ruta 9 Km 20', 'info@norte.com'),
(4, 'El Buen Sabor', '30-99887766-5', '1133445566', 'Mitre 2500', 'contacto@sabor.com'),
(5, 'Proveedor del Sur', '20-12344321-7', '3814559988', 'Belgrano 800', 'proveedor@sur.com'),
(6, 'Mayorista Oeste', '27-55667788-1', '3415552222', 'Av. Rivadavia 890', 'oeste@mayorista.com'),
(7, 'Distribuidora Este', '30-66554433-2', '3564123456', 'Sargento Cabral 1500', 'este@dist.com'),
(8, 'Suministros Argentinos', '20-77889900-3', '1144477788', 'Hipolito Yrigoyen 700', 'suministros@arg.com'),
(9, 'Alimentos del Valle', '30-44556677-4', '1144223344', 'San Martin 1200', 'valle@alimentos.com'),
(10, 'Distribuciones Global', '27-22334455-6', '3514778899', 'Cordoba 234', 'global@dist.com'),
(11, 'Mayorista Norte Grande', '20-99880011-2', '3414557766', 'Belgrano 950', 'nortegrande@mayorista.com'),
(12, 'Proveedora Central', '30-33441122-3', '3813445566', 'Juan B. Justo 500', 'central@provee.com');

INSERT OR IGNORE INTO medios_pago (id, nombre) VALUES
(1, 'Efectivo'), (2, 'Tarjeta debito'), (3, 'Tarjeta credito'),
(4, 'Transferencia'), (5, 'QR');

INSERT OR IGNORE INTO productos
(id, nombre, codigo_barra, unidad_medida, precio_venta, stock, id_tipo_producto, id_distribuidora) VALUES
(1, 'Coca-Cola 1.5L', '7790895000157', 'Unidad', 1200.00, 50, 1, 1),
(2, 'Papas Fritas Lays 90g', '7799876543210', 'Unidad', 950.00, 30, 2, 2),
(3, 'Leche Entera 1L', '7791234567890', 'Unidad', 850.00, 40, 3, 3),
(4, 'Lavandina 1L', '7790001122334', 'Unidad', 700.00, 25, 4, 4),
(5, 'Pan Lactal 550g', '7798887776665', 'Unidad', 1100.00, 20, 5, 5),
(6, 'Helado Familiar 1.5L', '7791112223334', 'Unidad', 3200.00, 15, 6, 6),
(7, 'Manzana Roja xkg', '7792223334445', 'Kg', 380.00, 60, 7, 7),
(8, 'Shampoo Suave 400ml', '7793334445556', 'Unidad', 2200.00, 35, 8, 8),
(9, 'Chocolate tablet 100g', '7794445556667', 'Unidad', 650.00, 80, 9, 9),
(10, 'Escoba Plastica', '7795556667778', 'Unidad', 2500.00, 12, 10, 10),
(11, 'Panales Talla M x20', '7796667778889', 'Unidad', 5800.00, 22, 11, 11),
(12, 'Jugo Natural 1L', '7797778889990', 'Unidad', 1400.00, 28, 12, 12);
"""


def _table_columns(connection, table_name):
    rows = connection.execute(
        "PRAGMA table_info(" + table_name.replace('"', '""') + ")"
    ).fetchall()
    return {row[1]: row for row in rows}


def _add_column_if_missing(connection, table_name, column_name, column_definition):
    if column_name not in _table_columns(connection, table_name):
        connection.execute(
            'ALTER TABLE "{}" ADD COLUMN {} {}'.format(
                table_name.replace('"', '""'),
                column_name,
                column_definition,
            )
        )


def migrar_esquema(connection):
    _add_column_if_missing(
        connection, "movimientos_stock", "motivo", "TEXT"
    )
    _add_column_if_missing(
        connection, "productos", "precio_costo", "NUMERIC NOT NULL DEFAULT 0"
    )
    _add_column_if_missing(
        connection, "productos", "activo", "INTEGER NOT NULL DEFAULT 1"
    )
    _add_column_if_missing(
        connection, "distribuidores", "activo", "INTEGER NOT NULL DEFAULT 1"
    )
    _add_column_if_missing(
        connection, "caja", "saldo_esperado", "NUMERIC"
    )
    _add_column_if_missing(
        connection, "caja", "diferencia", "NUMERIC"
    )
    _add_column_if_missing(
        connection,
        "ventas",
        "estado",
        "TEXT NOT NULL DEFAULT 'COMPLETADA'",
    )
    _add_column_if_missing(
        connection,
        "detalle_ventas",
        "precio_costo",
        "NUMERIC NOT NULL DEFAULT 0",
    )

    ventas_columns = _table_columns(connection, "ventas")
    id_medio_pago = ventas_columns.get("id_medio_pago")
    if id_medio_pago is not None and id_medio_pago[3] != 0:
        connection.execute("PRAGMA foreign_keys = OFF")
        try:
            connection.execute("BEGIN")
            connection.execute(
                """
                CREATE TABLE ventas_migracion (
                  id INTEGER PRIMARY KEY AUTOINCREMENT,
                  fecha TEXT NOT NULL,
                  total NUMERIC NOT NULL,
                  id_medio_pago INTEGER,
                  id_caja INTEGER NOT NULL,
                  estado TEXT NOT NULL DEFAULT 'COMPLETADA',
                  FOREIGN KEY (id_medio_pago) REFERENCES medios_pago(id),
                  FOREIGN KEY (id_caja) REFERENCES caja(id)
                )
                """
            )
            connection.execute(
                """
                INSERT INTO ventas_migracion
                  (id, fecha, total, id_medio_pago, id_caja, estado)
                SELECT id, fecha, total, id_medio_pago, id_caja,
                       COALESCE(estado, 'COMPLETADA')
                FROM ventas
                """
            )
            connection.execute("DROP TABLE ventas")
            connection.execute("ALTER TABLE ventas_migracion RENAME TO ventas")
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.execute("PRAGMA foreign_keys = ON")

    connection.execute(
        """
        INSERT INTO venta_pagos (id_venta, id_medio_pago, monto)
        SELECT v.id, v.id_medio_pago, v.total
        FROM ventas v
        WHERE v.id_medio_pago IS NOT NULL
          AND NOT EXISTS (
            SELECT 1
            FROM venta_pagos vp
            WHERE vp.id_venta = v.id
          )
        """
    )
    connection.execute(
        """
        UPDATE ventas
        SET id_medio_pago = COALESCE(
            (
                SELECT vp.id_medio_pago
                FROM venta_pagos vp
                WHERE vp.id_venta = ventas.id
                ORDER BY vp.id
                LIMIT 1
            ),
            1
        )
        WHERE id_medio_pago IS NULL
        """
    )
    connection.commit()


class SQLiteCursor:
    def __init__(self, cursor, dictionary=False):
        self._cursor = cursor
        self.dictionary = dictionary

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        self.close()

    @property
    def lastrowid(self):
        return self._cursor.lastrowid

    @property
    def rowcount(self):
        return self._cursor.rowcount

    def execute(self, query, params=None):
        query = re.sub(r"%\(([^)]+)\)s", r":\1", query)
        query = query.replace("%s", "?")
        query = re.sub(r"\bCURDATE\s*\(\s*\)", "date('now','localtime')", query, flags=re.I)
        query = re.sub(r"\bNOW\s*\(\s*\)", "datetime('now','localtime')", query, flags=re.I)
        query = re.sub(r"\b(?:AND\s+)?YEAR\s*\(([^)]+)\)\s*=\s*YEAR\s*\(\s*CURDATE\s*\(\s*\)\s*\)", r"strftime('%Y', \1) = strftime('%Y', 'now', 'localtime')", query, flags=re.I)
        query = re.sub(r"\bFOR\s+UPDATE\b", "", query, flags=re.I)
        if params is not None:
            if isinstance(params, dict):
                params = {key: self._sqlite_value(value) for key, value in params.items()}
            elif isinstance(params, (tuple, list)):
                params = tuple(self._sqlite_value(value) for value in params)
            else:
                params = self._sqlite_value(params)
        return self._cursor.execute(query, params or ())

    def _sqlite_value(self, value):
        if isinstance(value, Decimal):
            return str(value)
        return value

    def fetchone(self):
        row = self._cursor.fetchone()
        return self._dict_row(row) if row is not None and self.dictionary else row

    def fetchall(self):
        rows = self._cursor.fetchall()
        return [self._dict_row(row) for row in rows] if self.dictionary else rows

    def _dict_row(self, row):
        if row is None:
            return None
        columns = [column[0] for column in self._cursor.description]
        return dict(zip(columns, row))

    def close(self):
        self._cursor.close()


class SQLiteConnection:
    def __init__(self, path):
        self._path = os.path.abspath(path)
        self._connection = sqlite3.connect(
            self._path,
            timeout=5.0,
            check_same_thread=False,
        )
        self._connection.row_factory = None
        self._connection.execute("PRAGMA foreign_keys = ON")
        self._connection.execute("PRAGMA busy_timeout = 5000")
        self._connection.execute("PRAGMA journal_mode = WAL")
        self._connection.execute("PRAGMA synchronous = FULL")
        self._ensure_initialized()

    def _ensure_initialized(self):
        if self._path in _INITIALIZED_PATHS:
            return
        with _INIT_LOCK:
            if self._path in _INITIALIZED_PATHS:
                return
            self._connection.executescript(SCHEMA_SQL)
            migrar_esquema(self._connection)
            self._connection.commit()
            _INITIALIZED_PATHS.add(self._path)

    def begin_immediate(self):
        if not self._connection.in_transaction:
            self._connection.execute("BEGIN IMMEDIATE")

    @property
    def autocommit(self):
        return None

    @autocommit.setter
    def autocommit(self, value):
        if value:
            if self._connection.in_transaction:
                self._connection.commit()
        else:
            self.begin_immediate()

    def cursor(self, dictionary=False):
        return SQLiteCursor(self._connection.cursor(), dictionary=dictionary)

    def commit(self):
        self._connection.commit()

    def rollback(self):
        if self._connection.in_transaction:
            self._connection.rollback()

    def close(self):
        self._connection.close()

    def is_connected(self):
        return True


def get_connection():
    try:
        db_path = os.getenv("DB_PATH")
        if not db_path:
            db_path = os.path.join(PROJECT_DIR, "database", "minimarket.sqlite3")
        elif not os.path.isabs(db_path):
            db_path = os.path.normpath(os.path.join(BACKEND_DIR, db_path))
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
        return SQLiteConnection(db_path)
    except sqlite3.Error:
        return None


if __name__ == "__main__":
    conexion_prueba = get_connection()
    if conexion_prueba:
        print("Resultado de la prueba: La conexion SQLite se establecio y funciona")
        conexion_prueba.close()
    else:
        print("Resultado de la prueba: Conexion SQLite fallida. Revisa la ruta DB_PATH.")