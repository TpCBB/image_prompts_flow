<div align="center">
  <img src="docs/images/app-icon.png" width="112" alt="AI Image Prompts 图标">
  <h1>AI Image Prompts</h1>
  <p><strong>按图找词，一键复制；好提示词不再散落各处。</strong></p>
  <p>基于 Next.js 15、Supabase 与 Cloudflare 构建的 AI 图像与功能性提示词精选库。</p>

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-blue?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers_Assets-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

  <p><a href="https://image-prompt-flow.vercel.app"><strong>在线访问 AI Image Prompts ↗</strong></a> · <a href="#功能">功能介绍</a> · <a href="#架构设计">架构设计</a> · <a href="#数据流">数据流</a> · <a href="#本地运行与验证">本地运行</a></p>

  <a href="https://image-prompt-flow.vercel.app"><img src="docs/images/project-screenshot.png" alt="AI Image Prompts 产品预览：提示词画廊主界面" width="100%"></a>
</div>

看到惊艳的 AI 生成图，却找不到当初使用的精准提示词；收藏了一堆 Prompt，散落在聊天记录、备忘录和书签里，既无法按风格直观检索，也缺少效果图参考？AI Image Prompts 把效果预览图、正文提示词、中英双语、分类标签和原始作者/来源放在一起，方便在瀑布流画廊中按视觉效果快速定位心仪风格，一键复制使用。

图库数据对访客只读；站内生图使用访客自己的 API，不写入图库；数据录入与图片上传由独立工具及受权管理接口维护，不向公开前端开放直接数据库写入权限。

## 功能

- **图文对齐，按图找词** — 瀑布流画廊直观浏览，预览图与提示词正文直接对照，无需盲猜效果。
- **中英双语，一键切换** — 支持图像 Prompt 与功能性 Prompt 双语对照与切换，适配不同模型语言偏好。
- **多维分类与标签检索** — 支持按关键词全文搜索，提供 3D/角色、创意、插画、摄影、生活等大类与 40+ 细分标签快速筛选。
- **全链路 URL 状态同步** — 搜索词、分类、标签、翻页及当前查看的提示词弹窗均实时同步至网址参数，支持直接分享链接、浏览器前进后退与刷新恢复。
- **即用型动作与来源追溯** — 详情弹窗提供一键复制完整提示词，支持直达 Grok / Gemini 等生成工具，并附带原作者与来源出处。
- **双级尺寸与极致加载** — 列表按需加载 WebP 缩略图（480px / 960px），详情展示高清原图；结合数据库去重视图与多级内存缓存，保证流畅浏览体验。

### 在站内用提示词生成图片

从顶部「提示词生图」自由创作，或在图片提示词详情点击「用此提示词生成」。可以先编辑文字，再手动生成；图库预览图不会自动发送。可在左栏多选或分次拖入最多 6 张参考图（PNG、JPEG、WebP，每张最大 8 MB），可逐张移除。超过上限时整批不添加，保留已选图片。点击生成才会将原图与提示词发给所选服务商。OpenAI 兼容接口需要支持 `/images/edits`；不支持时不会自动降级或重复扣费。

首次打开，在 **API 设置** 选择 OpenAI、Gemini、Seedream 或 OpenAI 兼容服务，填写包含版本路径的 Base URL、图片模型名及自己的 API Key。例如本机兼容服务可填 `http://127.0.0.1:8317/v1`，模型名以该服务实际提供的为准。保存设置不会调用模型。「测试连接并拉取模型」只读取服务商的模型目录，按接口返回的顺序展示全部模型 ID，不按名称猜测能力，不补充默认模型；返回空目录就显示 0 个。目录可读不代表有权出图或编辑参考图。「测试出图」会用固定提示词实际生成 1 张图，可能计费，不会发送当前提示词或参考图。

- 浏览器直接向所选服务发请求，没有本站转发。服务须允许站点来源跨域访问（CORS），开放 `POST`、`Content-Type` 及对应的鉴权请求头。远程服务须使用 HTTPS；回环地址指**访客自己的设备**，浏览器也可能要求本地网络访问许可。
- API Key 只存当前标签页的 `sessionStorage`，可在 API 设置中清除，不需要给网站配置公用密钥。生成使用个人额度；超时或停止等待后不会自动重试。
- 工作台左侧编辑提示词、选择风格，中央预览，右侧配置和生成。默认发送原提示词；选择其他风格才会追加风格描述。本次工作台保留最近 6 张结果，可切换预览或清空；退出前请保存需要的图片。
- 不配置 API 也可以「复制最终提示词」：复制内容与生成时使用的文字和风格一致。草稿按当前标签页、模板和语言独立保存，可主动丢弃；密钥、参考图和生成结果不写入草稿。图库收藏只存当前浏览器，无需登录。
- 在生成记录里选好图片，点预览旁的 **保存原图**。下载受限时用「打开原图」，手机长按、电脑右键另存为。网页能确认发起下载，不能确认系统已经保存；退出或清空前请检查下载记录。

<details>
<summary><strong>查看界面详情与移动端截图</strong></summary>

### 提示词详情弹窗

![AI Image Prompts 提示词详情弹窗](docs/images/modal-screenshot.png)

详情弹窗展示高清大图、双语对照、完整提示词、作者出处与直达 AI 工具按钮。

### 移动端适配

<img src="docs/images/mobile-screenshot.png" alt="移动端响应式布局" width="340">

针对移动端深度优化，保留完整的分类筛选、关键词搜索与紧凑瀑布流卡片体验。

</details>

## 架构设计

- **Vercel：网站与接口** — 承载 Next.js 15 App Router 服务端渲染（SSR）与 `/api/*` 路由，负责接收浏览请求、处理内存缓存并向浏览器返回首屏 HTML 或结构化 JSON。
- **Supabase PostgreSQL：提示词与元数据** — 存储中英文标题、正文、作者、来源链接、分类、标签和预览图相对路径。通过 `gallery_prompts` 视图实现图片自动去重，`gallery_filter_metadata` 函数单次统计全部分类与标签数量。
- **Cloudflare Workers Static Assets：图片文件** — 保存原图及预先生成的 WebP 缩略图，通过独立图片域名直接向浏览器分发，不经过 Vercel 服务器中转，节省带宽与算力。
- **Upstash Redis：访问限流计数** — 通过 Vercel Marketplace 接入，服务端通过 REST API 记录全局、访客、搜索与写入的短期频次配额，防止恶意高频抓取。

## 数据流

```mermaid
flowchart TD
    Browser["浏览器"]
    Web["Vercel · Next.js<br/>页面渲染 / API"]
    Redis["Upstash Redis<br/>短期访问计数"]
    Cache["服务实例内存缓存<br/>列表与筛选结果"]
    DB["Supabase · PostgreSQL<br/>提示词 / 分类 / 标签 / 图片路径"]
    Images["Cloudflare Workers Static Assets<br/>原图 / WebP 缩略图"]

    Browser -->|"打开页面 / 搜索 / 筛选 / 翻页"| Web
    Web <-->|"检查并累加访问额度"| Redis
    Web <-->|"读取或写入查询缓存"| Cache
    Web -->|"缓存未命中时查询"| DB
    DB -->|"返回内容、图片路径与分页统计"| Web
    Web -->|"首屏 HTML / 后续 JSON"| Browser
    Browser -->|"按图片地址请求文件"| Images
    Images -->|"返回缩略图或原图"| Browser
```

### 浏览一条提示词

1. **访问限流**：用户打开网站，请求先经过 `middleware.ts` 访问限流。首页由 Next.js 在服务端读取列表、分类和标签，再渲染首屏。
2. **多级查询**：用户搜索、筛选或翻页时，浏览器请求本站 API；服务端命中内存缓存则直接复用，否则查询 Supabase 数据库完成去重、筛选、排序、分页及统计。
3. **直连分发**：返回的数据包含提示词正文与 `preview` 图片路径。前端将相对路径与 `NEXT_PUBLIC_IMAGE_BASE_URL` 拼接，直接向 Cloudflare 图片服务请求静态资源，不消耗 Vercel 流量。
4. **按需加载**：列表优先加载适合屏幕宽度的 WebP 缩略图，详情弹窗加载原图；加载失败时平滑回退。

列表查询成功后在服务实例内缓存 60 秒，分类和标签统计缓存 5 分钟；同一实例的相同并发查询会合并。Redis 用于跨实例共享访问额度。

### 内容进入系统

文字和图片分别维护：

- **文字内容**：数据导入，或经管理令牌授权的新增、修改、删除接口写入 Supabase 的 `prompts` 表。
- **图片文件**：在本地准备原图，生成 480 / 960 像素 WebP 缩略图及尺寸清单，再发布到 Cloudflare Workers Static Assets。
- **文字与图片关联**：`prompts.preview` 保存相对图片路径（如 `business_portrait.jpg`），浏览器按路径直接向 CDN 获取，数据库不存储图片二进制文件。

## 服务端与浏览器的安全边界

- **数据读取权限隔离**：浏览器仅通过 Next.js 页面与受限 API 获取内容。Supabase 管理密钥和接口管理令牌仅在服务端安全使用；数据库迁移已撤销匿名角色（`anon`）对内容表及图库视图的直接读取权限。
- **频次与防刷控制**：正式环境使用共享 Redis 限流，超额返回 429 和重试等待时间；限流服务异常时安全降级返回 503，防止数据库被击穿。
- **环境隔离**：正式环境与预览环境（Preview）使用独立的数据库配置与图片服务域名，避免预览站访问或修改生产资源。

## 本地运行与验证

### 环境要求

- Node.js 18.18+ 或 20+
- npm 或 pnpm

### 新手 5 分钟完整跑通指引

如果你是从零搭建这个瀑布流画廊，按以下步骤即可在本地完整运行并录入自己的图片与提示词：

#### 1. 克隆项目与安装依赖

```bash
git clone https://github.com/TpCBB/image_prompts_flow.git
cd image_prompts_flow
npm install
```

#### 2. 初始化 Supabase 数据库

本项目使用免费的 Supabase PostgreSQL 存储提示词与标签。

1. 在 [Supabase](https://supabase.com/) 注册并新建一个项目。
2. 进入控制台左侧 **SQL Editor**：
   - 先执行 [`supabase/schema.sql`](supabase/schema.sql) 创建基础表结构。
   - 再执行 [`supabase/migrations/20261110121918_gallery_queries.sql`](supabase/migrations/20261110121918_gallery_queries.sql) 创建瀑布流去重视图和统计函数。
3. 进入 **Project Settings -> API**，复制你的 `Project URL` 和 `service_role` 密钥。

#### 3. 配置本地环境变量

复制环境模版：

```bash
cp .env.local.example .env.local
```

在 `.env.local` 中填入刚才获取的凭证（本地开发无需配置 Redis 和云存储，系统会自动走本地内存模式）：

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

#### 4. 准备图片与测试数据（二选一）

##### 方式 A：1 秒快速见效（在 Supabase 直接运行 SQL，无需准备本地图片）

直接进入 Supabase 的 **SQL Editor**，运行以下测试数据脚本，即可立刻生成分类与网络示例卡片：

```sql
-- 插入测试分类
INSERT INTO public.categories (name, name_en, prompt_type) VALUES ('创意', 'Creative', 'image');

-- 插入一条测试提示词（使用网络图片）
INSERT INTO public.prompts (title, prompt, author, category, tags, preview, prompt_type)
VALUES (
  '未来赛博猫咪',
  '一只未来赛博朋克风格的发光小猫，霓虹灯光，高清细节，赛博都市背景',
  'AI Explorer',
  '创意',
  ARRAY['3D', '插画'],
  'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=800',
  'image'
);
```

##### 方式 B：使用自己的本地图片

1. 将原图放入 `local_data/image-assets/`（如 `cat.jpg`）。
2. 在终端运行缩略图生成脚本：

```bash
npm run images:prepare
```

脚本会自动生成 480px / 960px WebP 缩略图并更新 `src/lib/image-manifest.json`。

3. 在 Supabase 的 `prompts` 表插入记录，`preview` 填入文件名 `cat.jpg` 即可。

#### 5. 启动开发服务器

```bash
npm run dev
```

在浏览器打开 [http://localhost:3000](http://localhost:3000)，即可看到自适应 1~4 列的响应式瀑布流、分类筛选与弹窗详情。

### 代码检查与测试

```bash
# 运行单元测试与集成测试
npm test

# 执行 TypeScript 类型检查
npm run typecheck

# 执行 ESLint 静态代码检查
npm run lint

# 一键运行完整验证（检查 + 类型 + 测试）
npm run check
```

## 代码入口

- [首页与首屏数据](src/app/page.tsx)
- [提示词接口](src/app/api/prompts/route.ts) 与 [详情接口](src/app/api/prompts/[id]/route.ts)
- [数据查询与缓存](src/lib/data.ts)、[分类标签统计](src/lib/filter-data.ts)
- [访问限流入口](src/middleware.ts) 与 [Redis 计数实现](src/lib/rate-limit.ts)
- [数据库表结构](supabase/schema.sql) 与 [数据迁移](supabase/migrations/)
- [图片地址配置](src/lib/config.ts) 与 [缩略图预处理脚本](scripts/prepare-images.mjs)

详细维护手册参见：
- [数据库查询与视图去重](docs/database-queries.md)
- [图片静态托管与同步](docs/image-storage.md)
- [访问保护与防刷配置](docs/abuse-protection.md)
- [环境隔离规范](docs/environment-isolation.md)

## 许可证

[MIT](LICENSE)
