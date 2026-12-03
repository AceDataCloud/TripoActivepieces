# Tripo 3D for Activepieces

使用 Ace Data Cloud 的 Tripo 3D API，通过文本、单张图片或多视角创建模型，并用原任务 ID 或 Trace ID 查询结果。[API 合同](https://docs.acedata.cloud/openapi/tripo.json)

在自托管 Activepieces 0.94.0 或更高版本的 **Platform Admin → Catalogue → Pieces → Install Piece** 中，从 NPM Registry 安装 `@acedatacloud/piece-tripo` 0.1.1；也可以运行 `npm ci`、`npm test`、`npm pack` 后上传本地包。此作者包不代表已经进入 Activepieces 共享目录。

在应用中获取有 Tripo 权限的 API KEY，并在连接中只填写密钥本身。若设置了 Allowed APIs，需要允许 `/tripo/generations` 与 `/tripo/tasks`。生成可能产生费用，请先核对余额和当前价格。

导入 [示例流程](examples/tripo-quickstart.json)，在两个节点选择连接。多视角输入是按前、左、后、右顺序排列的 2–4 项 JSON 数组，元素为公开 HTTPS 图片 URL 或 `null`，必须有正面和至少另一个视角。

生成节点只提交一次，并返回 `task_id`；请关闭 **Retry on Failure**。查询节点使用同一任务 ID，也可查询原 Trace ID。即使已有预览，任务没有完成时间时仍为等待中；未完成时只重复查询，成功后读取模型、预览及格式。超时或 429 不会自动重试，请先检查原请求记录再决定是否重试。本插件不自行抓取输入 URL。请只使用有权处理的素材。
