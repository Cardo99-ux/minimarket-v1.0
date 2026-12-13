-- Base de datos y tablas del sistema MiniMarket

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

CREATE DATABASE IF NOT EXISTS `minimarket`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `minimarket`;

CREATE TABLE IF NOT EXISTS `tipos_productos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `detalle` varchar(100) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `distribuidores` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  `cuit` varchar(20) DEFAULT NULL,
  `telefono` varchar(30) DEFAULT NULL,
  `direccion` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `medios_pago` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `productos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  `codigo_barra` varchar(30) NOT NULL,
  `unidad_medida` varchar(20) NOT NULL,
  `precio_venta` decimal(10,2) NOT NULL DEFAULT 0.00,
  `stock` int(11) NOT NULL DEFAULT 0,
  `id_tipo_producto` int(11) DEFAULT NULL,
  `id_distribuidora` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_productos_codigo_barra` (`codigo_barra`),
  KEY `fk_productos_tipos_productos` (`id_tipo_producto`),
  KEY `fk_productos_distribuidores` (`id_distribuidora`),
  CONSTRAINT `fk_productos_tipos_productos`
    FOREIGN KEY (`id_tipo_producto`) REFERENCES `tipos_productos` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_productos_distribuidores`
    FOREIGN KEY (`id_distribuidora`) REFERENCES `distribuidores` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `caja` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fecha_apertura` datetime NOT NULL,
  `fecha_cierre` datetime DEFAULT NULL,
  `saldo_inicial` decimal(10,2) NOT NULL DEFAULT 0.00,
  `saldo_final` decimal(10,2) DEFAULT NULL,
  `estado` varchar(20) NOT NULL DEFAULT 'ABIERTA',
  PRIMARY KEY (`id`),
  KEY `idx_caja_fecha_apertura` (`fecha_apertura`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `ventas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fecha` date NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `id_medio_pago` int(11) NOT NULL,
  `id_caja` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ventas_fecha` (`fecha`),
  KEY `fk_ventas_medio_pago` (`id_medio_pago`),
  KEY `fk_ventas_caja` (`id_caja`),
  CONSTRAINT `fk_ventas_medio_pago`
    FOREIGN KEY (`id_medio_pago`) REFERENCES `medios_pago` (`id`)
    ON UPDATE CASCADE,
  CONSTRAINT `fk_ventas_caja`
    FOREIGN KEY (`id_caja`) REFERENCES `caja` (`id`)
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `detalle_ventas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `precio_unitario` decimal(10,2) NOT NULL,
  `cantidad` int(11) NOT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  `iva` decimal(10,2) NOT NULL DEFAULT 0.00,
  `id_venta` int(11) NOT NULL,
  `id_producto` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_detalle_venta` (`id_venta`),
  KEY `fk_detalle_producto` (`id_producto`),
  CONSTRAINT `fk_detalle_venta`
    FOREIGN KEY (`id_venta`) REFERENCES `ventas` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_detalle_producto`
    FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id`)
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `movimientos_stock` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tipo_movimiento` varchar(30) NOT NULL,
  `cantidad` int(11) NOT NULL,
  `fecha` date NOT NULL,
  `id_producto` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_movimientos_fecha` (`fecha`),
  KEY `fk_movimientos_producto` (`id_producto`),
  CONSTRAINT `fk_movimientos_producto`
    FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

DELETE FROM `movimientos_stock`;
DELETE FROM `detalle_ventas`;
DELETE FROM `ventas`;
DELETE FROM `caja`;
DELETE FROM `productos`;
DELETE FROM `medios_pago`;
DELETE FROM `distribuidores`;
DELETE FROM `tipos_productos`;

ALTER TABLE `movimientos_stock` AUTO_INCREMENT = 1;
ALTER TABLE `detalle_ventas` AUTO_INCREMENT = 1;
ALTER TABLE `ventas` AUTO_INCREMENT = 1;
ALTER TABLE `caja` AUTO_INCREMENT = 1;
ALTER TABLE `productos` AUTO_INCREMENT = 1;
ALTER TABLE `medios_pago` AUTO_INCREMENT = 1;
ALTER TABLE `distribuidores` AUTO_INCREMENT = 1;
ALTER TABLE `tipos_productos` AUTO_INCREMENT = 1;

INSERT INTO `tipos_productos` (`id`, `detalle`) VALUES
(1, 'Bebidas'),
(2, 'Snacks'),
(3, 'Lacteos'),
(4, 'Limpieza'),
(5, 'Panaderia'),
(6, 'Congelados'),
(7, 'Frutas y Verduras'),
(8, 'Perfumeria'),
(9, 'Golosinas'),
(10, 'Hogar'),
(11, 'Bebe'),
(12, 'Alimentos');

INSERT INTO `distribuidores`
  (`id`, `nombre`, `cuit`, `telefono`, `direccion`, `email`) VALUES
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

INSERT INTO `medios_pago` (`id`, `nombre`) VALUES
(1, 'Efectivo'),
(2, 'Tarjeta debito'),
(3, 'Tarjeta credito'),
(4, 'Transferencia'),
(5, 'QR');

INSERT INTO `productos`
  (`id`, `nombre`, `codigo_barra`, `unidad_medida`, `precio_venta`, `stock`, `id_tipo_producto`, `id_distribuidora`) VALUES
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

ALTER TABLE `tipos_productos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

ALTER TABLE `distribuidores`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

ALTER TABLE `medios_pago`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

ALTER TABLE `productos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

COMMIT;
