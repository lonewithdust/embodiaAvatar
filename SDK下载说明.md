# SDK下载说明

由于Chrome扩展的安全限制，需要将数字人SDK和CryptoJS下载到本地。

## 方法一：自动下载（推荐）

运行以下命令自动下载所需文件：

### Windows用户：
双击运行 `download-sdk.bat` 文件

### Mac/Linux用户：
```bash
chmod +x download-sdk.sh
./download-sdk.sh
```

## 方法二：手动下载

如果自动下载失败，请手动下载以下文件：

### 1. 创建lib目录
在 `digital-avatar-extension` 目录下创建 `lib` 文件夹

### 2. 下载数字人SDK
- 访问：https://media.xingyun3d.com/xingyun3d/general/litesdk/xmovAvatar@latest.js
- 右键 → 另存为
- 保存到 `lib/xmovAvatar.js`

### 3. 下载CryptoJS
- 访问：https://cdn.jsdelivr.net/npm/crypto-js@4.1.1/crypto-js.js
- 右键 → 另存为
- 保存到 `lib/crypto-js.js`

### 4. 验证文件
确保 `lib` 目录下有以下文件：
- xmovAvatar.js
- crypto-js.js

## 方法三：使用已有的SDK

如果您已经有这些文件，可以直接复制到 `lib` 目录。

## 完成后

下载完成后，需要修改 `injected/avatar-widget.html` 中的引用：

将：
```html
<script src="https://media.xingyun3d.com/xingyun3d/general/litesdk/xmovAvatar@latest.js"></script>
<script src="https://cdn.jsdelivr.net/npm/crypto-js@4.1.1/crypto-js.js"></script>
```

改为：
```html
<script src="../lib/xmovAvatar.js"></script>
<script src="../lib/crypto-js.js"></script>
```

然后重新加载扩展即可。
