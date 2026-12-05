/**
 * 区域经营仪表盘 - 演示版本
 * 包含 Grok AI 集成功能
 */

class Dashboard {
  constructor() {
    this.data = null;
    this.currentView = 'overview';
    this.grokKey = localStorage.getItem('grok_api_key') || '';
    this.grokModel = localStorage.getItem('grok_model') || 'grok-4';
    this.chatHistory = [];
    this.init();
  }

  async init() {
    await this.loadData();
    this.setupEventListeners();
    this.render();
  }

  async loadData() {
    try {
      const response = await fetch('./data/demo.json');
      this.data = await response.json();
    } catch (error) {
      console.error('Failed to load demo data:', error);
      this.showToast('无法加载演示数据', 'error');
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
    const stores = this.data.stores.slice(0, 5);
    const lines = stores.map(s => `${s.name}：${s.metrics.current.score}分，同比${s.metrics.current.growth > 0 ? '+' : ''}${s.metrics.current.growth.toFixed(1)}%`);
    return `区域：${this.data.region}\n门店总数：${this.data.stores.length}\n截止：${this.data.cutoffDate}\n\n排名前5：\n${lines.join('\n')}`;
  }

  render() {
    const content = document.getElementById('view');
    content.innerHTML = '';

    if (!this.data) {
      content.innerHTML = '<div class="loading-skeleton"></div>';
      return;
    }

    // 更新页面信息
    document.getElementById('region-name').textContent = this.data.region;
    document.getElementById('store-count').textContent = `${this.data.stores.length} 家门店`;
    document.getElementById('cutoff-date').textContent = this.data.cutoffDate;

    switch (this.currentView) {
      case 'overview':
        this.renderOverview(content);
        break;
      case 'ranking':
        this.renderRanking(content);
        break;
      case 'difference':
        this.renderDifference(content);
        break;
      case 'trend':
        this.renderTrend(content);
        break;
      case 'details':
        this.renderDetails(content);
        break;
    }
  }

  renderOverview(container) {
    const { avgScore, topStore, bottomStore } = this.data.summary;

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">区域平均分</h3>
        </div>
        <div class="card-metric">${avgScore}</div>
        <div class="card-info">
          <span>${this.data.stores.length} 家门店参与统计</span>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">排名第一</h3>
          <span class="card-subtitle">🏆</span>
        </div>
        <div class="card-metric">${topStore.name}</div>
        <div class="card-info">
          <span>总分 ${topStore.metrics.current.score}</span>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">需关注</h3>
          <span class="card-subtitle">📌</span>
        </div>
        <div class="card-metric">${bottomStore.name}</div>
        <div class="card-info">
          <span>总分 ${bottomStore.metrics.current.score}</span>
        </div>
      </div>
    `;

    this.data.stores.forEach(store => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-header">
          <div>
            <h3 class="card-title">${store.name}</h3>
            <p class="card-subtitle">演示数据</p>
          </div>
        </div>
        <div class="card-metric">${store.metrics.current.score}</div>
        <div class="card-info">
          <span>满意度 ${store.metrics.current.satisfaction}</span>
          <span>增长 ${store.metrics.current.growth > 0 ? '+' : ''}${store.metrics.current.growth.toFixed(1)}%</span>
        </div>
      `;
      card.addEventListener('click', () => this.showStoreDetail(store));
      container.appendChild(card);
    });
  }

  renderRanking(container) {
    container.innerHTML = '<h3 style="grid-column: 1/-1; margin-bottom: 16px;">门店排名（按总分）</h3>';

    this.data.stores.forEach((store, idx) => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-header">
          <div>
            <h3 class="card-title">#${idx + 1} ${store.name}</h3>
          </div>
          <span style="font-size: 20px; font-weight: 700; color: var(--brand);">${store.metrics.current.score}</span>
        </div>
        <div class="card-info">
          <span>满意度 ${store.metrics.current.satisfaction}</span>
          <span>增长 ${store.metrics.current.growth > 0 ? '+' : ''}${store.metrics.current.growth.toFixed(1)}%</span>
        </div>
      `;
      card.addEventListener('click', () => this.showStoreDetail(store));
      container.appendChild(card);
    });
  }

  renderDifference(container) {
    const topScore = Math.max(...this.data.stores.map(s => s.metrics.current.score));
    const bottomScore = Math.min(...this.data.stores.map(s => s.metrics.current.score));

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">分差分析</h3>
        </div>
        <div class="card-metric">${topScore - bottomScore}</div>
        <div class="card-info">
          <span>最高 ${topScore} - 最低 ${bottomScore}</span>
        </div>
      </div>
    `;

    this.data.stores.forEach(store => {
      const diff = store.metrics.current.score - store.metrics.previous.score;
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-header">
          <h3 class="card-title">${store.name}</h3>
        </div>
        <div class="card-metric" style="color: ${diff > 0 ? 'var(--success)' : diff < 0 ? 'var(--critical)' : 'var(--muted)'};">
          ${diff > 0 ? '+' : ''}${diff}
        </div>
        <div class="card-info">
          <span>当期 ${store.metrics.current.score} vs 上期 ${store.metrics.previous.score}</span>
        </div>
      `;
      card.addEventListener('click', () => this.showStoreDetail(store));
      container.appendChild(card);
    });
  }

  renderTrend(container) {
    container.innerHTML = '<h3 style="grid-column: 1/-1; margin-bottom: 16px;">10日趋势（模拟数据）</h3>';

    this.data.stores.forEach(store => {
      const card = document.createElement('div');
      card.className = 'card';
      const trendHtml = store.metrics.trend.map(d => `
        <div style="display: flex; justify-content: space-between; font-size: 11px; margin: 2px 0;">
          <span>${d.date}</span>
          <strong>${d.value}</strong>
        </div>
      `).join('');
      card.innerHTML = `
        <h3 class="card-title">${store.name}</h3>
        <div style="max-height: 150px; overflow-y: auto; margin-top: 8px;">
          ${trendHtml}
        </div>
      `;
      container.appendChild(card);
    });
  }

  renderDetails(container) {
    container.innerHTML = '<h3 style="grid-column: 1/-1; margin-bottom: 16px;">详细指标</h3>';

    this.data.stores.forEach(store => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <h3 class="card-title">${store.name}</h3>
        <div style="font-size: 12px; line-height: 1.8; margin-top: 8px;">
          <div>营收: ¥${store.details.revenue.toLocaleString()}</div>
          <div>交易数: ${store.details.transactions}</div>
          <div>客单价: ¥${store.details.avgPrice}</div>
          <div>服务评分: ${store.details.serviceScore}</div>
          <div>卫生评分: ${store.details.cleanScore}</div>
        </div>
      `;
      card.addEventListener('click', () => this.showStoreDetail(store));
      container.appendChild(card);
    });
  }

  showStoreDetail(store) {
    const drawer = document.getElementById('store-drawer');
    document.getElementById('drawer-title').textContent = store.name;

    const content = document.getElementById('drawer-content');
    content.innerHTML = `
      <div style="display: grid; gap: 12px;">
        <div style="background: var(--canvas); padding: 12px; border-radius: 8px;">
          <p style="font-size: 12px; color: var(--muted); margin-bottom: 4px;">总分</p>
          <div style="font-size: 32px; font-weight: 700; color: var(--brand);">${store.metrics.current.score}</div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
          <div style="background: var(--canvas); padding: 12px; border-radius: 8px;">
            <p style="font-size: 12px; color: var(--muted); margin-bottom: 4px;">满意度</p>
            <strong>${store.metrics.current.satisfaction}</strong>
          </div>
          <div style="background: var(--canvas); padding: 12px; border-radius: 8px;">
            <p style="font-size: 12px; color: var(--muted); margin-bottom: 4px;">增长率</p>
            <strong style="color: ${store.metrics.current.growth > 0 ? 'var(--success)' : 'var(--critical)'};">
              ${store.metrics.current.growth > 0 ? '+' : ''}${store.metrics.current.growth.toFixed(1)}%
            </strong>
          </div>
        </div>
        <div style="background: var(--canvas); padding: 12px; border-radius: 8px;">
          <p style="font-size: 12px; color: var(--muted); margin-bottom: 4px;">营收</p>
          <strong>¥${store.details.revenue.toLocaleString()}</strong>
        </div>
        <div style="background: var(--canvas); padding: 12px; border-radius: 8px;">
          <p style="font-size: 12px; color: var(--muted); margin-bottom: 4px;">交易数</p>
          <strong>${store.details.transactions}</strong>
        </div>
        <div style="background: var(--canvas); padding: 12px; border-radius: 8px;">
          <p style="font-size: 12px; color: var(--muted); margin-bottom: 4px;">客单价</p>
          <strong>¥${store.details.avgPrice}</strong>
        </div>
        <div style="background: var(--canvas); padding: 12px; border-radius: 8px;">
          <p style="font-size: 12px; color: var(--muted); margin-bottom: 4px;">服务评分</p>
          <strong>${store.details.serviceScore}/100</strong>
        </div>
        <div style="background: var(--canvas); padding: 12px; border-radius: 8px;">
          <p style="font-size: 12px; color: var(--muted); margin-bottom: 4px;">卫生评分</p>
          <strong>${store.details.cleanScore}/100</strong>
        </div>
      </div>
    `;

    drawer.showModal();
  }

  showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
  }
}

// 应用启动
document.addEventListener('DOMContentLoaded', () => {
  new Dashboard();
});
