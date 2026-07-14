import { formatDateStr } from '../../utils/health';
import { getWorkoutPlansList, movePlanUp, movePlanDown, savePlanOrder, getTodayPlanId, setTodayPlanId, getTodayPlanConfig, clearTodayPlanConfig, getTrainingRecordsForMonth, getTrainingRecordsForDate, getTrainingRecords, getPlanById, saveTrainingRecord, saveExerciseSummary, getExerciseSummary, updateWorkoutPlan, deleteTrainingRecord, type TodayPlanConfig } from '../../utils/storage';
import type { WorkoutPlan, TrainingRecord, ExerciseCompletion } from '../../utils/mock-data';

const categoryLabels: Record<string, string> = {
  strength: '力量', cardio: '有氧', flexibility: '柔韧', hiit: 'HIIT',
};

const PLAN_LABEL_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

const planColorMap = new Map<string, string>();
let colorIndex = 0;
function getPlanColor(planName: string): string {
  if (!planColorMap.has(planName)) {
    planColorMap.set(planName, PLAN_LABEL_COLORS[colorIndex % PLAN_LABEL_COLORS.length]);
    colorIndex++;
  }
  return planColorMap.get(planName)!;
}

Component({
  data: {
    isLoggedIn: false,
    activeTab: 'today' as string,
    tabs: [
      { key: 'today', label: '今日训练' },
      { key: 'plans', label: '计划库' },
      { key: 'history', label: '训练历史' },
    ],

    // Today's training — 3-state machine
    trainingState: 'idle' as string, // 'idle' | 'ready' | 'active'
    todayPlanId: null as string | null,
    todayPlan: null as WorkoutPlan | null,
    todayRecords: [] as TrainingRecord[],
    completions: [] as ExerciseCompletion[],
    completedCount: 0,
    totalCount: 0,

    // Active training
    trainingStarted: false,
    trainingStartTime: 0,
    timerDisplay: '00:00',
    timerInterval: null as number | null,

    // Weight editing
    editWeightIndex: -1,
    editWeightValue: '',

    // Notes editing
    editNotesIndex: -1,
    editNotesValue: '',

    // Plans
    allPlans: [] as WorkoutPlan[],
    sortingMode: false,
    dragState: { active: false, index: -1, startY: 0, offsetY: 0, cardHeight: 65 } as { active: boolean; index: number; startY: number; offsetY: number; cardHeight: number },
    categoryMap: categoryLabels,

    // History (calendar)
    currentYear: 2026,
    currentMonth: 5,
    trainingRecords: [] as TrainingRecord[],
    calendarDays: [] as Array<{ day: number; dateStr: string; recordCount: number; planLabels: Array<{ name: string; color: string }>; isToday: boolean; isOtherMonth: boolean }>,
  },

  lifetimes: {
    attached() {
      const today = new Date();
      this.setData({ currentYear: today.getFullYear(), currentMonth: today.getMonth() + 1 });
      this.loadAll();
    },
  },

  pageLifetimes: {
    show() {
      const app = getApp<any>();
      this.setData({ isLoggedIn: app.globalData.isLoggedIn });

      // If training is active, just refresh timer (don't reset state via loadAll)
      if (this.data.trainingState === 'active') {
        this.resumeTimer();
        return;
      }

      // Also check storage for a persisted active session (app was killed)
      const savedStart = wx.getStorageSync('sport_trainingStartTime');
      if (savedStart && typeof savedStart === 'number') {
        this.resumeFromStorage(savedStart);
        return;
      }

      this.loadAll();
      if (getTodayPlanId()) {
        this.setData({ activeTab: 'today' });
      }
    },
  },

  detached() {
    if (this.data.timerInterval) {
      clearInterval(this.data.timerInterval);
    }
  },

  methods: {
    loadAll() {
      const today = new Date();
      const todayStr = formatDateStr(today);
      const todayPlanId = getTodayPlanId();
      const todayPlan = todayPlanId ? getPlanById(todayPlanId) || null : null;
      const todayRecords = getTrainingRecordsForDate(todayStr);
      const allPlans = getWorkoutPlansList();
      const records = getTrainingRecordsForMonth(this.data.currentYear, this.data.currentMonth);

      // Determine state from todayPlanId + optional config (customized exercise selection)
      let trainingState: string;
      let completions: ExerciseCompletion[] = [];
      let completedCount = 0;

      if (todayPlan) {
        trainingState = 'ready';
        const config = getTodayPlanConfig();
        if (config && config.planId === todayPlan.id) {
          completions = this.buildCompletionsFromConfig(todayPlan, config);
        } else {
          completions = this.buildCompletions(todayPlan);
        }
        // Carry forward weight & notes from last training session
        completions = this.applyLastSession(completions, todayPlan.id);
        completedCount = 0;
      } else {
        trainingState = 'idle';
      }

      const calendarDays = this.buildCalendar(this.data.currentYear, this.data.currentMonth, records);

      this.setData({
        todayPlanId, todayPlan, todayRecords, allPlans,
        trainingState, trainingStarted: false, trainingStartTime: 0,
        timerDisplay: '00:00',
        completions, completedCount, totalCount: completions.length,
        trainingRecords: records, calendarDays,
      });
    },

    buildCompletions(plan: WorkoutPlan): ExerciseCompletion[] {
      return plan.exercises.map(ex => ({
        exerciseId: ex.id,
        exerciseName: ex.name,
        icon: ex.icon,
        completed: false,
        targetSets: ex.sets || 3,
        targetReps: ex.reps || 12,
        targetWeight: ex.weight || 0,
        actualSets: ex.sets || 3,
        actualReps: ex.reps || 12,
        actualWeight: ex.weight || 0,
      }));
    },

    buildCompletionsFromConfig(plan: WorkoutPlan, config: TodayPlanConfig): ExerciseCompletion[] {
      const completions: ExerciseCompletion[] = [];

      // Only include plan exercises that are checked
      for (const ex of plan.exercises) {
        if (config.checkedIds[ex.id]) {
          completions.push({
            exerciseId: ex.id,
            exerciseName: ex.name,
            icon: ex.icon,
            completed: false,
            targetSets: ex.sets || 3,
            targetReps: ex.reps || 12,
            targetWeight: ex.weight || 0,
            actualSets: ex.sets || 3,
            actualReps: ex.reps || 12,
            actualWeight: ex.weight || 0,
          });
        }
      }

      // Add custom exercises
      for (const ce of config.customExercises) {
        completions.push({
          exerciseId: ce.id,
          exerciseName: ce.name,
          icon: ce.icon,
          completed: false,
          targetSets: ce.sets,
          targetReps: ce.reps,
          targetWeight: ce.weight || 0,
          actualSets: ce.sets,
          actualReps: ce.reps,
          actualWeight: ce.weight || 0,
        });
      }

      return completions;
    },

    // Carry forward weight and notes from the most recent training session
    applyLastSession(completions: ExerciseCompletion[], planId: string): ExerciseCompletion[] {
      const allRecords = getTrainingRecords();
      // Find most recent record for this plan (excluding today)
      const today = formatDateStr(new Date());
      const lastRecord = allRecords
        .filter(r => r.planId === planId && r.date !== today)
        .sort((a, b) => b.date.localeCompare(a.date))[0];

      if (!lastRecord) return completions;

      return completions.map(comp => {
        // Find matching exercise in last session
        const lastComp = lastRecord.exercises.find(
          e => e.exerciseId === comp.exerciseId || e.exerciseName === comp.exerciseName
        );
        if (!lastComp) return comp;

        const updated = { ...comp };
        // Carry forward weight from last session
        if (lastComp.actualWeight && lastComp.actualWeight > 0) {
          updated.targetWeight = lastComp.actualWeight;
          updated.actualWeight = lastComp.actualWeight;
        } else if (lastComp.targetWeight && lastComp.targetWeight > 0) {
          updated.targetWeight = lastComp.targetWeight;
          updated.actualWeight = lastComp.targetWeight;
        }
        // Carry forward notes
        if (lastComp.notes) {
          updated.notes = lastComp.notes;
        }
        return updated;
      });
    },

    buildCalendar(year: number, month: number, records: TrainingRecord[]) {
      const days: Array<{ day: number; dateStr: string; recordCount: number; planLabels: Array<{ name: string; color: string }>; isToday: boolean; isOtherMonth: boolean }> = [];
      const today = new Date();
      const todayStr = formatDateStr(today);

      const makeLabels = (dayRecords: TrainingRecord[]): Array<{ name: string; color: string }> => {
        const names = [...new Set(dayRecords.map(r => r.planName))];
        return names.map(name => ({ name, color: getPlanColor(name) }));
      };

      const firstDay = new Date(year, month - 1, 1);
      const lastDay = new Date(year, month, 0);
      const startDayOfWeek = firstDay.getDay();

      const prevLastDay = new Date(year, month - 1, 0);
      for (let i = startDayOfWeek - 1; i >= 0; i--) {
        const d = prevLastDay.getDate() - i;
        const dateStr = `${year}-${(month - 1).toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
        const dayRecords = records.filter(r => r.date === dateStr);
        days.push({ day: d, dateStr, recordCount: dayRecords.length, planLabels: makeLabels(dayRecords), isToday: dateStr === todayStr, isOtherMonth: true });
      }

      for (let d = 1; d <= lastDay.getDate(); d++) {
        const dateStr = `${year}-${month.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
        const dayRecords = records.filter(r => r.date === dateStr);
        days.push({ day: d, dateStr, recordCount: dayRecords.length, planLabels: makeLabels(dayRecords), isToday: dateStr === todayStr, isOtherMonth: false });
      }

      const remaining = 42 - days.length;
      for (let d = 1; d <= remaining; d++) {
        const nextMonth = month === 12 ? 1 : month + 1;
        const nextYear = month === 12 ? year + 1 : year;
        const dateStr = `${nextYear}-${nextMonth.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
        days.push({ day: d, dateStr, recordCount: 0, planLabels: [], isToday: false, isOtherMonth: true });
      }

      return days;
    },

    onGoToProfile() {
      wx.switchTab({ url: '/pages/profile/profile' });
    },

    // ---- Tab switch ----
    onTabTap(e: any) {
      const tab = e.currentTarget.dataset.tab;
      this.setData({ activeTab: tab });
      if (tab === 'history') {
        const records = getTrainingRecordsForMonth(this.data.currentYear, this.data.currentMonth);
        const calendarDays = this.buildCalendar(this.data.currentYear, this.data.currentMonth, records);
        this.setData({ trainingRecords: records, calendarDays });
      }
    },

    // ---- State: Start Training (ready → active) ----
    onStartTraining() {
      const now = Date.now();
      // Persist start time so timer survives app kill
      wx.setStorageSync('sport_trainingStartTime', now);

      const interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - this.data.trainingStartTime) / 1000);
        const mins = Math.floor(elapsed / 60);
        const secs = elapsed % 60;
        this.setData({
          timerDisplay: `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`,
        });
      }, 1000);

      this.setData({
        trainingState: 'active',
        trainingStarted: true,
        trainingStartTime: now,
        timerDisplay: '00:00',
        timerInterval: interval as any,
      });
    },

    // Restart interval after returning from background (in-memory state still alive)
    resumeTimer() {
      const elapsed = Math.floor((Date.now() - this.data.trainingStartTime) / 1000);
      const mins = Math.floor(elapsed / 60);
      const secs = elapsed % 60;
      this.setData({
        timerDisplay: `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`,
      });
      // Restart interval if it was cleared
      if (!this.data.timerInterval) {
        const interval = setInterval(() => {
          const e = Math.floor((Date.now() - this.data.trainingStartTime) / 1000);
          this.setData({
            timerDisplay: `${Math.floor(e / 60).toString().padStart(2, '0')}:${(e % 60).toString().padStart(2, '0')}`,
          });
        }, 1000);
        this.setData({ timerInterval: interval as any });
      }
    },

    // Recover active training after app was killed and restarted
    resumeFromStorage(savedStart: number) {
      // Reload plan data first
      this.loadAll();
      const plan = this.data.todayPlan;
      if (!plan) {
        // Plan no longer available, clean up
        wx.removeStorageSync('sport_trainingStartTime');
        if (getTodayPlanId()) this.setData({ activeTab: 'today' });
        return;
      }

      const now = Date.now();
      const elapsed = Math.floor((now - savedStart) / 1000);
      const mins = Math.floor(elapsed / 60);
      const secs = elapsed % 60;

      const interval = setInterval(() => {
        const e = Math.floor((Date.now() - this.data.trainingStartTime) / 1000);
        this.setData({
          timerDisplay: `${Math.floor(e / 60).toString().padStart(2, '0')}:${(e % 60).toString().padStart(2, '0')}`,
        });
      }, 1000);

      let comps = this.buildCompletions(plan);
      comps = this.applyLastSession(comps, plan.id);

      this.setData({
        activeTab: 'today',
        trainingState: 'active',
        trainingStarted: true,
        trainingStartTime: savedStart,
        timerDisplay: `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`,
        timerInterval: interval as any,
        completions: comps,
        completedCount: 0,
        totalCount: comps.length,
      });
    },

    // Clear persisted training state
    clearTrainingStorage() {
      wx.removeStorageSync('sport_trainingStartTime');
    },

    // ---- State: Toggle Exercise (active only) ----
    onToggleExercise(e: any) {
      if (this.data.trainingState !== 'active') return;
      const idx = e.currentTarget.dataset.index;
      const completions = [...this.data.completions];
      completions[idx] = { ...completions[idx], completed: !completions[idx].completed };
      const completedCount = completions.filter(c => c.completed).length;
      const totalCount = completions.length;

      this.setData({ completions, completedCount });

      if (completedCount === totalCount) {
        wx.showModal({
          title: '训练完成',
          content: '🎉 今日训练已完成！',
          confirmText: '保存训练记录',
          cancelText: '继续编辑',
          success: (res) => {
            if (res.confirm) {
              this.onSaveTraining();
            }
          },
        });
      }
    },

    // ---- Edit Weight (active only) ----
    onWeightTap(e: any) {
      if (this.data.trainingState !== 'active') return;
      const idx = e.currentTarget.dataset.index;
      const completion = this.data.completions[idx];
      this.setData({
        editWeightIndex: idx,
        editWeightValue: String(completion.actualWeight || completion.targetWeight || 0),
      });
    },

    onWeightInput(e: any) {
      this.setData({ editWeightValue: e.detail.value });
    },

    onWeightConfirm() {
      const idx = this.data.editWeightIndex;
      if (idx < 0 || idx >= this.data.completions.length) return;
      const weight = parseFloat(this.data.editWeightValue);
      if (isNaN(weight) || weight < 0) {
        this.setData({ editWeightIndex: -1, editWeightValue: '' });
        return;
      }
      const completions = [...this.data.completions];
      completions[idx] = { ...completions[idx], actualWeight: weight };
      this.setData({ completions, editWeightIndex: -1, editWeightValue: '' });
    },

    onWeightCancel() {
      this.setData({ editWeightIndex: -1, editWeightValue: '' });
    },

    // ---- Edit Notes (active only) ----
    onNotesTap(e: any) {
      if (this.data.trainingState !== 'active') return;
      const idx = e.currentTarget.dataset.index;
      const completion = this.data.completions[idx];
      this.setData({
        editNotesIndex: idx,
        editNotesValue: completion.notes || '',
      });
    },

    onNotesInput(e: any) {
      this.setData({ editNotesValue: e.detail.value });
    },

    onNotesConfirm() {
      const idx = this.data.editNotesIndex;
      if (idx < 0 || idx >= this.data.completions.length) return;
      const notes = this.data.editNotesValue.trim();
      const completions = [...this.data.completions];
      completions[idx] = { ...completions[idx], notes: notes || undefined };
      this.setData({ completions, editNotesIndex: -1, editNotesValue: '' });
    },

    onNotesCancel() {
      this.setData({ editNotesIndex: -1, editNotesValue: '' });
    },

    // ---- State: Exit Training without saving (active only) ----
    onExitTraining() {
      wx.showModal({
        title: '退出训练',
        content: '确定要退出训练吗？当前训练进度不会被保存。',
        confirmText: '确定退出',
        cancelText: '继续训练',
        success: (res) => {
          if (res.confirm) {
            if (this.data.timerInterval) {
              clearInterval(this.data.timerInterval);
            }
            this.clearTrainingStorage();
            this.setData({
              trainingState: 'idle',
              trainingStarted: false,
              timerInterval: null,
              todayPlanId: null,
              todayPlan: null,
              completions: [],
              completedCount: 0,
              totalCount: 0,
            });
            setTodayPlanId(null as any);
            clearTodayPlanConfig();
          }
        },
      });
    },

    // ---- State: End Training Early (active only) ----
    onEndTrainingEarly() {
      wx.showModal({
        title: '提示',
        content: '动作未做完是否结束训练，保存训练记录？',
        confirmText: '保存',
        cancelText: '继续训练',
        success: (res) => {
          if (res.confirm) {
            this.onSaveTraining();
          }
        },
      });
    },

    // ---- Save Training (active → idle) ----
    onSaveTraining() {
      const plan = this.data.todayPlan;
      if (!plan) return;

      if (this.data.timerInterval) {
        clearInterval(this.data.timerInterval);
      }
      this.clearTrainingStorage();

      const now = Date.now();
      const actualDurationSec = Math.floor((now - this.data.trainingStartTime) / 1000);
      const durationMins = Math.max(1, Math.round(actualDurationSec / 60));

      const today = formatDateStr(new Date());

      const record: TrainingRecord = {
        id: 'tr_' + Date.now(),
        date: today,
        planId: plan.id,
        planName: plan.name,
        durationMinutes: durationMins,
        exercises: this.data.completions,
        createdAt: new Date().toISOString(),
      };

      saveTrainingRecord(record);

      // Persist weight & notes back into the plan (for next session defaults)
      const updatedPlan = { ...plan, exercises: plan.exercises.map(ex => {
        const completion = (this.data.completions as ExerciseCompletion[])
          .find(c => c.exerciseId === ex.id);
        if (!completion) return ex;
        return {
          ...ex,
          weight: completion.actualWeight || ex.weight,
        };
      })};
      // Also add custom exercises from config that aren't in the plan
      const config = getTodayPlanConfig();
      if (config) {
        for (const ce of config.customExercises) {
          const alreadyInPlan = updatedPlan.exercises.find(ex => ex.id === ce.id);
          if (!alreadyInPlan) {
            const completion = (this.data.completions as ExerciseCompletion[])
              .find(c => c.exerciseId === ce.id);
            updatedPlan.exercises.push({
              id: ce.id, name: ce.name, category: plan.category,
              description: '自定义动作', icon: ce.icon,
              sets: ce.sets, reps: ce.reps,
              weight: completion?.actualWeight || ce.weight,
            });
          }
        }
      }
      updateWorkoutPlan(updatedPlan);

      // Update exercise summary
      let summary = getExerciseSummary(today);
      if (!summary) {
        summary = { date: today, durationMinutes: 0, steps: 0, workouts: [] };
      }
      summary.durationMinutes += durationMins;
      summary.workouts.push({
        planId: plan.id,
        planName: plan.name,
        durationMinutes: durationMins,
        completed: true,
      });
      saveExerciseSummary(summary);

      // Refresh today's records
      const todayRecords = getTrainingRecordsForDate(today);

      this.setData({
        trainingState: 'idle',
        trainingStarted: false,
        timerInterval: null,
        todayRecords,
      });

      wx.showToast({ title: '训练已保存', icon: 'success' });

      // Refresh history data
      const records = getTrainingRecordsForMonth(this.data.currentYear, this.data.currentMonth);
      const calendarDays = this.buildCalendar(this.data.currentYear, this.data.currentMonth, records);
      this.setData({ trainingRecords: records, calendarDays });
    },

    // ---- Change Plan (ready → plans tab) ----
    onChangePlan() {
      if (this.data.trainingState !== 'ready') return;
      this.setData({ activeTab: 'plans' });
    },

    onDeleteRecord(e: any) {
      const id = e.currentTarget.dataset.id;
      const planName = e.currentTarget.dataset.planName;
      wx.showModal({
        title: '删除训练记录',
        content: `确定删除「${planName}」的训练记录吗？此操作不可恢复。`,
        confirmText: '删除',
        confirmColor: '#EF4444',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            deleteTrainingRecord(id);
            // Refresh today's records
            const today = formatDateStr(new Date());
            const todayRecords = getTrainingRecordsForDate(today);
            this.setData({ todayRecords });
            wx.showToast({ title: '已删除', icon: 'success' });
          }
        },
      });
    },

    onTapTodaySummary(e: any) {
      const recordId = e.currentTarget.dataset.id;
      if (recordId) {
        wx.navigateTo({ url: `/pages/training-detail/training-detail?recordId=${recordId}` });
      }
    },

    // ---- Plans Tab: Move Plan Up/Down ----
    onMovePlanUp(e: any) {
      const id = e.currentTarget.dataset.id;
      movePlanUp(id);
      this.setData({ allPlans: getWorkoutPlansList() });
    },

    onMovePlanDown(e: any) {
      const id = e.currentTarget.dataset.id;
      movePlanDown(id);
      this.setData({ allPlans: getWorkoutPlansList() });
    },

    // ---- Plans Tab: Toggle Sort Mode ----
    onToggleSortMode() {
      const entering = !this.data.sortingMode;
      this.setData({ sortingMode: entering });
      if (entering) {
        // Query actual card height for drag threshold
        wx.createSelectorQuery().in(this)
          .select('.plan-card').boundingClientRect()
          .exec((res) => {
            if (res[0] && res[0].height) {
              this.setData({ 'dragState.cardHeight': res[0].height });
            }
          });
      }
    },

    // ---- Plans Tab: Drag-to-Reorder ----
    onDragStart(e: any) {
      const index = e.currentTarget.dataset.index;
      const touch = e.touches[0];
      this.setData({
        'dragState.active': true,
        'dragState.index': index,
        'dragState.startY': touch.clientY,
        'dragState.offsetY': 0,
      });
    },

    onDragMove(e: any) {
      const ds = this.data.dragState;
      if (!ds.active) return;
      const touch = e.touches[0];
      const totalDelta = touch.clientY - ds.startY;
      const threshold = ds.cardHeight * 0.7;

      // Calculate target shift from the drag start
      const steps = Math.round(totalDelta / threshold);
      const targetIndex = Math.max(0, Math.min(this.data.allPlans.length - 1, ds.index + steps));

      if (targetIndex !== ds.index) {
        const allPlans = [...this.data.allPlans];
        const [item] = allPlans.splice(ds.index, 1);
        allPlans.splice(targetIndex, 0, item);
        // Reset reference point so next swap is relative to new position
        this.setData({
          allPlans,
          'dragState.index': targetIndex,
          'dragState.startY': touch.clientY,
          'dragState.offsetY': 0,
        });
      }
    },

    onDragEnd() {
      if (!this.data.dragState.active) return;
      savePlanOrder(this.data.allPlans);
      this.setData({
        'dragState.active': false,
        'dragState.index': -1,
        'dragState.offsetY': 0,
      });
    },

    // ---- Plans Tab: Preview Plan ----
    onPreviewPlan(e: any) {
      const id = e.currentTarget.dataset.id;
      wx.navigateTo({ url: `/pages/workout-detail/workout-detail?id=${id}&selectable=true` });
    },

    // ---- Plans Tab: Select Today Plan (from recommend or direct) ----
    onSelectTodayPlan(e: any) {
      const id = e.currentTarget.dataset.id;
      setTodayPlanId(id);
      const plan = getPlanById(id);
      if (plan) {
        let comps = this.buildCompletions(plan);
        comps = this.applyLastSession(comps, plan.id);
        this.setData({
          todayPlanId: id, todayPlan: plan,
          trainingState: 'ready',
          trainingStarted: false,
          completions: comps,
          completedCount: 0, totalCount: comps.length,
          activeTab: 'today',
        });
      }
    },

    onGoCreatePlan() {
      wx.navigateTo({ url: '/pages/plan-editor/plan-editor' });
    },

    onGoRecommend() {
      wx.navigateTo({ url: '/pages/plan-recommend/plan-recommend' });
    },

    // ---- History Tab ----
    onPrevMonth() {
      let { currentYear, currentMonth } = this.data;
      if (currentMonth === 1) { currentMonth = 12; currentYear--; }
      else { currentMonth--; }
      const records = getTrainingRecordsForMonth(currentYear, currentMonth);
      const calendarDays = this.buildCalendar(currentYear, currentMonth, records);
      this.setData({ currentYear, currentMonth, calendarDays, trainingRecords: records });
    },

    onNextMonth() {
      let { currentYear, currentMonth } = this.data;
      // Block navigating past current month
      const now = new Date();
      const curYear = now.getFullYear();
      const curMonth = now.getMonth() + 1;
      if (currentYear === curYear && currentMonth >= curMonth) return;
      if (currentMonth === 12) { currentMonth = 1; currentYear++; }
      else { currentMonth++; }
      const records = getTrainingRecordsForMonth(currentYear, currentMonth);
      const calendarDays = this.buildCalendar(currentYear, currentMonth, records);
      this.setData({ currentYear, currentMonth, calendarDays, trainingRecords: records });
    },

    onDayTap(e: any) {
      const dateStr = e.currentTarget.dataset.date;
      const dayData = this.data.calendarDays.find(d => d.dateStr === dateStr);
      if (dayData && dayData.recordCount > 0) {
        wx.navigateTo({ url: `/pages/training-detail/training-detail?date=${dateStr}` });
      }
    },

    onGoTrainingSummary() {
      const { currentYear, currentMonth } = this.data;
      wx.navigateTo({ url: `/pages/training-summary/training-summary?year=${currentYear}&month=${currentMonth}` });
    },
  },
});
