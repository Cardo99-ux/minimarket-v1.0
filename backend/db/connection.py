import os

import mysql.connector
from mysql.connector import Error
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))


def get_connection():
    try:
        conexion = mysql.connector.connect(
            host=os.getenv("DB_HOST", "localhost"),
            port=int(os.getenv("DB_PORT", "3306")),
            user=os.getenv("DB_USER", "root"),
            password=os.getenv("DB_PASSWORD", ""),
            database=os.getenv("DB_NAME", "minimarket"),
        )
        return conexion if conexion.is_connected() else None
    except (Error, ValueError):
        return None


if __name__ == "__main__":
    conexion_prueba = get_connection()
    if conexion_prueba:
        print("Resultado de la prueba: La conexion se establecio y funciona")
        conexion_prueba.close()
    else:
        print("Resultado de la prueba: Conexion fallida. Revisa tu servidor MySQL y las variables de entorno.")