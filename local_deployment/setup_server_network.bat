@echo off
chcp 65001 >nul
title تثبيت نظام شعبة البيئة - الشبكة المحلية
color 0A

echo ============================================================
echo     نظام إدارة بيانات شعبة البيئة - إعداد السيرفر المحلي
echo ============================================================
echo.
echo  Static IP : 192.168.1.100
echo  Host Name : beea.local
echo.
echo ============================================================

:: ======== الخطوة 1: تثبيت Static IP ========
echo.
echo [1/5] تثبيت Static IP: 192.168.1.100 ...
echo.

:: Get active network adapter name
for /f "tokens=1,2,3,*" %%a in ('netsh interface show interface ^| findstr "Connected"') do (
    set "ADAPTER_NAME=%%d"
)

echo      محول الشبكة: %ADAPTER_NAME%

netsh interface ip set address name="%ADAPTER_NAME%" static 192.168.1.100 255.255.255.0 192.168.1.1
netsh interface ip set dns name="%ADAPTER_NAME%" static 192.168.1.1

echo      [OK] تم تثبيت Static IP بنجاح
echo.

:: ======== الخطوة 2: إضافة Host Name ========
echo [2/5] إضافة Host Name: beea.local ...
echo.

:: Check if already exists
findstr /C:"beea.local" %SystemRoot%\System32\drivers\etc\hosts >nul 2>&1
if %errorlevel%==0 (
    echo      [OK] الـ Host Name موجود مسبقاً
) else (
    echo 192.168.1.100    beea.local >> %SystemRoot%\System32\drivers\etc\hosts
    echo      [OK] تم إضافة beea.local إلى ملف hosts
)
echo.

:: ======== الخطوة 3: فتح المنافذ في جدار الحماية ========
echo [3/5] فتح المنافذ في Windows Firewall ...
echo.

netsh advfirewall firewall add rule name="Beea-Backend-8001" dir=in action=allow protocol=TCP localport=8001 >nul 2>&1
netsh advfirewall firewall add rule name="Beea-Frontend-3000" dir=in action=allow protocol=TCP localport=3000 >nul 2>&1
netsh advfirewall firewall add rule name="Beea-HTTP-80" dir=in action=allow protocol=TCP localport=80 >nul 2>&1
netsh advfirewall firewall add rule name="Beea-MongoDB-27017" dir=in action=allow protocol=TCP localport=27017 >nul 2>&1

echo      [OK] تم فتح المنافذ: 80, 3000, 8001, 27017
echo.

:: ======== الخطوة 4: التحقق ========
echo [4/5] التحقق من الإعدادات ...
echo.

echo      عنوان IP الحالي:
ipconfig | findstr "IPv4"
echo.
echo      اختبار Host Name:
ping -n 1 beea.local >nul 2>&1
if %errorlevel%==0 (
    echo      [OK] beea.local يعمل بنجاح
) else (
    echo      [!!] قد تحتاج إعادة تشغيل الجهاز لتفعيل Host Name
)
echo.

:: ======== الخطوة 5: التعليمات ========
echo [5/5] التعليمات النهائية ...
echo.
echo ============================================================
echo   تم إعداد الشبكة بنجاح!
echo.
echo   للوصول للنظام من أي جهاز على الشبكة:
echo     http://beea.local:3000
echo       أو
echo     http://192.168.1.100:3000
echo.
echo   ملاحظة مهمة:
echo   يجب تشغيل setup_hosts_client.bat على كل جهاز
echo   يريد الوصول عبر beea.local
echo ============================================================
echo.
pause
