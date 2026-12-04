## 第 1 步 · 同一段历史，保存四份

**一句话。** 四张 GPU 各自保存全部四个请求，所以 4 GB 不同的 attention 历史占了 16 GB 实际 KV cache。

### 图上是什么

- TP 把同一层的工作分给多张 GPU，同一批请求会到达每张 GPU。
- KV cache 是留给后续 token 的 attention 历史。这个模型让每个 token 共用一份压缩历史，这套 TP 设置把它复制到每张 GPU。
- 动画每相给每张 GPU 加入同一个请求，所以 A、B、C、D 最终都出现四次。
- 每个请求在全模型的 KV 是构造的 1 GB。蓝格表示保存下来的副本，不是不同历史。

### 公式与符号

$$M_{physical}=R\times K\times G,\qquad M_{unique}=R\times K$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 不同请求的数量 | 构造的 A–D 四个请求 |
| $K$ | 一个请求在全模型的 KV 字节数 | 本例构造为 1 GB |
| $G$ | 每个请求的实际副本数 | 初版例中的四张 GPU |
| $M_{physical}$ | 所有 GPU 加起来的 KV 占用 | $R\times K\times G$ |
| $M_{unique}$ | 每个请求只算一次的 KV 占用 | $R\times K$ |

### 代入图上的数

$$M_{physical}=4\times1\ \mathrm{GB}\times4=16\ \mathrm{GB}$$

$$M_{unique}=4\times1\ \mathrm{GB}=4\ \mathrm{GB}$$

动画每相增加 4 GB 实际 KV，依次是 4、8、12、16 GB。末相的不同历史仍只有 4 GB。

### 范围

固定来源把这份共用压缩历史称为 MLA 的 latent entry。KV head 足够的模型可以分片保存这些 head，不必复制。16 GB 的账只针对这条初版 MLA 复制路径，不是所有模型或当前配置的通则。权重副本和临时缓冲区不在这笔只算 KV 的账里。

来源：`zero-to-sglang/course-material/ch/part3/第4章_横向扩展.md:36-80`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:26-58`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/models/deepseek_v2.py:325-465`。
