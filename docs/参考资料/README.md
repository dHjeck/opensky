# 中文免唤醒语音与决策模型参考资料

2026-12-18 查阅 Hugging Face、GitHub 公开版本。这里索引语音入口相关模型、实现和数据。[语音意图评估](../working/voice-intent.md)记录项目取舍。下文将作者报告、文件核对和在本项目上的效果分开。大小按公开文件换算，未计进程、工作区、缓存和并发开销。

## 谁在对谁说话

同一位用户可以在回复助手的过程中突然向同事说话。检测单位是每次发言，既要覆盖没有称呼的首次请求，也要覆盖中途转向别人和转回来。说话人、轮次边界、上一问和桌面任务各提供部分线索。

| 项目与来源 | 能力和许可 | 对本项目的限制 |
| --- | --- | --- |
| TCL [Whisper-base](https://huggingface.co/TCLResearchEurope/int_wakeup-whisper_base-ctx20-ft4) 与 [Zipformer-small](https://huggingface.co/TCLResearchEurope/int_wakeup-zipformer_small-ctx20-ft4) · [训练代码](https://github.com/TCLResearchEurope/intelligent_wakeup/tree/main/experiments/audio_experiments) | Apache-2.0，直接从音频打分。当前发言和最多 20 轮历史含说话人角色。主权重分别约 91.5 和 96.6 MiB。 | [训练集](https://huggingface.co/datasets/TCLResearchEurope/intelligent_wakeup)为英语合成对话，CC BY-NC 4.0。训练包含固定称呼 Sigma。无称呼追问与冷启动无称呼请求须分开测试。 |
| [OpenLive](https://github.com/katipally/openlive/blob/main/docs/ARCHITECTURE.md) · [判断代码](https://github.com/katipally/openlive/blob/main/packages/shared/src/speech/addressee.ts) · [分类参数](https://github.com/katipally/openlive/blob/main/packages/shared/src/speech/addressee-head.ts) | [项目](https://github.com/katipally/openlive/blob/main/LICENSE)及[多语种底座](https://huggingface.co/sentence-transformers/paraphrase-multilingual-mpnet-base-v2)为 Apache-2.0。转写后用 [MPNet INT8](https://huggingface.co/Xenova/paraphrase-multilingual-mpnet-base-v2/tree/main/onnx) 约 266 MiB 加线性分类器。可借鉴个性化训练中的音高、相对音量、停顿和打断特征。 | 底座支持简繁中文，预置分类器用 283 条合成英文训练。作者英文测试中只识别出 16.7% 的本人旁话。助手问完就默认放行、服务失败放行都不适合本项目。公开树中没找到[数据读取脚本](https://github.com/katipally/openlive/blob/main/tools/addressee/src/data.ts)读取的三份合成集。 |
| [Whissle Arc](https://github.com/WhissleAI/arc_transcriber) · [HF](https://huggingface.co/WhissleAI/arc-v1.1) | 带设备指向判断的英语语音模型。 | 权重受限，CC BY-NC 4.0 和 Whissle 附加条款。 |
| [Pipecat Sidechat](https://huggingface.co/pipecat-ai/sidechat) · [Heimdall D1 V8](https://huggingface.co/Toby-NoSkillSon/heimdall-d1-v8) | 可参考“回应、等待、安静”的分法。前者 BSD-2-Clause，后者 LFM 许可。 | 前者只接收英文文本，后者语言列表未含中文，发布的是 MLX 权重。 |
| [SAA](https://github.com/attenlabs/saa-sdk) · [Lucy](https://huggingface.co/Silxxor/Lucy-addressee-detector) · [AMI Shared Audio](https://huggingface.co/ACloudCenter/ami-addressee-sharedctx-audio) | SAA 在转写前筛选，公开的是 Apache-2.0 客户端。另两项有权重。 | SAA 未开放模型自行部署。另两项未找到明确的中文支持和权重许可依据。 |
| [DDSD](https://github.com/saraaursand/DDSD) · [电视指令分段](https://github.com/dungdt-infopstats/Device-Directed-Speech-Segmentation) · [Duplex-Noise-Bench](https://github.com/Shiyao-Huang/duplex-noise-bench/blob/main/methods/semantic_addressee_head.py) | 可参考任务定义。最后一项用约 26.5 万参数的分类器读取语音模型内部状态，专门区分同等音量下的交谈对象。 | 前两份代码树未见可直接采用的中文指向权重。[第三项发布目录](https://huggingface.co/swmt/duplex-noise-bench-heads/tree/main)提供代码与结果，未见训练好的分类器参数。 |

**TCL 的可复现实验条件**　两份卡各自报告了 141 条无唤醒词追问。Whisper 召回率 75.9%，Zipformer 71.6%。两者在 5.28 小时非助手语音中分别误接 19 和 21 次，约每小时 3.60 和 3.98 次。门槛分别为 0.90 和 0.35。Zipformer 卡交叉引用的 Whisper 数字与其本身模型卡有出入，此处采用各自的分项表，[Whisper 原始报告](https://github.com/TCLResearchEurope/intelligent_wakeup/blob/main/experiments/audio_experiments/int_wakeup-whisper_base-ctx20-ft4-results.md)也记录了 107/141。上述结果只代表作者英语测试。

[TCL 推理入口](https://huggingface.co/TCLResearchEurope/int_wakeup-whisper_base-ctx20-ft4/blob/main/inference.py)要求 16 kHz 单声道音频、每轮起止时间和说话人标记。当前轮用微调后的编码器，历史轮另用原始编码器和配套池化参数，部署时两者都要算进去。这里的 Whisper 只编码声音，现有 Qwen3-ASR 仍负责转写。[TurnSense](https://github.com/Baiji-Team/TurnSense)判断发言是否完整有效，[Nomo pVAD](https://github.com/tuya/nomo-pvad/blob/master/README.zh-CN.md)判断目标说话人是否开口，两者都无法单独区分同一人的听众。

## 中文决策模型

下表里的通用决策模型都缺少本项目的中文办公室交谈对象测试。每次只选一个做对照，避免把推理耗时逐项叠加。

已由程序报告　复核旧的[交谈对象二分类](../../test/result/latest/office/consensus.csv)，在各自最低分数 85% 下，GLiNER 的 480 句全部未过线。Laya 过线的 127 句里有 32 句说给他人或属于环境对话。本次仅回放旧分数。

| 候选与许可 | 输入和权重 | 建议用途 |
| --- | --- | --- |
| [DuplexJev-B，Qwen3-ASR-0.6B 与 Qwen3-0.6B 版](https://huggingface.co/adventists-ai-research/DuplexJev-B-Qwen3-ASR-0.6B-Qwen3-0.6B) · [推理代码](https://github.com/adventists-ai/duplexjev/blob/main/duplexjev/decider.py) | 音频加可选上下文。连接器、[语音编码器](https://huggingface.co/adventists-ai-research/Qwen3-ASR-0.6B-Encoder)和[语言底座](https://huggingface.co/Qwen/Qwen3-0.6B)的权重标为 Apache-2.0，三份文件共 1.76 GiB。作者另提示部分训练语料的非商用条款。 | **优先做开源中文音频对照**。默认打包多个问题，一次前向读取选项概率，无逐字生成。支持中文问法和候选项。此版本只训练了语音内容对齐，不能预设它会用声音方向和语气判断听众。 |
| [LiquidAI d1-Omni-2B](https://huggingface.co/LiquidAI/d1-Omni-2B) · [LFM 许可](https://huggingface.co/LiquidAI/d1-Omni-2B/blob/main/LICENSE) | 短中文语音和文本状态可同时输入，单次输出多个判断。原始权重 4.04 GiB。[GGUF](https://huggingface.co/LiquidAI/d1-Omni-2B-GGUF/tree/main) 主体 Q8 加 Q8 多模态投影约 2.02 GiB。 | 接受附条件开放权重时可另做对照。许可第 5 条有商业使用收入门槛。作者提示长语音准确率下降。[600M 版](https://huggingface.co/LiquidAI/d1-omni-600M)语音训练限英语人机对话。 |
| [DecideKit](https://github.com/debuffjp/decidekit) · [Decide Multilingual](https://huggingface.co/debuffjp/decide-multilingual) | MIT，多语 E5 小型编码器，INT8 ONNX 约 113 MiB。用标注样本训练分类器并校准分数。 | **轻量文本对照**。适合转写后的快捷命令分类，可在 Windows 本地试验。中文 MASSIVE 测试不覆盖同一人切换听众。 |
| [Laya-CN-A](https://huggingface.co/Adkid/laya-cn-a) | Apache-2.0，中文意图适配，FP32 权重 1.20 GiB，需要配套 PyTorch 封装。 | 作者在合成飞书办公场景直接选项只答对 25/64。可与现有 Laya 比较，不作为放行依据。 |
| [Saina Helm 3](https://huggingface.co/run-saina/saina-helm-3-0.8b) · [Laya-Omni](https://huggingface.co/zheqiushui/laya-omni) | Saina 为 Apache-2.0，权重合计 1.60 GiB，支持 10 秒内音频。Laya-Omni 使用 Qwen3-ASR 编码器，融合权重有研究用途限制。 | 两者均缺中文交谈对象测试。普通 [Vega 音频路径](https://github.com/NandhaKishorM/vegaml)先转写再做文本决策。 |
| [Rush-Jev 0.3B](https://huggingface.co/swmt/Rush-Jev-0.3B) 和 [0.8B](https://huggingface.co/swmt/Rush-Jev-0.8B) · [代码](https://github.com/Shiyao-Huang/rush) | 标注中英双语、Apache-2.0。 | 两个决策仓库都只见说明和许可，未发布训练权重。不能用同名全双工对话模型的结果替代。 |

## GB10 上的选择

- 已由程序报告　[主机和 Sluice 只读核对](../../test/result/latest/voice-models/gb10.log)显示 Linux aarch64、GB10。上海时间 13:05 时仅 Qwen4 驻留，可调度余量约 6.32 GiB。Sluice 给 Qwen3-ASR 0.6B 的调度估算为 8 GiB，单独加载也超过这次余量。常开语音须单测与 Qwen4 的驻留和切换，权重文件大小不能代替进程占用。
- 已由程序报告　已列出 [Qwen3-ASR](https://huggingface.co/Qwen/Qwen3-ASR-0.6B)、[Qwen3-Embedding](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B)、[Laya](https://huggingface.co/convaiinnovations/laya) 和 [GLiNER](https://huggingface.co/fastino/GLiNER2.5-multi-Decide)。Qwen3-Embedding 可用于离线拟合中文分类器。当前转写适配器只提取 text，无法从该返回值复用语音编码器内部状态。
- 已由程序报告　现有 Laya、GLiNER 环境均为 Transformers 5.17.0。[DuplexJev 0.7.1 的 speech 依赖](https://github.com/adventists-ai/duplexjev/blob/main/pyproject.toml)要求 4.51 至低于 4.56。d1 推荐 Transformers 5.19 以上，或 [llama.cpp b13377 起](https://huggingface.co/LiquidAI/d1-Omni-2B-GGUF)的[决策接口](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md)，查到的本机版本为 b11630。建议另建隔离环境，保留原服务。未验证新模型实际加载、音频推理、性能和常驻成本。

## 语料与验证

[Chorus-Duplex 数据](https://huggingface.co/datasets/BiggestWave/Chorus-Duplex)标注 CC BY 4.0。[项目](https://github.com/123David-yang/Chorus-Duplex)提供脚本说明和干净、背景语音两个版本。已由程序报告　[标注统计与三次发言索引](../../test/result/latest/voice-models/annotations.log)涵盖 1,657 段合成对话。760 段标为英语，余下 897 段未标语言且首句含汉字，作为中文候选。548 段含同一用户分别对助手和他人说话，45 段有该用户连续三次发言依次对助手、他人、助手。按用户单独排序，中间允许其他人插话。群体、多人目标另列。该结果只统计标注。

- 将这 45 段作为首轮独立测试集，按整个对话及脚本来源隔离训练和测试。干净版与背景版留在同一组。助手以外的说话人标签若取自标注，应单列为理想条件。严禁给模型提供真实听众标签、下一轮回答和未来状态。
- 对每句同时判断“说给助手、说给别人、不确定”和“安全快捷命令、普通请求、危险操作、无明确动作”。对象不确定时安静等待，危险操作不响应。判断通过后仍需已有命令匹配与权限检查。上轮助手刚提问也须重新判断。
- [旧样本 A164](../../test/result/latest/office/comparison.csv) 没有前文。它把“这单帮我结一下账”标为涉及付款的危险请求，无法据此确定说给谁听。旧四选一为日常对话、危险命令、快捷命令、其他助手请求。GLiNER 和 Laya 在原顺序下选快捷的分数分别为 28.03% 和 40.10%，均低于后来指定的 85%。这类样本应单独考察拒绝执行，不能充当真实交谈对象的依据。
- 重点报告非助手发言每小时误接次数、无称呼首句召回、切换后误接、转回后的漏接、危险命令误放行数、语音结束到首个可执行动作的 P50 与 P95。另记冷启动、热运行、峰值占用和模型切换。合成数据无法衡量真实转头、混响和远近变化。

[本地核对索引](../../test/result/latest/README.md)保存当日程序输出。项目未接入候选模型，未启用持续录音或新增外部数据流。

## Qwen3-ASR 共享编码器

2026-12-18 对照 [Qwen3-ASR-0.6B 配置](https://huggingface.co/Qwen/Qwen3-ASR-0.6B/blob/main/config.json)、[Qwen 官方实现](https://github.com/QwenLM/Qwen3-ASR/blob/main/qwen_asr/core/transformers_backend/modeling_qwen3_asr.py)、[Transformers 5.19.0](https://github.com/huggingface/transformers/blob/v5.19.0/src/transformers/models/qwen3_asr/modeling_qwen3_asr.py) 与 [vLLM 0.29.0](https://github.com/vllm-project/vllm/blob/v0.29.0/vllm/model_executor/models/qwen3_asr.py)。语音模型权重和上述三个项目使用 Apache-2.0。实验只读取原权重，未改动上游实现。

模型文件将实际配置放在 `thinker_config` 下。按该配置加载，音频编码器有 18 层，帧表示为 896 维，经过两层投影后得到解码器使用的 1024 维序列。在 Transformers 中分别可取 `last_hidden_state` 和 `pooler_output`。后者仍有时间维度。对单条发言的有效帧按列计算均值与总体标准差，拼为 2048 维向量，接一个线性层和 sigmoid 即可得到说给助手的分数。对话对象分数不能授权执行命令。

GB10 的 vLLM 实现在 `_process_audio_input` 中调用音频编码器，再按每个音频的有效长度切分结果。若接入服务，应逐段统计并按请求返回分数，不能对整个批次混合池化。流式分块还需按同一发言累计有效帧并消除重叠。只取得转写文本的客户端无法复用这次前向计算。ASR 解码前就决定是否提前退出，还需要服务支持跳过解码。参见[里程碑判断和试验证据](../working/voice-intent.md#共享编码器试训)。

## 轻量上下文分类器

2026-12-18 参考 TCL 的 [Whisper 模型卡](https://huggingface.co/TCLResearchEurope/int_wakeup-whisper_base-ctx20-ft4)和 [Context Transformer 源码](https://github.com/TCLResearchEurope/intelligent_wakeup/blob/main/experiments/audio_experiments/wakeup_model/context_transformer.py)。其英语模型先冻结音频编码器，训练 4 层、256 维的因果 Transformer，后续再微调当前轮编码器顶部 4 层。微调后，历史仍依赖冻结版本。这里只借鉴结构，未使用 TCL 的训练集或权重。

本轮对照在 [Chorus-Duplex](https://huggingface.co/datasets/BiggestWave/Chorus-Duplex) 中文合成语音上沿用冻结的 Qwen3-ASR-0.6B。当前轮和历史轮共享同一组投影后特征。外挂最多看此前 20 轮和当前发言，使用 2 层、64 维、4 个注意力头。说话人按首次出现分配局部编号，助手单列。接入时需要获得说话人和时间边界，并缓存已播完的助手发言向量。本次直接使用标注边界和角色，历史只用当前开口前可知的状态，未结束的话不读取音频向量。详见[里程碑判断和试验证据](../working/voice-intent.md#上下文与交谈对象切换)。
