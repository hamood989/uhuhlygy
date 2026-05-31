@echo off
chcp 65001 >nul
title تشغيل نظام شعبة البيئة
color 0A

echo ============================================================
echo        تشغيل نظام إدارة بيانات شعبة البيئة
echo ============================================================
echo.

:: Check if MongoDB is running
echo [1/3] التحقق من MongoDB ...
sc query MongoDB >nul 2>&1
if %errorlevel%==0 (
    echo       [OK] MongoDB يعمل
) else (
    echo       [!!] MongoDB غير مثبت كخدمة
    echo       يرجى التأكد من تشغيل MongoDB أولاً
    echo       يمكنك تشغيله: mongod --dbpath C:\data\db
    echo.
)

:: Start Backend
echo.
echo [2/3] تشغيل الخادم الخلفي (Backend) ...
cd /d "%~dp0backend"
start "Backend - شعبة البيئة" cmd /k "python -m uvicorn server:app --host 0.0.0.0 --port 8001 --reload"
echo       [OK] Backend يعمل على المنفذ 8001
timeout /t 3 /nobreak >nul

:: Start Frontend
echo.
echo [3/3] تشغيل الواجهة الأمامية (Frontend) ...
cd /d "%~dp0frontend"
start "Frontend - شعبة البيئة" cmd /k "set PORT=3000 && set HOST=0.0.0.0 && yarn start"
echo       [OK] Frontend يعمل على المنفذ 3000

echo.
echo ============================================================
echo.
echo   النظام يعمل الآن! افتح المتصفح:
echo.
echo     http://beea.local:3000
echo       أو
echo     http://192.168.1.100:3000
echo.
echo   لإيقاف النظام: أغلق نوافذ CMD المفتوحة
echo.
echo ============================================================
echo.
pause
