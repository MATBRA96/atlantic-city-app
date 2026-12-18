-- =====================================================================
-- Migración v3: correo obligatorio, sin dirección, rol Usuario eliminado,
-- contraseña de acceso para clientes, imagen en promociones.
-- Ejecutar UNA sola vez en SSMS sobre la base AtlanticCity.
-- =====================================================================
USE AtlanticCity;
GO

-- 1) Clientes sin correo se eliminan (el correo es el acceso al portal)
DELETE FROM ClientePromocion WHERE ClienteID IN (SELECT ClienteID FROM Clientes WHERE Email IS NULL);
DELETE FROM Atencion         WHERE ClienteID IN (SELECT ClienteID FROM Clientes WHERE Email IS NULL);
DELETE FROM Clientes         WHERE Email IS NULL;
GO
-- El índice único sobre Email impide cambiar la columna: se quita, se cambia y se vuelve a crear
IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_Clientes_Email' AND object_id = OBJECT_ID('Clientes'))
    DROP INDEX UX_Clientes_Email ON Clientes;
GO
ALTER TABLE Clientes ALTER COLUMN Email NVARCHAR(150) NOT NULL;
GO
CREATE UNIQUE INDEX UX_Clientes_Email ON Clientes (Email);
GO

-- 2) Quitar dirección
IF COL_LENGTH('Clientes', 'Direccion') IS NOT NULL
    ALTER TABLE Clientes DROP COLUMN Direccion;
GO

-- 3) Acceso del cliente: contraseña (inicial = DNI) y cambio obligatorio
IF COL_LENGTH('Clientes', 'PasswordHash') IS NULL
    ALTER TABLE Clientes ADD PasswordHash NVARCHAR(200) NULL;
GO
IF COL_LENGTH('Clientes', 'DebeCambiarPassword') IS NULL
    ALTER TABLE Clientes ADD DebeCambiarPassword BIT NOT NULL
        CONSTRAINT DF_Clientes_DebeCambiar DEFAULT 1;
GO
IF COL_LENGTH('Clientes', 'UltimoAcceso') IS NULL
    ALTER TABLE Clientes ADD UltimoAcceso DATETIME2 NULL;
GO

-- 4) Imagen de promoción (jpg, png o jpeg; se guarda la ruta del archivo)
IF COL_LENGTH('Promociones', 'ImagenUrl') IS NULL
    ALTER TABLE Promociones ADD ImagenUrl NVARCHAR(255) NULL;
GO

-- 5) Quitar el rol Usuario: sus cuentas pasan al rol Consulta (no se pierde ningún dato)
UPDATE u SET u.RolID = (SELECT RolID FROM Roles WHERE Nombre = 'Consulta')
FROM Usuarios u JOIN Roles r ON r.RolID = u.RolID
WHERE r.Nombre = 'Usuario' AND EXISTS (SELECT 1 FROM Roles WHERE Nombre = 'Consulta');
GO
IF EXISTS (SELECT 1 FROM Usuarios u JOIN Roles r ON r.RolID = u.RolID WHERE r.Nombre = 'Usuario')
    THROW 50001, 'Hay cuentas con rol Usuario. Reasígnelas a otro rol antes de ejecutar esta migración.', 1;
DELETE FROM Roles WHERE Nombre = 'Usuario';
GO
