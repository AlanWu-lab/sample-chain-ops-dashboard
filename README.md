# 示例连锁 · 区域经营仪表盘

一个展示数据分析与 AI 集成的开源演示项目，集成 Grok 大模型实现自然语言数据查询与店长点评生成。

## 解决什么问题

- **区域经营数据可视化**：让连锁品牌店长和区域经理快速掌握门店业绩全貌
- **自然语言数据查询**：无需学习专业查询语言，用日常提问方式获取数据洞察（需 Grok API）
- **AI 辅助决策**：自动生成个性化的店长点评和改进建议
- **完全开源可部署**：纯静态站点，无后端依赖，可直接发布到 GitHub Pages

## 截图

| 总览 | 排名 |
|---|---|
| ![总览](screenshots/01-overview.png) | ![排名](screenshots/02-ranking.png) |

| 分差 | Grok 助手 |
|---|---|
| ![分差](screenshots/03-difference.png) | ![Grok 助手](screenshots/05-grok.png) |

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
- 数据问答：基于演示数据提问，Grok 实时分析并回答
- 店长点评：一键为选定门店生成点评建议

✅ **完全脱敏**
- 所有数据为生成的虚拟品牌、门店和指标
- 无任何真实姓名、地区、商业信息
- 可公开发布

## 本地运行

### 快速开始

1. 克隆或下载本仓库
2. 进入项目目录：`cd public-demo`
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
   - **数据问答**：输入关于演示数据的问题，Grok 实时回答
   - **店长点评**：选择门店后生成个性化建议

### 演示模式

未设置 API Key 时，仪表盘以演示模式运行，显示预设的虚拟回答。这样无需申请 key 也能体验交互。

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
4. 提问时，JS 将数据摘要 + 问题发送到 Grok API
5. Grok 实时返回分析结果，前端流式显示

## 文件结构

```
public-demo/
├── index.html              # 主 HTML（7 个 UI 区块 + 2 个对话框）
├── app.js                  # 核心应用（约 550 行，含 Grok 流式集成）
├── styles.css              # 响应式样式（深红 #c0392b 主题）
├── data/
│   └── demo.json           # 生成的演示数据（11 门店 × 7 指标）
├── scripts/
│   └── gen-demo-data.mjs   # Node.js 数据生成脚本
├── .artifacts/             # 截图存储目录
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
2. 将 `public-demo/` 目录内容推送到 `gh-pages` 分支
   ```bash
   git checkout -b gh-pages
   git add public-demo/
   git commit -m "Public demo"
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
- **API**：Grok REST（流式 JSON）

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

## License

MIT License — 自由使用、修改和分发

---

## 相关资源

- 📚 [Grok 文档](https://docs.x.ai)
- 🎨 [设计参考](https://www.figma.com)
- 🧪 [可访问性检查](https://www.w3.org/WAI/test-evaluate)

---

**English Summary**

**Demo Dashboard for Regional Chain Operations** – A lightweight, open-source static site showcasing data analytics and Grok AI integration. Features 5 business pages (overview, ranking, variance, trends, details), native interactions, and real-time AI insights powered by xAI's Grok model. 100% synthetic data, zero backend, deploy-ready for GitHub Pages.
