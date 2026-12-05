# 示例连锁 · 区域经营仪表盘

**Ask the dashboard a question — the dashboard changes itself.**

An open-source demo where Grok doesn't answer in a chat bubble: it returns a structured action list (navigate / filter / sort / highlight / chart) and the UI executes it live, step by step, in front of you. Static site, no backend, no build step; the API key never leaves the visitor's browser. All data is synthetic.

一个开源演示项目：让 Grok 不只是回答文字，而是返回结构化指令、**直接操控仪表盘**（切视图、筛选、排序、高亮、画图），并逐条展示它做了什么。纯静态、无后端，Key 只留在访客浏览器里，数据全部为合成示例。

> Try it without a key — the three example buttons run a local rule simulator labelled "演示模式". Add your own xAI key to drive it with real Grok.

## 解决什么问题

- **区域经营数据可视化**：让连锁品牌店长和区域经理快速掌握门店业绩全貌
- **自然语言数据查询**：无需学习专业查询语言，用日常提问方式获取数据洞察（需 Grok API）
- **Grok 驱动的界面操控**：直接用自然语言命令 AI 操作仪表盘（✨ 核心卖点）
- **AI 辅助决策**：自动生成个性化的店长点评和改进建议
- **完全开源可部署**：纯静态站点，无后端依赖，可直接发布到 GitHub Pages

## 截图

| 总览 | 排名 |
|---|---|
| ![总览](screenshots/01-overview.png) | ![排名](screenshots/02-ranking.png) |

| 分差 | Grok 助手 |
|---|---|
| ![分差](screenshots/03-difference.png) | ![Grok 助手](screenshots/05-grok.png) |

**Grok 直接操控界面**（点示例问题，模型返回结构化指令，界面真的会变）：

![AI 操作界面](screenshots/06-ai-command.png)

![AI 生成图表](screenshots/07-ai-chart.png)

## 功能清单

✅ **5 大核心页面**
- 总览：关键指标和门店概览
- 排名：所有门店按总分排序
- 分差：门店间的性能差异分析
- 趋势：10 日历史数据走势
- 详情：交易数、营收、满意度等细粒度指标

✅ **交互能力**
- 页面切换与排序筛选
- 点击门店查看详情抽屉
- 实时数据搜索（模拟 + 真实 Grok 集成）

✅ **Grok AI 集成**（本项目亮点）
- **AI 操作界面**：输入自然语言 → Grok 解析 → 仪表盘自动操作（切视图、筛选、排序、高亮、画图）
- 数据问答：基于演示数据提问，Grok 实时分析并回答
- 店长点评：一键为选定门店生成点评建议

✅ **完全脱敏**
- 所有数据为生成的虚拟品牌、门店和指标
- 无任何真实姓名、地区、商业信息
- 可公开发布

## Grok 驱动界面使用说明

### 什么是 AI 操作界面

用户在提问框输入自然语言（如「把分差低于 -10 的门店挑出来排序」），仪表盘会：
1. 调用 Grok 解析指令
2. 返回结构化 JSON：指令列表（切视图、筛选、排序、高亮、画图）
3. 前端逐条执行，显示操作日志和动画
4. 侧边显示 AI 的中文解释

### 指令协议 JSON 格式

```json
{
  "say": "一句话中文解释",
  "actions": [
    {"type": "navigate", "view": "overview|ranking|difference|trend|detail"},
    {"type": "filter", "field": "gap|score|growth", "op": "lt|lte|gt|gte|eq", "value": -10},
    {"type": "sort", "field": "score|gap|growth", "dir": "asc|desc"},
    {"type": "highlight", "stores": ["示例一店", "示例六店"]},
    {"type": "chart", "kind": "bar|line", "field": "gap|score|growth"}
  ]
}
```

### 示例用法

| 自然语言输入 | AI 操作 |
|---|---|
| 「分差低于 -10 的门店挑出来排序」 | navigate(difference) → filter(gap < -10) → sort(score, desc) |
| 「排名前三名」 | navigate(ranking) → sort(score, desc) → highlight([top3 stores]) |
| 「增长最快的三家画图」 | navigate(trend) → sort(growth, desc) → chart(bar, growth) |

### 时序图

```mermaid
sequenceDiagram
  participant User
  participant Frontend
  participant Grok as Grok API
  participant Dashboard
  
  User->>Frontend: 输入自然语言指令
  Frontend->>Frontend: 检查 API Key
  alt 有 Key
    Frontend->>Grok: 发送指令 + 系统 Prompt
    Grok->>Grok: 生成 JSON
    Grok-->>Frontend: 返回 JSON（可含 ```json 代码块）
    Frontend->>Frontend: 提取、解析 JSON
  else 无 Key（演示模式）
    Frontend->>Frontend: 本地规则生成 actions
  end
  
  Frontend->>Frontend: 逐条执行 actions
  Frontend->>Dashboard: 1. navigate → 切视图
  Frontend->>Dashboard: 2. filter → 筛选数据
  Frontend->>Dashboard: 3. sort → 重排序
  Frontend->>Dashboard: 4. highlight → 高亮门店
  Frontend->>Dashboard: 5. chart → 渲染图表
  
  Frontend->>Frontend: 显示操作日志（带动画）
  Frontend->>User: 侧边显示 AI 的解释
  User->>User: 看到界面实时变化
```

### 稳定性保证

- ✅ 模型返回带 ```json 代码块 → 自动提取 JSON
- ✅ JSON 非法 → 显示错误提示，回退纯文本
- ✅ 网络失败/401/429 → 明确中文错误提示
- ✅ 无 API Key → 进演示模式，本地规则模拟，标注「演示模式」
- ✅ Key 只存 localStorage，代码无硬编码 key

## 本地运行

### 快速开始

1. 克隆或下载本仓库
2. 进入项目目录：`cd publish-repo`
3. 启动本地服务器：
   ```bash
   # Python 3
   python3 -m http.server 8000
   
   # 或 Node.js
   npx http-server .
   
   # 或 PHP
   php -S localhost:8000
   ```
4. 在浏览器打开 `http://localhost:8000`

### 生成新的演示数据

```bash
node scripts/gen-demo-data.mjs > data/demo.json
```

脚本会生成 11 家虚拟门店的完整数据集，包含得分、增长率、交易数、满意度等指标。

## Grok 集成说明

### 什么是 Grok

[Grok](https://grok.com) 是 xAI 开发的高性能大模型，支持实时数据访问和复杂推理。

### 如何启用 Grok 功能

1. **申请 xAI API Key**
   - 访问 [xAI 开发平台](https://console.x.ai)
   - 创建项目并生成 API Key

2. **在仪表盘中配置**
   - 点击右上角「Grok 助手 ✨」按钮
   - 在「API Key」字段粘贴你的 xAI key
   - Key 只存储在浏览器本地存储（localStorage），不会上传

3. **使用功能**
   - **AI 操作界面**：点击示例问题或输入自然语言，Grok 直接操控仪表盘
   - **数据问答**：输入关于演示数据的问题，Grok 实时回答
   - **店长点评**：选择门店后生成个性化建议

### 演示模式

未设置 API Key 时，仪表盘以演示模式运行，使用本地规则模拟 AI 操作（已标注「演示模式」）。

### API 成本

- Grok API 按 token 计费
- 本演示查询通常消耗 100-500 token
- 详见 [xAI 定价](https://console.x.ai/pricing)

## 架构

```mermaid
graph LR
  Browser["🌐 浏览器"]
  HTML["📄 index.html"]
  CSS["🎨 styles.css"]
  JS["⚙️ app.js"]
  Data["📊 data/demo.json"]
  Grok["🤖 Grok API"]
  LocalStorage["💾 localStorage"]
  
  Browser -->|加载| HTML
  Browser -->|样式| CSS
  Browser -->|逻辑| JS
  JS -->|读取| Data
  JS -->|存储 Key| LocalStorage
  JS -->|调用| Grok
  Grok -->|回复| Browser
```

**核心流程**
1. 用户在浏览器打开静态 HTML
2. JavaScript 加载 `data/demo.json` 渲染仪表盘
3. 用户粘贴 xAI API Key（仅存储本地）
4. AI 操作：用户输入指令 → Grok 解析 → 返回 JSON → 前端执行
5. 其他功能：提问、点评等触发 Grok 流式调用

## 文件结构

```
publish-repo/
├── index.html              # 主 HTML（含 AI 操作界面 + Grok 助手）
├── app.js                  # 核心应用（约 900 行，含 JSON 解析 + 操作执行 + 原生图表）
├── styles.css              # 响应式样式（深红 #c0392b 主题）
├── data/
│   └── demo.json           # 生成的演示数据（11 门店 × 7 指标）
├── scripts/
│   └── gen-demo-data.mjs   # Node.js 数据生成脚本
├── screenshots/            # 功能截图
└── README.md               # 本文件
```

## 数据说明

### 生成逻辑

所有数据由 `scripts/gen-demo-data.mjs` 生成：

- **品牌名**：「示例连锁」（虚构）
- **门店名**：「示例一店」～「示例十一店」（虚构中文编号）
- **总分**：0-100，基础 78 分 ± 随机方差
- **增长率**：-15% ～ +15%，模拟周期对比
- **满意度**：0-100，客户评价模拟
- **营收、交易数**：符合连锁门店现实范围的随机数

### 数据特征

✓ 完全合成，无真实业务信息  
✓ 分布合理，满足数据分析演示需求  
✓ 可重现，脚本提交版本控制  
✓ 易修改，调整脚本参数可生成不同场景

## 部署到 GitHub Pages

1. 创建 GitHub 仓库 `my-dashboard`
2. 将 `publish-repo/` 目录内容推送到 `gh-pages` 分支
   ```bash
   git checkout -b gh-pages
   git add .
   git commit -m "AI-powered dashboard"
   git push origin gh-pages
   ```
3. 在 GitHub 仓库设置中启用 Pages，选择 `gh-pages` 分支
4. 访问 `https://yourusername.github.io/my-dashboard`

## 安全性

🔒 **API Key 安全**
- 粘贴的 xAI Key 仅存储在浏览器 localStorage
- 不写入源码或提交到版本控制
- 每次刷新需重新输入（可选「记住」）
- 推荐为演示用途创建一个低配额的 API Key

🔒 **数据隐私**
- 所有数据在本地浏览器处理
- 不涉及个人信息
- 完全可在离线环境运行（除 Grok 功能外）

## 技术栈

- **前端框架**：纯 JavaScript（无依赖）
- **样式**：原生 CSS3（响应式、Dark Mode Ready）
- **数据**：静态 JSON + localStorage
- **API**：Grok REST（JSON 模式 + 流式）

## 浏览器兼容性

✅ Chrome / Edge 90+  
✅ Firefox 88+  
✅ Safari 14+  
✅ 移动浏览器（iOS Safari、Android Chrome）

## 自定义与扩展

### 修改品牌配色

编辑 `styles.css`，替换 CSS 变量：
```css
:root {
  --brand: #c0392b;           /* 改为你的品牌色 */
  --brand-dark: #a33025;
  --brand-soft: #faefee;
  /* ... */
}
```

### 增加门店或指标

编辑 `scripts/gen-demo-data.mjs`，调整数组大小和指标逻辑，重新生成数据：
```bash
node scripts/gen-demo-data.mjs > data/demo.json
```

### 对接真实 API

修改 `app.js` 中的 `loadData()` 方法，改为调用真实后端接口：
```javascript
const response = await fetch('/api/dashboard');
this.data = await response.json();
```

### 增加新操作指令

在 `app.js` 中的 `executeActions()` 方法添加新的 `action.type` 分支：
```javascript
case 'custom':
  // 你的自定义逻辑
  break;
```

## License

MIT License — 自由使用、修改和分发

---

## 相关资源

- 📚 [Grok 文档](https://docs.x.ai)
- 🎨 [设计参考](https://www.figma.com)
- 🧪 [可访问性检查](https://www.w3.org/WAI/test-evaluate)

---

**English Summary**

**Demo Dashboard for Regional Chain Operations** – A lightweight, open-source static site showcasing data analytics and Grok AI integration. Features 5 business pages (overview, ranking, variance, trends, details), native interactions, and real-time AI insights powered by xAI's Grok model. **Core differentiator: Grok-powered interface** where users control the dashboard via natural language. 100% synthetic data, zero backend, deploy-ready for GitHub Pages.

