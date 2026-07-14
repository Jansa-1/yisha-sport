const { getWeightRecords, getBodyMetricsList } = require('../../utils/storage');
const {
  measurementKeys, chartColors,
  getMetricUnit, getMetricLabel, renderTrendChart,
} = require('../../utils/trend-chart');

function pad(n) { return n < 10 ? '0' + n : String(n); }

function formatPeriodLabel(period, anchor) {
  const y = anchor.getFullYear();
  const m = anchor.getMonth() + 1;
  switch (period) {
    case 'week': return '近7天';
    case 'month': return y + '年' + m + '月';
    case 'quarter': {
      var q = Math.floor(anchor.getMonth() / 3) + 1;
      return y + '年Q' + q;
    }
    case 'halfyear': return y + '年' + (m <= 6 ? '上' : '下') + '半年';
    case 'year': return y + '年';
    default: return '';
  }
}

function getPeriodStart(period, anchor) {
  var y = anchor.getFullYear();
  var m = anchor.getMonth();
  var start;
  switch (period) {
    case 'week': start = new Date(anchor); start.setDate(start.getDate() - 6); break;
    case 'month': start = new Date(y, m, 1); break;
    case 'quarter': start = new Date(y, Math.floor(m / 3) * 3, 1); break;
    case 'halfyear': start = new Date(y, m < 6 ? 0 : 6, 1); break;
    case 'year': start = new Date(y, 0, 1); break;
    default: start = new Date(2000, 0, 1);
  }
  return start.getFullYear() + '-' + pad(start.getMonth() + 1) + '-' + pad(start.getDate());
}

function getTodayStr() {
  var d = new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function computeStats(data) {
  if (data.length === 0) return null;
  var values = data.map(function (d) { return d.value; });
  var min = Math.min.apply(null, values);
  var max = Math.max.apply(null, values);
  var avg = values.reduce(function (s, v) { return s + v; }, 0) / values.length;
  var change = data[data.length - 1].value - data[0].value;
  var trend = 'flat';
  if (change > 0.05) trend = 'up';
  else if (change < -0.05) trend = 'down';
  return {
    min: Math.round(min * 10) / 10,
    max: Math.round(max * 10) / 10,
    avg: Math.round(avg * 10) / 10,
    change: Math.round(change * 10) / 10,
    trend: trend,
    recordCount: data.length,
  };
}

var PERIOD_LIST = ['周', '月', '季', '半年', '年'];
var PERIOD_KEYS = ['week', 'month', 'quarter', 'halfyear', 'year'];

Component({
  properties: {
    metric: { type: String, value: 'weight' },
  },

  data: {
    // metric picker
    metric: 'weight',
    metricLabel: '体重',
    metricUnit: 'kg',
    metricIdx: 0,
    metricOpen: false,
    metrics: [],

    // period picker
    period: 'month',
    periodLabel: '月',
    periodIdx: 1,
    periodOpen: false,
    periods: ['周', '月', '季', '半年', '年'],

    // data
    chartData: [],
    chartImagePath: '',
    loading: true,
    stats: null,
    tableData: [],

    // chart interaction
    selectedIndex: -1,

    // tooltip
    tooltip: { visible: false, x: 0, y: 0, label: '', value: '', align: 'center' },
  },

  lifetimes: {
    attached: function () {
      var metrics = [{ key: 'weight', label: '体重' }];
      for (var i = 0; i < measurementKeys.length; i++) {
        var k = measurementKeys[i];
        metrics.push({ key: k, label: getMetricLabel(k) });
      }

      var initMetric = this.properties.metric || 'weight';
      var initIdx = 0;
      for (var i = 0; i < metrics.length; i++) {
        if (metrics[i].key === initMetric) { initIdx = i; break; }
      }

      this.setData({
        metric: initMetric,
        metricIdx: initIdx,
        metricLabel: metrics[initIdx].label,
        metricUnit: getMetricUnit(initMetric),
        metrics: metrics,
        periodIdx: 1,
        periodLabel: '月',
        periods: ['周', '月', '季', '半年', '年'],
      });
      this.computeAll();
    },
  },

  methods: {
    computeAll: function () {
      var raw = this.getRawData(this.data.metric);
      var filtered = this.filterByPeriod(raw, this.data.period);
      var stats = computeStats(filtered);
      this.setData({ chartData: filtered, stats: stats, loading: false, selectedIndex: -1 });
      this.buildTableData(filtered);
      var that = this;
      setTimeout(function () { that.drawAndExportChart(); }, 200);
    },

    getRawData: function (metric) {
      if (metric === 'weight') {
        var records = getWeightRecords();
        return records.map(function (r) { return { date: r.date, value: r.weight }; });
      }
      var list = getBodyMetricsList();
      return list
        .filter(function (m) { return m[metric] != null; })
        .map(function (m) { return { date: m.date, value: m[metric] }; })
        .sort(function (a, b) { return a.date.localeCompare(b.date); });
    },

    filterByPeriod: function (data, period) {
      var start = getPeriodStart(period, new Date());
      var today = getTodayStr();
      return data.filter(function (d) { return d.date >= start && d.date <= today; });
    },

    buildTableData: function (data) {
      var maxVal = data.length > 0 ? Math.max.apply(null, data.map(function (d) { return d.value; })) : 1;
      var reversed = [].concat(data).reverse();
      var chartColor = chartColors[this.data.metric] || '#07C160';
      var tableData = reversed.map(function (d) {
        var parts = d.date.split('-');
        return {
          date: d.date,
          dateLabel: parseInt(parts[1]) + '/' + parseInt(parts[2]),
          value: d.value,
          barPct: maxVal > 0 ? (d.value / maxVal) * 100 : 0,
          barColor: chartColor,
        };
      });
      this.setData({ tableData: tableData });
    },

    drawAndExportChart: function () {
      var that = this;
      var metric = this.data.metric;
      var chartData = this.data.chartData;
      var metricUnit = this.data.metricUnit;
      if (chartData.length === 0) return;

      var query = this.createSelectorQuery();
      query.select('#offscreenCanvas')
        .fields({ node: true, size: true })
        .exec(function (res) {
          if (!res || !res[0] || !res[0].node) return;
          var canvas = res[0].node;
          var ctx = canvas.getContext('2d');
          var dpr = Math.min(wx.getSystemInfoSync().pixelRatio || 2, 2);
          var w = 686;
          var h = 360;
          canvas.width = w;
          canvas.height = h;
          ctx.scale(dpr, dpr);

          var color = chartColors[metric] || '#3B8EFA';
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w / dpr, h / dpr);
          var selIdx = that.data.selectedIndex >= 0 ? that.data.selectedIndex : undefined;
          renderTrendChart(ctx, w / dpr, h / dpr, chartData, color, metricUnit, selIdx);

          wx.canvasToTempFilePath({
            canvas: canvas,
            success: function (res2) { that.setData({ chartImagePath: res2.tempFilePath }); },
            fail: function (err) { console.error('[body-trend] canvas err:', err); },
          });
        });
    },

    // ---- Metric picker ----

    onMetricToggle: function () {
      this.setData({ metricOpen: !this.data.metricOpen, periodOpen: false });
    },

    onMetricSelect: function (e) {
      var idx = e.currentTarget.dataset.idx;
      var key = e.currentTarget.dataset.key;
      var metrics = this.data.metrics;
      this.setData({
        metric: key,
        metricIdx: idx,
        metricLabel: metrics[idx].label,
        metricUnit: getMetricUnit(key),
        metricOpen: false,
        chartImagePath: '',
        loading: true,
      });
      this.computeAll();
    },

    // ---- Period picker ----

    onPeriodToggle: function () {
      this.setData({ periodOpen: !this.data.periodOpen, metricOpen: false });
    },

    onPeriodSelect: function (e) {
      var idx = e.currentTarget.dataset.idx;
      var period = PERIOD_KEYS[idx];
      this.setData({
        period: period,
        periodLabel: PERIOD_LIST[idx],
        periodIdx: idx,
        periodOpen: false,
        chartImagePath: '',
      });
      this.computeAll();
    },

    // ---- Misc ----

    noop: function () {},

    // ---- Close both pickers ----

    onClosePickers: function () {
      this.setData({ metricOpen: false, periodOpen: false });
    },

    // ---- Chart tooltip ----

    onChartTap: function (e) {
      if (this.data.tooltip.visible) {
        this.setData({ 'tooltip.visible': false, selectedIndex: -1 });
        this.drawAndExportChart();
        return;
      }
      var chartData = this.data.chartData;
      if (chartData.length === 0) return;
      var x = e.detail.x;
      var that = this;
      this.createSelectorQuery().select('#chartWrap').boundingClientRect(function (rect) {
        if (!rect || rect.width === 0) return;
        // Canvas is 686px fixed; left padding 48/686=7%, right 16/686=2.3%
        var pct = x / rect.width;
        pct = Math.max(0, Math.min(1, (pct - 0.07) / 0.907));
        var idx = Math.min(chartData.length - 1, Math.max(0, Math.round(pct * (chartData.length - 1))));
        var item = chartData[idx];
        var parts = item.date.split('-');
        var align = 'center';
        if (x < 60) align = 'left';
        else if (x > rect.width - 60) align = 'right';
        that.setData({
          selectedIndex: idx,
          tooltip: {
            visible: true,
            x: x,
            y: 10,
            label: parseInt(parts[1]) + '/' + parseInt(parts[2]),
            value: item.value + that.data.metricUnit,
            align: align,
          },
        });
        that.drawAndExportChart();
      }).exec();
    },
  },
});
