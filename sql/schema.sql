-- =====================================================================
-- Atlantic City - Sistema de Gestión de Clientes
-- Motor: SQL Server 2019+ (ejecutar en SQL Server Management Studio)
-- =====================================================================
IF DB_ID('AtlanticCity') IS NULL CREATE DATABASE AtlanticCity;
GO
USE AtlanticCity;
GO

CREATE TABLE Roles (
    RolID       INT IDENTITY(1,1) PRIMARY KEY,
    Nombre      NVARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE Usuarios (
    UsuarioID     INT IDENTITY(1,1) PRIMARY KEY,
    Nombre        NVARCHAR(100)  NOT NULL,
    Email         NVARCHAR(150)  NOT NULL UNIQUE,
    PasswordHash  NVARCHAR(200)  NOT NULL,
    RolID         INT NOT NULL REFERENCES Roles(RolID),
    Activo        BIT NOT NULL DEFAULT 1,
    CreadoEn      DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE CategoriasCliente (
    CategoriaID   INT IDENTITY(1,1) PRIMARY KEY,
    Nombre        NVARCHAR(50) NOT NULL UNIQUE,
    Descripcion   NVARCHAR(200) NULL
);

CREATE TABLE Clientes (
    ClienteID     INT IDENTITY(1,1) PRIMARY KEY,
    Nombres       NVARCHAR(100) NOT NULL,
    Apellidos     NVARCHAR(100) NULL,
    Documento     NVARCHAR(20)  NOT NULL UNIQUE,      -- evita duplicados por documento
    Email         NVARCHAR(150) NULL,
    Telefono      NVARCHAR(20)  NULL,
    Direccion     NVARCHAR(200) NULL,
    CategoriaID   INT NOT NULL REFERENCES CategoriasCliente(CategoriaID),
    Activo        BIT NOT NULL DEFAULT 1,               -- desactivación lógica
    CreadoPor     INT NULL REFERENCES Usuarios(UsuarioID),
    CreadoEn      DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    ActualizadoEn DATETIME2 NULL
);
-- Evita duplicados de correo (solo cuando el correo existe)
CREATE UNIQUE INDEX UX_Clientes_Email ON Clientes(Email) WHERE Email IS NOT NULL;
CREATE INDEX IX_Clientes_Categoria ON Clientes(CategoriaID) WHERE Activo = 1;

CREATE TABLE Promociones (
    PromocionID   INT IDENTITY(1,1) PRIMARY KEY,
    Codigo        NVARCHAR(20)  NOT NULL UNIQUE,
    Titulo        NVARCHAR(120) NOT NULL,
    Descripcion   NVARCHAR(500) NULL,
    TipoDescuento NVARCHAR(12)  NOT NULL CHECK (TipoDescuento IN ('PORCENTAJE','MONTO')),
    Valor         DECIMAL(10,2) NOT NULL CHECK (Valor > 0),
    FechaInicio   DATE NOT NULL,
    FechaFin      DATE NOT NULL,
    Activa        BIT  NOT NULL DEFAULT 1,
    CHECK (FechaFin >= FechaInicio)
);

CREATE TABLE ClientePromocion (
    ClienteID        INT NOT NULL REFERENCES Clientes(ClienteID),
    PromocionID      INT NOT NULL REFERENCES Promociones(PromocionID),
    FechaAsignacion  DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    Usada            BIT NOT NULL DEFAULT 0,
    PRIMARY KEY (ClienteID, PromocionID)
);

CREATE TABLE Auditoria (
    AuditoriaID  BIGINT IDENTITY(1,1) PRIMARY KEY,
    UsuarioID    INT NULL REFERENCES Usuarios(UsuarioID),
    Accion       NVARCHAR(30) NOT NULL,
    Entidad      NVARCHAR(30) NOT NULL,
    EntidadID    INT NULL,
    Fecha        DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- Datos base: categorías de personas (roles) y de clientes
INSERT INTO Roles (Nombre) VALUES ('Administrador'), ('Gerente'), ('Vendedor'), ('Marketing'), ('Consulta');
INSERT INTO CategoriasCliente (Nombre, Descripcion) VALUES
    ('Regular',     'Cliente habitual'),
    ('VIP',         'Cliente de alto valor con beneficios exclusivos'),
    ('Corporativo', 'Empresa o cliente con convenio'),
    ('Nuevo',       'Cliente registrado en los últimos 90 días');
GO
