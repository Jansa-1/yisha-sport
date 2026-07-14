var storage = require('../../utils/storage');
var addWorkoutPlan = storage.addWorkoutPlan;
var getPlanById = storage.getPlanById;
var updateWorkoutPlan = storage.updateWorkoutPlan;
var PLAN_ICON_PRESETS = require('../../utils/mock-data').PLAN_ICON_PRESETS;

function getNextPlanId() {
  var key = 'sport_nextPlanId';
  var id = wx.getStorageSync(key);
  var next = (typeof id === 'number' && id >= 100) ? id + 1 : 100;
  wx.setStorageSync(key, next);
  return next;
}

var tempIdCounter = 1;

Component({
  properties: {
    id: { type: String, value: '' },
  },

  data: {
    isEdit: false,
    planName: '',
    selectedCategory: 'strength',
    selectedDifficulty: 'beginner',
    selectedExercises: [],
    newExName: '',
    newExSets: '4',
    newExReps: '12',
    newExWeight: '',
    editIndex: -1,
    iconPresets: PLAN_ICON_PRESETS,
    selectedIcon: '📋',
    selectedIconImage: '',
    categories: [
      { key: 'strength', label: '力量' },
      { key: 'cardio', label: '有氧' },
      { key: 'flexibility', label: '柔韧' },
      { key: 'hiit', label: 'HIIT' },
    ],
    difficulties: [
      { key: 'beginner', label: '入门' },
      { key: 'intermediate', label: '进阶' },
      { key: 'advanced', label: '高级' },
    ],
    // Drag state
    dragState: { active: false, index: -1, startY: 0, rowHeight: 52 },
  },

  lifetimes: {
    attached: function () {
      var id = this.properties.id;
      if (id) {
        var plan = getPlanById(id);
        if (plan) {
          var exercises = plan.exercises.map(function (ex) {
            return {
              tempId: tempIdCounter++,
              name: ex.name,
              customSets: ex.sets || 3,
              customReps: ex.reps || 12,
              customWeight: ex.weight,
            };
          });
          this.setData({
            isEdit: true,
            planName: plan.name,
            selectedCategory: plan.category,
            selectedDifficulty: plan.difficulty,
            selectedExercises: exercises,
            selectedIcon: plan.icon || '📋',
            selectedIconImage: plan.iconImage || '',
          });
        }
      }
      // Query row height for drag threshold after render
      var that = this;
      setTimeout(function () {
        wx.createSelectorQuery().in(that)
          .select('.ex-row').boundingClientRect()
          .exec(function (res) {
            if (res[0] && res[0].height) {
              that.setData({ 'dragState.rowHeight': res[0].height + 8 }); // 8 = gap
            }
          });
      }, 300);
    },
  },

  methods: {
    onNameInput: function (e) {
      this.setData({ planName: e.detail.value });
    },

    onCategoryTap: function (e) {
      this.setData({ selectedCategory: e.currentTarget.dataset.key });
    },

    onDifficultyTap: function (e) {
      this.setData({ selectedDifficulty: e.currentTarget.dataset.key });
    },

    onNewExName: function (e) {
      this.setData({ newExName: e.detail.value });
    },
    onNewExSets: function (e) {
      this.setData({ newExSets: e.detail.value });
    },
    onNewExReps: function (e) {
      this.setData({ newExReps: e.detail.value });
    },
    onNewExWeight: function (e) {
      this.setData({ newExWeight: e.detail.value });
    },

    // ---- Add or Update Exercise ----
    onAddExercise: function () {
      var name = this.data.newExName.trim();
      var sets = parseInt(this.data.newExSets) || 0;
      var reps = parseInt(this.data.newExReps) || 0;
      var weight = parseFloat(this.data.newExWeight) || 0;
      var editIndex = this.data.editIndex;

      if (!name) {
        wx.showToast({ title: '请输入动作名称', icon: 'none' });
        return;
      }
      if (sets <= 0 || reps <= 0) {
        wx.showToast({ title: '请输入有效的组数和次数', icon: 'none' });
        return;
      }

      if (editIndex >= 0) {
        // Update existing exercise
        var exercises = this.data.selectedExercises.slice();
        exercises[editIndex] = {
          tempId: exercises[editIndex].tempId,
          name: name,
          customSets: sets,
          customReps: reps,
          customWeight: weight > 0 ? weight : undefined,
        };
        this.setData({
          selectedExercises: exercises,
          newExName: '',
          newExSets: '4',
          newExReps: '12',
          newExWeight: '',
          editIndex: -1,
        });
      } else {
        // Add new exercise
        var ex = {
          tempId: tempIdCounter++,
          name: name,
          customSets: sets,
          customReps: reps,
          customWeight: weight > 0 ? weight : undefined,
        };
        this.setData({
          selectedExercises: [].concat(this.data.selectedExercises).concat([ex]),
          newExName: '',
          newExSets: '4',
          newExReps: '12',
          newExWeight: '',
        });
      }
    },

    // ---- Edit existing exercise (tap row to populate form) ----
    onEditExercise: function (e) {
      var index = e.currentTarget.dataset.index;
      var ex = this.data.selectedExercises[index];
      this.setData({
        editIndex: index,
        newExName: ex.name,
        newExSets: String(ex.customSets),
        newExReps: String(ex.customReps),
        newExWeight: ex.customWeight ? String(ex.customWeight) : '',
      });
    },

    onCancelEdit: function () {
      this.setData({
        editIndex: -1,
        newExName: '',
        newExSets: '4',
        newExReps: '12',
        newExWeight: '',
      });
    },

    // ---- Remove Exercise ----
    onRemoveExercise: function (e) {
      var tempId = e.currentTarget.dataset.tempId;
      var editIndex = this.data.editIndex;
      var filtered = this.data.selectedExercises.filter(function (ex) { return ex.tempId !== tempId; });
      this.setData({ selectedExercises: filtered });
      // If we removed the exercise being edited, reset edit state
      if (editIndex >= 0) {
        var removedEx = this.data.selectedExercises[editIndex];
        if (!removedEx || removedEx.tempId === tempId || editIndex >= filtered.length) {
          this.onCancelEdit();
        }
      }
    },

    // ---- Drag to Reorder ----
    onExDragStart: function (e) {
      var index = e.currentTarget.dataset.index;
      var touch = e.touches[0];
      this.setData({
        'dragState.active': true,
        'dragState.index': index,
        'dragState.startY': touch.clientY,
      });
    },

    onExDragMove: function (e) {
      var ds = this.data.dragState;
      if (!ds.active) return;
      var touch = e.touches[0];
      var totalDelta = touch.clientY - ds.startY;
      var threshold = ds.rowHeight * 0.7;
      var steps = Math.round(totalDelta / threshold);
      var targetIndex = Math.max(0, Math.min(this.data.selectedExercises.length - 1, ds.index + steps));

      if (targetIndex !== ds.index) {
        var exercises = this.data.selectedExercises.slice();
        var item = exercises.splice(ds.index, 1)[0];
        exercises.splice(targetIndex, 0, item);
        this.setData({
          selectedExercises: exercises,
          'dragState.index': targetIndex,
          'dragState.startY': touch.clientY,
        });
      }
    },

    onExDragEnd: function () {
      if (!this.data.dragState.active) return;
      this.setData({
        'dragState.active': false,
        'dragState.index': -1,
      });
    },

    // ---- Icon ----
    onSelectIcon: function (e) {
      var icon = e.currentTarget.dataset.icon;
      this.setData({ selectedIcon: icon, selectedIconImage: '' });
    },

    onUploadIcon: function () {
      var that = this;
      wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        success: function (res) {
          var tempPath = res.tempFiles[0].tempFilePath;
          try {
            var fs = wx.getFileSystemManager();
            var savedPath = wx.env.USER_DATA_PATH + '/plan_icon_' + Date.now() + '.jpg';
            fs.saveFileSync(tempPath, savedPath);
            that.setData({ selectedIconImage: savedPath, selectedIcon: '' });
          } catch (err) {
            that.setData({ selectedIconImage: tempPath, selectedIcon: '' });
          }
        },
      });
    },

    // ---- Save ----
    onSave: function () {
      var planName = this.data.planName;
      var selectedCategory = this.data.selectedCategory;
      var selectedDifficulty = this.data.selectedDifficulty;
      var selectedExercises = this.data.selectedExercises;
      var isEdit = this.data.isEdit;

      if (!planName.trim()) {
        wx.showToast({ title: '请输入计划名称', icon: 'none' });
        return;
      }
      if (selectedExercises.length === 0) {
        wx.showToast({ title: '请至少添加一个动作', icon: 'none' });
        return;
      }

      var planId = isEdit ? this.properties.id : 'custom_' + getNextPlanId();
      var plan = {
        id: planId,
        name: planName.trim(),
        category: selectedCategory,
        difficulty: selectedDifficulty,
        durationMinutes: Math.round(selectedExercises.reduce(function (sum, ex) { return sum + ex.customSets * ex.customReps * 2 / 60; }, 0)) || 20,
        icon: this.data.selectedIconImage ? '' : this.data.selectedIcon,
        iconImage: this.data.selectedIconImage || undefined,
        exercises: selectedExercises.map(function (ex, i) {
          return {
            id: planId + '_ex_' + i,
            name: ex.name,
            category: selectedCategory,
            description: '',
            icon: '💪',
            sets: ex.customSets,
            reps: ex.customReps,
            weight: ex.customWeight,
          };
        }),
      };

      if (isEdit) {
        updateWorkoutPlan(plan);
      } else {
        addWorkoutPlan(plan);
      }
      wx.showToast({ title: isEdit ? '计划已更新' : '计划创建成功', icon: 'success' });
      setTimeout(function () { wx.navigateBack(); }, 800);
    },
  },
});
