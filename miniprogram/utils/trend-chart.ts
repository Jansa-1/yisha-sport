/**
 * Shared trend chart utilities — extracted from pages/body/body.ts.
 * Used by both body page (metric list) and body-trend page (detail view).
 */

export const measurementLabels: Record<string, { label: string; unit: string }> = {
  bodyFatPercent: { label: '体脂率', unit: '%' },
  chest:           { label: '胸围', unit: 'cm' },
  waist:           { label: '腰围', unit: 'cm' },
  hips:            { label: '臀围', unit: 'cm' },
  biceps:          { label: '臂围', unit: 'cm' },
  thighLeft:       { label: '大腿围(左)', unit: 'cm' },
  thighRight:      { label: '大腿围(右)', unit: 'cm' },
  calfLeft:        { label: '小腿围(左)', unit: 'cm' },
  calfRight:       { label: '小腿围(右)', unit: 'cm' },
};

export const measurementKeys = [
  'bodyFatPercent', 'chest', 'waist', 'hips', 'biceps',
  'thighLeft', 'thighRight', 'calfLeft', 'calfRight',
];

export const chartColors: Record<string, string> = {
  weight: '#07C160',
  bodyFatPercent: '#EE5A5A',
  chest: '#3B8EFA',
  waist: '#FA9D3B',
  hips: '#8B5CF6',
  biceps: '#07C160',
  thighLeft: '#F97316',
  thighRight: '#E8590C',
  calfLeft: '#10B981',
  calfRight: '#059669',
};

export function getMetricUnit(key: string): string {
  if (key === 'weight') return 'kg';
  if (key === 'bodyFatPercent') return '%';
  return 'cm';
}

export function getMetricLabel(key: string): string {
  if (key === 'weight') return '体重';
  return measurementLabels[key]?.label || '';
}

/**
 * Render a trend line chart onto a Canvas 2D context.
 * Identical to the renderer formerly in pages/body/body.ts.
 */
export function renderTrendChart(
  ctx: any,
  width: number,
  height: number,
  data: Array<{ date: string; value: number }>,
  color: string,
  unit: string,
  selectedIndex?: number,
) {
  ctx.clearRect(0, 0, width, height);
  if (data.length === 0) return;

  const padBox = { top: 16, right: 16, bottom: 36, left: 48 };
  const chartW = width - padBox.left - padBox.right;
  const chartH = height - padBox.top - padBox.bottom;

  const values = data.map(d => d.value);
  const minV = Math.floor(Math.min(...values) * 0.95);
  const maxV = Math.ceil(Math.max(...values) * 1.08);
  const range = maxV - minV || 1;

  const getY = (v: number) => padBox.top + chartH - ((v - minV) / range) * chartH;

  // Grid lines
  ctx.strokeStyle = '#f0f0f0';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  for (let i = 0; i <= 4; i++) {
    const y = padBox.top + (chartH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(padBox.left, y);
    ctx.lineTo(width - padBox.right, y);
    ctx.stroke();

    const val = maxV - (range * i) / 4;
    ctx.fillStyle = '#999';
    ctx.font = '10px -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(val.toFixed(unit === '%' ? 1 : 0), padBox.left - 6, y);
  }
  ctx.setLineDash([]);

  // Points
  const stepX = data.length > 1 ? chartW / (data.length - 1) : chartW / 2;
  const points = data.map((d, i) => ({
    x: data.length > 1 ? padBox.left + i * stepX : padBox.left + chartW / 2,
    y: getY(d.value),
  }));

  // Fill area
  if (data.length > 1) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.lineTo(points[points.length - 1].x, padBox.top + chartH);
    ctx.lineTo(points[0].x, padBox.top + chartH);
    ctx.closePath();
    const gradient = ctx.createLinearGradient(0, padBox.top, 0, padBox.top + chartH);
    gradient.addColorStop(0, color + '30');
    gradient.addColorStop(1, color + '05');
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  // Line
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    if (i === 0) ctx.moveTo(points[i].x, points[i].y);
    else ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();

  // Dots — compact, selected point highlighted
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    const selected = selectedIndex !== undefined && i === selectedIndex;
    if (selected) {
      // Highlight ring
      ctx.fillStyle = color + '20';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
      ctx.fill();
      // Filled center
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // X-axis labels (smart skip — max 8 labels)
  const maxLabels = 8;
  const labelStep = Math.max(1, Math.ceil(data.length / maxLabels));
  ctx.fillStyle = '#888';
  ctx.font = '10px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let i = 0; i < data.length; i += labelStep) {
    const parts = data[i].date.split('-');
    const label = parts[1] + '/' + parts[2];
    ctx.fillText(label, points[i].x, padBox.top + chartH + 10);
  }
}
