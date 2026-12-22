## 第 1 步 · 先看服务启动付出的等待

**一句话。** 公开日志从等待 SGLang 到收到 ready 相隔 21.600474 秒，HTTP 服务又过 0.847491 秒才启动。

### 图上是什么

- 三个时间戳依次是开始等待 `sglang0`、`sglang0 is ready` 和 HTTP 在 `:8080` 启动。
- 蓝色两段属于 worker 启动，橙色表示 HTTP 服务。`ready` 在这里指 worker 完成启动、可以为请求计算。最后的 `请求 → HTTP → 就绪 worker` 是构造的服务角色线，用来回答第 4 章的收尾问题；公开日志只提供启动顺序和时间戳。
- 所有时间差都由相邻时间戳相减得到；最后一个数从第一条日志算到 HTTP 启动。

### 公式与符号

$$W_{\mathrm{ready}}=t_{\mathrm{ready}}-t_{\mathrm{wait}},\qquad W_{\mathrm{http}}=t_{\mathrm{http}}-t_{\mathrm{ready}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $t_{\mathrm{wait}}$ | 第一条等待日志的时刻 | 公开日志，20:32:52.029318 |
| $t_{\mathrm{ready}}$ | worker 就绪日志的时刻 | 公开日志，20:33:13.629792 |
| $t_{\mathrm{http}}$ | HTTP 启动日志的时刻 | 公开日志，20:33:14.477283 |
| $W_{\mathrm{ready}}$ | 等到 worker 就绪的时间 | 本步相减 |
| $W_{\mathrm{http}}$ | ready 到 HTTP 启动的时间 | 本步相减 |
| $W_{\mathrm{total}}$ | 第一条日志到 HTTP 启动的总等待 | 本步相加 |

### 代入图上的数

$$W_{\mathrm{ready}}=21.600474\ \mathrm{s},\qquad W_{\mathrm{http}}=0.847491\ \mathrm{s}$$

$$W_{\mathrm{total}}=21.600474+0.847491=22.447965\ \mathrm{s}$$

`src/ml-sys/numbers.ts` 保存相对第一条日志的微秒数，组件再除以 $1{,}000{,}000$ 转成秒。caption 保留两位小数，图上和本节保留六位小数。

这是文章记录的一次单节点启动，不代表每次启动都要这么久，也不提供多节点加速比。本章先借它分清「worker 就绪」和「HTTP 开始监听」两个事件。

### 范围 · 图外说明

第 4 章第 1 步已经讲过：增加 GPU 后，总时间也可能变长。本章只借这个通信动机，随后回到 Dynamo 的启动和请求实验，不重复课程对通用并行方式的综述。

### 接下来

启动日志只说明 HTTP 入口已经出现，还不证明模型跑过。下一步先查入口，再要一个回答。

来源：`Awesome-ML-SYS-Tutorial/sglang/nvidia-dynamo/dynamo.md:69-88`；`ai-dynamo/dynamo@670661f6` 的 `lib/llm/src/engines/sglang/worker.rs:341-343`、`launch/dynamo-run/src/lib.rs:407-410`。

## 第 2 步 · 先查入口，再问一个问题

**一句话。** 记下版本，按你的服务选择入口检查，再拿到一个完整回答，然后才增加机器。

### 图上是什么

- 版本卡只是示例，不是安装指令。它写着 Dynamo `670661f6` 和旧指南的 SGLang `0.4.2`；新实验要记实际安装的版本。
- 蓝色只标当前卡片。`?` 表示动画还没走到；已经揭示的卡片保留内容。
- 两行入口检查是二选一。直接 SGLang 用 `/health`，HTTP 200 表示服务器回答 OK。服务器地址先回应，模型还没跑。固定 Dynamo 没有 `/health` 路由，改用 `/v1/models`，返回模型名表示模型已登记。按你的服务选一行；两行都不会运行模型。
- 回答卡用 `stream:false` 要一个完整回答，上限是 8 个 token。有回答说明模型跑了一次；质量、速度和其他机器都没查。

### 公式与符号

$$B=E_{\mathrm{answered}}\land A_{\mathrm{nonempty}},\qquad N_{\mathrm{req}}=1,\qquad N_{\mathrm{new}}\le8$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B$ | 基本服务路径可用的证据 | 本步的入口与回答检查 |
| $E_{\mathrm{answered}}$ | 选中的入口有响应：直接 SGLang `/health` 返回 HTTP 200，或 Dynamo `/v1/models` 返回模型名 | 本步画出的路由 |
| $A_{\mathrm{nonempty}}$ | 非流式对话请求返回的一个非空回答 | 本步回答卡 |
| $N_{\mathrm{req}}$ | 回答检查发送的请求数 | 本步，1 |
| $N_{\mathrm{new}}$ | 回答中允许生成的新 token 数 | `numbers.ts` 的教学上限，最多 8 |

### 代入图上的数

直接 SGLang 的入口值是 200；固定 Dynamo 的入口值是已登记的模型名。两种情况下都还需要 $A_{\mathrm{nonempty}}$：只有入口响应，不能证明模型跑过。

回答检查使用 $N_{\mathrm{req}}=1$、$N_{\mathrm{new}}\le8$。8 是教学上限，不是 Dynamo 默认值。本步刻意使用非流式 JSON；第 7 步才改用 `stream:true`，并让后续客户端计时沿用这种模式。

### 运行方法 · 图外说明

对固定 Dynamo 服务，把 `<model>` 换成启动时的模型名，在启动日志出现后运行。下面的 POST 路径、回环地址和返回字段是操作细节，没有画在台上。

```bash
curl --fail-with-body http://127.0.0.1:8080/v1/models

curl --fail-with-body http://127.0.0.1:8080/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "<model>",
    "messages": [{"role": "user", "content": "What is the capital of South Africa?"}],
    "max_completion_tokens": 8,
    "stream": false
  }'
```

检查返回 JSON 里的 `choices[0].message.content`。关闭 <code>SGLANG_<wbr>ENABLE_HEALTH_<wbr>ENDPOINT_GENERATION</code> 时，直接 SGLang 的 `/health` 可以不执行生成就返回 200，所以它不能替代回答检查。Dynamo 的 `/v1/models` 也只列出注册信息，不运行模型。

### 版本桥 · 图外说明

当前 SGLang 提交 <code>50ed4c011ffb37e1c162<wbr>48b99deab7d4dbdde79b</code> 仍支持 <code>python3 -m <wbr>sglang.launch_server</code>，推荐入口是 `sglang serve`。旧 Dynamo 指南使用 `dynamo-run`，并固定 `sglang[all]==0.4.2`。不核版本，就不能在两种命令之间搬参数或路由。台上的版本卡标识本章 Dynamo 证据；直接 SGLang 的 `/health` 和入口别名证据使用当前 SGLang 提交。

### 接下来

入口或回答失败可能有很多原因。下一步把四类常见报错对应到要检查的层，先修那层，再改服务配置。

来源：<code>Awesome-ML-SYS-Tutorial/<wbr>sglang/<wbr>nvidia-dynamo/<wbr>dynamo.md:24-29,69-95</code>；`ai-dynamo/dynamo@670661f6` 的 <code>lib/llm/src/http/service/<wbr>service_v2.rs:96-114</code>、<code>lib/llm/src/http/service/<wbr>openai.rs:514-533</code>；`sgl-project/sglang@50ed4c0` 的 <code>python/sglang/<wbr>launch_server.py:55-60</code>、<code>python/sglang/srt/<wbr>entrypoints/<wbr>http_server.py:600-621</code>；[zero-to-sglang 第 0 部分第 0.2 章：部署你的第一个 SGLang 服务](https://zero-to-sglang.datawhale.cc/ch/part0/Part0-%E9%83%A8%E7%BD%B2%E4%BD%A0%E7%9A%84%E7%AC%AC%E4%B8%80%E4%B8%AASGLang%E6%9C%8D%E5%8A%A1.html) 的「环境要求、安装、发请求」和[第 4 部分第 1 章：用 Cookbook 部署 SGLang](https://zero-to-sglang.datawhale.cc/ch/part4/%E7%AC%AC1%E7%AB%A0_%E7%94%A8Cookbook%E9%83%A8%E7%BD%B2SGLang.html) §4.1。

## 第 3 步 · 按报错找到要检查的层

**一句话。** 启动报错时，先对应到 GPU 显存、CUDA 驱动、模型下载或 HTTP 端口，再决定要不要改服务配置。

### 图上是什么

- 四张卡是四种可能的故障类别，不是本章实际遇到的四次故障。
- `GPU 显存已满`先分清是加载权重还是回答时出问题，下一步检查 GPU 显存。
- `CUDA / 驱动报错`里的 driver 是 GPU 的驱动软件，下一步对照驱动和已安装的软件包。
- `模型下载停住`指向网络、模型权限和磁盘空间。
- `端口已被占用`里的 port 是 HTTP 的编号门。修改 `--port` 时，请求地址也要一起改。
- 蓝色标当前线索，`?` 表示还没走到。这个清单不表示一个错误字符串只可能有一个原因。

### 公式与符号

$$e\mapsto L(e)\mapsto C(e),\qquad |\mathcal L|=4$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $e$ | 启动或首次请求时看到的错误 | 读者自己的日志，不是本章复现的故障 |
| $L(e)$ | 这个错误对应的层 | 本步四张卡中的一张 |
| $C(e)$ | 对这一层先做的检查或同步修改 | 同一张卡 |
| $\mathcal L$ | 清单里的四层：GPU 显存、CUDA 驱动、模型下载和 HTTP 端口 | 本步 |

### 代入图上的数

清单有 4 类。本章没有注入故障或跑 benchmark，所以没有故障次数，也没有耗时可填。

### 卡片背后的检查 · 图外说明

显存不足时，先分清权重加载和运行阶段，再考虑小模型、受支持的量化或缓存预算。CUDA／驱动报错时，对照驱动、已安装的软件包、GPU 支持和 worker 日志。下载失败时检查网络、模型权限和磁盘空间；镜像环境变量必须设在启动服务的那个终端。端口被占用时，`--port` 和请求地址要一起改。

### 接下来

把基本故障分到具体的层以后，下一步加入第二台机器，并分清两台机器的请求入口。

来源：zero-to-sglang 第 0 部分第 0.2 章「常见问题」和第 4 部分第 1 章 §4.2。旧指南的静默初始化警告仍只归第 6 步；这四张卡不表示每个 Dynamo 故障都只有一个原因。

## 第 4 步 · 两个节点使用不同请求入口

**一句话。** 公开配置让两个节点共用模型与 `dist-init-addr`，node 0 用 `in=http` 接请求，node 1 用 `in=none`。

### 图上是什么

- `node` 是参与实验的一台机器；`node-rank 0` 和 `node-rank 1` 是两台机器在配置里的编号。
- `--num-nodes 2` 声明节点总数。两边还要使用同一个模型目录和 `dist-init-addr`，后者是分布式初始化时共同会合的地址。
- 上方两条命令都以 `out=sglang` 选择 SGLang 后端。node 0 的 `in=http` 开启 HTTP 输入；node 1 的 `in=none` 不再开第二个 HTTP 入口，但 worker 进程仍然运行。
- 图中的 `<model>` 和 `<node0-ip>` 是占位符，不是文章里的本机路径和 IP。

### 公式与符号

$$N_{\mathrm{node}}=2,\qquad r_{\mathrm{node}}\in\{0,1\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N_{\mathrm{node}}$ | 本实验的节点数 | 公开配置的 `--num-nodes 2` |
| $r_{\mathrm{node}}$ | 当前节点的编号 | 公开配置的 `--node-rank 0` 或 `1` |

### 代入图上的数

node 0 使用 `in=http`、`node-rank 0`，node 1 使用 `in=none`、`node-rank 1`。两条命令的 `num-nodes` 都是 2，模型路径与会合地址也必须指向同一次实验。

固定版本源码把 `num_nodes`、`node_rank` 和 `leader_addr` 组成 `MultiNodeConfig`，再传进 SGLang 的 `nnodes`、`node_rank` 和 `dist_init_addr`。`Input::Http` 运行 HTTP 服务；`Input::None` 只等待，不再创建另一个用户输入。非 0 节点还会被代码强制改成 `Input::None`，因此客户端不应把第二个节点当成另一个独立 HTTP 服务。

### 接下来

两台机器已经分工，公开配置里的 `--tensor-parallel-size 8` 又怎样安排 worker？下一步展开这 8 个 worker。

来源：`Awesome-ML-SYS-Tutorial/sglang/nvidia-dynamo/dynamo.md:97-106`；`ai-dynamo/dynamo@670661f6` 的 `launch/dynamo-run/src/lib.rs:235-250,407-443`、`lib/llm/src/engines/sglang/subprocess.rs:59-65`、`lib/llm/src/engines/sglang/sglang_inc.py:43-48`。

## 第 5 步 · 8 个 TP worker 分到两个节点

**一句话。** `--tensor-parallel-size 8` 让 8 个 worker 分担同一模型的计算，这份配置在每个节点启动 4 个。

### 图上是什么

- `tensor parallel` 缩写为 TP，意思是把同一模型的计算分给多个 worker；每个蓝框是一个 TP worker。
- node 0 里是 TP rank 0–3，node 1 里是 TP rank 4–7。这里的 TP rank 是 worker 的全局编号，不要与第 4 步的节点编号 `node-rank` 混为一谈。
- 两个节点都写 `--tensor-parallel-size 8`，它表示整个 TP 组的 worker 总数，不是每节点 8 个。
- 底部用 $8÷2=4$ 得到每节点 worker 数。本章不展开 TP 的矩阵切法，第 4 章已经讲过这些 worker 为什么需要交换张量。

### 公式与符号

$$W_{\mathrm{node}}=\frac{N_{\mathrm{TP}}}{N_{\mathrm{node}}}$$

$$R_r=\{rW_{\mathrm{node}},\ldots,(r+1)W_{\mathrm{node}}-1\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N_{\mathrm{TP}}$ | 整个 TP 组的 worker 总数 | `--tensor-parallel-size 8` |
| $N_{\mathrm{node}}$ | 节点数 | 第 4 步，2 |
| $W_{\mathrm{node}}$ | 每个节点启动的 worker 数 | 本步计算 |
| $r$ | 当前节点编号 | 第 4 步，0 或 1 |
| $R_r$ | 节点 $r$ 上的全局 TP rank 集合 | 本步按源码公式展开 |

### 代入图上的数

$$W_{\mathrm{node}}=8÷2=4$$

$$R_0=\{0,1,2,3\},\qquad R_1=\{4,5,6,7\}$$

固定版本 `worker.rs` 先算 `tp_size_per_node = tp_size / num_nodes`，再用它求 `tp_rank_start` 和 `tp_rank_end`，为区间内每个 TP rank 启动一个 SGLang 子进程。`sglang_inc.py` 另注明 TP rank 必须跨节点全局唯一。

### 运行方法 · 图外说明

两条完整公开命令可写成下面的占位形式。两边的模型、TP 总数、节点数和会合地址相同，只有输入方式与 `node-rank` 不同。

```bash
# node 0
dynamo-run in=http out=sglang --model-path <model> \
  --tensor-parallel-size 8 --num-nodes 2 --node-rank 0 \
  --dist-init-addr <node0-ip>:9876

# node 1
dynamo-run in=none out=sglang --model-path <model> \
  --tensor-parallel-size 8 --num-nodes 2 --node-rank 1 \
  --dist-init-addr <node0-ip>:9876
```

### 接下来

8 个 worker 启动时，HTTP 入口在哪一步才出现？下一步把本机就绪检查和日志排障放在一起。

来源：`Awesome-ML-SYS-Tutorial/sglang/nvidia-dynamo/dynamo.md:97-106`；`ai-dynamo/dynamo@670661f6` 的 <code>lib/llm/<wbr>src/<wbr>engines/<wbr>sglang/<wbr>worker.rs:283-343</code>、<code>lib/llm/<wbr>src/<wbr>engines/<wbr>sglang/<wbr>sglang_inc.py:79-89</code>；[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html)，`course-material/ch/part3/第4章_横向扩展.md:19-34`。

## 第 6 步 · 启动前检查与本机就绪

**一句话。** 先核对模型、版本和会合地址；每个节点再等待本机 4 个 worker 就绪，异常时检查 worker 进程和日志。

### 图上是什么

- 顶部三项是 `preflight`，即启动前检查：两边使用同一模型，软件版本兼容，并且能连到共同的 `dist-init-addr`。这是实验核对单，不是 Dynamo 自动完成的检查。
- 两台节点各保留第 5 步的 4 个 TP worker。`r0 ✓` 到 `r7 ✓` 表示对应 worker 已发出就绪信号。
- node 0 在本机 worker 就绪后进入 HTTP 输入；node 1 保持 `in=none`，其 worker 加入同一个 TP 组。
- 只有末相才把服务标为就绪：8 个 worker 都已发出就绪信号，并且 node 0 的 HTTP 输入正在运行。这时还没有发请求，所以 worker 就绪、服务就绪和请求成功是三个不同状态。
- 底部提醒旧版指南的限制：SGLang worker 初始化失败时，`dynamo-run` 可能静默退出。因此没有 ready 时要检查 worker 进程与日志，不能只看 HTTP 端口。

### 公式与符号

$$N_{\mathrm{ready},0}=|R_0|,\qquad N_{\mathrm{ready},1}=|R_1|,\qquad S=(N_{\mathrm{ready},0}=4)\land(N_{\mathrm{ready},1}=4)\land H$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R_0,R_1$ | 两个节点上的 TP rank 集合 | 第 5 步 |
| $N_{\mathrm{ready},0}$ | node 0 已就绪的本机 worker 数 | 本步就绪检查 |
| $N_{\mathrm{ready},1}$ | node 1 已就绪的本机 worker 数 | 本步就绪检查 |
| $|R_r|$ | 集合 $R_r$ 中的 rank 数 | 第 5 步，每集合 4 个 |
| $H$ | node 0 的 HTTP 输入正在运行 | 末相服务就绪行 |
| $S$ | 尚未发请求时的服务就绪状态 | 8 个 worker 全就绪且 $H$ 为真 |

### 代入图上的数

$$N_{\mathrm{TP}}=4+4=8,\qquad N_{\mathrm{ready},0}=N_{\mathrm{ready},1}=4\ \land\ H=\mathrm{true}\Rightarrow S=\mathrm{true}$$

$S$ 首次为真时，请求数仍为 0。之后的响应是另一项检查，不属于这个就绪状态。

固定版本源码注明这些 SGLang worker 必须一起启动。每个节点的 `SgLangWorker::start` 逐一等待本机 `process_group` 的 ready 通知；node 0 的 `make_engine` 返回后才运行 `Input::Http`。因此，node 0 的 HTTP 日志说明它的本地启动路径已经走到 HTTP，不能单独证明另一个节点能正确回答请求。

zero-to-sglang 的部署章节建议先核对模型、硬件与版本，再检查服务进程、日志和最小请求。本章把这套顺序用于多节点实验，但不把单节点 recipe 当成多节点验证结果。

### 接下来

进程和就绪日志检查完后，下一步发出最小 HTTP 请求，验证整条路径真的可用。

来源：`Awesome-ML-SYS-Tutorial/sglang/nvidia-dynamo/dynamo.md:130-132`；`ai-dynamo/dynamo@670661f6` 的 `lib/llm/src/engines/sglang/worker.rs:305-343`、`launch/dynamo-run/src/lib.rs:253-270,407-443`；`zero-to-sglang/course-material/ch/part4/第1章_用Cookbook部署SGLang.md:17-24,48-98`。

## 第 7 步 · 发一个流式请求

**一句话。** 给短请求加上 `stream:true`，node 0 就会把新增的回答片段按 SSE delta 逐段返回。

### 图上是什么

- 客户端发出模型名、一个用户问题、`max_completion_tokens 8` 和 `stream: true`。生成上限仍是最多 8 个新 token。
- `stream:true` 让同一次 HTTP 回答保持打开。服务器用 SSE（Server-Sent Events）持续发送 `data:` 事件，`choices[0].delta.content` 是每个事件新增的回答片段。
- 请求只发给 node 0 的 `HTTP :8080`，也就是第 4 步的 `in=http out=sglang` 入口。橙色箭头表示返回客户端的 SSE 流。
- `data: [DONE]` 是这个对话接口约定的结束标记。最后一张卡把最后回答片段叫作 `t0`，第 8 步沿用这个名字。一条流不能证明回答质量，也不能证明速度或并发能力。

### 公式与符号

$$N_{\mathrm{req}}=1,\qquad N_{\mathrm{new}}\le C_{\mathrm{smoke}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N_{\mathrm{req}}$ | 本次检查发送的请求数 | 本步，1 |
| $N_{\mathrm{new}}$ | 服务实际生成的新 token 数 | 请求完成后统计 |
| $C_{\mathrm{smoke}}$ | 本次短请求的生成上限 | `numbers.ts`，8 |

### 代入图上的数

$$N_{\mathrm{req}}=1,\qquad N_{\mathrm{new}}\le8$$

### 运行方法 · 图外说明

适配公开例子的请求如下。把 `<node0-ip>` 和 `<model>` 换成本次实验值；模型名必须与启动时注册的名字一致。

```bash
curl --fail-with-body --no-buffer http://<node0-ip>:8080/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "<model>",
    "messages": [{"role": "user", "content": "What is the capital of South Africa?"}],
    "max_completion_tokens": 8,
    "stream": true
  }'
```

公开指南展示的是非流式 JSON 回答。本步明确改用构造的流式例子，让请求、内部输出路径和客户端计时使用同一种返回方式。固定 Dynamo HTTP 管线传递 `NvCreateChatCompletionStreamResponse`。zero-to-sglang 定义了 `delta.content` 和 `[DONE]`，并提醒一个 SSE 事件不一定只装一个 token。

### 接下来

回答片段正在逐段返回。下一步跟着同一条流，看 rank 0 怎样把工作交给 8 个 TP worker。

来源：`Awesome-ML-SYS-Tutorial/sglang/nvidia-dynamo/dynamo.md:85-95`；`ai-dynamo/dynamo@670661f6` 的 `launch/dynamo-run/src/input/http.rs:15-22,85-108`；`zero-to-sglang/course-material/ch/part2/第5章_HTTP服务与并发.md:144-174`；`zero-to-sglang/course-material/ch/part2/第5章_HTTP服务与并发_代码.md:235-299`。

## 第 8 步 · 同一个 rid 走完整条请求路

**一句话。** 第 7 步已经把最后回答片段叫作 `t0`；本步只新增请求别名 `rid=r0`，跟着这个请求从 HTTP 的 `accepted` 走到客户端的 `done`。

### 图上是什么

- `rid` 是请求标识。顶行把请求 `r0` 和 worker `r0` 分开，后者是 TP rank 0。固定 HTTP handler 会生成 UUID，SGLang adapter 把它当作内部 `rid`；图里的 `r0` 只是教程给这个生成值起的短别名。
- 蓝色输入路让 `rid=r0` 经过 node 0 的 HTTP 入口、本地 ZMQ 和 rank 0 scheduler，到达 8 个 TP worker。ZMQ 是本机进程之间传消息的 socket，第 1 本 Ch. 9 Steps 6–9 已画过这种通道。
- TP 组保留第 5 步的 rank：node 0 是 r0–r3，node 1 是 r4–r7。leader 负责派活，不是第 9 个 worker。非 0 节点经 leader 的 PyTorch distributed 路径接收工作；worker 计算时交换张量，本书第 4 章第 4、6 步已经讲过。
- 桌面把 leader 标成 `assigns work`，把输入 worker 标成 `tensors · Ch. 4`。手机缩成 `RANK 0` 和 `torch distributed · Ch. 4`；同一张 worker 卡产生 `t0` 时变成橙色。
- 橙色返回路让同一个请求经过 rank 0 和 node 0 的 HTTP 返回路径。第 7 步已经把最后回答片段叫作 `t0`，本步沿用这个别名。TP worker 产生 `t0`，rank 0 送回它，HTTP 把它变成 delta 文本，客户端再收到 `[DONE]` 并走到 `done`。
- 常驻跟踪行写出 `rid=r0` 当前的 `owner` 和 `state`。这七个 owner/state 标签是构造的教学状态，不是额外的 Dynamo 协议事件。SSE 传文本和 `[DONE]`，不传 `rid` 或 `t0` 这些别名。

### 公式与符号

$$Q_p=(\mathrm{rid}=r0,\ \mathrm{owner}=o_p,\ \mathrm{state}=s_p),\qquad \mathrm{token}_{\mathrm{last}}(Q_6)=t0$$

$$r_{\mathrm{leader}}=0,\qquad R_{\mathrm{compute}}=R_0\cup R_1=\{0,1,\ldots,7\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $Q_p$ | 第 $p$ 相的构造请求记录 | 本步，第 0–6 相 |
| $o_p$ | 当前持有请求的组件 | 图上的跟踪行 |
| $s_p$ | 这次交接的构造状态 | `accepted`、`running`、`token`、`delta` 或 `done` |
| $r0$ | 教程给生成的内部请求 UUID 起的别名 | 本构造例 |
| $t0$ | 第 7 步的最后回答片段，继续作为符号别名 | 第 7 步和本构造服务路径 |
| $r_{\mathrm{leader}}$ | 其 scheduler 负责本次请求交接的 TP rank | 固定版本配置，0 |
| $R_{\mathrm{compute}}$ | 参加本次 TP 计算的 rank 集合 | 第 5 步 |
| $R_0,R_1$ | 两台节点上的 rank 集合 | 第 5 步，各 4 个 |

### 代入图上的数

| 相位 | owner | state | `rid=r0` 在图上的变化 |
|---|---|---|---|
| 0 | HTTP | `accepted` | node 0 接收问题，把请求标为 `rid=r0` |
| 1 | rank 0 | `running` | 本地 ZMQ 把工作交给 leader scheduler |
| 2 | TP worker | `running` | 8 个 rank 为同一个请求计算 |
| 3 | TP worker | `token` | worker 产生最后回答片段，别名为 `t0` |
| 4 | rank 0 | `token` | leader 经本地 ZMQ 送回 `t0` |
| 5 | HTTP | `delta` | node 0 把 `t0` 变成 SSE 文本 delta |
| 6 | 客户端 | `done` | 末个 delta 和 `[DONE]` 结束这个请求 |

真实路径会创建 context ID、排队一条响应通道、插入 active-request 记录，再用返回的 `rids` 找回请求。图上把这些操作映射成上面的构造状态。

### 来源边界 · 图外说明

固定 HTTP chunk 另有外部格式的 ID 和 `choices[].delta.content`；两个教程别名都不会以这些名字变成 SSE 字段。SGLang 的结束处理会移除 active request，HTTP monitor 再在上游流结束后追加 `[DONE]`。本图让 `t0` 保持符号别名，不展开内部输出表示。本图不说 TP worker 会发出 `[DONE]`，也不说 SGLang 原始 finish reason 会原样传到客户端。序列化、socket 缓冲、取消和错误路径仍不展开。

### 接下来

第 9 步让 `rid=r0` 继续留在同一条四 token 流上，并把 `t0` 标在 325 ms 的末个 delta。客户端测量全部 4 次到达。

来源：`ai-dynamo/dynamo@670661f6` 的 `launch/dynamo-run/src/input/http.rs:15-22,85-108`、`launch/dynamo-run/src/lib.rs:235-250`、`lib/llm/src/engines/sglang/engine.rs:71-85`、`lib/llm/src/engines/sglang/worker.rs:88-99,226-245,305-324,425-443,588-758`、`lib/llm/src/http/service/openai.rs:214-275,400-479`、`lib/llm/src/backend.rs:121-216`、`lib/llm/src/protocols/openai/chat_completions/delta.rs:92-166`；第 1 本 Ch. 9 Steps 6–9；本书第 4 章第 4、6 步。

## 第 9 步 · 在客户端测量同一条流

**一句话。** 客户端从请求发出计时，到第 1 个 delta 得到 TTFT，再加后续 3 段 delta 间隔得到 E2E。

### 图上是什么

- 客户端在 0 ms 发出第 8 步的 `rid=r0` 请求，在 250 ms 收到第 1 个 delta，在 325 ms 收到装着别名 `t0` 的末个内容 delta。橙色标 SSE delta 到达，蓝色标测到的时间段。token 别名 `t0` 与下面公式里的时刻 $t_0$ 不是同一个符号。
- 第一段是 TTFT，为 250 ms。第 1 个 delta 后还有 3 段 ITL，分别是 25、20、30 ms，合计 75 ms。
- 桌面蓝色箭头与手机卡片序列都不按比例画，时间段以标出的毫秒数为准，不能比较它们的间距。
- 这条构造流让每个内容 delta 携带一个 token，所以 4 个 delta 携带 4 个 token，没超过上限 8。真实 SSE 事件携带的文本量会受解码和网络缓冲影响，不一定是一个 token。
- 计时点都在客户端，不能把 250 ms 再拆成网络、排队、prefill 和 TP 通信的各自耗时。

### 公式与符号

$$\mathrm{E2E}=t_4-t_0=\mathrm{TTFT}+\sum_{i=2}^{4}\mathrm{ITL}_i$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $t_0$ | 客户端发出请求的时刻 | 第 1 章构造例，0 ms |
| $t_4$ | 客户端收到第 4 个内容 delta 的时刻 | 第 1 章构造例，325 ms |
| $\mathrm{TTFT}$ | 请求发出到收到第 1 个内容 delta 的等待 | 第 1 章第 1 步，250 ms |
| $\mathrm{ITL}_i$ | 相邻两个内容 delta 到达客户端的间隔 | 第 1 章第 2 步，25、20、30 ms |
| $\mathrm{E2E}$ | 请求发出到收到末个内容 delta 的全程耗时 | 第 1 章第 4 步 |

### 代入图上的数

$$\mathrm{TTFT}=250-0=250\ \mathrm{ms}$$

$$\sum_{i=2}^{4}\mathrm{ITL}_i=25+20+30=75\ \mathrm{ms}$$

$$\mathrm{E2E}=325-0=250+75=325\ \mathrm{ms}$$

每个 delta 携带一个 token 只适用于这条构造流。最后的 `[DONE]` 在末个内容 delta 之后结束 SSE 流；E2E 不计入后续清理，边界与第 1 章相同。若要定位等待落在服务内部的哪一段，需要在相应边界另加时间戳或 tracing。

### 接下来

这条服务路径已经能启动、流式回答并计时。这一条流到底证明了什么？第 10 步把已经记录的证据和没查的说法分开。

来源：本书第 1 章第 1、2、4 步；`src/ml-sys/numbers.ts` 的 `DEMO_*` 与 `DYNAMO_SMOKE_MAX_TOKENS`；`zero-to-sglang/course-material/ch/part2/第5章_HTTP服务与并发.md:144-174`；`zero-to-sglang/course-material/ch/part2/第5章_HTTP服务与并发_代码.md:235-299`；`Awesome-ML-SYS-Tutorial/rlhf/slime/code-walk-through/readme.md:71-81` 的生成、训练和权重更新顺序。

## 第 10 步 · 记录服务到底证明了什么

**一句话。** 验证记录把配置、已有证据和没查的项目分开，一条返回流就不会被当成质量或速度结论。

### 图上是什么

- 蓝色配置格记录固定 Dynamo 版本 `670661f6`、两节点各 4 个 worker、TP 8 和 HTTP `:8080` 流式入口。硬件格是橙色，因为本章没有记录 GPU 型号和显存。
- 橙色证据格依次出现：启动与错误日志、计时前的 warmup 练习请求、成功运行数、每次运行的 TTFT / ITL / E2E，以及用于输出核对的期望回答。warmup 指正式计时前先跑几次请求。
- 最后的橙框列出三项未验证内容：多节点就绪、回答质量和速度。蓝色表示已经记录的配置，橙色表示还缺的证据。

### 代入图上的数

$$N_{\mathrm{TP}}=N_{\mathrm{nodes}}\times N_{\mathrm{workers/node}}=2\times4=8$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N_{\mathrm{TP}}$ | 配置中的 TP worker 数 | 第 5 步 |
| $N_{\mathrm{nodes}}$ | 公开例子中的机器数 | 第 4 步，2 |
| $N_{\mathrm{workers/node}}$ | 每台机器上的 TP worker 数 | 第 5 步，4 |

空白是要在真实运行中填写的字段，不表示 0、失败请求或已有测量。

### 图外推导

第 9 步的 `0`、`250`、`325` ms 不抄进这份记录，因为它们是那一步的教学构造时刻，不是这次服务的实测。

### 为什么记这些字段

zero-to-sglang 先检查回答和日志，再保持 warmup 一致、数成功请求并查看计时指标，同时把随机文本性能与回答质量分开。真实记录还要把模型、硬件和版本放在命令与证据旁边。一条 curl 回答只能说明一个请求走过推理，不能证明多节点就绪、输出质量或负载下的性能。

修改声称提速时，用第 14 章第 7 步的记录补上确切请求集、输入输出长度分布、seed 和逐次波动。真实 benchmark 没给出这些字段前，继续留白。

### 接下来

第 16 章第 6 步把这份记录复用为服务修改的 PR 附件。本章接下来转向 slime 怎样把回答、训练和新权重连成一轮循环。

来源：[zero-to-sglang 第 0 部分第 0.2 章：部署你的第一个 SGLang 服务](https://zero-to-sglang.datawhale.cc/ch/part0/Part0-%E9%83%A8%E7%BD%B2%E4%BD%A0%E7%9A%84%E7%AC%AC%E4%B8%80%E4%B8%AASGLang%E6%9C%8D%E5%8A%A1.html) 的启动与首次请求；[第 4 部分第 1 章：用 Cookbook 部署 SGLang](https://zero-to-sglang.datawhale.cc/ch/part4/%E7%AC%AC1%E7%AB%A0_%E7%94%A8Cookbook%E9%83%A8%E7%BD%B2SGLang.html) §§4–5。配置和固定 Dynamo commit 来自本章第 2–8 步。
