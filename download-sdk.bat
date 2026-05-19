@echo off
chcp 65001 >nul
echo ========================================
echo 数字人SDK下载工具
echo ========================================
echo.

REM 创建lib目录
if not exist "lib" (
    echo 创建lib目录...
    mkdir lib
)

echo.
echo 正在下载数字人SDK...
powershell -Command "& {Invoke-WebRequest -Uri 'https://media.xingyun3d.com/xingyun3d/general/litesdk/xmovAvatar@latest.js' -OutFile 'lib\xmovAvatar.js'}"

if %errorlevel% neq 0 (
    echo 下载失败！请检查网络连接或手动下载
    pause
    exit /b 1
)

echo 数字人SDK下载完成！
echo.

echo 正在下载CryptoJS...
powershell -Command "& {Invoke-WebRequest -Uri 'https://cdn.jsdelivr.net/npm/crypto-js@4.1.1/crypto-js.js' -OutFile 'lib\crypto-js.js'}"

if %errorlevel% neq 0 (
    echo 下载失败！请检查网络连接或手动下载
    pause
    exit /b 1
)

echo CryptoJS下载完成！
echo.

echo ========================================
echo 所有文件下载完成！
echo ========================================
echo.
echo 文件位置：
echo - lib\xmovAvatar.js
echo - lib\crypto-js.js
echo.
echo 接下来请：
echo 1. 修改 injected/avatar-widget.html 中的脚本引用
echo 2. 重新加载Chrome扩展
echo.
pause
