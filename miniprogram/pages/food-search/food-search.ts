import { getFoodList } from '../../utils/storage';
import { getDietLog, saveDietLog } from '../../utils/storage';
import { formatDateStr } from '../../utils/health';
import type { FoodItem, DietDayLog } from '../../utils/mock-data';

Component({
  data: {
    searchKeyword: '',
    allFoods: [] as FoodItem[],
    filteredFoods: [] as FoodItem[],
    selectedMealType: 'lunch',
  },

  lifetimes: {
    attached() {
      const pages = getCurrentPages();
      const current = pages[pages.length - 1] as any;
      const mealType = (current.options || {}).mealType || 'lunch';

      const foods = getFoodList();
      this.setData({
        allFoods: foods,
        filteredFoods: foods,
        selectedMealType: mealType,
      });
    },
  },

  methods: {
    onSearchInput(e: any) {
      const keyword = e.detail.value.toLowerCase();
      this.setData({ searchKeyword: keyword });
      if (!keyword) {
        this.setData({ filteredFoods: this.data.allFoods });
        return;
      }
      const filtered = this.data.allFoods.filter(f =>
        f.name.toLowerCase().includes(keyword)
      );
      this.setData({ filteredFoods: filtered });
    },

    onClearSearch() {
      this.setData({ searchKeyword: '', filteredFoods: this.data.allFoods });
    },

    onSelectFood(e: any) {
      const food = e.currentTarget.dataset.food as FoodItem;

      // If opened in "select" mode (from photo preview), return food via EventChannel
      const pages = getCurrentPages();
      const current = pages[pages.length - 1] as any;
      const mode = (current.options || {}).mode;
      if (mode === 'select') {
        const eventChannel = this.getOpenerEventChannel();
        if (eventChannel) {
          eventChannel.emit('onFoodSelected', { food });
          wx.navigateBack();
          return;
        }
      }

      // Normal mode: add directly to today's diet log
      const today = formatDateStr(new Date());
      const mealType = this.data.selectedMealType;

      let dietLog = getDietLog(today);
      if (!dietLog) {
        dietLog = { date: today, meals: [] };
      }

      let meal = dietLog.meals.find(m => m.mealType === mealType);
      if (!meal) {
        meal = { mealType: mealType as any, foods: [] };
        dietLog.meals.push(meal);
      }
      meal.foods.push(food);
      saveDietLog(dietLog);
      wx.showToast({ title: '已添加', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    },
  },
});
