import { getTrainingRecordsForMonth, getTrainingRecords } from '../../utils/storage';
import type { TrainingRecord } from '../../utils/mock-data';

interface PlanSummary {
  planName: string;
  count: number;
  totalMinutes: number;
}

interface BarItem {
  planName: string;
  count: number;
  totalMinutes: number;
  color: string;
  durationText: string;
  durationUnit: string;
}

interface LineItem {
  label: string;
  minutes: number;
}

const dotColors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

function pad(n: number): string {
  return n < 10 ? '0' + n : String(n);
}

function dateStr(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

function formatWeekLabel(monday: Date, sunday: Date): string {
  return `${pad(monday.getMonth() + 1)}.${pad(monday.getDate())} - ${pad(sunday.getMonth() + 1)}.${pad(sunday.getDate())}`;
}

function getMondayOfWeek(d: Date): Date {
  const dayOfWeek = d.getDay();
  const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const mon = new Date(d);
  mon.setDate(d.getDate() - daysFromMonday);
  mon.setHours(0, 0, 0, 0);
  return mon;
}

function todayMondayStr(): string {
  const m = getMondayOfWeek(new Date());
  return dateStr(m.getFullYear(), m.getMonth() + 1, m.getDate());
}

function getMondayOfFirstWeekInMonth(year: number, month: number): string {
  const firstDay = new Date(year, month - 1, 1);
  const mon = getMondayOfWeek(firstDay);
  return dateStr(mon.getFullYear(), mon.getMonth() + 1, mon.getDate());
}

function buildSummary(records: TrainingRecord[]): PlanSummary[] {
  const map = new Map<string, { count: number; totalMinutes: number }>();
  for (const r of records) {
    const entry = map.get(r.planName) || { count: 0, totalMinutes: 0 };
    entry.count++;
    entry.totalMinutes += r.durationMinutes;
    map.set(r.planName, entry);
  }
  const result: PlanSummary[] = [];
  map.forEach((v, planName) => {
    result.push({ planName, count: v.count, totalMinutes: v.totalMinutes });
  });
  result.sort((a, b) => b.totalMinutes - a.totalMinutes);
  return result;
}

function formatDuration(minutes: number): { value: string; unit: string } {
  if (minutes >= 60) {
    const hours = minutes / 60;
    const value = hours % 1 === 0 ? String(hours) : hours.toFixed(1);
    return { value, unit: '小时' };
  }
  return { value: String(minutes), unit: '分钟' };
}

// ==================== Canvas Chart Renderers ====================

function renderBarChart(
  ctx: any,
  width: number,
  height: number,
  data: BarItem[],
) {
  ctx.clearRect(0, 0, width, height);
  if (data.length === 0) return;

  const padBox = { top: 24, right: 16, bottom: 64, left: 16 };
  const chartW = width - padBox.left - padBox.right;
  const chartH = height - padBox.top - padBox.bottom;

  const maxVal = Math.max(1, ...data.map(d => d.count));
  const yMax = Math.ceil(maxVal * 1.15);

  // Horizontal grid lines
  const gridLines = 4;
  ctx.strokeStyle = '#f0f0f0';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  for (let i = 0; i <= gridLines; i++) {
    const y = padBox.top + (chartH / gridLines) * i;
    ctx.beginPath();
    ctx.moveTo(padBox.left, y);
    ctx.lineTo(width - padBox.right, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Bar layout
  const barGap = 10;
  const maxBarW = 56;
  const rawBarW = (chartW - barGap * (data.length - 1)) / data.length;
  const barW = Math.min(maxBarW, Math.max(20, rawBarW));
  const totalBarsW = barW * data.length + barGap * (data.length - 1);
  const startX = padBox.left + (chartW - totalBarsW) / 2;

  // Draw bars
  for (let i = 0; i < data.length; i++) {
    const x = startX + i * (barW + barGap);
    const barH = (data[i].count / yMax) * chartH;
    const y = padBox.top + chartH - barH;

    const r = Math.min(5, barW / 4);
    ctx.fillStyle = data[i].color;
    ctx.beginPath();
    ctx.moveTo(x, y + barH);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + barW - r, y);
    ctx.quadraticCurveTo(x + barW, y, x + barW, y + r);
    ctx.lineTo(x + barW, y + barH);
    ctx.closePath();
    ctx.fill();

    // Value above bar
    ctx.fillStyle = '#333';
    ctx.font = 'bold 11px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(String(data[i].count), x + barW / 2, y - 4);

    // Plan name below
    let label = data[i].planName;
    if (label.length > 4) label = label.slice(0, 4) + '..';
    ctx.fillStyle = '#888';
    ctx.font = '10px -apple-system, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(label, x + barW / 2, padBox.top + chartH + 10);
  }
}

function renderLineChart(
  ctx: any,
  width: number,
  height: number,
  data: LineItem[],
  selectedIndex?: number,
) {
  ctx.clearRect(0, 0, width, height);
  if (data.length === 0) return;

  const padBox = { top: 20, right: 16, bottom: 52, left: 52 };
  const chartW = width - padBox.left - padBox.right;
  const chartH = height - padBox.top - padBox.bottom;

  const maxVal = Math.max(1, ...data.map(d => d.minutes));

  // Nice Y-axis scale in hours (0.5h or integer steps)
  const maxHours = maxVal / 60;
  let yMaxHours: number;
  if (maxHours <= 0.5) yMaxHours = 0.5;
  else if (maxHours <= 1) yMaxHours = 1;
  else if (maxHours <= 3) yMaxHours = Math.ceil(maxHours * 2) / 2;
  else yMaxHours = Math.ceil(maxHours);

  const stepHours = yMaxHours <= 0.5 ? 0.25 : yMaxHours <= 3 ? 0.5 : 1;
  const yMax = Math.round(yMaxHours * 60);

  // Horizontal grid lines + Y labels (at nice intervals)
  ctx.strokeStyle = '#f0f0f0';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  for (let h = 0; h <= yMaxHours + 0.0001; h += stepHours) {
    const y = padBox.top + chartH - (h / yMaxHours) * chartH;
    ctx.beginPath();
    ctx.moveTo(padBox.left, y);
    ctx.lineTo(width - padBox.right, y);
    ctx.stroke();

    let valLabel: string;
    if (h === 0) {
      valLabel = '0';
    } else {
      const s = h.toFixed(2);
      valLabel = (s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s) + 'h';
    }
    ctx.fillStyle = '#999';
    ctx.font = '10px -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(valLabel, padBox.left - 8, y);
  }
  ctx.setLineDash([]);

  // Zero baseline
  ctx.strokeStyle = '#ddd';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padBox.left, padBox.top + chartH);
  ctx.lineTo(width - padBox.right, padBox.top + chartH);
  ctx.stroke();

  if (data.length === 1) {
    const x = padBox.left + chartW / 2;
    const y = padBox.top + chartH - (data[0].minutes / yMax) * chartH;
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const stepX = chartW / (data.length - 1);

  const points: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < data.length; i++) {
    points.push({
      x: padBox.left + i * stepX,
      y: padBox.top + chartH - (data[i].minutes / yMax) * chartH,
    });
  }

  // Fill area under line
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.lineTo(points[points.length - 1].x, padBox.top + chartH);
  ctx.lineTo(points[0].x, padBox.top + chartH);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, padBox.top, 0, padBox.top + chartH);
  gradient.addColorStop(0, 'rgba(16, 185, 129, 0.2)');
  gradient.addColorStop(1, 'rgba(16, 185, 129, 0.02)');
  ctx.fillStyle = gradient;
  ctx.fill();

  // Draw line
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();

  // Draw data points — selected point highlighted
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    const selected = selectedIndex !== undefined && i === selectedIndex;
    if (selected) {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // X-axis labels
  const maxLabels = 8;
  const labelStep = Math.max(1, Math.ceil(data.length / maxLabels));
  ctx.fillStyle = '#888';
  ctx.font = '10px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let i = 0; i < data.length; i += labelStep) {
    const x = padBox.left + i * stepX;
    ctx.fillText(data[i].label, x, padBox.top + chartH + 10);
  }
}

// ==================== Component ====================

Component({
  properties: {
    year: { type: Number, value: 2026 },
    month: { type: Number, value: 5 },
  },

  data: {
    dotColors,

    // Time state
    selYear: 2026,
    selMonth: 5,
    selWeekMonday: '' as string,

    // Chart periods
    barPeriod: 'month' as string,
    linePeriod: 'day' as string,

    // Bar chart data
    barData: [] as BarItem[],

    // Line chart data
    lineData: [] as LineItem[],

    // Summaries
    weekSummary: [] as PlanSummary[],
    monthSummary: [] as PlanSummary[],
    yearSummary: [] as PlanSummary[],
    weekLabel: '',
    monthLabel: '',
    yearLabel: '',

    // Overview numbers
    totalWorkouts: 0,
    totalMinutes: 0,
    totalDurationText: '' as string,
    totalDurationUnit: '' as string,

    // Nav state
    canNextMonth: true,
    canNextWeek: true,
    canNextYear: true,
    isCurrentMonth: true,
    isCurrentWeek: true,
    isCurrentYear: true,

    // Picker values
    pickerMonthValue: '',
    pickerWeekValue: '',
    pickerYearValue: '',

    // Chart subtitles (period context)
    barChartSubtitle: '' as string,
    lineChartSubtitle: '' as string,

    // Off-screen chart image paths
    barChartImagePath: '' as string,
    lineChartImagePath: '' as string,

    // Selected point index
    lineSelectedIndex: -1,

    // Tooltips
    barTooltip: { visible: false, x: 0, y: 0, label: '', value: '', align: 'center' } as Record<string, any>,
    lineTooltip: { visible: false, x: 0, y: 0, label: '', value: '', align: 'center' } as Record<string, any>,
  },

  lifetimes: {
    attached() {
      const { year: py, month: pm } = this.properties;
      const now = new Date();
      const maxMonth = now.getMonth() + 1;
      const maxYear = now.getFullYear();
      let initYear = py;
      let initMonth = pm;
      if (initYear > maxYear || (initYear === maxYear && initMonth > maxMonth)) {
        initYear = maxYear;
        initMonth = maxMonth;
      }
      const tm = todayMondayStr();
      this.setData({ selYear: initYear, selMonth: initMonth, selWeekMonday: tm });
      this.computeAll();
    },
  },

  methods: {
    // ==================== Data Computation ====================

    computeAll() {
      const { selYear, selMonth, selWeekMonday } = this.data;

      // ---- Week data ----
      const [wy, wm, wd] = selWeekMonday.split('-').map(Number);
      const monday = new Date(wy, wm - 1, wd);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);

      const monStr = dateStr(monday.getFullYear(), monday.getMonth() + 1, monday.getDate());
      const sunStr = dateStr(sunday.getFullYear(), sunday.getMonth() + 1, sunday.getDate());
      const weekLabel = formatWeekLabel(monday, sunday);

      const monMonth = monday.getMonth() + 1;
      const sunMonth = sunday.getMonth() + 1;
      const monYear = monday.getFullYear();
      const sunYear = sunday.getFullYear();
      const weekOverlapsMonth =
        (monYear === selYear && monMonth === selMonth) ||
        (sunYear === selYear && sunMonth === selMonth);
      let resolvedWeekMonday = selWeekMonday;
      let resolvedWeekLabel = weekLabel;
      if (!weekOverlapsMonth) {
        resolvedWeekMonday = getMondayOfFirstWeekInMonth(selYear, selMonth);
        const rMon = new Date(
          parseInt(resolvedWeekMonday.split('-')[0]),
          parseInt(resolvedWeekMonday.split('-')[1]) - 1,
          parseInt(resolvedWeekMonday.split('-')[2]),
        );
        const rSun = new Date(rMon);
        rSun.setDate(rMon.getDate() + 6);
        resolvedWeekLabel = formatWeekLabel(rMon, rSun);
      }

      // ---- Month data ----
      const monthRecords = getTrainingRecordsForMonth(selYear, selMonth);
      const monthLabel = `${selYear}年${selMonth}月`;

      // ---- Year data ----
      const allRecords = getTrainingRecords();
      const yearRecords = allRecords.filter(r => {
        const ry = parseInt(r.date.split('-')[0]);
        return ry === selYear;
      });
      const yearLabel = `${selYear}年`;

      // ---- Summaries ----
      const weekRecords = allRecords.filter(r => r.date >= monStr && r.date <= sunStr);
      const resolvedWeekRecords = resolvedWeekMonday !== selWeekMonday
        ? allRecords.filter(r => {
            const rMonDate = new Date(
              parseInt(resolvedWeekMonday.split('-')[0]),
              parseInt(resolvedWeekMonday.split('-')[1]) - 1,
              parseInt(resolvedWeekMonday.split('-')[2]),
            );
            const rSunDate = new Date(rMonDate);
            rSunDate.setDate(rMonDate.getDate() + 6);
            return r.date >= dateStr(rMonDate.getFullYear(), rMonDate.getMonth() + 1, rMonDate.getDate())
              && r.date <= dateStr(rSunDate.getFullYear(), rSunDate.getMonth() + 1, rSunDate.getDate());
          })
        : weekRecords;

      const weekSummary = buildSummary(resolvedWeekRecords);
      const monthSummary = buildSummary(monthRecords);
      const yearSummary = buildSummary(yearRecords);

      // ---- Bar chart data ----
      const barData = this.computeBarData(selYear, selMonth, resolvedWeekMonday);

      // ---- Line chart data ----
      const lineData = this.computeLineData(selYear, selMonth, allRecords);

      // ---- Overview totals ----
      let totalWorkouts = 0;
      let totalMinutes = 0;
      for (const s of (this.data.barPeriod === 'year' ? yearSummary
        : this.data.barPeriod === 'week' ? weekSummary
        : monthSummary)) {
        totalWorkouts += s.count;
        totalMinutes += s.totalMinutes;
      }
      const totalDur = formatDuration(totalMinutes);

      // ---- Nav state ----
      const now = new Date();
      const curYear = now.getFullYear();
      const curMonth = now.getMonth() + 1;
      const canNextMonth = selYear < curYear || (selYear === curYear && selMonth < curMonth);
      const isCurrentMonth = selYear === curYear && selMonth === curMonth;
      const canNextYear = selYear < curYear;
      const isCurrentYear = selYear === curYear;

      const tmStr = todayMondayStr();
      const canNextWeek = resolvedWeekMonday < tmStr;
      const isCurrentWeek = resolvedWeekMonday === tmStr;

      const pickerMonthValue = `${selYear}-${pad(selMonth)}`;
      const pickerWeekValue = resolvedWeekMonday;
      const pickerYearValue = String(selYear);

      const barChartSubtitle = this.data.barPeriod === 'year' ? yearLabel
        : this.data.barPeriod === 'week' ? resolvedWeekLabel
        : monthLabel;
      const lineChartSubtitle = this.data.linePeriod === 'month' ? yearLabel : monthLabel;

      this.setData({
        selWeekMonday: resolvedWeekMonday,
        weekSummary, monthSummary, yearSummary,
        weekLabel: resolvedWeekLabel, monthLabel, yearLabel,
        barData, lineData,
        totalWorkouts, totalMinutes,
        totalDurationText: totalDur.value,
        totalDurationUnit: totalDur.unit,
        canNextMonth, canNextWeek, canNextYear,
        isCurrentMonth, isCurrentWeek, isCurrentYear,
        pickerMonthValue, pickerWeekValue, pickerYearValue,
        barChartSubtitle, lineChartSubtitle,
        barChartImagePath: '',
        lineChartImagePath: '',
        lineSelectedIndex: -1,
      });

      // Trigger off-screen chart rendering
      this.renderCharts();
    },

    computeBarData(year: number, month: number, weekMonday: string): BarItem[] {
      const allRecords = getTrainingRecords();

      let records: TrainingRecord[];
      if (this.data.barPeriod === 'week') {
        const [wy, wm, wd] = weekMonday.split('-').map(Number);
        const mon = new Date(wy, wm - 1, wd);
        const sun = new Date(mon);
        sun.setDate(mon.getDate() + 6);
        const ms = dateStr(mon.getFullYear(), mon.getMonth() + 1, mon.getDate());
        const ss = dateStr(sun.getFullYear(), sun.getMonth() + 1, sun.getDate());
        records = allRecords.filter(r => r.date >= ms && r.date <= ss);
      } else if (this.data.barPeriod === 'year') {
        records = allRecords.filter(r => parseInt(r.date.split('-')[0]) === year);
      } else {
        records = getTrainingRecordsForMonth(year, month);
      }

      const summary = buildSummary(records);
      return summary.map((s, i) => {
        const dur = formatDuration(s.totalMinutes);
        return {
          planName: s.planName,
          count: s.count,
          totalMinutes: s.totalMinutes,
          color: dotColors[i % dotColors.length],
          durationText: dur.value,
          durationUnit: dur.unit,
        };
      });
    },

    computeLineData(year: number, month: number, allRecords: TrainingRecord[]): LineItem[] {
      if (this.data.linePeriod === 'day') {
        // Show last 7 days only
        const result: LineItem[] = [];
        const today = new Date();
        for (let i = 6; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          const ds = dateStr(d.getFullYear(), d.getMonth() + 1, d.getDate());
          const dayRecords = allRecords.filter(r => r.date === ds);
          const mins = dayRecords.reduce((sum, r) => sum + r.durationMinutes, 0);
          result.push({ label: `${d.getMonth() + 1}.${d.getDate()}`, minutes: mins });
        }
        return result;
      } else if (this.data.linePeriod === 'week') {
        // Weekly duration for selected month
        const weeks: LineItem[] = [];
        const firstDay = new Date(year, month - 1, 1);
        const lastDay = new Date(year, month, 0);
        let cursor = getMondayOfWeek(firstDay);
        let weekIndex = 0;
        while (cursor <= lastDay) {
          weekIndex++;
          const sun = new Date(cursor);
          sun.setDate(cursor.getDate() + 6);
          const ms = dateStr(cursor.getFullYear(), cursor.getMonth() + 1, cursor.getDate());
          const ss = dateStr(sun.getFullYear(), sun.getMonth() + 1, sun.getDate());
          const weekRecords = allRecords.filter(r => r.date >= ms && r.date <= ss);
          const mins = weekRecords.reduce((sum, r) => sum + r.durationMinutes, 0);
          weeks.push({ label: `第${weekIndex}周`, minutes: mins });
          cursor.setDate(cursor.getDate() + 7);
        }
        return weeks;
      } else {
        const result: LineItem[] = [];
        for (let m = 1; m <= 12; m++) {
          const monthRecords = getTrainingRecordsForMonth(year, m);
          const mins = monthRecords.reduce((sum, r) => sum + r.durationMinutes, 0);
          result.push({ label: `${m}月`, minutes: mins });
        }
        return result;
      }
    },

    // ==================== Off-screen Chart Rendering ====================

    renderCharts() {
      setTimeout(() => {
        this.drawBarChart();
        this.drawLineChart();
      }, 200);
    },

    drawBarChart() {
      if (this.data.barData.length === 0) return;

      const query = this.createSelectorQuery();
      query.select('#offscreenBarCanvas')
        .fields({ node: true, size: true })
        .exec((res: any[]) => {
          if (!res || !res[0] || !res[0].node) return;
          const canvas = res[0].node;
          const ctx = canvas.getContext('2d');

          const dpr = Math.min(wx.getSystemInfoSync().pixelRatio || 2, 2);
          const w = 686;
          const h = 320;
          canvas.width = w;
          canvas.height = h;
          ctx.scale(dpr, dpr);

          // White background
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w / dpr, h / dpr);

          renderBarChart(ctx, w / dpr, h / dpr, this.data.barData);

          wx.canvasToTempFilePath({
            canvas,
            success: (res2: any) => {
              this.setData({ barChartImagePath: res2.tempFilePath });
            },
            fail: (err: any) => {
              console.error('[training-summary] bar canvasToTempFilePath fail:', err);
            },
          });
        });
    },

    drawLineChart() {
      if (this.data.lineData.length === 0) return;

      const query = this.createSelectorQuery();
      query.select('#offscreenLineCanvas')
        .fields({ node: true, size: true })
        .exec((res: any[]) => {
          if (!res || !res[0] || !res[0].node) return;
          const canvas = res[0].node;
          const ctx = canvas.getContext('2d');

          const dpr = Math.min(wx.getSystemInfoSync().pixelRatio || 2, 2);
          const w = 686;
          const h = 280;
          canvas.width = w;
          canvas.height = h;
          ctx.scale(dpr, dpr);

          // White background
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w / dpr, h / dpr);

          const lsi = this.data.lineSelectedIndex >= 0 ? this.data.lineSelectedIndex : undefined;
          renderLineChart(ctx, w / dpr, h / dpr, this.data.lineData, lsi);

          wx.canvasToTempFilePath({
            canvas,
            success: (res2: any) => {
              this.setData({ lineChartImagePath: res2.tempFilePath });
            },
            fail: (err: any) => {
              console.error('[training-summary] line canvasToTempFilePath fail:', err);
            },
          });
        });
    },

    // ==================== Chart Tap Handlers (Tooltip) ====================

    onBarChartTap(e: any) {
      const tooltip = this.data.barTooltip;
      if (tooltip.visible) {
        this.setData({ 'barTooltip.visible': false });
        return;
      }
      const barData = this.data.barData as BarItem[];
      if (barData.length === 0) return;

      const x = e.detail.x;
      const query = this.createSelectorQuery();
      query.select('#barChartWrap').boundingClientRect((rect: any) => {
        if (!rect || rect.width === 0) return;
        // Bar chart padBox: left=16, right=16; 16/686=2.3%, range=0.954
        var pct = x / rect.width;
        pct = Math.max(0, Math.min(1, (pct - 0.023) / 0.954));
        var idx = Math.round(pct * (barData.length - 1));
        if (idx < 0 || idx >= barData.length) return;
        const item = barData[idx];
        let align = 'center';
        if (x < 60) align = 'left';
        else if (x > rect.width - 60) align = 'right';
        this.setData({
          barTooltip: {
            visible: true,
            x: x,
            y: 10,
            label: item.planName,
            value: `${item.count}次 · ${item.durationText}${item.durationUnit}`,
            align: align,
          },
        });
      }).exec();
    },

    onLineChartTap(e: any) {
      const tooltip = this.data.lineTooltip;
      if (tooltip.visible) {
        this.setData({ 'lineTooltip.visible': false, lineSelectedIndex: -1 });
        this.drawLineChart();
        return;
      }
      const lineData = this.data.lineData as LineItem[];
      if (lineData.length === 0) return;

      const x = e.detail.x;
      const query = this.createSelectorQuery();
      query.select('#lineChartWrap').boundingClientRect((rect: any) => {
        if (!rect || rect.width === 0) return;
        // Canvas is 686px fixed; left padding 52/686=7.6%, right 16/686=2.3%
        var pct = x / rect.width;
        pct = Math.max(0, Math.min(1, (pct - 0.076) / 0.901));
        var idx = Math.min(lineData.length - 1, Math.max(0, Math.round(pct * (lineData.length - 1))));
        const item = lineData[idx];
        const dur = formatDuration(item.minutes);
        var lineAlign = 'center';
        if (x < 60) lineAlign = 'left';
        else if (x > rect.width - 60) lineAlign = 'right';
        this.setData({
          lineSelectedIndex: idx,
          lineTooltip: {
            visible: true,
            x: x,
            y: 10,
            label: item.label,
            value: dur.value + dur.unit,
            align: lineAlign,
          },
        });
        var that = this;
        setTimeout(function () { that.drawLineChart(); }, 100);
      }).exec();
    },

    // ==================== Period Switchers ====================

    onBarPeriodTap(e: any) {
      const period = e.currentTarget.dataset.period as string;
      if (period === this.data.barPeriod) return;
      this.setData({ barPeriod: period, barChartImagePath: '' });
      const bd = this.computeBarData(this.data.selYear, this.data.selMonth, this.data.selWeekMonday);
      let totalWorkouts = 0;
      let totalMinutes = 0;
      const summary = buildSummary(
        period === 'year'
          ? getTrainingRecords().filter(r => parseInt(r.date.split('-')[0]) === this.data.selYear)
          : period === 'week'
            ? (() => {
                const [wy, wm, wd] = this.data.selWeekMonday.split('-').map(Number);
                const mon = new Date(wy, wm - 1, wd);
                const sun = new Date(mon);
                sun.setDate(mon.getDate() + 6);
                return getTrainingRecords().filter(r =>
                  r.date >= dateStr(mon.getFullYear(), mon.getMonth() + 1, mon.getDate()) &&
                  r.date <= dateStr(sun.getFullYear(), sun.getMonth() + 1, sun.getDate()));
              })()
            : getTrainingRecordsForMonth(this.data.selYear, this.data.selMonth)
      );
      for (const s of summary) { totalWorkouts += s.count; totalMinutes += s.totalMinutes; }
      const totalDur = formatDuration(totalMinutes);
      const barChartSubtitle = period === 'year' ? this.data.yearLabel
        : period === 'week' ? this.data.weekLabel : this.data.monthLabel;
      this.setData({ barData: bd, totalWorkouts, totalMinutes, totalDurationText: totalDur.value, totalDurationUnit: totalDur.unit, barChartSubtitle });
      setTimeout(() => this.drawBarChart(), 150);
    },

    onLinePeriodTap(e: any) {
      const period = e.currentTarget.dataset.period as string;
      if (period === this.data.linePeriod) return;
      this.setData({ linePeriod: period, lineChartImagePath: '', lineSelectedIndex: -1 });
      const ld = this.computeLineData(this.data.selYear, this.data.selMonth, getTrainingRecords());
      const lineChartSubtitle = period === 'month' ? this.data.yearLabel : this.data.monthLabel;
      this.setData({ lineData: ld, lineChartSubtitle });
      setTimeout(() => this.drawLineChart(), 150);
    },

    // ==================== Month Navigation ====================

    onPrevMonth() {
      let { selYear, selMonth } = this.data;
      if (selMonth === 1) { selMonth = 12; selYear--; }
      else { selMonth--; }
      this.setData({ selYear, selMonth });
      this.computeAll();
    },

    onNextMonth() {
      if (!this.data.canNextMonth) return;
      let { selYear, selMonth } = this.data;
      if (selMonth === 12) { selMonth = 1; selYear++; }
      else { selMonth++; }
      this.setData({ selYear, selMonth });
      this.computeAll();
    },

    onMonthPickerChange(e: any) {
      const [y, m] = e.detail.value.split('-').map(Number);
      this.setData({ selYear: y, selMonth: m });
      this.computeAll();
    },

    // ==================== Year Navigation ====================

    onPrevYear() {
      let { selYear } = this.data;
      selYear--;
      this.setData({ selYear });
      this.computeAll();
    },

    onNextYear() {
      if (!this.data.canNextYear) return;
      let { selYear } = this.data;
      selYear++;
      this.setData({ selYear });
      this.computeAll();
    },

    onYearPickerChange(e: any) {
      const y = parseInt(e.detail.value);
      this.setData({ selYear: y });
      this.computeAll();
    },

    // ==================== Week Navigation ====================

    onPrevWeek() {
      const [wy, wm, wd] = this.data.selWeekMonday.split('-').map(Number);
      const monday = new Date(wy, wm - 1, wd);
      monday.setDate(monday.getDate() - 7);
      this.setData({ selWeekMonday: dateStr(monday.getFullYear(), monday.getMonth() + 1, monday.getDate()) });
      this.computeAll();
    },

    onNextWeek() {
      if (!this.data.canNextWeek) return;
      const [wy, wm, wd] = this.data.selWeekMonday.split('-').map(Number);
      const monday = new Date(wy, wm - 1, wd);
      monday.setDate(monday.getDate() + 7);
      this.setData({ selWeekMonday: dateStr(monday.getFullYear(), monday.getMonth() + 1, monday.getDate()) });
      this.computeAll();
    },

    onWeekPickerChange(e: any) {
      const [y, m, d] = e.detail.value.split('-').map(Number);
      const pickedMonday = getMondayOfWeek(new Date(y, m - 1, d));
      const newMonday = dateStr(pickedMonday.getFullYear(), pickedMonday.getMonth() + 1, pickedMonday.getDate());
      if (newMonday > todayMondayStr()) return;
      this.setData({ selWeekMonday: newMonday });
      this.computeAll();
    },

    // ==================== Back-to-Current ====================

    onGoCurrentMonth() {
      const now = new Date();
      this.setData({
        selYear: now.getFullYear(),
        selMonth: now.getMonth() + 1,
        selWeekMonday: todayMondayStr(),
      });
      this.computeAll();
    },

    onGoCurrentWeek() {
      this.setData({ selWeekMonday: todayMondayStr() });
      this.computeAll();
    },

    onGoCurrentYear() {
      const now = new Date();
      this.setData({
        selYear: now.getFullYear(),
        selMonth: now.getMonth() + 1,
        selWeekMonday: todayMondayStr(),
      });
      this.computeAll();
    },
  },
});
