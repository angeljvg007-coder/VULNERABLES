-- Revierte 12_regla_pld_av.sql en la BD LOCAL: quita la regla 43 (idRegla 80) de EM003 y los bloqueos que dejo
-- en operaciones AV de prueba.
SET NAMES utf8mb4;
DELETE b FROM remesas_out_bloqueadas b
  JOIN remesas_out r ON r.cod_empresa = b.cod_empresa AND r.cod_transmisor = b.cod_transmisor
   AND r.cod_corresponsal = b.cod_corresponsal AND r.cve_cobro = b.cve_cobro
 WHERE b.cod_empresa = 'EM003' AND b.num_regla = 43 AND r.tipo_servicio = 'AV';
DELETE FROM empresas_reglas_pld WHERE cod_empresa = 'EM003' AND idRegla = 80;
