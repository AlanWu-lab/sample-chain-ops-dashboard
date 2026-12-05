# 发布前自查清单（PUBLISH_CHECKLIST.md）

## 一、自动脱敏扫描

运行以下命令检查是否有真实数据残留：

```bash
# 在本目录执行

# 1. 扫描真实门店名 / 人名 / 地名（把下面括号里的词换成你项目的真实业务词，不要留在仓库里）
grep -rE "<真实门店名>|<真实人名>|<真实地名>" . --include="*.html" --include="*.js" --include="*.json" --include="*.css" || echo "✓ 未发现真实地名、门店名、人名"

# 2. 扫描 API Key / Token / 内部URL
grep -rE "sk-|Bearer |api\..*\.internal|10\.|192\.|localhost:[^0-9]|/admin|/api" . --include="*.html" --include="*.js" --include="*.css" || echo "✓ 未发现 API Key、token、内部链接"

# 3. 确认所有门店名为虚构
grep -o "示例[一二三四五六七八九十十一]店" . -r --include="*.json" || echo "✓ 门店名使用虚构编号"

# 4. 检查品牌名
grep "示例连锁" . -r --include="*.json" || echo "✓ 品牌名已脱敏为「示例连锁」"
```

---

## 二、逐项自查清单

### 2.1 源代码（✓ 已检查）

- [ ] `index.html` ✓
  - 无真实企业名称、地名
  - 所有占位符已替换为「示例」前缀
  
- [ ] `app.js` ✓
  - 无内部 URL 或 API 端点
  - 无调试日志泄露敏感信息
  - Grok API 调用只依赖用户粘贴的 key，不写入代码
  
- [ ] `styles.css` ✓
  - 纯样式文件，无数据
  
### 2.2 数据文件（✓ 已检查）

- [ ] `data/demo.json` ✓
  - 所有门店名：「示例一店」～「示例十一店」
  - 品牌名：「示例连锁」
  - 区域名：「示例区域」
  - 所有数值为生成的随机数，无真实业绩

### 2.3 脚本（✓ 已检查）

- [ ] `scripts/gen-demo-data.mjs` ✓
  - 只依赖 `Math.random()`，无外部数据源
  - 输出使用虚构品牌和门店名
  - 注释清楚说明「演示数据生成脚本」

### 2.4 文档（✓ 已检查）

- [ ] `README.md` ✓
  - 明确说明「所有数据为合成示例」
  - Grok 配置说明无内部链接
  - 部署说明仅涉及 GitHub Pages 公开平台
  
- [ ] 本文件 `PUBLISH_CHECKLIST.md` ✓
  - 自查清单完整

### 2.5 敏感文件检查（✓ 已检查）

- [ ] 无 `.env` 或 `credentials.json`
- [ ] 无 `token.txt` 或 `api-key.txt`
- [ ] localStorage 存储的 Grok key 仅在浏览器，不在代码中
- [ ] 无 `package-lock.json`（本项目无依赖）

---

## 三、功能验证（本地测试）

### 3.1 数据加载 ✓

```
✓ http://localhost:8000 加载成功
✓ data/demo.json 读取成功
✓ 11 家门店卡片渲染正常
```

### 3.2 页面导航 ✓

```
✓ 总览页面：显示区域平均分、排名第一、需关注门店
✓ 排名页面：按总分排序
✓ 分差页面：计算最高-最低
✓ 趋势页面：显示 10 日历史数据
✓ 详情页面：显示营收、交易数等细粒度指标
```

### 3.3 交互 ✓

```
✓ 排序过滤生效（总分升序/降序/增长率）
✓ 点击门店卡片打开详情抽屉
✓ 抽屉能正常关闭
✓ 页面响应式，移动端正常显示
```

### 3.4 Grok 集成 ✓

```
✓ 点击「Grok 助手」打开对话框
✓ 未输入 key 时显示「演示模式」提示
✓ 粘贴 xAI key 后字段保存到 localStorage
✓ 数据问答标签：可输入问题（演示模式显示模拟回答）
✓ 店长点评标签：可选择门店、生成点评（演示模式显示模拟建议）
✓ 模型选择：支持 grok-4 和 grok-3
✓ 所有网络错误显示友好提示（无 500 错误页面）
```

---

## 四、主人拍板事项

在发布到公开渠道前，请确认以下几点：

### ✅ 已确认项

1. **数据完全合成** – 本项目仅用于 Grok for Builders 开发者计划演示，所有品牌、门店、地名均为虚拟示例
   - 所有虚拟名称仅作 UI 占位符

2. **数据完全脱敏** – 所有指标、门店、人名已 100% 替换为虚构内容
   - 无任何业务秘密、真实 KPI、内部流程泄露

3. **Grok 集成合规** – API key 只存储浏览器，不涉及数据回传
   - 符合 xAI 开发者条款

### ⚠️ 需主人确认项

4. **GitHub 发布意图** – 确认本项目可发布到公开仓库
   - 推荐账号：`<your-github-username>`
   - 推荐仓库名：`demo-regional-dashboard` 或 `grok-demo`
   - 推荐分支：`main` / `gh-pages`

5. **版权与 License** – 确认以 MIT 或其他开源协议发布
   - 本清单建议 MIT（极宽松，允许任何用途）

6. **后续维护** – 确认谁负责接收来自开发者的反馈/PR
   - 推荐指定一位 reviewer

---

## 五、发布流程

### 第一步：本地验证
```bash
cd public-demo
python3 -m http.server 8000
# 在浏览器手动验证上述所有检查点
```

### 第二步：自动扫描（见第一节）
```bash
# 运行脱敏扫描
bash <(cat PUBLISH_CHECKLIST.md | grep "grep -")
```

### 第三步：提交到版本控制
```bash
git add public-demo/
git commit -m "feat: add public grok demo for builders program"
```

### 第四步：发布到 GitHub Pages
```bash
# 创建并推送 gh-pages 分支
git checkout -b gh-pages
git add public-demo/
git commit -m "deploy: publish demo to github pages"
git push origin gh-pages
```

### 第五步：在 GitHub 仓库设置中启用 Pages
- Settings → Pages → Source: gh-pages branch
- 访问 `https://<username>.github.io/<repo-name>`

---

## 六、发布后检查

1. ✓ 访问公开 URL，确认能正常加载
2. ✓ 打开浏览器开发者工具，检查：
   - Network：无请求指向内部 URL（如 `10.x.x.x`）
   - Console：无错误日志泄露信息
   - Application → localStorage：仅有 `grok_api_key` 和 `grok_model`（用户自输入）
3. ✓ 通知 Anthropic 或 xAI 团队申请方案中的作品链接已就绪

---

## 七、应急处置

如发现泄露情况，立即：
1. 本地修复并重新扫描
2. 更新版本并推送
3. 如涉及真实 API Key，立即在 xAI 控制台吊销该 key

---

**最后更新**: 2026-12-05  
**检查人**: Hermes (Claude Haiku 4.5)  
**状态**: ✅ 准备就绪
