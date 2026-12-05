#!/usr/bin/env node
/**
 * 演示数据生成脚本
 * 生成虚构品牌、门店、指标数据用于公开演示
 */

const DEMO_BRAND = '示例连锁';
const STORES = Array.from({ length: 11 }, (_, i) => ({
  id: `store_${i + 1}`,
  name: `示例${['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一'][i]}店`,
}));

function getRandomScore(base = 80, variance = 20) {
  return Math.round(base + (Math.random() - 0.5) * variance * 2);
}

function getRandomMetrics() {
  return {
    score: getRandomScore(78, 15),
    growth: (Math.random() - 0.5) * 30,
    performance: getRandomScore(75, 18),
    efficiency: getRandomScore(80, 12),
    satisfaction: getRandomScore(82, 10),
  };
}

function generateDemoData() {
  const baseDate = new Date('2026-12-01');
  const cutoff = new Date('2026-12-04');

  const stores = STORES.map(store => ({
    ...store,
    metrics: {
      current: getRandomMetrics(),
      previous: getRandomMetrics(),
      trend: Array.from({ length: 10 }, (_, i) => ({
        date: new Date(baseDate.getTime() + i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        value: getRandomScore(78, 20),
      })),
    },
    details: {
      revenue: Math.round(50000 + Math.random() * 100000),
      transactions: Math.round(300 + Math.random() * 400),
      avgPrice: Math.round(150 + Math.random() * 200),
      serviceScore: getRandomScore(85, 8),
      cleanScore: getRandomScore(88, 5),
    },
  }));

  return {
    brand: DEMO_BRAND,
    region: '示例区域',
    generatedAt: new Date().toISOString(),
    cutoffDate: cutoff.toISOString().split('T')[0],
    period: '示例周期',
    stores,
    summary: {
      totalStores: stores.length,
      avgScore: Math.round(stores.reduce((sum, s) => sum + s.metrics.current.score, 0) / stores.length),
      topStore: stores.reduce((a, b) => a.metrics.current.score > b.metrics.current.score ? a : b),
      bottomStore: stores.reduce((a, b) => a.metrics.current.score < b.metrics.current.score ? a : b),
    },
  };
}

const data = generateDemoData();
console.log(JSON.stringify(data, null, 2));
