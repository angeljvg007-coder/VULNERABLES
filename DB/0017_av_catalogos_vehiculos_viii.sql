-- DB-0017 | Actividades Vulnerables, fr. VIII (Vehículos): tipos de operación 801-803, nivel de blindaje "9 No aplica",
--           catálogo TIPO_VEHICULO, UMA 2026 y umbrales de identificación y aviso de la VIII
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-17
-- Rollback: 0017_av_catalogos_vehiculos_viii.rollback.sql
-- Verificar: SELECT (SELECT COUNT(*) FROM cat_av_catalogo_item WHERE clave_padre = 'VIII') AS items_viii,
--                   (SELECT COUNT(*) FROM cat_av_catalogo WHERE codigo = 'TIPO_VEHICULO') AS catalogo,
--                   (SELECT COUNT(*) FROM cat_av_uma WHERE vigente_desde = '2026-02-01') AS uma,
--                   (SELECT COUNT(*) FROM cat_av_umbral u JOIN cat_av_catalogo_item i ON i.id = u.tipo_operacion_item_id
--                     WHERE i.clave_padre = 'VIII') AS umbrales;
--            (aplicado = items_viii 7, catalogo 1, uma 1, umbrales 3)
--
-- Requiere DB-0002 y DB-0003.
-- Fuentes y decisiones: docs/actividades-vulnerables/vehiculos-viii-vs-sistema.md (Q1, Q2, Q5).
--   * Q1: solo 801, 802 y 803 (como la maqueta "VIII. Vehiculos_27nov26.pdf"). La 804 de la pág. 51 de
--     "VULNERABLES 25NOV2026.pdf" no se carga; si Negocio la confirma va en un script nuevo antes del 01/06/2027.
--   * Q2: "9 No aplica" con clave_padre 'VIII': sale en los tres tipos de vehículo de la VIII y nunca en Blindaje
--     (catalogosAV.vigentes filtra por clave_padre). Ajusta la decisión P3.
--   * TIPO_VEHICULO: el aviso no tiene clave para el tipo (es la etiqueta <datos_vehiculo_terrestre|maritimo|aereo>);
--     las claves 1, 2 y 3 son internas.
--   * Q5: identificación desde 3,210 UMA y aviso desde 6,420 UMA (dados por el usuario el 2026-12-17, con
--     $376,565.10 y $753,130.20, que corresponden a una UMA de $117.31). La UMA se carga con su vigencia
--     del 01/02/2026; la de 2027 entra con otro script. La acumulación (6 meses) y el límite de efectivo
--     (art. 32) usan los mismos umbrales y no llevan datos aquí.
--   * Blindaje no tiene umbrales cargados (siguen simulados, duda C1); este script no los toca.

SET NAMES utf8mb4;

-- 1) Catálogo nuevo
INSERT INTO cat_av_catalogo (codigo, nombre) VALUES
 ('TIPO_VEHICULO', 'Tipo de vehículo (fr. VIII)');

-- 2) Valores de la VIII
INSERT INTO cat_av_catalogo_item (catalogo, clave, descripcion, nombre_corto, clave_padre, orden, vigente_desde, vigente_hasta) VALUES
 ('TIPO_OPERACION', '801', 'Venta de vehículos nuevos',             'Vta vehículos nuevos',   'VIII', 1, '2020-01-01', NULL),
 ('TIPO_OPERACION', '802', 'Venta de vehículos usados',             'Vta vehículos usados',   'VIII', 2, '2020-01-01', NULL),
 ('TIPO_OPERACION', '803', 'Intercambio o permuta de vehículos',    'Intercambio o permuta',  'VIII', 3, '2020-01-01', NULL),
 ('NIVEL_BLINDAJE', '9',   'No aplica',                             NULL,                     'VIII', 8, '2020-01-01', NULL),
 ('TIPO_VEHICULO',  '1',   'Terrestre',                             NULL,                     'VIII', 1, '2020-01-01', NULL),
 ('TIPO_VEHICULO',  '2',   'Marítimo',                              NULL,                     'VIII', 2, '2020-01-01', NULL),
 ('TIPO_VEHICULO',  '3',   'Aéreo',                                 NULL,                     'VIII', 3, '2020-01-01', NULL);

-- 3) UMA vigente desde el 01/02/2026
INSERT INTO cat_av_uma (vigente_desde, vigente_hasta, valor_diario) VALUES
 ('2026-02-01', NULL, 117.31);

-- 4) Umbrales de la VIII (los mismos para 801, 802 y 803)
INSERT INTO cat_av_umbral (tipo_operacion_item_id, umbral_identificacion_uma, umbral_aviso_uma, vigente_desde, vigente_hasta)
SELECT i.id, 3210.00, 6420.00, '2020-01-01', NULL
  FROM cat_av_catalogo_item i
 WHERE i.catalogo = 'TIPO_OPERACION' AND i.clave_padre = 'VIII' AND i.clave IN ('801', '802', '803');
