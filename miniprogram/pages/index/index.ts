import { getGreeting, computeDietMacros } from '../../utils/health';
import { getExerciseSummary, getDietLog, getWeightGoal, getLatestWeight, setWeightGoal, getUserProfile } from '../../utils/storage';
import type { ExerciseDaySummary, DietDayLog, DietMacros, WeightGoal } from '../../utils/mock-data';

function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function todayDisplay(): string {
  const d = new Date();
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${d.getMonth() + 1}月${d.getDate()}日 ${weekDays[d.getDay()]}`;
}

Component({
  data: {
    loading: true,
    loadError: false,
    isLoggedIn: false,
    greeting: '',
    nickname: '',
    dateDisplay: '',
    exerciseSummary: null as ExerciseDaySummary | null,
    dietLog: null as DietDayLog | null,
    dietMacros: null as DietMacros | null,
    calorieGoal: 2200,
    caloriePercent: 0,
    calorieProgress: 0,
    goalProgressClamped: 0,
    workoutCount: 0,
    weightGoal: null as WeightGoal | null,
    latestWeight: null as number | null,
    weightRemaining: 0,
    goalProgress: 0,
    weightGoalDaysRemaining: 0,

    // Goal setting form
    showGoalForm: false,
    goalInputWeight: '',
    goalInputDate: '',

    // Date picker overlay
    showDateOverlay: false,
    dateOverlayField: '',
    dateYears: [] as number[],
    dateMonths: [] as number[],
    dateDays: [] as number[],
    datePickerValue: [0, 0, 0] as number[],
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
      this.loadData();
    },

    loadData() {
      try {
        const app = getApp<any>();
        // Without login, don't load personal data
        if (!app.globalData.isLoggedIn) {
          this.setData({
            loading: false,
            loadError: false,
            greeting: getGreeting(),
            nickname: '运动达人',
            dateDisplay: todayDisplay(),
            exerciseSummary: null,
            dietLog: null,
            dietMacros: null,
            caloriePercent: 0,
            calorieProgress: 0,
            goalProgressClamped: 0,
            workoutCount: 0,
            weightGoal: null,
            latestWeight: null,
            weightRemaining: 0,
            goalProgress: 0,
            weightGoalDaysRemaining: 0,
          });
          return;
        }
        const today = new Date();
        const dateStr = todayStr();
        const summary = getExerciseSummary(dateStr);
        const dietLog = getDietLog(dateStr);
        const macros = dietLog ? computeDietMacros(dietLog) : null;
        const caloriePercent = macros ? Math.round((macros.calories / this.data.calorieGoal) * 100) : 0;
        const calorieProgress = macros ? Math.min(100, (macros.calories / this.data.calorieGoal) * 100) : 0;
        const workoutCount = summary ? summary.workouts.length : 0;
        const weightGoal = getWeightGoal();
        const latestWeight = getLatestWeight();

        let weightRemaining = 0;
        let goalProgress = 0;
        let weightGoalDaysRemaining = 0;

        if (weightGoal && latestWeight) {
          const diffKg = latestWeight - weightGoal.targetWeight;
          weightRemaining = Math.round(Math.abs(diffKg) * 2 * 10) / 10;
          const totalDiff = Math.abs(weightGoal.startWeight - weightGoal.targetWeight);
          const achieved = Math.abs(weightGoal.startWeight - latestWeight);
          goalProgress = totalDiff > 0 ? Math.round((achieved / totalDiff) * 100) : 100;
          const targetDate = new Date(weightGoal.targetDate);
          weightGoalDaysRemaining = Math.max(0, Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
        }

        const goalProgressClamped = goalProgress > 100 ? 100 : goalProgress;

        const userProfile = getUserProfile();
        const nickname = (userProfile && userProfile.nickName) || '运动达人';

        this.setData({
          loading: false,
          loadError: false,
          greeting: getGreeting(),
          nickname,
          dateDisplay: todayDisplay(),
          exerciseSummary: summary,
          dietLog,
          dietMacros: macros,
          caloriePercent,
          calorieProgress,
          goalProgressClamped,
          workoutCount,
          weightGoal,
          latestWeight,
          weightRemaining,
          goalProgress,
          weightGoalDaysRemaining,
        });
      } catch (err) {
        console.error('[index] loadData error:', err);
        this.setData({ loading: false, loadError: true });
      }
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

    // ===== Goal Setting =====
    onToggleGoalForm() {
      const app = getApp<any>();
      if (!app.globalData.isLoggedIn) {
        wx.showToast({ title: '请先前往「我的」页面登录', icon: 'none', duration: 2000 });
        return;
      }
      this.setData({ showGoalForm: !this.data.showGoalForm });
    },

    onGoalWeightInput(e: any) {
      this.setData({ goalInputWeight: e.detail.value });
    },

    onSetGoal() {
      const app = getApp<any>();
      if (!app.globalData.isLoggedIn) {
        wx.showToast({ title: '请先前往「我的」页面登录', icon: 'none', duration: 2000 });
        return;
      }
      const targetWeight = parseFloat(this.data.goalInputWeight);
      const targetDate = this.data.goalInputDate;
      const latestWeight = this.data.latestWeight;
      if (!targetWeight || targetWeight <= 0) {
        wx.showToast({ title: '请输入有效目标体重', icon: 'none' });
        return;
      }
      if (!targetDate) {
        wx.showToast({ title: '请选择目标日期', icon: 'none' });
        return;
      }
      setWeightGoal({
        targetWeight,
        startWeight: latestWeight || targetWeight,
        startDate: todayStr(),
        targetDate,
      });
      this.setData({ showGoalForm: false });
      this.loadData();
      wx.showToast({ title: '目标已设定', icon: 'success' });
    },

    onTapFitness() {
      wx.switchTab({ url: '/pages/fitness/fitness' });
    },

    onTapDiet() {
      wx.switchTab({ url: '/pages/diet/diet' });
    },

    onTapBody() {
      wx.switchTab({ url: '/pages/body/body' });
    },

    onTapProfile() {
      wx.switchTab({ url: '/pages/profile/profile' });
    },
  },
});
