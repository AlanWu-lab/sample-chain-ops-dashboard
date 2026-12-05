/**
 * 区域经营仪表盘 - Grok 驱动版本
 * 核心功能：自然语言指令 → JSON 解析 → 界面操作
 */

class Dashboard {
  constructor() {
    this.data = null;
    this.originalData = null;
    this.currentView = 'overview';
    this.grokKey = localStorage.getItem('grok_api_key') || '';
    this.grokModel = localStorage.getItem('grok_model') || 'grok-4';
    this.chatHistory = [];
    this.currentFilters = { stores: null, field: null, op: null, value: null };
    this.currentSort = null;
    this.currentHighlight = [];
    this.commandMode = 'command'; // command or demo
    this.init();
  }

  async init() {
    await this.loadData();
    this.setupEventListeners();
    this.updateDemoModeBanner();
    this.render();
  }

  async loadData() {
    try {
      const response = await fetch('./data/demo.json');
      this.data = await response.json();
      this.originalData = JSON.parse(JSON.stringify(this.data));
    } catch (error) {
      console.error('Failed to load demo data:', error);
      this.showToast('无法加载演示数据', 'error');
    }
  }

  updateDemoModeBanner() {
    const banner = document.getElementById('demo-mode-banner');
    if (!this.grokKey) {
      banner.style.display = 'block';
    } else {
      banner.style.display = 'none';
    }
  }

  setupEventListeners() {
    // 导航
    document.querySelectorAll('[data-view]').forEach(nav => {
      nav.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchView(nav.dataset.view);
      });
      if (nav.dataset.view === this.currentView) {
        nav.classList.add('is-active');
      } else {
        nav.classList.remove('is-active');
      }
    });

    // Grok 助手
    document.getElementById('open-grok')?.addEventListener('click', () => {
      document.getElementById('grok-drawer').showModal();
    });

    // Grok 配置
    const keyInput = document.getElementById('grok-key');
    const modelSelect = document.getElementById('grok-model');
    if (keyInput && this.grokKey) keyInput.value = this.grokKey;
    if (modelSelect) modelSelect.value = this.grokModel;

    keyInput?.addEventListener('blur', () => {
      this.grokKey = keyInput.value.trim();
      if (this.grokKey) {
        localStorage.setItem('grok_api_key', this.grokKey);
        this.updateDemoModeBanner();
      } else {
        localStorage.removeItem('grok_api_key');
        this.updateDemoModeBanner();
      }
    });

    modelSelect?.addEventListener('change', () => {
      this.grokModel = modelSelect.value;
      localStorage.setItem('grok_model', this.grokModel);
    });

    // Grok 标签页
    document.querySelectorAll('.tab-button').forEach(btn => {
      btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
    });

    // AI 操作指令表单
    document.getElementById('command-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleCommand();
    });

    // 示例问题按钮
    document.querySelectorAll('.example-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('command-input').value = btn.dataset.example;
        this.handleCommand();
      });
    });

    // 重置按钮
    document.getElementById('reset-button')?.addEventListener('click', () => {
      this.resetDashboard();
    });

    // 查询表单
    document.getElementById('query-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleQuery();
    });

    // 点评生成
    document.getElementById('generate-review')?.addEventListener('click', () => {
      this.generateReview();
    });

    // 排序过滤
    document.getElementById('sort-filter')?.addEventListener('change', (e) => {
      this.sortStores(e.target.value);
      this.render();
    });

    // 关闭对话框
    document.querySelectorAll('[method="dialog"]').forEach(form => {
      form.addEventListener('submit', () => {
        form.closest('dialog')?.close();
      });
    });
  }

  switchView(viewName) {
    this.currentView = viewName;
    document.querySelectorAll('[data-view]').forEach(el => {
      el.classList.toggle('is-active', el.dataset.view === viewName);
    });
    document.getElementById('page-title').textContent = {
      overview: '总览',
      ranking: '排名',
      difference: '分差',
      trend: '趋势',
      details: '详情'
    }[viewName] || '总览';
    this.render();
  }

  switchTab(tabName) {
    document.querySelectorAll('.tab-button').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-content').forEach(tab => {
      tab.classList.toggle('is-active', tab.id === `tab-${tabName}`);
    });
    if (tabName === 'review') {
      this.populateStoreSelect();
    }
  }

  populateStoreSelect() {
    const select = document.getElementById('store-select');
    if (!select || select.children.length > 1) return;

    this.data.stores.forEach(store => {
      const option = document.createElement('option');
      option.value = store.id;
      option.textContent = store.name;
      select.appendChild(option);
    });
  }

  sortStores(criterion) {
    const stores = [...this.data.stores];
    switch (criterion) {
      case 'score-desc':
        stores.sort((a, b) => b.metrics.current.score - a.metrics.current.score);
        break;
      case 'score-asc':
        stores.sort((a, b) => a.metrics.current.score - b.metrics.current.score);
        break;
      case 'growth':
        stores.sort((a, b) => b.metrics.current.growth - a.metrics.current.growth);
        break;
    }
    this.data.stores = stores;
  }

  async handleCommand() {
    const input = document.getElementById('command-input');
    const command = input.value.trim();
    if (!command) return;

    input.disabled = true;
    const logContainer = document.getElementById('action-log');
    logContainer.innerHTML = '';
    document.getElementById('grok-say').innerHTML = '';

    try {
      let actions;
      if (!this.grokKey) {
        actions = this.generateDemoActions(command);
        this.commandMode = 'demo';
      } else {
        actions = await this.callGrokForActions(command);
        this.commandMode = 'grok';
      }

      if (!actions || !Array.isArray(actions)) {
        this.addActionLog('❌ 模型没按格式返回，请重试', 'error');
        input.disabled = false;
        return;
      }

      await this.executeActions(actions, logContainer);

      const say = actions[0]?.say || '';
      if (say) {
        document.getElementById('grok-say').innerHTML = `<div class="grok-say-box">${say}</div>`;
      }

      document.getElementById('reset-button').style.display = 'inline-block';
      this.render();
    } catch (error) {
      this.addActionLog(`❌ ${error.message}`, 'error');
    } finally {
      input.disabled = false;
    }
  }

  async callGrokForActions(command) {
    const dataSummary = this.getDataSummary();
    const systemPrompt = `你是一个仪表盘控制助手。用户给出自然语言指令后，你必须返回严格的 JSON 格式（无任何其他文本），格式如下：

{
  "say": "一句话中文解释你要做什么",
  "actions": [
    {"type": "navigate", "view": "overview|ranking|difference|trend|detail"},
    {"type": "filter", "field": "gap|score|growth", "op": "lt|lte|gt|gte|eq", "value": 数字},
    {"type": "sort", "field": "score|gap|growth", "dir": "asc|desc"},
    {"type": "highlight", "stores": ["门店名1", "门店名2"]},
    {"type": "chart", "kind": "bar|line", "field": "gap|score|growth"}
  ]
}

门店数据：${dataSummary}`;

    const messages = [{
      role: 'user',
      content: command
    }];

    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.grokKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.grokModel,
        messages: messages,
        system: systemPrompt,
        stream: false,
        temperature: 0.3,
      })
    });

    if (!response.ok) {
      const data = await response.json();
      if (response.status === 401) {
        throw new Error('API Key 无效或已过期');
      } else if (response.status === 429) {
        throw new Error('请求过于频繁，请稍后再试');
      }
      throw new Error(data.error?.message || `API Error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';

    // 提取 JSON（处理 ```json 代码块）
    let jsonStr = content;
    const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1];
    }

    try {
      return JSON.parse(jsonStr);
    } catch (e) {
      this.addActionLog('❌ 模型返回非法 JSON', 'error');
      throw new Error('无法解析模型返回');
    }
  }

  generateDemoActions(command) {
    // 本地规则模拟
    const lowerCmd = command.toLowerCase();
    const actions = [];

    if (lowerCmd.includes('分差') && lowerCmd.includes('-10')) {
      actions.push({
        say: '我为你筛选分差低于 -10 的门店，然后按总分排序',
        actions: [
          { type: 'navigate', view: 'difference' },
          { type: 'filter', field: 'gap', op: 'lt', value: -10 },
          { type: 'sort', field: 'score', dir: 'desc' },
        ]
      });
    } else if (lowerCmd.includes('排名前三') || lowerCmd.includes('前三')) {
      actions.push({
        say: '我为你显示排名前三名的门店',
        actions: [
          { type: 'navigate', view: 'ranking' },
          { type: 'sort', field: 'score', dir: 'desc' },
          { type: 'highlight', stores: [this.data.stores[0].name, this.data.stores[1].name, this.data.stores[2].name] },
        ]
      });
    } else if (lowerCmd.includes('增长') && lowerCmd.includes('最快')) {
      actions.push({
        say: '我为你显示增长率最快的三家门店',
        actions: [
          { type: 'navigate', view: 'trend' },
          { type: 'sort', field: 'growth', dir: 'desc' },
          { type: 'chart', kind: 'bar', field: 'growth' },
        ]
      });
    } else {
      actions.push({
        say: '演示模式：这是本地规则模拟，完整功能需配置 API Key',
        actions: [
          { type: 'navigate', view: 'overview' },
        ]
      });
    }

    return actions[0];
  }

  async executeActions(result, logContainer) {
    const actions = result.actions || [];

    for (const action of actions) {
      switch (action.type) {
        case 'navigate':
          this.addActionLog(`📍 切换视图：${this.getViewLabel(action.view)}`, 'log');
          await this.sleep(300);
          this.switchView(action.view);
          break;

        case 'filter':
          const fieldLabel = { gap: '分差', score: '总分', growth: '增长率' }[action.field] || action.field;
          const opLabel = { lt: '<', lte: '≤', gt: '>', gte: '≥', eq: '=' }[action.op] || action.op;
          this.addActionLog(`🔍 筛选：${fieldLabel} ${opLabel} ${action.value}`, 'log');
          await this.sleep(300);
          this.applyFilter(action.field, action.op, action.value);
          break;

        case 'sort':
          const sortFieldLabel = { gap: '分差', score: '总分', growth: '增长率' }[action.field] || action.field;
          const dirLabel = action.dir === 'asc' ? '升序' : '降序';
          this.addActionLog(`📊 排序：${sortFieldLabel} ${dirLabel}`, 'log');
          await this.sleep(300);
          this.applySortAction(action.field, action.dir);
          break;

        case 'highlight':
          const storeNames = (action.stores || []).join('、');
          this.addActionLog(`⭐ 高亮：${storeNames}`, 'log');
          await this.sleep(300);
          this.applyHighlight(action.stores);
          break;

        case 'chart':
          const fieldLabel2 = { gap: '分差', score: '总分', growth: '增长率' }[action.field] || action.field;
          const kindLabel = action.kind === 'bar' ? '柱状图' : '折线图';
          this.addActionLog(`📈 生成${kindLabel}（${fieldLabel2}）`, 'log');
          await this.sleep(300);
          this.renderChart(action.kind, action.field);
          break;
      }
    }
  }

  applyFilter(field, op, value) {
    this.currentFilters = { stores: null, field, op, value };
    const filtered = this.originalData.stores.filter(store => {
      let storeValue;
      if (field === 'gap') {
        storeValue = store.metrics.current.score - store.metrics.previous.score;
      } else if (field === 'score') {
        storeValue = store.metrics.current.score;
      } else if (field === 'growth') {
        storeValue = store.metrics.current.growth;
      }

      switch (op) {
        case 'lt': return storeValue < value;
        case 'lte': return storeValue <= value;
        case 'gt': return storeValue > value;
        case 'gte': return storeValue >= value;
        case 'eq': return Math.abs(storeValue - value) < 0.01;
        default: return true;
      }
    });
    this.currentFilters.stores = filtered.map(s => s.id);
    this.data.stores = filtered;
  }

  applySortAction(field, dir) {
    const stores = [...this.data.stores];
    stores.sort((a, b) => {
      let aVal, bVal;
      if (field === 'gap') {
        aVal = a.metrics.current.score - a.metrics.previous.score;
        bVal = b.metrics.current.score - b.metrics.previous.score;
      } else if (field === 'score') {
        aVal = a.metrics.current.score;
        bVal = b.metrics.current.score;
      } else if (field === 'growth') {
        aVal = a.metrics.current.growth;
        bVal = b.metrics.current.growth;
      }
      return dir === 'desc' ? bVal - aVal : aVal - bVal;
    });
    this.data.stores = stores;
    this.currentSort = { field, dir };
  }

  applyHighlight(storeNames) {
    this.currentHighlight = storeNames;
  }

  renderChart(kind, field) {
    const container = document.getElementById('view');
    const chartHtml = this.generateChartHTML(kind, field);
    container.insertAdjacentHTML('afterbegin', chartHtml);
  }

  generateChartHTML(kind, field) {
    const data = this.data.stores;
    const fieldLabel = { gap: '分差', score: '总分', growth: '增长率' }[field];

    if (kind === 'bar') {
      const max = Math.max(...data.map(s => {
        if (field === 'gap') return s.metrics.current.score - s.metrics.previous.score;
        if (field === 'score') return s.metrics.current.score;
        if (field === 'growth') return s.metrics.current.growth;
      }));

      const bars = data.map(s => {
        let val;
        if (field === 'gap') val = s.metrics.current.score - s.metrics.previous.score;
        if (field === 'score') val = s.metrics.current.score;
        if (field === 'growth') val = s.metrics.current.growth;
        const percent = (val / max) * 100;
        return `<div class="chart-bar"><span class="bar-name">${s.name}</span><div class="bar" style="width:${percent}%"></div><span class="bar-value">${val.toFixed(1)}</span></div>`;
      }).join('');

      return `<div class="chart-container"><h3>${fieldLabel}${kind === 'bar' ? '柱状图' : '折线图'}</h3><div class="chart-bars">${bars}</div></div>`;
    }
    return '';
  }

  addActionLog(message, type = 'log') {
    const log = document.getElementById('action-log');
    const item = document.createElement('div');
    item.className = `action-log-item ${type}`;
    item.textContent = message;
    item.style.opacity = '0';
    item.style.transform = 'translateY(-10px)';
    log.appendChild(item);

    setTimeout(() => {
      item.style.transition = 'all 0.3s ease';
      item.style.opacity = '1';
      item.style.transform = 'translateY(0)';
    }, 10);
  }

  resetDashboard() {
    this.data = JSON.parse(JSON.stringify(this.originalData));
    this.currentFilters = { stores: null, field: null, op: null, value: null };
    this.currentSort = null;
    this.currentHighlight = [];
    document.getElementById('action-log').innerHTML = '';
    document.getElementById('grok-say').innerHTML = '';
    document.getElementById('reset-button').style.display = 'none';
    document.getElementById('command-input').value = '';
    this.addActionLog('✓ 已重置到初始状态', 'log');
    this.render();
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getViewLabel(view) {
    const labels = { overview: '总览', ranking: '排名', difference: '分差', trend: '趋势', detail: '详情' };
    return labels[view] || view;
  }

  async handleQuery() {
    const input = document.getElementById('query-input');
    const question = input.value.trim();
    if (!question) return;

    this.addChatMessage('user', question);
    input.value = '';

    if (!this.grokKey) {
      this.addChatMessage('demo', '📌 演示模式：无 API Key\n\n"' + question + '" 的回答示例：\n\n根据本演示数据，示例一店目前领先，示例十一店排名最后。整体区域业绩增长稳定，建议继续关注新品销售与店长执行力指标。', true);
      return;
    }

    try {
      const dataSummary = this.getDataSummary();
      const messages = [
        {
          role: 'user',
          content: `你是一个数据分析助手。以下是区域门店数据摘要：\n\n${dataSummary}\n\n用户问题：${question}\n\n请基于数据提供专业分析，答案简洁，不超过200字。`
        }
      ];

      const response = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.grokKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.grokModel,
          messages: messages,
          stream: true,
          temperature: 0.7,
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || `API Error: ${response.status}`);
      }

      let fullResponse = '';
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter(l => l.startsWith('data:'));

        for (const line of lines) {
          try {
            const json = JSON.parse(line.slice(5));
            const content = json.choices[0]?.delta?.content || '';
            fullResponse += content;
          } catch (e) {}
        }
      }

      this.addChatMessage('assistant', fullResponse.trim());
    } catch (error) {
      console.error('Grok API error:', error);
      this.addChatMessage('assistant', `❌ 错误：${error.message}。请检查 API Key 和网络连接。`);
    }
  }

  async generateReview() {
    const storeId = document.getElementById('store-select').value;
    const store = this.data.stores.find(s => s.id === storeId);
    if (!store) return;

    const output = document.getElementById('review-output');
    output.textContent = '⏳ 生成中...';

    if (!this.grokKey) {
      output.textContent = `📌 演示模式 - ${store.name} 点评建议：\n\n亲爱的店长，本周整体表现稳定，建议重点关注以下几点：\n1. 客户满意度保持在 ${store.metrics.current.satisfaction} 分，继续提升服务质量\n2. 新品销售占比需进一步提升，建议加强员工培训\n3. 门店执行力评分 ${store.metrics.current.efficiency}，保持现有节奏\n\n坚持目标，再接再厉！`;
      return;
    }

    try {
      const dataSnippet = `${store.name}：总分 ${store.metrics.current.score}，客户满意度 ${store.metrics.current.satisfaction}，服务评分 ${store.details.serviceScore}`;

      const response = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.grokKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.grokModel,
          messages: [{
            role: 'user',
            content: `为一家餐饮连锁门店店长生成一份本周点评建议。门店数据：${dataSnippet}。请用鼓励和建议的语气，200字以内。`
          }],
          stream: true,
          temperature: 0.8,
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      let review = '';
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter(l => l.startsWith('data:'));

        for (const line of lines) {
          try {
            const json = JSON.parse(line.slice(5));
            review += json.choices[0]?.delta?.content || '';
          } catch (e) {}
        }
      }

      output.textContent = review.trim();
    } catch (error) {
      console.error('Review generation error:', error);
      output.textContent = `❌ 错误：${error.message}`;
    }
  }

  addChatMessage(role, content, demo = false) {
    const history = document.getElementById('chat-history');
    const msg = document.createElement('div');
    msg.className = `chat-message ${role}${demo ? ' demo' : ''}`;
    msg.textContent = content;
    history.appendChild(msg);
    history.scrollTop = history.scrollHeight;
  }

  getDataSummary() {
    const stores = this.originalData.stores.slice(0, 5);
    const lines = stores.map(s => `${s.name}：${s.metrics.current.score}分，同比${s.metrics.current.growth > 0 ? '+' : ''}${s.metrics.current.growth.toFixed(1)}%`);
    return `区域：${this.originalData.region}\n门店总数：${this.originalData.stores.length}\n截止：${this.originalData.cutoffDate}\n\n排名前5：\n${lines.join('\n')}`;
  }

  render() {
    const view = this.currentView;
    const html = this.renderView(view);
    document.getElementById('view').innerHTML = html;
    this.attachStoreClickHandlers();
  }

  renderView(view) {
    if (view === 'overview') return this.renderOverview();
    if (view === 'ranking') return this.renderRanking();
    if (view === 'difference') return this.renderDifference();
    if (view === 'trend') return this.renderTrend();
    if (view === 'details') return this.renderDetails();
    return '<div>未知页面</div>';
  }

  renderOverview() {
    const stores = this.data.stores;
    const html = stores.map(store => `
      <article class="store-card${this.currentHighlight.includes(store.name) ? ' highlighted' : ''}" data-store-id="${store.id}">
        <h3>${store.name}</h3>
        <div class="metrics">
          <div class="metric">
            <span class="label">总分</span>
            <span class="value">${store.metrics.current.score}</span>
          </div>
          <div class="metric">
            <span class="label">增长率</span>
            <span class="value">${store.metrics.current.growth > 0 ? '+' : ''}${store.metrics.current.growth.toFixed(1)}%</span>
          </div>
        </div>
      </article>
    `).join('');
    return html;
  }

  renderRanking() {
    const stores = [...this.data.stores].sort((a, b) => b.metrics.current.score - a.metrics.current.score);
    const html = stores.map((store, idx) => `
      <article class="store-card ranking-item${this.currentHighlight.includes(store.name) ? ' highlighted' : ''}" data-store-id="${store.id}">
        <span class="rank">#${idx + 1}</span>
        <h3>${store.name}</h3>
        <div class="score">${store.metrics.current.score}</div>
      </article>
    `).join('');
    return html;
  }

  renderDifference() {
    const stores = this.data.stores;
    const html = stores.map(store => {
      const gap = store.metrics.current.score - store.metrics.previous.score;
      const color = gap > 0 ? '#4CAF50' : gap < 0 ? '#FF6B6B' : '#999';
      return `
        <article class="store-card${this.currentHighlight.includes(store.name) ? ' highlighted' : ''}" data-store-id="${store.id}">
          <h3>${store.name}</h3>
          <div class="gap-value" style="color:${color}">差值：${gap > 0 ? '+' : ''}${gap.toFixed(1)}</div>
          <div class="metrics">
            <div class="metric">
              <span class="label">本期</span>
              <span class="value">${store.metrics.current.score}</span>
            </div>
            <div class="metric">
              <span class="label">上期</span>
              <span class="value">${store.metrics.previous.score}</span>
            </div>
          </div>
        </article>
      `;
    }).join('');
    return html;
  }

  renderTrend() {
    const stores = this.data.stores;
    const html = stores.map(store => `
      <article class="store-card${this.currentHighlight.includes(store.name) ? ' highlighted' : ''}" data-store-id="${store.id}">
        <h3>${store.name}</h3>
        <div class="trend-sparkline">${store.metrics.history.slice(-10).map(h => `<span style="height:${h*0.5}px"></span>`).join('')}</div>
        <div class="metrics">
          <div class="metric">
            <span class="label">最高</span>
            <span class="value">${Math.max(...store.metrics.history).toFixed(1)}</span>
          </div>
          <div class="metric">
            <span class="label">最低</span>
            <span class="value">${Math.min(...store.metrics.history).toFixed(1)}</span>
          </div>
        </div>
      </article>
    `).join('');
    return html;
  }

  renderDetails() {
    const stores = this.data.stores;
    const html = stores.map(store => `
      <article class="store-card details-card${this.currentHighlight.includes(store.name) ? ' highlighted' : ''}" data-store-id="${store.id}">
        <h3>${store.name}</h3>
        <div class="detail-row">
          <span>客户满意度</span>
          <span>${store.metrics.current.satisfaction}</span>
        </div>
        <div class="detail-row">
          <span>服务评分</span>
          <span>${store.details.serviceScore}</span>
        </div>
        <div class="detail-row">
          <span>执行力</span>
          <span>${store.metrics.current.efficiency}</span>
        </div>
      </article>
    `).join('');
    return html;
  }

  attachStoreClickHandlers() {
    document.querySelectorAll('[data-store-id]').forEach(card => {
      card.addEventListener('click', () => {
        const storeId = card.dataset.storeId;
        const store = this.originalData.stores.find(s => s.id === storeId);
        if (store) this.showStoreDetail(store);
      });
    });
  }

  showStoreDetail(store) {
    const drawer = document.getElementById('store-drawer');
    document.getElementById('drawer-title').textContent = store.name;
    document.getElementById('drawer-content').innerHTML = `
      <div class="detail-section">
        <h4>关键指标</h4>
        <div class="detail-item">
          <span>总分</span>
          <strong>${store.metrics.current.score}</strong>
        </div>
        <div class="detail-item">
          <span>环比增长</span>
          <strong>${store.metrics.current.growth > 0 ? '+' : ''}${store.metrics.current.growth.toFixed(1)}%</strong>
        </div>
      </div>
      <div class="detail-section">
        <h4>满意度指标</h4>
        <div class="detail-item">
          <span>客户满意度</span>
          <strong>${store.metrics.current.satisfaction}</strong>
        </div>
      </div>
    `;
    drawer.showModal();
  }

  showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => toast.classList.remove('show'), 3000);
  }
}

// 初始化
const dashboard = new Dashboard();
