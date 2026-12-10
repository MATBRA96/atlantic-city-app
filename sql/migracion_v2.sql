-- =====================================================================
-- Migración v2: rol Usuario, tipo de documento, fecha de nacimiento,
-- último acceso, detalle de auditoría y módulo de atención al cliente.
-- Ejecutar UNA sola vez en SSMS sobre la base AtlanticCity.
-- =====================================================================
USE AtlanticCity;
GO

IF NOT EXISTS (SELECT 1 FROM Roles WHERE Nombre = 'Usuario')
    INSERT INTO Roles (Nombre) VALUES ('Usuario');
GO

IF COL_LENGTH('Clientes', 'TipoDocumento') IS NULL
    ALTER TABLE Clientes ADD TipoDocumento NVARCHAR(10) NOT NULL
        CONSTRAINT DF_Clientes_TipoDoc DEFAULT 'DNI';
GO
IF COL_LENGTH('Clientes', 'FechaNacimiento') IS NULL
    ALTER TABLE Clientes ADD FechaNacimiento DATE NULL;
GO
IF COL_LENGTH('Usuarios', 'UltimoAcceso') IS NULL
    ALTER TABLE Usuarios ADD UltimoAcceso DATETIME2 NULL;
GO
IF COL_LENGTH('Auditoria', 'Detalle') IS NULL
    ALTER TABLE Auditoria ADD Detalle NVARCHAR(500) NULL;
GO

IF OBJECT_ID('Atencion', 'U') IS NULL
CREATE TABLE Atencion (
    AtencionID     INT IDENTITY(1,1) PRIMARY KEY,
    ClienteID      INT NOT NULL REFERENCES Clientes(ClienteID),
    UsuarioID      INT NOT NULL REFERENCES Usuarios(UsuarioID),
    Tipo           NVARCHAR(15) NOT NULL CHECK (Tipo IN ('OBSERVACION','CONSULTA','SOLICITUD')),
    Texto          NVARCHAR(1000) NOT NULL,
    Estado         NVARCHAR(12) NOT NULL DEFAULT 'PENDIENTE' CHECK (Estado IN ('PENDIENTE','RESUELTO')),
    FechaRegistro  DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    FechaCierre    DATETIME2 NULL
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Auditoria_Fecha')
    CREATE INDEX IX_Auditoria_Fecha ON Auditoria(Fecha DESC);
GO
