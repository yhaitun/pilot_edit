# EditPilot

一个对话式 AI P 图助手 MVP。用户上传图片后，可以用自然语言让 AI 完成抠图、换背景、去杂物、局部重绘、商品图美化、人像优化、头像制作、社媒封面、扩图补边和调色增强。

首屏就是图片编辑工作台，不是营销落地页。

## 功能

- 上传 PNG / JPEG / WebP 图片，默认最大 10MB
- 对话式图片编辑，支持基于当前结果继续修改
- 快捷工具：智能抠图、换背景、去杂物、局部重绘、商品图美化、人像优化、头像制作、社媒封面、扩图补边、调色增强
- 局部编辑 mask：画笔、橡皮擦、清空、画笔大小
- 图片对比：结果、原图、左右对比、滑杆对比
- 编辑历史：版本缩略图、撤销、重做、回退历史版本
- 导出 PNG / JPEG / WebP
- OpenAI API Key 只在服务端使用
- 支持 OpenAI 兼容中转站 `OPENAI_BASE_URL`
- 无 API Key 时自动 mock，方便本地演示
- 调色增强走本地 Canvas 快速处理，避免简单修图也等待图片生成模型
- 生成式编辑前会将大图压缩到合理尺寸，降低图片模型等待时间

## 技术栈

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- OpenAI Node SDK

## 目录结构

```text
app/
  api/config/route.ts
  api/images/edit/route.ts
  globals.css
  layout.tsx
  page.tsx
components/
  ChatPanel.tsx
  ExportPanel.tsx
  HistoryPanel.tsx
  ImageCanvas.tsx
  MaskPainter.tsx
  QuickTools.tsx
  StatusBar.tsx
  TopToolbar.tsx
  UploadPanel.tsx
lib/
  client/imageUtils.ts
  server/config.ts
  server/llmPlanner.ts
  server/openaiImage.ts
  server/promptBuilder.ts
  types.ts
```

## 环境变量

复制 `.env.example` 为 `.env.local`：

```bash
cp .env.example .env.local
```

配置示例：

```env
OPENAI_API_KEY=你的_API_Key
OPENAI_BASE_URL=https://你的中转站域名/v1
OPENAI_IMAGE_MODEL=gpt-image-1
OPENAI_TEXT_MODEL=gpt-4.1-mini
OPENAI_TEXT_API=chat
OPENAI_USE_TEXT_PLANNER=false
MOCK_IMAGE_EDIT=false
MAX_IMAGE_UPLOAD_MB=10
```

说明：

- `OPENAI_API_KEY`：只在服务端读取，前端不会读取、显示或泄露。
- `OPENAI_BASE_URL`：OpenAI 官方接口可留空；中转站通常需要填写到 `/v1`，例如 `https://example.com/v1`。
- `OPENAI_IMAGE_MODEL`：图片编辑模型。按你的供应商支持的模型名填写，例如 `gpt-image-1`、`gpt-image-v2` 等。
- `OPENAI_TEXT_MODEL`：文本规划模型，仅当 `OPENAI_USE_TEXT_PLANNER=true` 时使用。
- `OPENAI_TEXT_API`：文本规划接口，默认 `chat`，可选 `responses`。
- `OPENAI_USE_TEXT_PLANNER`：默认关闭。关闭时直接把用户指令发给图片编辑模型；开启时先用文本模型理解对话并改写 prompt。
- `MOCK_IMAGE_EDIT`：设为 `true` 时强制 mock。
- `MAX_IMAGE_UPLOAD_MB`：上传图片大小限制。

`.env.local` 已被 `.gitignore` 忽略，不要提交真实 Key。

## 启动

安装依赖：

```bash
npm install
```

启动开发服务：

```bash
npm run dev
```

打开：

```text
http://localhost:3000
```

类型检查：

```bash
npm run typecheck
```

Lint：

```bash
npm run lint
```

生产构建：

```bash
npm run build
```

## API

### `GET /api/config`

返回脱敏配置：

```json
{
  "imageModel": "gpt-image-1",
  "textModel": "gpt-4.1-mini",
  "useTextPlanner": false,
  "baseUrl": "https://example.com/v1",
  "hasApiKey": true,
  "mockMode": false
}
```

不会返回 `OPENAI_API_KEY`。

### `POST /api/config`

运行时更新配置，仅适合本地 MVP 或演示。配置保存在当前 Node 进程内存中，重启后会恢复 `.env.local`。

请求示例：

```json
{
  "baseUrl": "https://example.com/v1",
  "imageModel": "gpt-image-v2",
  "textModel": "gpt-4.1-mini",
  "mockMode": false
}
```

如果提交 `apiKey`，服务端只保存，不回传。

### `POST /api/images/edit`

`multipart/form-data`：

- `image`：当前要编辑的图片，必填
- `mask`：局部编辑 mask，可选
- `prompt`：用户输入，必填
- `tool`：快捷工具，可选
- `mode`：编辑模式
- `outputFormat`：`png | jpeg | webp`
- `aspectRatio`：`original | 1:1 | 4:5 | 16:9 | 9:16`
- `conversation`：最近对话上下文，可选

成功返回：

```json
{
  "success": true,
  "imageUrl": "data:image/png;base64,...",
  "prompt": "最终发送给模型的编辑 prompt",
  "userPrompt": "用户原始输入",
  "intent": "模型理解或处理说明",
  "mode": "object_remove",
  "model": "gpt-image-1",
  "textModel": "disabled",
  "mockMode": false,
  "createdAt": "2026-06-24T12:00:00.000Z"
}
```

失败返回：

```json
{
  "success": false,
  "error": "中转站返回 502，可能是上游不可用或不支持当前模型/接口。"
}
```

## 速度优化策略

- 调色增强使用本地 Canvas，不调用图片生成模型。
- 发送到图片模型前，会将大图压缩到长边 1536px 左右。
- 文本规划默认关闭，避免每次生成前多一次文本模型请求。
- 后端会输出阶段日志，方便判断慢在文本规划、图片模型还是中转站。

## 常见问题

### 为什么显示 mock？

没有配置 `OPENAI_API_KEY`，或 `MOCK_IMAGE_EDIT=true` 时会自动进入 mock。

### 为什么中转站一直失败？

检查：

- `OPENAI_BASE_URL` 是否带 `/v1`
- `OPENAI_IMAGE_MODEL` 是否是中转站支持的模型名
- 中转站是否支持 `/v1/images/edits`
- 中转站是否有额度或并发限制

### 为什么调色增强没有调用图片模型？

调色增强默认走本地 Canvas，是为了秒级响应。抠图、换背景、去杂物、局部重绘、商品图美化、人像优化、头像制作、社媒封面和扩图补边仍会调用图片模型。

### 如何开启文本大模型规划？

在 `.env.local` 中设置：

```env
OPENAI_USE_TEXT_PLANNER=true
```

开启后流程为：

```text
用户对话 -> 文本模型理解并改写 prompt -> 图片模型编辑
```

这会更智能，但也会更慢。

## 安全注意事项

- 不要提交 `.env.local`。
- 不要在前端代码中使用 `OPENAI_API_KEY`。
- 不要把密钥命名为 `NEXT_PUBLIC_*`。
- `/api/config` 只返回 `hasApiKey`，不会返回真实 Key。
- 当前 `POST /api/config` 仅适合本地 MVP，生产环境建议接入登录、权限校验和密钥管理。
