import type { WeightRecord } from '../../utils/mock-data';

Component({
  properties: {
    records: {
      type: Array,
      value: [] as WeightRecord[],
    },
    days: {
      type: Number,
      value: 7,
    },
  },

  observers: {
    'records, days'() {
      this.drawChart();
    },
  },

  lifetimes: {
    attached() {
      this.drawChart();
    },
  },

  methods: {
    drawChart() {
      const records = (this.properties.records || []) as WeightRecord[];
      const days = this.properties.days || 7;

      if (records.length === 0) return;

      const subset = records.slice(-days);
      if (subset.length === 0) return;

      const query = wx.createSelectorQuery().in(this);
      query.select('#weightCanvas')
        .fields({ node: true, size: true })
        .exec((res: any) => {
          if (!res || !res[0] || !res[0].node) return;
          const canvas = res[0].node;
          const width = res[0].width || 350;
          const height = res[0].height || 240;
          const dpr = wx.getSystemInfoSync().pixelRatio || 2;

          canvas.width = width * dpr;
          canvas.height = height * dpr;
          const ctx = canvas.getContext('2d');
          ctx.scale(dpr, dpr);

          const padding = { top: 24, right: 24, bottom: 36, left: 48 };
          const w = width - padding.left - padding.right;
          const h = height - padding.top - padding.bottom;

          const weights = subset.map(r => r.weight);
          const minW = Math.floor(Math.min(...weights) - 1);
          const maxW = Math.ceil(Math.max(...weights) + 1);
          const range = maxW - minW || 1;

          const getX = (i: number) => padding.left + (i / (subset.length - 1 || 1)) * w;
          const getY = (v: number) => padding.top + h - ((v - minW) / range) * h;

          // Clear
          ctx.clearRect(0, 0, width, height);

          // Grid lines
          ctx.strokeStyle = '#eeeeee';
          ctx.lineWidth = 1;
          for (let i = 0; i <= 4; i++) {
            const y = padding.top + (h * i) / 4;
            ctx.beginPath();
            ctx.moveTo(padding.left, y);
            ctx.lineTo(width - padding.right, y);
            ctx.stroke();

            const val = maxW - (range * i) / 4;
            ctx.fillStyle = '#b0b0b0';
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(val.toFixed(1), padding.left - 6, y + 4);
          }

          // X-axis labels
          ctx.textAlign = 'center';
          ctx.fillStyle = '#b0b0b0';
          const xLabels = subset.map(r => {
            const parts = r.date.split('-');
            return parts[1] + '/' + parts[2];
          });
          const step = Math.max(1, Math.floor((subset.length - 1) / 5));
          for (let i = 0; i < subset.length; i += step) {
            ctx.fillText(xLabels[i], getX(i), height - padding.bottom + 20);
          }

          // Data line
          ctx.strokeStyle = '#07C160';
          ctx.lineWidth = 2.5;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          for (let i = 0; i < subset.length; i++) {
            const x = getX(i);
            const y = getY(weights[i]);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Data dots
          for (let i = 0; i < subset.length; i++) {
            const x = getX(i);
            const y = getY(weights[i]);
            ctx.fillStyle = '#07C160';
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        });
    },
  },
});
