Component({
  properties: {
    protein: { type: Number, value: 0 },
    carbs: { type: Number, value: 0 },
    fat: { type: Number, value: 0 },
    showLegend: { type: Boolean, value: true },
  },
  computed: {
    total(data: { protein: number; carbs: number; fat: number }) {
      const t = data.protein + data.carbs + data.fat;
      return t > 0 ? t : 1;
    },
    proteinPct(data: { protein: number; carbs: number; fat: number }) {
      const t = data.protein + data.carbs + data.fat || 1;
      return ((data.protein / t) * 100).toFixed(1);
    },
    carbsPct(data: { protein: number; carbs: number; fat: number }) {
      const t = data.protein + data.carbs + data.fat || 1;
      return ((data.carbs / t) * 100).toFixed(1);
    },
    fatPct(data: { protein: number; carbs: number; fat: number }) {
      const t = data.protein + data.carbs + data.fat || 1;
      return ((data.fat / t) * 100).toFixed(1);
    },
  },
});
