import { formatDateStr, formatDateDisplay, computeDietMacros, inferMealType, mealTypeNames } from '../../utils/health';
import { getDietLog, saveDietLog, getRecommendedFoods } from '../../utils/storage';
import type { DietDayLog, DietMacros, MealEntry, FoodItem } from '../../utils/mock-data';

const mealTypeIcons: Record<string, string> = {
  breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍪', late_night: '🌜',
};

const mealTypeOrder = ['breakfast', 'lunch', 'dinner', 'snack', 'late_night'];

Component({
  data: {
    isLoggedIn: false,
    selectedDate: '',
    dateDisplay: '',
    dietLog: null as DietDayLog | null,
    macros: null as DietMacros | null,
    calorieGoal: 2200,
    mealTypeOrder,
    mealTypeIcons,
    mealTypeNames,

    // Photo recognition
    showPhotoPreview: false,
    photoPath: '',
    photoCandidates: [] as FoodItem[],
    inferredMealType: 'lunch' as string,

    // AI states
    photoLoading: false,
    photoError: '',
    photoFromAI: false,

    // Multi-select
    selectedCandidateIds: {} as Record<string, boolean>,
    selectionCount: 0,

    // Serving adjustment
    candidateServings: {} as Record<string, number>,

    // Meal picker
    showMealPicker: false,
    suggestedMealType: 'lunch' as string,
  },

  lifetimes: {
    attached() {
      const today = new Date();
      this.setData({
        selectedDate: formatDateStr(today),
        dateDisplay: formatDateDisplay(today),
      });
      this.loadDiet();
    },
  },

  pageLifetimes: {
    show() {
      const app = getApp<any>();
      this.setData({ isLoggedIn: app.globalData.isLoggedIn });
      this.loadDiet();
    },
  },

  methods: {
    onGoToProfile() {
      wx.switchTab({ url: '/pages/profile/profile' });
    },

    loadDiet() {
      const log = getDietLog(this.data.selectedDate);
      const macros = log ? computeDietMacros(log) : null;
      this.setData({ dietLog: log, macros });
    },

    onPrevDay() {
      const d = new Date(this.data.selectedDate);
      d.setDate(d.getDate() - 1);
      this.setData({ selectedDate: formatDateStr(d), dateDisplay: formatDateDisplay(d) });
      this.loadDiet();
    },

    onNextDay() {
      const d = new Date(this.data.selectedDate);
      d.setDate(d.getDate() + 1);
      this.setData({ selectedDate: formatDateStr(d), dateDisplay: formatDateDisplay(d) });
      this.loadDiet();
    },

    onDateChange(e: any) {
      const dateStr = e.detail.value;
      const d = new Date(dateStr);
      this.setData({ selectedDate: dateStr, dateDisplay: formatDateDisplay(d) });
      this.loadDiet();
    },

    // ===== Photo → AI Recognition =====

    onTakePhoto() {
      wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['camera', 'album'],
        success: (res) => {
          const photoPath = res.tempFiles[0].tempFilePath;
          const inferred = inferMealType(new Date());
          this.setData({
            showPhotoPreview: true,
            photoPath,
            photoCandidates: [],
            candidateServings: {},
            inferredMealType: inferred,
            suggestedMealType: inferred,
            photoLoading: true,
            photoError: '',
            photoFromAI: false,
            selectedCandidateIds: {},
            selectionCount: 0,
            showMealPicker: false,
          });
          // Compress then recognize
          this.compressAndRecognize(photoPath, inferred);
        },
        fail: () => {
          wx.showToast({ title: '取消拍照', icon: 'none' });
        },
      });
    },

    compressAndRecognize(photoPath: string, mealType: string) {
      const that = this;
      wx.showLoading({ title: 'AI 识别中...', mask: true });
      // Compress aggressively: keep base64 well under 6MB cloud function limit
      // 600px width @ quality 50 → typically 30-80KB → ~40-110KB base64
      wx.compressImage({
        src: photoPath,
        quality: 50,
        compressedWidth: 600,
        success(compressRes) {
          that.callCloudFunction(compressRes.tempFilePath);
        },
        fail() {
          // Try original only if compress fails (rare)
          wx.showLoading({ title: 'AI 识别中...', mask: true });
          that.callCloudFunction(photoPath);
        },
      });
    },

    callCloudFunction(photoPath: string) {
      const that = this;
      const fs = wx.getFileSystemManager();
      fs.readFile({
        filePath: photoPath,
        encoding: 'base64',
        success(base64Res) {
          const base64 = base64Res.data as string;
          console.log(`[diet] Image base64 size: ${(base64.length / 1024).toFixed(1)} KB`);
          wx.cloud.callFunction({
            name: 'recognizeFood',
            data: {
              imageBase64: base64,
              mimeType: 'image/jpeg',
            },
            success(res: any) {
              wx.hideLoading();
              const data = res.result;
              if (data.success && data.foods && data.foods.length > 0) {
                // Initialize servings to 1 for each AI-recognized food
                const servings: Record<string, number> = {};
                for (const f of data.foods) servings[f.id] = 1;
                that.setData({
                  photoCandidates: data.foods,
                  candidateServings: servings,
                  photoLoading: false,
                  photoFromAI: true,
                });
                wx.showToast({ title: `识别到${data.foods.length}种食物`, icon: 'success' });
              } else {
                const errMsg = data.error || '未识别到食物';
                const hint = data.hint || '';
                console.warn('[diet] AI recognition failed:', errMsg, hint);
                that.onAIRecognitionError(errMsg + (hint ? '\n' + hint : ''));
              }
            },
            fail(err: any) {
              wx.hideLoading();
              console.error('[diet] Cloud function error:', err);
              // Check if cloud function is deployed
              const msg = err.errMsg || '云函数调用失败';
              if (msg.includes('not found') || msg.includes('NOT_FOUND')) {
                that.onAIRecognitionError('云函数未部署，请在微信开发者工具中右键 cloudfunctions/recognizeFood → 上传并部署');
              } else if (msg.includes('timeout')) {
                that.onAIRecognitionError('识别超时，请重试');
              } else {
                that.onAIRecognitionError(msg);
              }
            },
          });
        },
        fail(err: any) {
          wx.hideLoading();
          console.error('[diet] Read file error:', err);
          that.onAIRecognitionError('读取图片失败');
        },
      });
    },

    onAIRecognitionError(msg: string) {
      wx.showToast({ title: msg, icon: 'none', duration: 2500 });
      const mealType = this.data.inferredMealType;
      const candidates = getRecommendedFoods(mealType);
      const servings: Record<string, number> = {};
      for (const f of candidates) servings[f.id] = 1;
      this.setData({
        photoCandidates: candidates,
        candidateServings: servings,
        photoLoading: false,
        photoError: msg,
        photoFromAI: false,
      });
    },

    // ===== Multi-Select =====

    onToggleCandidate(e: any) {
      const id = e.currentTarget.dataset.foodId as string;
      const selected = { ...this.data.selectedCandidateIds };
      if (selected[id]) {
        delete selected[id];
      } else {
        selected[id] = true;
      }
      const count = Object.keys(selected).length;
      this.setData({ selectedCandidateIds: selected, selectionCount: count });
    },

    onSelectAllCandidates() {
      const ids: Record<string, boolean> = {};
      for (const f of this.data.photoCandidates) {
        ids[f.id] = true;
      }
      this.setData({ selectedCandidateIds: ids, selectionCount: this.data.photoCandidates.length });
    },

    onDeselectAllCandidates() {
      this.setData({ selectedCandidateIds: {}, selectionCount: 0 });
    },

    // ===== Serving Adjustment =====

    onAdjustServing(e: any) {
      const foodId = e.currentTarget.dataset.foodId as string;
      const delta = parseInt(e.currentTarget.dataset.delta) as number;
      const servings = { ...this.data.candidateServings };
      servings[foodId] = Math.max(1, (servings[foodId] || 1) + delta);
      this.setData({ candidateServings: servings });
    },

    // ===== Confirm → Meal Picker =====

    onConfirmSelection() {
      if (this.data.selectionCount === 0) {
        wx.showToast({ title: '请至少选择一项食物', icon: 'none' });
        return;
      }
      this.setData({ showMealPicker: true });
    },

    onPickMealType(e: any) {
      const mealType = e.currentTarget.dataset.mealType as string;
      const selectedIds = this.data.selectedCandidateIds;
      const candidates = this.data.photoCandidates;

      // Collect selected foods
      const selectedFoods = candidates.filter(f => selectedIds[f.id]);
      if (selectedFoods.length === 0) return;

      // Add to diet log
      let log = getDietLog(this.data.selectedDate);
      if (!log) {
        log = { date: this.data.selectedDate, meals: [] };
      }

      let meal = log.meals.find(m => m.mealType === mealType);
      if (!meal) {
        meal = { mealType: mealType as MealEntry['mealType'], foods: [] };
        log.meals.push(meal);
      }

      for (const food of selectedFoods) {
        const times = this.data.candidateServings[food.id] || 1;
        meal.foods.push({
          ...food,
          calories: food.calories * times,
          protein: Math.round(food.protein * times * 10) / 10,
          carbs: Math.round(food.carbs * times * 10) / 10,
          fat: Math.round(food.fat * times * 10) / 10,
          portion: times > 1 ? `${food.portion} x${times}` : food.portion,
        });
      }
      saveDietLog(log);

      // Reset all states
      this.setData({
        showPhotoPreview: false, photoPath: '', photoCandidates: [],
        inferredMealType: 'lunch', suggestedMealType: 'lunch',
        photoLoading: false, photoError: '', photoFromAI: false,
        selectedCandidateIds: {}, selectionCount: 0, showMealPicker: false,
        candidateServings: {},
      });
      this.loadDiet();
      wx.showToast({ title: `已添加${selectedFoods.length}项到${mealTypeNames[mealType]}`, icon: 'success' });
    },

    onCancelMealPicker() {
      this.setData({ showMealPicker: false });
    },

    // ===== Actions =====

    onRetryAI() {
      if (!this.data.photoPath) return;
      this.setData({
        photoLoading: true, photoError: '', photoCandidates: [],
        photoFromAI: false, selectedCandidateIds: {}, selectionCount: 0,
        showMealPicker: false, candidateServings: {},
      });
      this.compressAndRecognize(this.data.photoPath, this.data.inferredMealType);
    },

    onCancelPhoto() {
      this.setData({
        showPhotoPreview: false, photoPath: '', photoCandidates: [],
        inferredMealType: 'lunch', suggestedMealType: 'lunch',
        photoLoading: false, photoError: '', photoFromAI: false,
        selectedCandidateIds: {}, selectionCount: 0, showMealPicker: false,
        candidateServings: {},
      });
    },

    onSearchInPreview() {
      const mealType = this.data.inferredMealType;
      const that = this;
      wx.navigateTo({
        url: `/pages/food-search/food-search?mealType=${mealType}&mode=select`,
        events: {
          onFoodSelected(data: { food: import('../../utils/mock-data').FoodItem }) {
            const newFood = { ...data.food, id: data.food.id + '_manual_' + Date.now() };
            const candidates = [...that.data.photoCandidates, newFood];
            const servings = { ...that.data.candidateServings };
            servings[newFood.id] = 1;
            that.setData({ photoCandidates: candidates, candidateServings: servings });
            wx.showToast({ title: `已添加「${data.food.name}」`, icon: 'success' });
          },
        },
      });
    },

    onAddFood(e: any) {
      const mealType = e.currentTarget.dataset.mealType || 'lunch';
      wx.navigateTo({ url: `/pages/food-search/food-search?mealType=${mealType}` });
    },
  },
});
