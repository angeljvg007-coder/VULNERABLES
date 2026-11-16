-- Revierte 10_plantilla_empresa.sql en la BD LOCAL: quita la plantilla de niveles de riesgo de EM001, EM002 y EM003.
-- Ojo: si despues de asignarla se configuraron niveles en los catalogos de riesgo, esos niveles se quedan como estan.
SET NAMES utf8mb4;
DELETE FROM plantilla_empresa WHERE id_empresa IN ('EM001','EM002','EM003');
