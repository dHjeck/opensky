# Windows 应用路径功能测试

**已完成**　[里程碑](../working/windows-app-paths.md)

## 范围

- check_session 与 worker 采用 gpt-6-astra。默认 deepseek-flash 不可用，采用与主会话相同的更高能力型号，仅覆盖本卡隔离测试。
- 先读 AGENTS.md、CONTRIBUTING.md、SECURITY.md、启动模块和既有测试。只新增本地 `test/windows-app-paths.test.js`。使用 CommonJS 和 node:test 模拟注册表、文件检查和进程启动。不得启动实际应用或执行桌面输入。
- 在 `openWindowsApp` 中注入 `readAppPath(hive, exe, view)`，依次检查当前用户和本机的 64 位与 32 位视图。接受单个已展开的本地路径。

## 验收

- 覆盖五个应用、中文命令、常用目录、当前用户目录、过期或读取异常的注册项和 Unicode 路径。拒绝附加参数、路径穿越、UNC 路径与文件名不匹配。进程启动参数为空，关闭 shell。
- 已由程序报告　Node 24.22.1 与 Prettier 3.10.3 执行语法和格式检查，退出 0。`node --test test/windows-app-paths.test.js` 修复前 [5 项失败](../../test/result/latest/before.log)，修复后连同新增回退场景 6 项全部通过。check_session 独立复跑通过。[相关测试](../../test/result/latest/targeted.log)
- 主会话另行完成[本机注册表和安装版检查](../working/windows-app-paths.md)。
