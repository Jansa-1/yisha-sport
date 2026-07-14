import { formatDateStr, calcBMI, bmiCategory, bmiCategoryLabels } from '../../utils/health';
import { getHealthProfile, getLatestBodyMetrics, addWeightRecord, addBodyMetrics, getLatestWeight } from '../../utils/storage';
import type { HealthProfile, BodyMetrics } from '../../utils/mock-data';
import { measurementLabels, measurementKeys } from '../../utils/trend-chart';

function todayStr(): string {
  return formatDateStr(new Date());
}

// ===== Component =====

Component({
  data: {
    isLoggedIn: false,
    profile: null as HealthProfile | null,
    latestWeight: null as number | null,
    bmi: null as number | null,
    bmiCategory: '' as string,
    bmiCategoryLabel: '' as string,
    bmiZones: [
      { key: 'underweight', label: '偏瘦', range: '<18.5', flex: 1.85, color: '#3B8EFA' },
      { key: 'normal', label: '标准', range: '18.5-24', flex: 0.55, color: '#07C160' },
      { key: 'overweight', label: '偏重', range: '24-28', flex: 0.4, color: '#FA9D3B' },
      { key: 'obese', label: '肥胖', range: '≥28', flex: 0.7, color: '#EE5A5A' },
    ] as Array<{key:string;label:string;range:string;flex:number;color:string}>,
    bmiPct: 0 as number,
    bmiAdvice: '' as string,
    bmiMarks: [
      { value: '0', pct: 0 },
      { value: '18.5', pct: 52.86 },
      { value: '24', pct: 68.57 },
      { value: '28', pct: 80 },
      { value: '35', pct: 100 },
    ] as Array<{value:string;pct:number}>,

    bodyMetrics: null as BodyMetrics | null,
    measurementLabels,
    measurementKeys,

    // Recording form (all fields together)
    showRecordInput: false,

    // Date picker overlay
    showDateOverlay: false,
    dateOverlayField: '',
    dateYears: [] as number[],
    dateMonths: [] as number[],
    dateDays: [] as number[],
    datePickerValue: [0, 0, 0] as number[],

    formDate: '' as string,
    formWeight: '',
    formBodyFat: '',
    formChest: '',
    formWaist: '',
    formHips: '',
    formBiceps: '',
    formThighLeft: '',
    formThighRight: '',
    formCalfLeft: '',
    formCalfRight: '',
  },

  lifetimes: {
    attached() {
      // Init picker-view column data
      const years: number[] = [];
      for (let y = 2020; y <= 2035; y++) years.push(y);
      const months: number[] = [];
      for (let m = 1; m <= 12; m++) months.push(m);
      const days: number[] = [];
      for (let d = 1; d <= 31; d++) days.push(d);
      this.setData({ dateYears: years, dateMonths: months, dateDays: days });
      this.loadData();
    },
  },

  methods: {
    onShow() {
      const app = getApp<any>();
      this.setData({ isLoggedIn: app.globalData.isLoggedIn });
      this.loadData();
    },

    onGoToProfile() {
      wx.switchTab({ url: '/pages/profile/profile' });
    },

    loadData() {
      const profile = getHealthProfile();
      const latestWeight = getLatestWeight();
      const metrics = getLatestBodyMetrics();
      const bmi = latestWeight && profile?.height ? calcBMI(latestWeight, profile.height) : null;
      const cat = bmi ? bmiCategory(bmi) : 'normal';

      const bmiAdviceMap: Record<string, string> = {
        underweight: '体重偏低，建议增加蛋白质和健康脂肪摄入，配合力量训练逐步增肌，目标BMI提升至18.5以上。',
        normal: '体重标准，继续保持均衡饮食和规律运动，维持当前健康体态。',
        overweight: '体重偏高，建议控制每日热量摄入，增加有氧运动频次，目标减至标准范围（BMI<24）。',
        obese: '体重超标，建议制定系统减重计划，咨询专业营养师，逐步增加运动量，目标BMI降至28以下。',
      };
      const bmiPct = bmi ? Math.min(100, Math.max(0, (bmi / 35) * 100)) : 0;

      this.setData({
        profile, latestWeight, bmi,
        bmiCategory: cat,
        bmiCategoryLabel: bmiCategoryLabels[cat],
        bmiPct,
        bmiAdvice: bmiAdviceMap[cat] || '',
        bodyMetrics: metrics,
        inputDate: todayStr(),
      });
    },

    // ===== Metric Selection → Navigate to trend detail page =====
    onMetricTap(e: any) {
      const key = e.currentTarget.dataset.key as string;
      wx.navigateTo({ url: `/pages/body-trend/body-trend?metric=${key}` });
    },

    // ===== Recording (full form with all fields) =====
    onToggleRecord() {
      if (this.data.showRecordInput) {
        this.setData({ showRecordInput: false });
        return;
      }
      const { bodyMetrics } = this.data;
      this.setData({
        showRecordInput: true,
        formDate: todayStr(),
        formWeight: '',
        formBodyFat: '',
        formChest: '',
        formWaist: '',
        formHips: '',
        formBiceps: '',
        formThighLeft: '',
        formThighRight: '',
        formCalfLeft: '',
        formCalfRight: '',
      });
    },

    onFormInput(e: any) {
      const field = e.currentTarget.dataset.field;
      this.setData({ [field]: e.detail.value });
    },

    onConfirmRecord() {
      const { formDate, formWeight, formBodyFat, formChest, formWaist, formHips, formBiceps, formThighLeft, formThighRight, formCalfLeft, formCalfRight, latestWeight } = this.data;
      const date = formDate || todayStr();

      let hasWeight = false;
      let hasMetrics = false;

      // Weight
      const w = parseFloat(formWeight);
      if (!isNaN(w) && w > 0) {
        addWeightRecord({ date, weight: w });
        hasWeight = true;
      }

      // Body metrics (save if any field is filled)
      const bf = parseFloat(formBodyFat);
      const ch = parseFloat(formChest);
      const wa = parseFloat(formWaist);
      const hi = parseFloat(formHips);
      const bi = parseFloat(formBiceps);
      const tl = parseFloat(formThighLeft);
      const tr = parseFloat(formThighRight);
      const cl = parseFloat(formCalfLeft);
      const cr = parseFloat(formCalfRight);
      const hasAnyMetric = [bf, ch, wa, hi, bi, tl, tr, cl, cr].some(v => !isNaN(v) && v > 0);

      if (hasAnyMetric) {
        const metrics: BodyMetrics = {
          date,
          weight: w > 0 ? w : (latestWeight || 0),
        };
        if (!isNaN(bf) && bf > 0) metrics.bodyFatPercent = bf;
        if (!isNaN(ch) && ch > 0) metrics.chest = ch;
        if (!isNaN(wa) && wa > 0) metrics.waist = wa;
        if (!isNaN(hi) && hi > 0) metrics.hips = hi;
        if (!isNaN(bi) && bi > 0) metrics.biceps = bi;
        if (!isNaN(tl) && tl > 0) metrics.thighLeft = tl;
        if (!isNaN(tr) && tr > 0) metrics.thighRight = tr;
        if (!isNaN(cl) && cl > 0) metrics.calfLeft = cl;
        if (!isNaN(cr) && cr > 0) metrics.calfRight = cr;
        addBodyMetrics(metrics);
        hasMetrics = true;
      }

      if (!hasWeight && !hasMetrics) {
        wx.showToast({ title: '请至少填写一项数据', icon: 'none' });
        return;
      }

      this.setData({ showRecordInput: false });
      this.loadData();
      wx.showToast({ title: '保存成功', icon: 'success' });
    },

    onCancelRecord() {
      this.setData({ showRecordInput: false });
    },

    // ===== Date Picker Overlay (picker-view) =====
    onTapDatePicker(e: any) {
      const field = e.currentTarget.dataset.field;
      const currentVal = (this.data as any)[field] || '';
      let yi = 0, mi = 0, di = 0;
      if (currentVal) {
        const parts = currentVal.split('-');
        yi = this.data.dateYears.indexOf(parseInt(parts[0], 10));
        mi = this.data.dateMonths.indexOf(parseInt(parts[1], 10));
        di = this.data.dateDays.indexOf(parseInt(parts[2], 10));
        if (yi < 0) yi = 0; if (mi < 0) mi = 0; if (di < 0) di = 0;
      } else {
        // Default to today
        const today = new Date();
        yi = this.data.dateYears.indexOf(today.getFullYear());
        mi = this.data.dateMonths.indexOf(today.getMonth() + 1);
        di = this.data.dateDays.indexOf(today.getDate());
        if (yi < 0) yi = 0; if (mi < 0) mi = 0; if (di < 0) di = 0;
      }
      this.setData({
        showDateOverlay: true,
        dateOverlayField: field,
        datePickerValue: [yi, mi, di],
      });
    },

    onPickerViewChange(e: any) {
      this.setData({ datePickerValue: e.detail.value });
    },

    onConfirmDatePicker() {
      const [yi, mi, di] = this.data.datePickerValue;
      const year = this.data.dateYears[yi] || 2025;
      const month = this.data.dateMonths[mi] || 1;
      const maxDay = new Date(year, month, 0).getDate();
      const day = Math.min((di + 1), maxDay);
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const field = this.data.dateOverlayField;
      if (field && dateStr) {
        this.setData({ [field]: dateStr });
      }
      this.setData({ showDateOverlay: false, dateOverlayField: '' });
    },

    onCancelDatePicker() {
      this.setData({ showDateOverlay: false, dateOverlayField: '' });
    },
    noop() {},
  },
});
