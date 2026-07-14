import type { HealthProfile, DietDayLog, DietMacros } from './mock-data';

export function calcBMI(weightKg: number, heightCm: number): number {
  const h = heightCm / 100;
  return Math.round((weightKg / (h * h)) * 10) / 10;
}

export type BMICategory = 'underweight' | 'normal' | 'overweight' | 'obese';

export function bmiCategory(bmi: number): BMICategory {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 24) return 'normal';
  if (bmi < 28) return 'overweight';
  return 'obese';
}

export const bmiCategoryLabels: Record<BMICategory, string> = {
  underweight: '偏瘦',
  normal: '标准',
  overweight: '偏重',
  obese: '肥胖',
};

// Mifflin-St Jeor equation
export function calcBMR(profile: HealthProfile, weight: number): number {
  const { height, age, gender } = profile;
  if (gender === 'male') {
    return Math.round(10 * weight + 6.25 * height - 5 * age + 5);
  }
  return Math.round(10 * weight + 6.25 * height - 5 * age - 161);
}

export function calcDailyCalorieGoal(profile: HealthProfile, weight: number, activityLevel: string): number {
  const bmr = calcBMR(profile, weight);
  const factors: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    veryActive: 1.9,
  };
  return Math.round(bmr * (factors[activityLevel] || 1.55));
}

export function computeDietMacros(log: DietDayLog): DietMacros {
  let calories = 0, protein = 0, carbs = 0, fat = 0;
  for (const meal of log.meals) {
    for (const food of meal.foods) {
      calories += food.calories;
      protein += food.protein;
      carbs += food.carbs;
      fat += food.fat;
    }
  }
  return { calories, protein, carbs, fat };
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 6) return '夜深了';
  if (h < 9) return '早上好';
  if (h < 12) return '上午好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}

export function formatDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateDisplay(d: Date): string {
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const wd = weekDays[d.getDay()];
  return `${m}月${day}日 ${wd}`;
}

export function getWeekDates(endDate: Date): string[] {
  const dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(endDate);
    d.setDate(d.getDate() - i);
    dates.push(formatDateStr(d));
  }
  return dates;
}

// ---- New: Recommend Weight ----

export function recommendWeight(heightCm: number, gender: 'male' | 'female'): { min: number; max: number; ideal: number } {
  const h = heightCm / 100;
  const min = Math.round(18.5 * h * h * 10) / 10;
  const max = Math.round(24 * h * h * 10) / 10;
  const ideal = Math.round(21.7 * h * h * 10) / 10; // BMI 21.7 as ideal midpoint
  return { min, max, ideal };
}

// ---- New: Meal Type Inference ----

export function inferMealType(date: Date): string {
  const h = date.getHours();
  if (h >= 6 && h < 9) return 'breakfast';
  if (h >= 9 && h < 11) return 'snack';
  if (h >= 11 && h < 14) return 'lunch';
  if (h >= 14 && h < 17) return 'snack';
  if (h >= 17 && h < 21) return 'dinner';
  return 'late_night';
}

export const mealTypeNames: Record<string, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '加餐',
  late_night: '宵夜',
};

// ---- New: Weight Plan Calculation ----

export function calcWeightPlan(currentWeight: number, targetWeight: number, targetDateStr: string): {
  totalDiff: number;
  daysRemaining: number;
  dailyDeficit: number;
  weeklyGoal: number;
  suggestion: string;
} {
  const today = new Date();
  const target = new Date(targetDateStr);
  const days = Math.max(1, Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
  const diff = currentWeight - targetWeight; // positive = need to lose, negative = need to gain
  const weeklyGoal = Math.round((diff / (days / 7)) * 10) / 10;
  // 1kg fat ≈ 7700 kcal, daily deficit needed
  const dailyDeficit = Math.round((diff * 7700) / days);

  let suggestion: string;
  if (Math.abs(diff) < 0.5) {
    suggestion = '你已接近目标体重，保持当前饮食和运动习惯即可。';
  } else if (diff > 0) {
    suggestion = `每日需消耗约 ${Math.abs(dailyDeficit)} 千卡热量差，建议控制饮食并保持运动。`;
  } else {
    suggestion = `每日需增加摄入约 ${Math.abs(dailyDeficit)} 千卡，建议增加蛋白质和健康碳水。`;
  }

  return {
    totalDiff: Math.round(diff * 10) / 10,
    daysRemaining: days,
    dailyDeficit,
    weeklyGoal,
    suggestion,
  };
}
