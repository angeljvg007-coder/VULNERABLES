-- Las vistas, procedimientos y triggers del dump tienen DEFINER=`doadmin`@`%`.
-- Sin este usuario, al ejecutarlos MySQL responde "The user specified as a definer does not exist".
CREATE USER IF NOT EXISTS 'doadmin'@'%' IDENTIFIED BY 'doadmin_local_only' ACCOUNT LOCK;
GRANT ALL PRIVILEGES ON `compliancedb`.* TO 'doadmin'@'%';
FLUSH PRIVILEGES;
