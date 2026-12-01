-- DB-0003 | Actividades Vulnerables: carga de actividades y catálogos de Blindaje (fr. IX) con vigencia
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-11-27
-- Rollback: 0003_av_carga_catalogos_blindaje.rollback.sql
-- Verificar: SELECT (SELECT COUNT(*) FROM cat_av_catalogo) AS catalogos, (SELECT COUNT(*) FROM cat_av_catalogo_item) AS items, (SELECT COUNT(*) FROM cat_actividades_vulnerables WHERE fraccion IS NOT NULL) AS actividades;
--            (aplicado = 7 catálogos, 56 items, 18 actividades)
--
-- Requiere DB-0002.
-- Fuente: documento "VULNERABLES 25NOV2026.pdf" (págs. 9, 18, 26, 51, 56-57, 70) y decisiones en
--         docs/actividades-vulnerables/alcance.md (sección 9) y plan-vigencias-catalogos.md (P1-P4).
--
-- Notas:
--   * vigente_desde '2020-01-01' = "vigente hoy" (valores anteriores a la reforma); '2027-06-01' = formato nuevo.
--   * FORMA_PAGO hasta el 31/05/2027: valores SIMULADOS (P1). El documento no los define; cuando Negocio
--     mande la lista real se corrige con un script nuevo (este no se edita una vez aplicado).
--   * Solo Blindaje: el TIPO_OPERACION de otras fracciones (p. ej. VIII, decisión P2) y el "9 No aplica"
--     del nivel de blindaje (solo VIII, decisión P3) se cargan cuando entre esa actividad.
--   * cat_av_uma y cat_av_umbral quedan vacías: los umbrales para blindaje están pendientes con
--     Cumplimiento (duda C1 en docs/actividades-vulnerables/dudas-negocio.md).

SET NAMES utf8mb4;

-- 1) Actividades vulnerables (los ID siguen la pág. 70, que es la que usa riesgos)
INSERT INTO cat_actividades_vulnerables (id_actividades_vulnerable, fraccion, descripcion, status, vigente_desde, vigente_hasta) VALUES
 ( 1, 'I',      'I. Juegos con apuesta, concursos o sorteos',                                           '1', '2020-01-01', NULL),
 ( 2, 'II',     'II. Tarjetas de servicios y prepagadas',                                               '1', '2020-01-01', NULL),
 ( 3, 'III',    'III. Cheques de viajero',                                                              '1', '2020-01-01', NULL),
 ( 4, 'IV',     'IV. Mutuo o garantía por sujetos distintos a las entidades financieras',               '1', '2020-01-01', NULL),
 ( 5, 'V',      'V. Servicios de construcción o desarrollo de bienes',                                  '1', '2020-01-01', NULL),
 ( 6, 'V Bis',  'V Bis. Recepción de recursos para desarrollo inmobiliario',                            '1', '2020-01-01', NULL),
 ( 7, 'VI',     'VI. Metales y piedras preciosas, joyas y relojes',                                     '1', '2020-01-01', NULL),
 ( 8, 'VII',    'VII. Subasta o venta de obras de arte',                                                '1', '2020-01-01', NULL),
 ( 9, 'VIII',   'VIII. Vehículos aéreos, marítimos o terrestres',                                       '1', '2020-01-01', NULL),
 (10, 'IX',     'IX. Servicios de blindaje de autos o inmuebles',                                       '1', '2020-01-01', NULL),
 (11, 'X',      'X. Traslado de valores',                                                               '1', '2020-01-01', NULL),
 (12, 'XI',     'XI. Servicios profesionales para realizar acciones a nombre de un cliente',            '1', '2020-01-01', NULL),
 (13, 'XII',    'XII. Servicios de fe pública',                                                         '1', '2020-01-01', NULL),
 (14, 'XIII',   'XIII. Recepción de donativos',                                                         '1', '2020-01-01', NULL),
 (15, 'XIV',    'XIV. Servicios de comercio exterior (agente o apoderado aduanal)',                     '1', '2020-01-01', NULL),
 (16, 'XV',     'XV. Derechos personales de uso o goce de bienes inmuebles',                            '1', '2020-01-01', NULL),
 (17, 'XVI',    'XVI. Proveedores de activos virtuales',                                                '1', '2020-01-01', NULL),
 (18, 'XII-D',  'XII-D. Personas facilitadoras en mecanismos alternativos de solución de controversias', '1', '2027-06-01', NULL);

-- 2) Catálogos
INSERT INTO cat_av_catalogo (codigo, nombre) VALUES
 ('TIPO_OPERACION',  'Tipo de operación'),
 ('INSTRUMENTO',     'Instrumento monetario'),
 ('FORMA_PAGO',      'Forma de pago'),
 ('ESTADO_VEHICULO', 'Estado del vehículo que se blinda'),
 ('NIVEL_BLINDAJE',  'Nivel de blindaje'),
 ('TIPO_INMUEBLE',   'Tipo de inmueble'),
 ('PARTE_INMUEBLE',  'Parte del inmueble objeto del servicio');

-- 3) Valores
INSERT INTO cat_av_catalogo_item (catalogo, clave, descripcion, nombre_corto, clave_padre, orden, vigente_desde, vigente_hasta) VALUES
 -- Tipo de operación, fr. IX (pág. 51; igual en ambos periodos)
 ('TIPO_OPERACION', '901', 'Prestación de servicios de blindaje de vehículos terrestres', 'Blindaje vehículos terrestres', 'IX', 1, '2020-01-01', NULL),
 ('TIPO_OPERACION', '902', 'Prestación de servicios de blindaje de bienes inmuebles',     'Blindaje bienes inmuebles',     'IX', 2, '2020-01-01', NULL),
 -- Instrumento monetario (pág. 9; igual en ambos periodos)
 ('INSTRUMENTO', '1',  'Efectivo',                        NULL, '',  1, '2020-01-01', NULL),
 ('INSTRUMENTO', '2',  'Tarjeta de crédito',              NULL, '',  2, '2020-01-01', NULL),
 ('INSTRUMENTO', '3',  'Tarjeta de débito',               NULL, '',  3, '2020-01-01', NULL),
 ('INSTRUMENTO', '4',  'Tarjeta de prepago',              NULL, '',  4, '2020-01-01', NULL),
 ('INSTRUMENTO', '5',  'Cheque nominativo',               NULL, '',  5, '2020-01-01', NULL),
 ('INSTRUMENTO', '6',  'Cheque de caja',                  NULL, '',  6, '2020-01-01', NULL),
 ('INSTRUMENTO', '7',  'Cheques de viajero',              NULL, '',  7, '2020-01-01', NULL),
 ('INSTRUMENTO', '8',  'Transferencia interbancaria',     NULL, '',  8, '2020-01-01', NULL),
 ('INSTRUMENTO', '9',  'Transferencia misma institución', NULL, '',  9, '2020-01-01', NULL),
 ('INSTRUMENTO', '10', 'Transferencia internacional',     NULL, '', 10, '2020-01-01', NULL),
 ('INSTRUMENTO', '11', 'Orden de pago',                   NULL, '', 11, '2020-01-01', NULL),
 ('INSTRUMENTO', '12', 'Giro',                            NULL, '', 12, '2020-01-01', NULL),
 ('INSTRUMENTO', '13', 'Oro o platino amonedados',        NULL, '', 13, '2020-01-01', NULL),
 ('INSTRUMENTO', '14', 'Plata amonedada',                 NULL, '', 14, '2020-01-01', NULL),
 ('INSTRUMENTO', '15', 'Metales preciosos',               NULL, '', 15, '2020-01-01', NULL),
 ('INSTRUMENTO', '16', 'Activos virtuales',               NULL, '', 16, '2020-01-01', NULL),
 -- Forma de pago hasta el 31/05/2027: SIMULADOS (P1, pendiente de Negocio)
 ('FORMA_PAGO', '1', 'Contado',       NULL, '', 1, '2020-01-01', '2027-05-31'),
 ('FORMA_PAGO', '2', 'Parcialidades', NULL, '', 2, '2020-01-01', '2027-05-31'),
 ('FORMA_PAGO', '3', 'Crédito',       NULL, '', 3, '2020-01-01', '2027-05-31'),
 -- Forma de pago desde el 01/06/2027 (pág. 9)
 ('FORMA_PAGO', '1', 'Contado',                     NULL, '', 1, '2027-06-01', NULL),
 ('FORMA_PAGO', '2', 'Diferido o en parcialidades', NULL, '', 2, '2027-06-01', NULL),
 ('FORMA_PAGO', '3', 'Dación en pago',              NULL, '', 3, '2027-06-01', NULL),
 ('FORMA_PAGO', '4', 'Préstamo o crédito',          NULL, '', 4, '2027-06-01', NULL),
 ('FORMA_PAGO', '5', 'Permuta',                     NULL, '', 5, '2027-06-01', NULL),
 -- Estado del vehículo (pág. 18)
 ('ESTADO_VEHICULO', '1', 'Nuevo', NULL, '', 1, '2020-01-01', NULL),
 ('ESTADO_VEHICULO', '2', 'Usado', NULL, '', 2, '2020-01-01', NULL),
 -- Nivel de blindaje (págs. 18 y 26; el "9 No aplica" es solo de VIII, decisión P3)
 ('NIVEL_BLINDAJE', '1', 'Nivel A',      NULL, '', 1, '2020-01-01', NULL),
 ('NIVEL_BLINDAJE', '2', 'Nivel B',      NULL, '', 2, '2020-01-01', NULL),
 ('NIVEL_BLINDAJE', '3', 'Nivel B Plus', NULL, '', 3, '2020-01-01', NULL),
 ('NIVEL_BLINDAJE', '4', 'Nivel C',      NULL, '', 4, '2020-01-01', NULL),
 ('NIVEL_BLINDAJE', '5', 'Nivel C Plus', NULL, '', 5, '2020-01-01', NULL),
 ('NIVEL_BLINDAJE', '6', 'Nivel D',      NULL, '', 6, '2020-01-01', NULL),
 ('NIVEL_BLINDAJE', '7', 'Nivel E',      NULL, '', 7, '2020-01-01', NULL),
 -- Tipo de inmueble (pág. 26; "no cambian los datos")
 ('TIPO_INMUEBLE', '1',  'Casa / casa en condominio',       NULL, '',  1, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '2',  'Departamento',                    NULL, '',  2, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '3',  'Edificio habitacional',           NULL, '',  3, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '4',  'Edificio comercial',              NULL, '',  4, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '5',  'Edificio oficinas',               NULL, '',  5, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '6',  'Local comercial independiente',   NULL, '',  6, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '7',  'Local en centro comercial',       NULL, '',  7, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '8',  'Oficina',                         NULL, '',  8, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '9',  'Bodega comercial',                NULL, '',  9, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '10', 'Bodega industrial',               NULL, '', 10, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '11', 'Nave industrial',                 NULL, '', 11, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '17', 'Rancho / hacienda / quinta',      NULL, '', 12, '2020-01-01', NULL),
 ('TIPO_INMUEBLE', '99', 'Otro',                            NULL, '', 13, '2020-01-01', NULL),
 -- Parte del inmueble objeto del servicio (pág. 26)
 ('PARTE_INMUEBLE', '1', 'Ventanas',                    NULL, '', 1, '2020-01-01', NULL),
 ('PARTE_INMUEBLE', '2', 'Puertas',                     NULL, '', 2, '2020-01-01', NULL),
 ('PARTE_INMUEBLE', '3', 'Cuarto expuesto',             NULL, '', 3, '2020-01-01', NULL),
 ('PARTE_INMUEBLE', '4', 'Cuarto oculto',               NULL, '', 4, '2020-01-01', NULL),
 ('PARTE_INMUEBLE', '5', 'Bodegas',                     NULL, '', 5, '2020-01-01', NULL),
 ('PARTE_INMUEBLE', '6', 'Bóveda',                      NULL, '', 6, '2020-01-01', NULL),
 ('PARTE_INMUEBLE', '7', 'Bardas o paredes exteriores', NULL, '', 7, '2020-01-01', NULL),
 ('PARTE_INMUEBLE', '9', 'Otros',                       NULL, '', 8, '2020-01-01', NULL);
