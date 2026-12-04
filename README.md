# CuerpoSano — Sistema de Gestión de Gimnasio

Aplicación web para la gestión de las operaciones de un gimnasio. Permite administrar miembros, membresías, entrenadores, clases, actividades, asistencias y pagos.

El proyecto está desarrollado con una arquitectura en capas en el backend y una interfaz web independiente, comunicados mediante una API REST.

## Demo online

**Frontend:** [https://febdiak.github.io/Cuerpo-Sano/](https://febdiak.github.io/Cuerpo-Sano/)

El frontend está publicado mediante GitHub Pages. Para utilizar las funcionalidades que requieren acceso a datos, es necesario ejecutar el backend localmente en la computadora del usuario. La aplicación web se comunica con esa instancia local de la API.

## Tecnologías utilizadas

### Backend
- C# y .NET 9
- ASP.NET Core Web API
- Entity Framework Core
- SQL Server
- Swagger / OpenAPI

### Arquitectura
- **Domain**: entidades y lógica central del dominio.
- **Application**: servicios, interfaces, DTOs y mappers.
- **Infrastructure**: persistencia de datos, acceso a base de datos y repositorios.
- **WebApi**: controladores y exposición de endpoints HTTP.

### Frontend
- HTML5
- CSS3
- JavaScript
- Lucide Icons
- SweetAlert2

## Requisitos previos

Antes de ejecutar el proyecto, necesitás:

- Windows 10 u 11.
- Git.
- [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0).
- SQL Server Database Engine.
- Un navegador web actualizado.

Se recomienda tener SQL Server Management Studio (SSMS) para administrar y comprobar la base de datos, aunque no es obligatorio.

## 1. Clonar el repositorio

Abrí una terminal y ejecutá:

```bash
git clone https://github.com/FebdiaK/Cuerpo-Sano.git
```

Ingresá a la carpeta:

```bash
cd Cuerpo-Sano
```

## 2. Configurar SQL Server

El backend utiliza SQL Server y actualmente tiene configurada esta cadena de conexión en `appsettings.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=CuerpoSanoDb;Trusted_Connection=True;TrustServerCertificate=True"
  }
}
```

Esta configuración utiliza autenticación de Windows y supone que SQL Server está disponible en la instancia predeterminada de la computadora.

Si tu instalación utiliza una instancia con nombre, por ejemplo `SQLEXPRESS`, modificá el servidor:

```json
"DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=CuerpoSanoDb;Trusted_Connection=True;TrustServerCertificate=True"
```

Asegurate de que el servicio de SQL Server esté iniciado y que tu usuario de Windows tenga permisos para conectarse y crear la base de datos.

> La cadena de conexión puede variar según la instalación local de SQL Server.

## 3. Configurar el certificado HTTPS de desarrollo

La API utiliza HTTPS en `https://localhost:7238`.

ASP.NET Core utiliza un certificado de desarrollo local. Para que el navegador confíe en él, abrí PowerShell y ejecutá:

```powershell
dotnet dev-certs https --trust
```

Windows solicitará autorización para confiar en el certificado. Aceptá la confirmación.

Este procedimiento debe realizarse una sola vez por computadora, salvo que el certificado se elimine o expire.

**Importante:** no compartas ni subas tu certificado personal al repositorio. Cada desarrollador debe generar y confiar en su propio certificado.

## 4. Ejecutar el backend

Hay tres formas de iniciar la API.

### Opción A — Visual Studio

1. Abrí `CuerpoSano/backend/CuerpoSano.sln`.
2. Seleccioná el proyecto `CuerpoSano.WebApi` como proyecto de inicio, si no está seleccionado.
3. Ejecutá con `F5`.

### Opción B — Visual Studio Code o terminal

Abrí una terminal en la carpeta del proyecto WebApi:

```powershell
cd CuerpoSano/backend/CuerpoSano.WebApi
```

Ejecutá:

```powershell
dotnet run --launch-profile https
```

Se utiliza explícitamente el perfil `https` definido en `Properties/launchSettings.json`.

### Opción C — Explorador de archivos de Windows

En la raíz del repositorio, ejecutá con doble clic:

```text
Iniciar-Backend.bat
```

El archivo configura el directorio de ejecución y levanta la API utilizando el perfil HTTPS.

Para detener el servidor, presioná `Ctrl + C` en la ventana de la terminal.

## 5. Verificar que el backend esté funcionando

Al iniciar correctamente, la API estará disponible en:

| Servicio | Dirección |
|---|---|
| API HTTPS | https://localhost:7238 |
| API HTTP | http://localhost:5003 |
| Swagger | https://localhost:7238/swagger |

Swagger permite consultar los endpoints disponibles y probar las operaciones de la API.

La primera ejecución puede tardar un poco más porque se restauran las dependencias y se aplican las migraciones pendientes de Entity Framework Core.

El backend ejecuta `Database.Migrate()` al iniciar, por lo que las migraciones existentes se aplican automáticamente. Esto requiere que SQL Server esté iniciado y que la conexión esté correctamente configurada.

## 6. Utilizar el frontend publicado

Una vez iniciado el backend localmente, abrí:

[https://febdiak.github.io/Cuerpo-Sano/](https://febdiak.github.io/Cuerpo-Sano/)

El frontend realiza sus solicitudes a:

```text
https://localhost:7238/api
```

Esto significa que el navegador se comunica con el backend que se ejecuta en la computadora del propio usuario.

Por lo tanto:

- El backend debe permanecer ejecutándose mientras se utiliza la web.
- Cada usuario necesita tener su propia instancia local de SQL Server.
- Cada usuario debe haber configurado el certificado HTTPS de desarrollo.
- Cerrar la terminal del backend interrumpe la comunicación con la API.

No es necesario desplegar el backend en un servidor público para probar la aplicación de esta manera.

## 7. Solución de problemas

### Error: `ERR_CERT_AUTHORITY_INVALID`

El navegador no confía en el certificado HTTPS local.

Ejecutá en PowerShell:

```powershell
dotnet dev-certs https --trust
```

Aceptá la confirmación de Windows y reiniciá el navegador si fuera necesario.

### Error: `ERR_CONNECTION_REFUSED`

El navegador no puede encontrar el backend en la dirección solicitada.

Comprobá que:

- La API esté ejecutándose.
- Se haya utilizado `dotnet run --launch-profile https`.
- El backend esté escuchando en el puerto `7238`.
- Ningún firewall o aplicación esté bloqueando la conexión.

### Error de conexión con SQL Server

Comprobá que:

- SQL Server esté instalado y ejecutándose.
- La instancia configurada en `appsettings.json` sea correcta.
- Tu usuario tenga permisos de conexión.
- La cadena de conexión corresponda a tu instalación.

### Error de CORS

El backend debe permitir solicitudes desde el origen del frontend:

```text
https://febdiak.github.io
```

Si modificás la política CORS del backend, asegurate de incluir ese origen y reiniciar la API.

## 8. Arquitectura del proyecto

```text
Cuerpo-Sano/
├── .github/
├── CuerpoSano/
│   ├── start-all.bat
│   ├── backend/
│   │   ├── CuerpoSano.Application/
│   │   ├── CuerpoSano.Domain/
│   │   ├── CuerpoSano.Infrastructure/
│   │   ├── CuerpoSano.WebApi/
│   │   └── CuerpoSano.sln
│   │
│   └── frontend/
│       ├── start-frontend.bat
│       ├── css/
│       ├── js/
│       ├── pages/
│       └── index.html
│
├── start-backend.bat
└── README.md
```

## Consideraciones

- CuerpoSano es un proyecto académico, desarrollado con fines educativos y de demostración.
- La configuración descrita corresponde a un entorno de desarrollo y pruebas, no a una configuración de producción.
- El frontend se encuentra publicado en GitHub Pages, mientras que el backend se ejecuta localmente en cada computadora.
- Cada instalación utiliza su propia base de datos SQL Server local.

