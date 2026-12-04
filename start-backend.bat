
@echo off
setlocal

title CuerpoSano - Backend API

echo ==========================================
echo       CUERPOSANO - INICIAR BACKEND
echo ==========================================
echo.

REM Ir a la raiz del repositorio
cd /d "%~dp0"

REM Verificar que exista el proyecto API
if not exist "CuerpoSano\backend\CuerpoSano.WebApi\CuerpoSano.WebApi.csproj" (
    echo [ERROR] No se encontro el proyecto WebApi.
    echo Verifica que este archivo BAT este en la raiz del repositorio.
    echo.
    pause
    exit /b 1
)

REM Verificar que .NET este instalado
where dotnet >nul 2>&1
if errorlevel 1 (
    echo [ERROR] No se encontro .NET SDK.
    echo Instala el SDK de .NET 9.
    echo.
    pause
    exit /b 1
)

REM Verificar que exista un SDK de .NET 9
dotnet --list-sdks | findstr /R "^9\." >nul
if errorlevel 1 (
    echo [ERROR] No se encontro el SDK de .NET 9.
    echo Instala .NET 9 SDK antes de continuar.
    echo.
    pause
    exit /b 1
)

echo [OK] .NET 9 SDK detectado.
echo.
echo [INFO] Backend HTTPS: https://localhost:7238
echo [INFO] Backend HTTP:  http://localhost:5003
echo.
echo IMPORTANTE:
echo Antes de continuar, debes tener SQL Server iniciado
echo y haber configurado el certificado HTTPS de desarrollo.
echo.
echo Para detener el servidor utiliza Ctrl + C.
echo ==========================================
echo.

cd /d "%~dp0CuerpoSano\backend\CuerpoSano.WebApi"

dotnet run --launch-profile https

echo.
echo El servidor ha finalizado.
pause

endlocal
