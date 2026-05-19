#!/bin/bash

echo "========================================"
echo "数字人SDK下载工具"
echo "========================================"
echo ""

# 创建lib目录
if [ ! -d "lib" ]; then
    echo "创建lib目录..."
    mkdir lib
fi

echo ""
echo "正在下载数字人SDK..."
curl -L "https://media.xingyun3d.com/xingyun3d/general/litesdk/xmovAvatar@latest.js" -o lib/xmovAvatar.js

if [ $? -ne 0 ]; then
    echo "下载失败！请检查网络连接或手动下载"
    exit 1
fi

echo "数字人SDK下载完成！"
echo ""

echo "正在下载CryptoJS..."
curl -L "https://cdn.jsdelivr.net/npm/crypto-js@4.1.1/crypto-js.js" -o lib/crypto-js.js

if [ $? -ne 0 ]; then
    echo "下载失败！请检查网络连接或手动下载"
    exit 1
fi

echo "CryptoJS下载完成！"
echo ""

echo "========================================"
echo "所有文件下载完成！"
echo "========================================"
echo ""
echo "文件位置："
echo "- lib/xmovAvatar.js"
echo "- lib/crypto-js.js"
echo ""
echo "接下来请："
echo "1. 修改 injected/avatar-widget.html 中的脚本引用"
echo "2. 重新加载Chrome扩展"
echo ""
