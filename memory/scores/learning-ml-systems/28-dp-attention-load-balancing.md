# 第 28 章评分卡 · DP Attention Load Balancing

## 2026-12-14 协调固定复审 `936748a416fd` · Step 5 与 Step 4→5→6 接缝

**ML-187 关闭，Step 5 定点 GO；不扩成其他步或全章 verdict。** 易读 **12/12**、原十二项 **24/24**、新增内容洞 **0**、最终显示洞 **0**。ML-172 保持开放。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 5 | 12 | 请求对象遇到不支持的发送方式只会报错；外层 runner 接到错误后才记录并结束 parent，不是请求卡自己结束进程。 | 24 | 0 / 0 |

- 请求卡保留 `raise NotImplementedError()`，只有 outer runner 显示 catch→log→kill；parent 关系、四个 worker 零送达和不推断退出码／终态的边界保留。
- 审计 **95 stage＋16 deep＋1 hold＋4 reduced states、`failures=[]`**，**42/42** 机制与 **24/24** held-reveal 通过，最低 **10.99999390625 CSS px**。固定 build **137 页**、目标 readability／deep／zh／英中 mobile 通过；transcript 两次 SHA-256 同为 `4bb9cef591878e1b97b0e6711e426275cfd434c5b3f1a3363fe3337608694e79`。
- 证据 `state/coord-1214-1011-review/fixed-review.md`、`ml-audit/`。独立冷读因 API key 未运行；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-14 协调固定复审 `3068f02d213f` · Step 6 与 Step 5→6 接缝

**ML-173 关闭，Step 6 定点 GO；不扩成其他步或全章 verdict。** 易读 **12/12**、原十二项 **24/24**、新增内容洞 **0**、最终显示洞 **0**。ML-172／187 保持开放；后续 `4d6bc10c` 只算未审修复材料。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 6 | 12 | A/B/C 与 E/F/G/H 是两种独立输入形状；每卡缓冲行数是 `4×最大局部行数`。ROUND_ROBIN 不看负载但能送达，SHORTEST_QUEUE 发送前抛错。 | 24 | 0 / 0 |

- 同图以 `A/B/C · local [6,1,1,0]`、`4×6=24` 和 8 行真实数据限定 `24H = 3×8H` 的对象；独立截图冷读提出的公式范围疑问经协调复核闭合，不新增内容洞。
- 审计 **14 entries、39 stage＋8 deep＋1 hold＋2 reduced states、`failures=[]`**，最低 **11.298437499999999 CSS px**。固定 build **137 页**、目标 readability／deep／zh／英中三宽 mobile 通过；transcript 两次 SHA-256 同为 `320a4b2a3286c5e737692d1ec4ec0a895e35472b5b1869298da422ab0b39d38b`。
- 证据 `state/coord-1214-0921-review/fixed-review.md`、`ml28-audit/`、`cold-read-ml173.md`。真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-14 协调固定复审 `a12dafcd36b1` · Step 5 与 Step 4→5→6 接缝

**ML-172 保持开放，Step 5 定点 NO-GO；不扩成其他步或全章 verdict。** 易读 **11/12**、原十二项 **23/24**、新增内容洞 **1**、最终显示洞 **0**；新增 **ML-187（P1）** 记录请求卡与 outer runner 的清理 actor 归属错误。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 5 | 11 | SHORTEST_QUEUE 收到第一种 tokenized 请求就抛错，四个 rank 都没收到；外层 controller runner 记录错误后再清理它的 parent。 | 23 | 1 / 0 |

- 双语 deep 已说清 launch_engine process 是 DP controller 的实际 parent、DP controller 是 scheduler workers 的 parent，且 kill 属于 outer runner 的 catch→log→kill；但末相把 `kill_parent_process() called` 放进 `TokenizedGenerateReqInput` 请求卡，替代了卡内的 `raise NotImplementedError()`，outer runner 又重复写同一调用。请求卡应保留 raise，只在外层 controller runner 显示 catch→log→kill。
- 原 #2／机制图项合计记 23/24，其余项通过。审计 **14 entries、56 stage states、8 deep states、2 reduced states、42/42 transitions、`failures=[]`**，最低字体 **10.99999390625 CSS px**。`maxControlsBottom=848.40625` 属于 viewport/document height 900 的桌面状态，不是手机裁切；零几何失败不能抵消 actor 内容错误。
- 固定来源 `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`：`data_parallel_controller.py:35-214`、`server.py:361-417`、`utils.py:354-394`。固定快照通过 **137 页 build**、两次同 SHA 的 6-step transcript、Step 5 readability、deep／zh、英文整章与中文 Step 5 的 360／390／430 px mobile。transcript SHA-256 `4df2e0fd4bfc60c455861ce1385c053fcc92dc0c33eae8024070882859388495`。
- ML-187 要求加「请求卡不含 kill、outer runner 必须含 catch→log→kill」的机制断言，保留 parent 关系、四个零送达和不推断退出码／终态的边界。证据：`state/coord-1214-0821-review/fixed-review.md`、`ml28-audit/`，代表图 `ml28-audit/s5-en-desktop-direct-p6.png`。真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。
