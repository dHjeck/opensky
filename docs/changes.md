# 本地修改历史

## 2026-12-17

- [Windows 应用路径](working/windows-app-paths.md)　修复 Chrome 已安装但不在 `PATH` 时出现的 `spawn chrome.exe ENOENT`。Chrome、Edge、Word、Excel 和 VS Code 优先读取 Windows 应用注册路径，保留常用安装目录回退。本机同时适配 Opensky 0.8.0。
