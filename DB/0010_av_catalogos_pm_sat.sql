-- DB-0010 | Actividades Vulnerables: catálogos SAT de naturaleza jurídica y tipo de persona moral
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-14
-- Rollback: 0010_av_catalogos_pm_sat.rollback.sql
-- Verificar: SELECT catalogo, COUNT(*) AS items FROM cat_av_catalogo_item WHERE catalogo IN ('NATURALEZA_JURIDICA','TIPO_PERSONA_MORAL') GROUP BY catalogo;
--            (aplicado = NATURALEZA_JURIDICA 5, TIPO_PERSONA_MORAL 17)
--
-- Requiere DB-0002.
-- Fuente: catálogos del SAT (portal SPPLD) entregados por el usuario el 2026-12-14:
--         Información/Naturaleza-Juridica.xlsx e Información/Tipo-Persona-Moral.xlsx.
-- Los pide el Anexo 9 (persona moral): naturaleza_juridica (1 dígito) y tipo_pesona_moral (2 dígitos).
-- Ver docs/actividades-vulnerables/formato-oficial-anexo9-datos-persona.md y plan-alta-pm-en-flujo-av.md.
--
-- Notas:
--   * La clave se guarda tal como viene en el catálogo, sin ceros a la izquierda (igual que TIPO_INMUEBLE en
--     DB-0003). El armado del aviso (XML) la rellena a 2 dígitos para el tipo de persona moral.
--   * vigente_desde '2020-01-01' = "vigente hoy": se capturan desde ya en el expediente de la PM, aunque el aviso
--     solo los exige a partir del formato nuevo (01/06/2027).
--   * TIPO_PERSONA_MORAL '99' (Otra) obliga a capturar "otro tipo de persona moral" (lo valida DB-0012).

SET NAMES utf8mb4;

INSERT INTO cat_av_catalogo (codigo, nombre) VALUES
 ('NATURALEZA_JURIDICA', 'Naturaleza jurídica de la persona moral'),
 ('TIPO_PERSONA_MORAL',  'Tipo de persona moral');

INSERT INTO cat_av_catalogo_item (catalogo, clave, descripcion, nombre_corto, clave_padre, orden, vigente_desde, vigente_hasta) VALUES
 -- Naturaleza jurídica
 ('NATURALEZA_JURIDICA', '1', 'Consulado, Embajada u Organismo Internacional', NULL, '', 1, '2020-01-01', NULL),
 ('NATURALEZA_JURIDICA', '2', 'Persona Moral Mexicana de Derecho Público',     NULL, '', 2, '2020-01-01', NULL),
 ('NATURALEZA_JURIDICA', '3', 'Integrante del Sistema Financiero Mexicano',    NULL, '', 3, '2020-01-01', NULL),
 ('NATURALEZA_JURIDICA', '4', 'Entidad que cotice en bolsa de valores',        NULL, '', 4, '2020-01-01', NULL),
 ('NATURALEZA_JURIDICA', '9', 'Ninguna de las anteriores',                     NULL, '', 5, '2020-01-01', NULL),
 -- Tipo de persona moral
 ('TIPO_PERSONA_MORAL', '1',  'Asociación Civil (A.C.)',                                            'A.C.',             '',  1, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '2',  'Sociedad Civil (S.C.)',                                              'S.C.',             '',  2, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '3',  'Sociedad en Nombre Colectivo (S.N.C.)',                              'S.N.C.',           '',  3, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '4',  'Sociedad en Comandita Simple (S. en C.)',                            'S. en C.',         '',  4, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '5',  'Sociedad en Comandita por Acciones (S. en C. por A.)',               'S. en C. por A.',  '',  5, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '6',  'Sociedad Anónima (S.A.)',                                            'S.A.',             '',  6, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '7',  'Sociedad de Responsabilidad Limitada (S. de R. L.)',                 'S. de R. L.',      '',  7, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '13', 'Sociedad de Solidaridad Social (S. de S. S.)',                       'S. de S. S.',      '',  8, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '14', 'Sociedad de Producción Rural de Responsabilidad Limitada (S.P.R.)',  'S.P.R.',           '',  9, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '19', 'Sociedad de Acciones Simplificada (S.A.S.)',                         'S.A.S.',           '', 10, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '20', 'Sociedad Cooperativa de consumidores de bienes y/o servicios',       NULL,               '', 11, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '21', 'Sociedad Cooperativa de productores de bienes y/o servicios',        NULL,               '', 12, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '22', 'Sociedad Cooperativa de Ahorro y Préstamo',                          NULL,               '', 13, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '23', 'Sociedad Anónima Promotora de Inversión (S.A.P.I.)',                 'S.A.P.I.',         '', 14, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '24', 'Institución de Asistencia Privada',                                  'I.A.P.',           '', 15, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '25', 'Entidad o persona del Sistema Financiero',                           NULL,               '', 16, '2020-01-01', NULL),
 ('TIPO_PERSONA_MORAL', '99', 'Otra (especificar)',                                                 'Otra',             '', 17, '2020-01-01', NULL);
