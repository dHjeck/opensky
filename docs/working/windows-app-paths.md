# Windows 应用路径

## 决定

- 用户要求自动读取注册表。对 Chrome、Edge、Word、Excel、VS Code 复用现有白名单和 Koffi，按用户、全机顺序读取 App Paths，找不到有效文件再查常用安装目录。保留系统命令、协议和商店应用的原有处理。
- 本机使用 0.8.0，保留现有入口与语音设置。仅回移启动修复，避免引入开发分支的其他变化。

## 依据

- 已由程序报告　[修复前的命令分派及路径测试](../../test/result/latest/before.log)在 ca12072 上失败。[测试任务](../subagnet/windows-app-paths.md)
- [Windows App Paths](https://learn.microsoft.com/en-us/windows/win32/shell/app-registration) 与 [RegGetValueW](https://learn.microsoft.com/en-us/windows/win32/api/winreg/nf-winreg-reggetvaluew) 定义键值和可读取类型。实际结果见[本机测试](../../test/result/latest/README.md)。
- 已由程序报告　2026-12-17 第 1 次，[功能与静态检查](../../test/result/latest/README.md)通过。[本机注册表](../../test/result/latest/registry.log)单独解析五个目标。[安装包比对](../../test/result/latest/archive.log)仅两个应用文件改变。
- 已由程序报告　[重启与语音服务](../../test/result/latest/install.log)正常。[安装版的 Chrome 隔离启动](../../test/result/latest/installed-chrome.log)返回预期页面。备份保存在本机 `%LOCALAPPDATA%\Opensky-Sluice\backups\0.8.0-49b17c511228\app.asar`。官方升级可能覆盖这次本地修改。
- 未验证　麦克风实说与常用浏览器窗口的交互，以及其余四个应用的实际启动。
