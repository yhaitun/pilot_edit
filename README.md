# EditPilot

EditPilot 是一款基于大模型的对话式图片编辑应用。它将图片上传、自然语言指令、局部蒙版编辑、版本管理和多格式导出整合到同一个工作台中，适用于商品图处理、人像优化、社媒物料制作以及常见的图像修饰场景。

## 功能

- 支持 PNG / JPEG / WebP 图片上传，默认限制为 10MB
- 支持基于自然语言的连续编辑，可在当前结果上继续追加调整
- 内置智能抠图、背景替换、杂物移除、局部重绘、商品图美化、人像优化、头像制作、社媒封面、扩图补边和调色增强等常用能力
- 提供局部编辑蒙版工具，支持画笔、橡皮擦、清空和笔触大小调整
- 提供结果图、原图、左右对比和滑杆对比等多种预览模式
- 提供编辑历史管理，支持版本缩略图、撤销、重做和历史版本回退
- 支持 PNG / JPEG / WebP 多格式导出
- API Key 仅在服务端读取，前端不直接接触密钥
- 支持通过 `OPENAI_BASE_URL` 接入 OpenAI 兼容服务
- 支持 mock 模式，便于无模型配置时进行本地演示
- 针对调色增强使用本地 Canvas 处理，减少不必要的模型调用
- 在生成式编辑前压缩大尺寸图片，降低模型处理耗时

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

## 速度优化策略

- 调色增强默认在浏览器本地完成，避免简单处理进入生成式模型链路。
- 图片提交到模型前会进行尺寸压缩，默认将长边控制在约 1536px。
- 文本规划默认关闭，减少每次生成前额外的模型请求。
- 服务端输出关键阶段日志，便于定位耗时来自文本规划、图片模型或中转服务。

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
