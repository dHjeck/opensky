# Windows 应用启动

[命令解析](../../app/commands.js)先将“打开 Chrome”等指令转换为白名单名称。[桌面入口](../../app/main.js)和[命令行入口](../../app/headless/open.js)在 Windows 上共用[启动模块](../../app/windows-apps.js)。Chrome 在跨平台应用清单中只出现一次。

Chrome、Edge、Word、Excel 和 VS Code 使用预设文件名查询 `Software\Microsoft\Windows\CurrentVersion\App Paths\<exe>` 的默认值。先查当前用户，再查本机，每处先查 64 位视图，再查 32 位视图。[RegGetValueW](https://learn.microsoft.com/en-us/windows/win32/api/winreg/nf-winreg-reggetvaluew) 只读取字符串及可展开字符串，不枚举其他应用。

路径须为盘符开头的本地绝对路径，允许一对外层双引号。拒绝额外参数、路径穿越、网络路径及名称不符的程序。目标必须为现有普通文件且真实路径一致。某项无效时继续查找，全部无效时再尝试常用安装目录。选中后仅启动一次，不传参，不经 shell，也不重试其他程序。

注册项由本机用户或安装程序维护。文件名和路径检查无法证明文件的发布者身份。商店应用继续使用固定包标识，系统命令和协议保持原有行为。
