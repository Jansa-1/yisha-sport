import { getPlanById, setTodayPlanId, setTodayPlanConfig, addWorkoutPlan, getWorkoutPlansList, deleteWorkoutPlan } from '../../utils/storage';
import type { WorkoutPlan, Exercise } from '../../utils/mock-data';

const diffLabels: Record<string, string> = {
  beginner: '入门', intermediate: '进阶', advanced: '高级',
};

const catLabels: Record<string, string> = {
  strength: '力量', cardio: '有氧', flexibility: '柔韧', hiit: 'HIIT',
};

let customIdCounter = 0;

Component({
  properties: {
    id: { type: String, value: '' },
    selectable: { type: String, value: '' },
  },

  data: {
    plan: null as WorkoutPlan | null,
    isSelectable: false,
    isInLibrary: false,
    diffLabels,
    catLabels,

    checkedIds: {} as Record<string, boolean>,
    customExercises: [] as Array<{ id: string; name: string; sets: number; reps: number; weight?: number; icon: string }>,
    showAddForm: false,
    newCustomName: '',
    newCustomSets: 4,
    newCustomReps: 12,
    newCustomWeight: '',
    selectedCount: 0,
  },

  lifetimes: {
    attached() {
      const id = this.properties.id;
      const isSelectable = this.properties.selectable === 'true';
      if (id) {
        const plan = getPlanById(id);
        if (plan) {
          const checkedIds: Record<string, boolean> = {};
          plan.exercises.forEach(ex => { checkedIds[ex.id] = true; });
          const isInLibrary = !!getWorkoutPlansList().find(p => p.id === plan.id);
          this.setData({ plan, isSelectable, isInLibrary, checkedIds, selectedCount: plan.exercises.length });
        } else {
          this.setData({ isSelectable });
        }
      } else {
        this.setData({ isSelectable });
      }
    },
  },

  methods: {
    _recount() {
      const checkedCount = Object.values(this.data.checkedIds).filter(Boolean).length;
      this.setData({ selectedCount: checkedCount + this.data.customExercises.length });
    },

    onToggleCheck(e: any) {
      const id = e.currentTarget.dataset.id;
      const checkedIds = { ...this.data.checkedIds };
      checkedIds[id] = !checkedIds[id];
      this.setData({ checkedIds });
      this._recount();
    },

    onShowAddForm() {
      this.setData({ showAddForm: !this.data.showAddForm });
    },

    onCustomNameInput(e: any) { this.setData({ newCustomName: e.detail.value }); },
    onCustomSetsInput(e: any) { this.setData({ newCustomSets: parseInt(e.detail.value) || 0 }); },
    onCustomRepsInput(e: any) { this.setData({ newCustomReps: parseInt(e.detail.value) || 0 }); },
    onCustomWeightInput(e: any) { this.setData({ newCustomWeight: e.detail.value }); },

    onAddCustomExercise() {
      const name = this.data.newCustomName.trim();
      if (!name) { wx.showToast({ title: '请输入动作名称', icon: 'none' }); return; }
      const sets = this.data.newCustomSets;
      const reps = this.data.newCustomReps;
      const weight = parseFloat(this.data.newCustomWeight) || 0;
      if (sets <= 0 || reps <= 0) { wx.showToast({ title: '请输入有效的组数和次数', icon: 'none' }); return; }

      const ex = { id: 'ce_' + (++customIdCounter), name, sets, reps, weight: weight > 0 ? weight : undefined, icon: '💪' };
      this.setData({
        customExercises: [...this.data.customExercises, ex],
        newCustomName: '', newCustomSets: 4, newCustomReps: 12, newCustomWeight: '',
        showAddForm: false,
      });
      this._recount();
    },

    onRemoveCustom(e: any) {
      const id = e.currentTarget.dataset.id;
      this.setData({
        customExercises: this.data.customExercises.filter((ex: any) => ex.id !== id),
      });
      this._recount();
    },

    onSaveToLibrary() {
      const plan = this.data.plan;
      if (!plan) return;
      if (this.data.selectedCount === 0) {
        wx.showToast({ title: '请至少选择一个动作', icon: 'none' });
        return;
      }
      // Build the plan copy with only checked exercises + custom
      const savedExercises: Exercise[] = plan.exercises
        .filter(ex => this.data.checkedIds[ex.id]);
      for (const ce of this.data.customExercises) {
        savedExercises.push({
          id: ce.id, name: ce.name, category: plan.category,
          description: '自定义动作', icon: ce.icon, sets: ce.sets, reps: ce.reps,
          weight: ce.weight,
        });
      }
      const savedPlan: WorkoutPlan = {
        ...plan,
        id: 'saved_' + plan.id + '_' + Date.now(),
        exercises: savedExercises,
      };
      addWorkoutPlan(savedPlan);
      wx.showToast({ title: '已保存到全部计划', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    },

    onStartTrainingNow() {
      const plan = this.data.plan;
      if (!plan) return;
      if (this.data.selectedCount === 0) {
        wx.showToast({ title: '请至少选择一个动作', icon: 'none' });
        return;
      }

      const doStart = () => {
        setTodayPlanId(plan.id);
        setTodayPlanConfig({
          planId: plan.id,
          planName: plan.name,
          planIcon: plan.icon,
          planIconImage: plan.iconImage,
          checkedIds: this.data.checkedIds,
          customExercises: this.data.customExercises,
        });
        wx.switchTab({ url: '/pages/fitness/fitness' });
      };

      if (this.data.isInLibrary) {
        doStart();
        return;
      }

      wx.showModal({
        title: '保存计划',
        content: '是否添加到计划库？',
        confirmText: '添加',
        cancelText: '不添加',
        success: (res) => {
          if (res.confirm) {
            const savedExercises: Exercise[] = plan.exercises
              .filter(ex => this.data.checkedIds[ex.id]);
            for (const ce of this.data.customExercises) {
              savedExercises.push({
                id: ce.id, name: ce.name, category: plan.category,
                description: '自定义动作', icon: ce.icon, sets: ce.sets, reps: ce.reps,
                weight: ce.weight,
              });
            }
            addWorkoutPlan({
              ...plan,
              id: 'saved_' + plan.id + '_' + Date.now(),
              exercises: savedExercises,
            });
          }
          doStart();
        },
      });
    },

    onEditPlan() {
      const plan = this.data.plan;
      if (!plan) return;
      wx.navigateTo({ url: `/pages/plan-editor/plan-editor?id=${plan.id}` });
    },

    onDeletePlan() {
      const plan = this.data.plan;
      if (!plan) return;
      wx.showModal({
        title: '删除计划',
        content: `确定删除「${plan.name}」吗？此操作不可恢复。`,
        confirmText: '删除',
        confirmColor: '#EF4444',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            deleteWorkoutPlan(plan.id);
            wx.showToast({ title: '已删除', icon: 'success' });
            setTimeout(() => wx.navigateBack(), 800);
          }
        },
      });
    },

    onStartWorkout() {
      wx.showToast({ title: '训练开始！', icon: 'success' });
    },
  },
});
