# Diagrama entidad-relacion - MiniMarket

```mermaid
erDiagram
    TIPOS_PRODUCTOS {
        int id PK
        varchar detalle
    }

    DISTRIBUIDORES {
        int id PK
        varchar nombre
        varchar cuit
        varchar telefono
        varchar direccion
        varchar email
    }

    MEDIOS_PAGO {
        int id PK
        varchar nombre
    }

    PRODUCTOS {
        int id PK
        varchar nombre
        varchar codigo_barra UK
        varchar unidad_medida
        decimal precio_venta
        int stock
        int id_tipo_producto FK
        int id_distribuidora FK
    }

    CAJA {
        int id PK
        datetime fecha_apertura
        datetime fecha_cierre
        decimal saldo_inicial
        decimal saldo_final
        varchar estado
    }

    VENTAS {
        int id PK
        date fecha
        decimal total
        int id_medio_pago FK
        int id_caja FK
    }

    DETALLE_VENTAS {
        int id PK
        decimal precio_unitario
        int cantidad
        decimal subtotal
        decimal iva
        int id_venta FK
        int id_producto FK
    }

    MOVIMIENTOS_STOCK {
        int id PK
        varchar tipo_movimiento
        int cantidad
        date fecha
        int id_producto FK
    }

    TIPOS_PRODUCTOS ||--o{ PRODUCTOS : "clasifica"
    DISTRIBUIDORES ||--o{ PRODUCTOS : "abastece"
    MEDIOS_PAGO ||--o{ VENTAS : "se usa en"
    CAJA ||--o{ VENTAS : "registra"
    VENTAS ||--|{ DETALLE_VENTAS : "contiene"
    PRODUCTOS ||--o{ DETALLE_VENTAS : "aparece en"
    PRODUCTOS ||--o{ MOVIMIENTOS_STOCK : "tiene"
```

## Relaciones

| Entidad origen | Cardinalidad | Entidad destino | Significado |
|---|---|---|---|
| TIPOS_PRODUCTOS | 1 - 0..N | PRODUCTOS | Un tipo clasifica varios productos |
| DISTRIBUIDORES | 1 - 0..N | PRODUCTOS | Un distribuidor abastece varios productos |
| MEDIOS_PAGO | 1 - 0..N | VENTAS | Un medio de pago se usa en varias ventas |
| CAJA | 1 - 0..N | VENTAS | Una caja registra varias ventas |
| VENTAS | 1 - 1..N | DETALLE_VENTAS | Una venta contiene uno o mas productos |
| PRODUCTOS | 1 - 0..N | DETALLE_VENTAS | Un producto puede aparecer en varios detalles |
| PRODUCTOS | 1 - 0..N | MOVIMIENTOS_STOCK | Un producto puede tener varios movimientos |
