-- DB-0015 | Passwords de usuarios con hash bcrypt: columnas de 100, SPs de login que regresan el hash y altas que solo aceptan hash
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-16
-- Rollback: 0015_passwords_bcrypt.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = DATABASE()
--                AND ROUTINE_NAME IN ('usp_gestiona_usuario', 'usp_gestiona_pm_prospecto', 'usp_login_usuario', 'usp_login_usuario_prospecto')
--                AND ROUTINE_DEFINITION LIKE '%DB-0015%';
--            (aplicado = 4)
--            Passwords ya migrados (después de scripts/migrar-passwords-bcrypt.js):
--            SELECT (SELECT COUNT(*) FROM usuarios WHERE password_usuario NOT LIKE '$2%')
--                 + (SELECT COUNT(*) FROM pm_usuarios_prospecto WHERE pwd NOT LIKE '$2%') AS sin_hash;   -- 0
--
-- Antes: usuarios.password_usuario (varchar 36) y pm_usuarios_prospecto.pwd (varchar 20) guardaban el password en
-- claro, y usp_valida_usuario / usp_valida_usuario_prospecto lo comparaban en SQL con collation ai_ci (sin distinguir
-- mayúsculas ni acentos). Ahora:
--   * Las columnas crecen a 100 (un hash bcrypt mide 60).
--   * usp_login_usuario / usp_login_usuario_prospecto (nuevos) regresan los datos del usuario y su hash; la App
--     compara el password con bcrypt (src/lib/passwords.js, src/lib/passport.js).
--   * usp_gestiona_usuario: el password llega ya cifrado; vacío o NULL al actualizar = conserva el actual; un usuario
--     nuevo lo exige; un valor que no sea hash bcrypt se rechaza (code '04') para que nada guarde texto en claro.
--   * usp_gestiona_pm_prospecto: recibe el hash como 9.º parámetro (ppwd_hash) en lugar de generar el password con
--     fn_generar_password; la App genera el password, lo muestra una vez y manda el hash.
--   * usp_valida_usuario y usp_valida_usuario_prospecto NO se tocan: ya nadie los llama y, con los passwords
--     cifrados, no validan a nadie (fallan cerrados).
--
-- Los passwords existentes se convierten DESPUÉS de este script con la App:  node scripts/migrar-passwords-bcrypt.js --aplicar
-- (bcrypt no existe en MySQL). Se aplica junto con el código que usa bcrypt: con el código anterior nadie entra.
-- Requiere: nada. Con el cliente mysql usar --comments. Los SPs se crearon con el sql_mode ANSI; el script lo fija y lo restaura.

SET NAMES utf8mb4;
SET @OLD_SQL_MODE_DB0015 = @@SESSION.sql_mode;

ALTER TABLE usuarios
  MODIFY password_usuario varchar(100) NOT NULL
  COMMENT 'DB-0015 hash bcrypt del password (lo genera la App, src/lib/passwords.js); nunca texto en claro';

ALTER TABLE pm_usuarios_prospecto
  MODIFY pwd varchar(100) NOT NULL
  COMMENT 'DB-0015 hash bcrypt del password del prospecto (lo genera la App); nunca texto en claro';

-- ---------------------------------------------------------------------------------------------------------------
SET SESSION sql_mode = 'REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,IGNORE_SPACE,ONLY_FULL_GROUP_BY,ANSI,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

DROP PROCEDURE IF EXISTS "usp_gestiona_usuario";

DELIMITER $$
CREATE DEFINER="doadmin"@"%" PROCEDURE "usp_gestiona_usuario"(
IN IdEmpresa varchar(5),
IN pid_empleado INT,
IN pusuario varchar(60),
IN ppwd varchar(100),
IN pperfil INT,
IN pcod_sucursal INT,
IN pstatus INT
)
BEGIN
-- 2026-12-16 Osiris Quiroz: DB-0015 ppwd llega como hash bcrypt (varchar 100); vacío al actualizar conserva el
--   password actual; usuario nuevo sin password = '03'; valor que no es hash bcrypt = '04'.
DECLARE count_recs INT;
DECLARE existe_usuario INT;
declare pfechaRegistro date;
declare continua INT;
set continua = 1;

IF (IFNULL(ppwd,'') <> '' AND ppwd NOT LIKE '$2_$%') THEN
	Select '04' as cod, 'El password debe llegar cifrado (bcrypt)' as msg;
	set continua = 0;
END IF;

IF (continua = 1) THEN
SELECT
    COUNT(*)
INTO count_recs FROM
    usuarios
WHERE
    cod_empresa = IdEmpresa and cod_empleado = pid_empleado;

		 IF( count_recs > 0) THEN
			begin
			update usuarios set password_usuario = IF(IFNULL(ppwd,'') = '', password_usuario, ppwd), id_perfil = pperfil, usuario = pusuario, status = pstatus,cod_sucursal = pcod_sucursal  where cod_empresa = IdEmpresa and cod_empleado = pid_empleado;
			end;
		 else
			begin
				SELECT COUNT(*) INTO existe_usuario FROM usuarios WHERE usuario = pusuario and cod_empresa = IdEmpresa;
				if(existe_usuario > 0) then
					Select '01' as cod, 'Usuario en uso, por favor registra un usuario diferente' as msg;
					set continua = 0;
				elseif(IFNULL(ppwd,'') = '') then
					Select '03' as cod, 'El password es obligatorio para un usuario nuevo' as msg;
					set continua = 0;
				else
					SELECT fn_getdate() into pfechaRegistro;
					insert into usuarios (cod_empresa,cod_empleado,cod_usuario,usuario,password_usuario,id_perfil,status,cod_sucursal,fecha_registro) values (IdEmpresa,pid_empleado,pid_empleado,pusuario,ppwd,pperfil, pstatus,pcod_sucursal,pfechaRegistro);
                end if;
			end;
		 End if;
		 Select '00' as cod, '' as msg;
END IF;

END$$
DELIMITER ;

-- ---------------------------------------------------------------------------------------------------------------
SET SESSION sql_mode = 'REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,IGNORE_SPACE,ONLY_FULL_GROUP_BY,ANSI,STRICT_TRANS_TABLES,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

DROP PROCEDURE IF EXISTS "usp_gestiona_pm_prospecto";

DELIMITER $$
CREATE DEFINER="doadmin"@"%" PROCEDURE "usp_gestiona_pm_prospecto"(
  IN paccion varchar(1),
  IN pcod_empresa varchar(5),
  IN pcod_pm varchar(13),
  IN p_rfc varchar(13),
  IN pnombre_comercial varchar(100),
  IN pid_usuario int ,
  IN pempresa_capturo varchar(5),
  IN pod_transmisor varchar(5),
  IN ppwd_hash varchar(100)
)
main: BEGIN
-- 2026-12-16 Osiris Quiroz: DB-0015 recibe el hash bcrypt del password (ppwd_hash) que genera la App; ya no usa
--   fn_generar_password ni regresa el password (la columna pwd sale vacía: la App lo muestra una sola vez).
DECLARE pfechaRegistro date;
DECLARE pexiste int;
DECLARE puser varchar(10);
DECLARE ptransmisor varchar(5);

SELECT fn_getdate() into pfechaRegistro;


	if(paccion = 'I') then

    if(IFNULL(ppwd_hash,'') NOT LIKE '$2_$%') then
			select '04' as code,'El password debe llegar cifrado (bcrypt)' as msg,  '' as cod_pm;
			leave main;
    end if;
    select count(*) into pexiste from pm_datos_generales where cod_empresa = pcod_empresa and rfc = p_rfc;
		if(pexiste > 0 ) then
			select '02' as code,'ya existe una empresa capturada con el código proporcionado' as msg,  '' as cod_pm;
			leave main;
        end if;
    select CONCAT('PM', SUBSTRING(pcod_empresa,3,3), SUBSTRING(year(curdate()),3,2),LPAD(DATEDIFF(curdate(), CONCAT(year(curdate()),'-01-01')),3,0), LPAD(SUBSTRING(ifnull(max(cod_pm),'0000000000000'), 11, 3) + 1 ,3,0)) into pcod_pm from pm_datos_generales where cod_empresa = pcod_empresa and fec_insert >= curdate();
    insert into pm_datos_generales
    (
		  cod_empresa,
		  cod_pm,
		  rfc,
		  nombre_comercial,
		  razon_social,
		  status,
		  fec_insert,
		  id_usuario,
		  empresa_capturo,
		  cod_transmisor
    )
    values
    (
		pcod_empresa,
		pcod_pm,
		p_rfc,
		pnombre_comercial,
		pnombre_comercial,
		1,
		pfechaRegistro,
		pid_usuario,
		pempresa_capturo,
		pod_transmisor
    );

    insert into pm_prospectos (cod_empresa, cod_pm, status, cod_transmisor) values (pcod_empresa, pcod_pm, 1, pod_transmisor);

    set puser = concat('PRUS', RIGHT(pcod_empresa, 3), LPAD(FLOOR(RAND() * 1000), 3, '0') );

    insert INTO pm_usuarios_prospecto (cod_empresa, cod_pm, usr, pwd, id_perfil, status)
    values (pcod_empresa,pcod_pm, puser, ppwd_hash, 19, 1 );

    select '00' as code,'Prospecto registrado correctamente' as msg,  pcod_pm as cod_pm, puser as user , '' as pwd ;
    leave main;
    else
        select '99' as code,'No es posible actualizar al prospecto desde este módulo' as msg,  pcod_pm as cod_pm, '' as user , '' as pwd;
		leave main;

    end if;


END$$
DELIMITER ;

-- ---------------------------------------------------------------------------------------------------------------
SET SESSION sql_mode = 'REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,IGNORE_SPACE,ONLY_FULL_GROUP_BY,ANSI,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

DROP PROCEDURE IF EXISTS "usp_login_usuario";

DELIMITER $$
CREATE DEFINER="doadmin"@"%" PROCEDURE "usp_login_usuario"(IN pusuario varchar(60))
BEGIN
-- DB-0015 | Login: datos del usuario y hash bcrypt de su password (pwd_hash); la App compara con bcrypt.
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-16
-- Rollback: 0015_passwords_bcrypt.rollback.sql
-- Mismas columnas que usp_valida_usuario + pwd_hash, filtrando solo por usuario. Puede regresar varias filas si el
-- mismo usuario existe en varias empresas: la App elige la que coincide con el password y el alias.

Select a.cod_empresa,c.nombre as empresa, a.cod_usuario, a.id_perfil,d.id_perfil_equivalente, d.descripcion as perfil, a.cod_sucursal, ifnull(e.nombre,'') as sucursal,
CONCAT(b.nombre,' ', b.apaterno, ' ', ifnull(b.amaterno,'')) as nombre_usuario,
b.cod_agente, ifnull(f.nombre,'') as agente,
a.status as status_usuario,
b.status as status_empleado,
c.status as status_empresa,
ifnull(e.status,99) as status_sucursal,
ifnull(f.status,99) as status_agente,
case when ifnull(c.cod_site,'') <> '' then c.cod_site else  ifnull(c.alias,'') end as alias,
c.operaPersonaMoral as isMoral,
a.usuario as usuarioAD,
ifnull(a.cod_usuario_externo,'') as usuario,
e.cod_sucursal_externo,
case when ifnull(b.cod_transmisor,a.cod_empresa) != a.cod_empresa then b.cod_transmisor else
    case when ifnull(rem.isPM,0) = 1 then b.cod_transmisor else '' end
end as cod_transmisor,
case when ifnull(b.cod_transmisor,a.cod_empresa) != a.cod_empresa then 1 else
case when ifnull(rem.isPM,0) = 1 then 1 else 0 end
 end as is_transmisor,
ifnull(rem.nombre,'') as transmisor,
a.password_usuario as pwd_hash
from usuarios a
inner join empresas c on (c.idEmpresa = a.cod_empresa)
inner join empleados b on (b.cod_empresa = a.cod_empresa and b.cod_empleado = a.cod_empleado)
inner join cat_perfiles d on (d.id_perfil = a.id_perfil)
left join agentes_sucursales e on (e.cod_empresa = a.cod_empresa and e.cod_agente = b.cod_agente and e.cod_sucursal = a.cod_sucursal)
left join agentes_relacionados f on (f.cod_empresa = e.cod_empresa and f.cod_agente =  e.cod_agente)
left join empresa_remesadores rem on (rem.cod_empresa = a.cod_empresa and rem.cod_remesador = b.cod_transmisor )
where a.usuario = pusuario;

END$$
DELIMITER ;

-- ---------------------------------------------------------------------------------------------------------------
SET SESSION sql_mode = 'REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,IGNORE_SPACE,ONLY_FULL_GROUP_BY,ANSI,STRICT_TRANS_TABLES,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

DROP PROCEDURE IF EXISTS "usp_login_usuario_prospecto";

DELIMITER $$
CREATE DEFINER="doadmin"@"%" PROCEDURE "usp_login_usuario_prospecto"(IN pusuario varchar(50))
BEGIN
-- DB-0015 | Login de prospecto PM (usuarios PRUS...): datos y hash bcrypt (pwd_hash); la App compara con bcrypt.
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-16
-- Rollback: 0015_passwords_bcrypt.rollback.sql
-- Mismas columnas que usp_valida_usuario_prospecto + pwd_hash, filtrando por usuario y status = 1.

Select a.cod_empresa,
c.nombre as empresa,
1 as cod_usuario,
a.id_perfil,
d.id_perfil_equivalente,
d.descripcion as perfil,
a.usr as nombre_usuario,
a.status as status_usuario,
c.status as status_empresa,
c.operaPersonaMoral as isMoral,
a.cod_pm as cod_pm,
a.cod_empresa as alias,
a.pwd as pwd_hash
from pm_usuarios_prospecto a
inner join empresas c on (c.idEmpresa = a.cod_empresa)
inner join cat_perfiles d on (d.id_perfil = a.id_perfil)
where a.usr = pusuario and a.status = 1;

END$$
DELIMITER ;

SET SESSION sql_mode = @OLD_SQL_MODE_DB0015;
