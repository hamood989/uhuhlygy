@echo off
chcp 65001 >nul
title إعداد جهاز العميل - شعبة البيئة
color 0A

echo ============================================================
echo   إعداد جهاز العميل للوصول إلى نظام شعبة البيئة
echo ============================================================
echo.
echo   هذا الملف يُشغّل على كل جهاز يريد الوصول
echo   للنظام عبر الاسم: beea.local
echo.
echo   يجب تشغيله كمسؤول (Run as Administrator)
echo ============================================================
echo.

:: Check admin rights
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [خطأ] يجب تشغيل هذا الملف كمسؤول!
    echo         اضغط بزر الماوس الأيمن واختر "Run as administrator"
    echo.
    pause
    exit /b 1
)

:: Add to hosts file
findstr /C:"beea.local" %SystemRoot%\System32\drivers\etc\hosts >nul 2>&1
if %errorlevel%==0 (
    echo [OK] الإعداد موجود مسبقاً - beea.local جاهز
) else (
    echo 192.168.1.100    beea.local >> %SystemRoot%\System32\drivers\etc\hosts
    echo [OK] تم إضافة beea.local بنجاح
)

echo.
echo ============================================================
echo   يمكنك الآن فتح المتصفح والذهاب إلى:
echo.
echo       http://beea.local:3000
echo.
echo ============================================================
echo.

:: Verify
ping -n 1 beea.local >nul 2>&1
if %errorlevel%==0 (
    echo [OK] الاتصال ناجح بـ beea.local
) else (
    echo [!!] قد تحتاج إعادة تشغيل المتصفح
)

echo.
pause
