import { calcBMI, bmiCategory, bmiCategoryLabels } from '../../utils/health';

// BMI classification (Chinese standard: 18.5 / 24 / 28)
// Gauge spans 0–35, zones use absolute % positions — same coordinate system as pointer
const MAX_BMI = 35;

function pct(bmi: number): number {
  return (bmi / MAX_BMI) * 100;
}

// Each zone: exact left% and width% so pointer and zones share the same coordinate system
const ZONES = [
  { label: '偏瘦', range: '< 18.5', left: pct(0),    width: pct(18.5), color: '#3B8EFA' },
  { label: '标准', range: '18.5 ~ 24', left: pct(18.5), width: pct(5.5),  color: '#07C160' },
  { label: '偏重', range: '24 ~ 28',  left: pct(24),   width: pct(4),    color: '#FA9D3B' },
  { label: '肥胖', range: '≥ 28',     left: pct(28),   width: pct(7),    color: '#EE5A5A' },
];

function getCategoryColor(bmi: number): string {
  if (bmi < 18.5) return '#3B8EFA';
  if (bmi < 24) return '#07C160';
  if (bmi < 28) return '#FA9D3B';
  return '#EE5A5A';
}

// Pre-calculated division marker positions
const DIVISIONS = [
  { value: 0,    pct: pct(0) },
  { value: 18.5, pct: pct(18.5) },
  { value: 24,   pct: pct(24) },
  { value: 28,   pct: pct(28) },
  { value: 35,   pct: pct(35) },
];

Component({
  properties: {
    weight: { type: Number, value: 0 },
    height: { type: Number, value: 172 },
  },

  observers: {
    'weight, height'() {
      this.updateBmi();
    },
  },

  lifetimes: {
    attached() {
      this.updateBmi();
    },
  },

  data: {
    zones: ZONES,
    divisions: DIVISIONS,
    bmi: 0 as number,
    categoryLabel: '标准' as string,
    categoryColor: '#07C160' as string,
    pointerPct: 0 as number,
  },

  methods: {
    updateBmi() {
      const { weight, height } = this.properties;
      if (!weight || !height) {
        this.setData({ bmi: 0, categoryLabel: '--', categoryColor: '#07C160', pointerPct: 0 });
        return;
      }
      const bmi = calcBMI(weight, height);
      const cat = bmiCategory(bmi);
      this.setData({
        bmi,
        categoryLabel: bmiCategoryLabels[cat],
        categoryColor: getCategoryColor(bmi),
        pointerPct: Math.min(100, Math.max(0, (bmi / MAX_BMI) * 100)),
      });
    },
  },
});
