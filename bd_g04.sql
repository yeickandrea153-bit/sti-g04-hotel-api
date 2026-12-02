-- ============================================================================
-- IESP "Francisco de Paula Gonzales Vigil" - APSTI VI Semestre (2026-II)
-- Unidad Didáctica: Servicios de TI | Docente: Ing. Leticia I. Dávalos Valle
-- Proyecto Integrador Grupo 04: Sistema de Gestión Hotelera "Hotel Punta Azul"
-- Base de Datos: sistema_hotel_g04 | Prefijo obligatorio: sti_g04_
-- ============================================================================

CREATE DATABASE IF NOT EXISTS sistema_hotel_g04
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sistema_hotel_g04;

-- Limpieza segura para permitir reimportaciones limpias
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS sti_g04_habitaciones;
DROP TABLE IF EXISTS sti_g04_tipos_habitacion;
DROP TABLE IF EXISTS sti_g04_servicios;
DROP TABLE IF EXISTS sti_g04_clientes;
DROP TABLE IF EXISTS sti_g04_usuarios;
DROP TABLE IF EXISTS sti_g04_roles;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. TABLAS DE SEGURIDAD (ROLES Y USUARIOS)
-- ============================================================================

CREATE TABLE sti_g04_roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(30) NOT NULL UNIQUE,
  nombre VARCHAR(60) NOT NULL,
  descripcion VARCHAR(200) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE sti_g04_usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre_usuario VARCHAR(50) NOT NULL UNIQUE,
  nombres VARCHAR(80) NOT NULL,
  apellidos VARCHAR(80) NOT NULL,
  correo VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol_id INT NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_g04_usuarios_rol
    FOREIGN KEY (rol_id) REFERENCES sti_g04_roles(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 2. TABLA: TIPOS DE HABITACIÓN (Recurso de Jhoel Cristian Huanacuni Chura)
-- ============================================================================

CREATE TABLE sti_g04_tipos_habitacion (
  id INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(20) NOT NULL UNIQUE,
  nombre VARCHAR(100) NOT NULL,
  descripcion VARCHAR(255) NOT NULL,
  capacidad_maxima INT NOT NULL,
  tarifa_base DECIMAL(10,2) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- ============================================================================
-- 3. TABLA: HABITACIONES (Recurso de Marco Antonio Aroata Coaquira)
-- ============================================================================

CREATE TABLE sti_g04_habitaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero VARCHAR(10) NOT NULL UNIQUE,
  tipo_id INT NOT NULL,
  piso INT NOT NULL,
  precio_noche DECIMAL(10,2) NOT NULL,
  estado ENUM('DISPONIBLE', 'OCUPADA', 'MANTENIMIENTO', 'LIMPIEZA') NOT NULL DEFAULT 'DISPONIBLE',
  vista VARCHAR(60) NOT NULL,
  descripcion VARCHAR(255) DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_g04_habitaciones_tipo
    FOREIGN KEY (tipo_id) REFERENCES sti_g04_tipos_habitacion(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 4. TABLA: SERVICIOS DEL HOTEL (Recurso de Joseph Daniel Cuito Mendoza)
-- ============================================================================

CREATE TABLE sti_g04_servicios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(20) NOT NULL UNIQUE,
  nombre VARCHAR(100) NOT NULL,
  categoria VARCHAR(50) NOT NULL,
  precio DECIMAL(10,2) NOT NULL,
  horario VARCHAR(80) NOT NULL,
  descripcion VARCHAR(255) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- ============================================================================
-- 5. TABLA: CLIENTES / HUÉSPEDES (Recurso de Ricardo Jesús Vargas Muñoz)
-- ============================================================================

CREATE TABLE sti_g04_clientes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  documento VARCHAR(20) NOT NULL UNIQUE,
  nombres VARCHAR(100) NOT NULL,
  apellidos VARCHAR(100) NOT NULL,
  telefono VARCHAR(20) NOT NULL,
  correo VARCHAR(120) NOT NULL,
  nacionalidad VARCHAR(60) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- ============================================================================
-- INSERCIÓN DE DATOS REALISTAS
-- ============================================================================

-- Roles oficiales
INSERT INTO sti_g04_roles (id, codigo, nombre, descripcion) VALUES
(1, 'ADMIN', 'Administrador', 'Control total sobre recursos del hotel, altas, bajas y configuración'),
(2, 'OPERADOR', 'Operador de Recepción', 'Consulta de recursos y actualizaciones parciales operativas');

-- Usuarios de prueba oficiales
-- admin_g04    -> clave: Admin2026!    (rol ADMIN)
-- operador_g04 -> clave: Operador2026! (rol OPERADOR)
INSERT INTO sti_g04_usuarios (nombre_usuario, nombres, apellidos, correo, password_hash, rol_id) VALUES
('admin_g04', 'Marco Antonio', 'Aroata Coaquira', 'admin@hotelpuntaazul.pe', '$2b$10$9cMSaCLrNl7P5FanhispXOldlDEt/FikJ0eFbgpxRg9MSGlHUUivq', 1),
('operador_g04', 'Valeria Lucía', 'Quispe Mamani', 'recepcion@hotelpuntaazul.pe', '$2b$10$HvgdBT4glZts.lDl8ygL1uip/nO9DcVkay22RKdkaRjy9SdcUiFX6', 2);

-- 10 Tipos de Habitación realistas
INSERT INTO sti_g04_tipos_habitacion (id, codigo, nombre, descripcion, capacidad_maxima, tarifa_base) VALUES
(1, 'IND-EST', 'Individual Estándar', 'Habitación con cama de plaza y media, escritorio ejecutivo y baño privado', 1, 120.00),
(2, 'DOB-EST', 'Doble Estándar', 'Dos camas de plaza y media, TV cable HD, aire acondicionado y Wi-Fi', 2, 180.00),
(3, 'MAT-SUP', 'Matrimonial Superior', 'Cama Queen, balcón privado, minibar y cafetera de cortesía', 2, 220.00),
(4, 'TRI-FAM', 'Triple Familiar', 'Una cama matrimonial y una cama individual, ideal para familias pequeñas', 3, 270.00),
(5, 'CUA-FAM', 'Cuádruple Familiar', 'Dos camas matrimoniales, sala de estar pequeña y frigobar', 4, 340.00),
(6, 'JNR-SUI', 'Junior Suite', 'Cama King, sala integrada, balcón amplio con vista al mar y tina', 2, 410.00),
(7, 'EJE-COR', 'Ejecutiva Corporativa', 'Espacio de trabajo ergonómico, Wi-Fi dedicado y desayuno buffet incluido', 2, 290.00),
(8, 'SUI-MAR', 'Suite Frente al Mar', 'Terraza panorámica frente a la playa Punta Azul, jacuzzi y sala privada', 3, 520.00),
(9, 'BUN-JAR', 'Bungalow Jardín', 'Cabaña independiente rodeada de jardines costeros con hamaca y patio', 4, 460.00),
(10, 'SUI-PRE', 'Suite Presidencial Punta Azul', 'Dos dormitorios, comedor privado, jacuzzi exterior y servicio de mayordomo', 5, 850.00);

-- 12 Habitaciones realistas (enlazadas con FK a sti_g04_tipos_habitacion)
INSERT INTO sti_g04_habitaciones (numero, tipo_id, piso, precio_noche, estado, vista, descripcion) VALUES
('101', 1, 1, 120.00, 'DISPONIBLE', 'Jardín Interior', 'Habitación individual tranquila en primer piso cerca de recepción'),
('102', 2, 1, 180.00, 'OCUPADA', 'Jardín Interior', 'Habitación doble con acceso directo a la zona de piscinas'),
('103', 9, 1, 460.00, 'DISPONIBLE', 'Jardín Costero', 'Bungalow familiar independiente con terraza y parrilla'),
('201', 3, 2, 220.00, 'DISPONIBLE', 'Piscina', 'Matrimonial superior con balcón mirando hacia la piscina principal'),
('202', 4, 2, 270.00, 'LIMPIEZA', 'Piscina', 'Triple familiar luminosa equipada con televisor de 50 pulgadas'),
('203', 7, 2, 290.00, 'DISPONIBLE', 'Ciudad', 'Ejecutiva corporativa insonorizada con escritorio amplio'),
('301', 3, 3, 235.00, 'OCUPADA', 'Vista Parcial al Mar', 'Matrimonial superior con excelente ventilación natural'),
('302', 5, 3, 340.00, 'DISPONIBLE', 'Vista Parcial al Mar', 'Cuádruple familiar con balcón corrido y closet doble'),
('303', 6, 3, 410.00, 'MANTENIMIENTO', 'Mar', 'Junior Suite en revisión preventiva de aire acondicionado'),
('401', 6, 4, 425.00, 'DISPONIBLE', 'Mar', 'Junior Suite con cama King y vista directa a la puesta de sol'),
('402', 8, 4, 520.00, 'DISPONIBLE', 'Mar Panorámica', 'Suite Frente al Mar con tina de hidromasaje y bar privado'),
('501', 10, 5, 850.00, 'DISPONIBLE', 'Mar Panorámica 360', 'Suite Presidencial en último piso con terraza privada y jacuzzi');

-- 10 Servicios del Hotel realistas
INSERT INTO sti_g04_servicios (codigo, nombre, categoria, precio, horario, descripcion) VALUES
('SRV-DES', 'Desayuno Buffet Costero', 'Gastronomía', 45.00, '06:30 - 10:30', 'Buffet variado con jugos naturales, panes artesanales y platos calientes'),
('SRV-SPA', 'Masaje Relajante Punta Azul', 'Bienestar', 130.00, '09:00 - 20:00', 'Sesión de 60 minutos con aceites esenciales y aromaterapia'),
('SRV-LAV', 'Lavandería y Planchado Express', 'Limpieza', 35.00, '08:00 - 19:00', 'Lavado, secado y planchado con entrega el mismo día'),
('SRV-TRS', 'Traslado Privado Aeropuerto', 'Transporte', 90.00, '24 horas', 'Recojo o traslado en minivan climatizada entre aeropuerto y hotel'),
('SRV-RSM', 'Room Service 24 Horas', 'Gastronomía', 25.00, '24 horas', 'Servicio a la habitación de carta internacional y bebidas'),
('SRV-EST', 'Estacionamiento Privado Techado', 'Infraestructura', 20.00, '24 horas', 'Cochera vigilada con cámaras de seguridad por noche'),
('SRV-TUR', 'Tour en Bote Bahía Azul', 'Turismo', 150.00, '09:00 - 13:00', 'Paseo guiado de medio día con avistamiento marino y refrigerio'),
('SRV-GIM', 'Acceso Gimnasio y Sauna', 'Bienestar', 30.00, '06:00 - 21:00', 'Uso completo de máquinas cardiovasculares, pesas y cámara seca'),
('SRV-BIC', 'Alquiler de Bicicletas Playeras', 'Recreación', 25.00, '07:00 - 18:00', 'Alquiler por medio día con casco y mapa de rutas costeras'),
('SRV-CEN', 'Cena Romántica Frente al Mar', 'Gastronomía', 240.00, '19:00 - 22:30', 'Menú degustación de tres tiempos para dos personas con copa de vino');

-- 10 Clientes / Huéspedes realistas
INSERT INTO sti_g04_clientes (documento, nombres, apellidos, telefono, correo, nacionalidad) VALUES
('72458190', 'Carlos Eduardo', 'Mendoza Ríos', '952114780', 'carlos.mendoza@gmail.com', 'Peruana'),
('45891234', 'Lucía Fernanda', 'Salazar Paredes', '952334891', 'lucia.salazar@outlook.com', 'Peruana'),
('70918273', 'Diego Armando', 'Chávez Torres', '984512309', 'diego.chavez@gmail.com', 'Peruana'),
('48120956', 'Sofía Alejandra', 'Vargas Delgado', '951209844', 'sofia.vargas@hotmail.com', 'Peruana'),
('73651428', 'Martín Nicolás', 'Herrera Campos', '963874120', 'martin.herrera@gmail.com', 'Chilena'),
('CE0045128', 'Camila Beatriz', 'Rojas Fuentes', '954120398', 'camila.rojas@icloud.com', 'Chilena'),
('44908712', 'Andrés Felipe', 'Paredes Soto', '987654321', 'andres.paredes@empresa.pe', 'Peruana'),
('71564329', 'Gabriela Rocío', 'Núñez Cárdenas', '952987456', 'gabriela.nunez@gmail.com', 'Peruana'),
('PA8823410', 'Lucas Mateo', 'Fernández Silva', '941236587', 'lucas.fernandez@gmail.com', 'Argentina'),
('46321895', 'Paola Cristina', 'Morales Aguilar', '952456123', 'paola.morales@yahoo.com', 'Peruana');
