-- Crear la base de datos si no existe
CREATE DATABASE pinturas;

-- Conectar a la base de datos
\c pinturas;

-- Crear la tabla bases
CREATE TABLE bases (
    id SERIAL PRIMARY KEY,
    marca VARCHAR(50) NOT NULL,
    codigo VARCHAR(20) NOT NULL,
    color VARCHAR(100) NOT NULL,
    base_1 VARCHAR(20),
    base_2 VARCHAR(20),
    base_3 VARCHAR(20),
    base_4 VARCHAR(20),
    base_5 VARCHAR(20),
    base_6 VARCHAR(20),
    base_7 VARCHAR(20),
    base_8 VARCHAR(20),
    base_9 VARCHAR(20),
    base_10 VARCHAR(20)
);

