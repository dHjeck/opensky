# 本地修改历史

## 2026-12-18

- [共享编码器试训](working/voice-intent.md#共享编码器试训)　记录在 GB10 上复用 Qwen3-ASR 音频特征进行分类的可行性、转写对照和中文听众切换误接情况。未改动应用或在线模型。
- [中文免唤醒语音与决策模型](参考资料/README.md)　核对公开权重、中文语音支持和 GB10 环境，筛选同一人切换交谈对象的测试对话。未改变语音入口和部署。
- [交互目标](working/voice-intent.md#交互目标)　持续感知工作状态，结合安静的屏幕提示和主动语音提醒。明确连续对话中仍需逐句判断交谈对象，防止把说给同事的话当作回复或命令。
- [语音意图评估](working/voice-intent.md)　按用户指定的 85% 最低置信度回放两种快速模型的判断，防止把一致的低分结果计为可采纳。保留原始评测作为对照。

## 2026-12-17

- [语音意图评估](working/voice-intent.md)　记录 GB10 上两种快速模型对办公室对话与快捷命令的区分结果，供语音入口选型。应用行为保持不变。
- [Windows 应用路径](working/windows-app-paths.md)　修复 Chrome 已安装但不在 `PATH` 时出现的 `spawn chrome.exe ENOENT`。Chrome、Edge、Word、Excel 和 VS Code 优先读取 Windows 应用注册路径，保留常用安装目录回退。本机同时适配 Opensky 0.8.0。
