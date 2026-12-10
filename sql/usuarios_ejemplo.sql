-- =====================================================================
-- Usuarios de ejemplo para Atlantic City
-- Contraseña de TODOS los usuarios de ejemplo: Demo2026*
-- Ejecutar en SSMS sobre la base AtlanticCity. Se puede ejecutar varias
-- veces: no duplica usuarios cuyo correo ya exista.
-- =====================================================================
USE AtlanticCity;
GO

DECLARE @hash NVARCHAR(200) = '$2a$12$d7NsKf04n5AqggT/VTNzAucxfI.eMP9f1ss3lEUrZZIvkKQvtxqUO';

-- Gerente (2)
DECLARE @i INT = 1;
WHILE @i <= 2
BEGIN
    INSERT INTO Usuarios (Nombre, Email, PasswordHash, RolID)
    SELECT CONCAT('Gerente ', @i), CONCAT('gerente', @i, '@atlanticcity.pe'), @hash, RolID
    FROM Roles r
    WHERE r.Nombre = 'Gerente'
      AND NOT EXISTS (SELECT 1 FROM Usuarios WHERE Email = CONCAT('gerente', @i, '@atlanticcity.pe'));
    SET @i += 1;
END;

-- Vendedor (10)
SET @i = 1;
WHILE @i <= 10
BEGIN
    INSERT INTO Usuarios (Nombre, Email, PasswordHash, RolID)
    SELECT CONCAT('Vendedor ', @i), CONCAT('vendedor', @i, '@atlanticcity.pe'), @hash, RolID
    FROM Roles r
    WHERE r.Nombre = 'Vendedor'
      AND NOT EXISTS (SELECT 1 FROM Usuarios WHERE Email = CONCAT('vendedor', @i, '@atlanticcity.pe'));
    SET @i += 1;
END;

-- Marketing (2)
SET @i = 1;
WHILE @i <= 2
BEGIN
    INSERT INTO Usuarios (Nombre, Email, PasswordHash, RolID)
    SELECT CONCAT('Marketing ', @i), CONCAT('marketing', @i, '@atlanticcity.pe'), @hash, RolID
    FROM Roles r
    WHERE r.Nombre = 'Marketing'
      AND NOT EXISTS (SELECT 1 FROM Usuarios WHERE Email = CONCAT('marketing', @i, '@atlanticcity.pe'));
    SET @i += 1;
END;

-- Consulta (6)
SET @i = 1;
WHILE @i <= 6
BEGIN
    INSERT INTO Usuarios (Nombre, Email, PasswordHash, RolID)
    SELECT CONCAT('Consulta ', @i), CONCAT('consulta', @i, '@atlanticcity.pe'), @hash, RolID
    FROM Roles r
    WHERE r.Nombre = 'Consulta'
      AND NOT EXISTS (SELECT 1 FROM Usuarios WHERE Email = CONCAT('consulta', @i, '@atlanticcity.pe'));
    SET @i += 1;
END;

-- Usuario (20)
SET @i = 1;
WHILE @i <= 20
BEGIN
    INSERT INTO Usuarios (Nombre, Email, PasswordHash, RolID)
    SELECT CONCAT('Usuario ', @i), CONCAT('usuario', @i, '@atlanticcity.pe'), @hash, RolID
    FROM Roles r
    WHERE r.Nombre = 'Usuario'
      AND NOT EXISTS (SELECT 1 FROM Usuarios WHERE Email = CONCAT('usuario', @i, '@atlanticcity.pe'));
    SET @i += 1;
END;
GO

-- Resumen: cuántos usuarios hay por rol
SELECT r.Nombre AS Rol, COUNT(u.UsuarioID) AS Cantidad
FROM Roles r
LEFT JOIN Usuarios u ON u.RolID = r.RolID
GROUP BY r.Nombre
ORDER BY r.Nombre;
GO
