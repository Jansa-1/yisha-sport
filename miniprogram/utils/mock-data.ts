// ---- Core Data Models ----

export interface HealthProfile {
  height: number; // cm
  age: number;
  gender: 'male' | 'female';
}

export interface WeightRecord {
  date: string; // 'YYYY-MM-DD'
  weight: number; // kg
}

export interface BodyMetrics {
  date: string;
  weight: number;
  bodyFatPercent?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  biceps?: number;
  thighLeft?: number;
  thighRight?: number;
  calfLeft?: number;
  calfRight?: number;
}

export interface FoodItem {
  id: string;
  name: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealEntry {
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'late_night';
  foods: FoodItem[];
}

export interface DietDayLog {
  date: string;
  meals: MealEntry[];
}

export interface Exercise {
  id: string;
  name: string;
  category: string;
  description: string;
  icon: string;
  sets?: number;
  reps?: number;
  weight?: number;       // kg, default recommended weight
  durationSeconds?: number;
}

export interface WorkoutPlan {
  id: string;
  name: string;
  category: 'strength' | 'cardio' | 'flexibility' | 'hiit';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  durationMinutes: number;
  exercises: Exercise[];
  icon: string;
  iconImage?: string;
  gender?: 'male' | 'female' | 'unisex';
}

// ---- Preset Plan Icon Library ----

export const PLAN_ICON_PRESETS = [
  { icon: '🏋️', label: '力量/杠铃', tags: ['strength', 'upper', 'arms', 'back'] },
  { icon: '💦', label: '有氧/燃脂', tags: ['cardio'] },
  { icon: '💪', label: '手臂', tags: ['arms', 'upper'] },
  { icon: '🦵', label: '下肢', tags: ['lower'] },
  { icon: '🎯', label: '核心/腹部', tags: ['core', 'abs'] },
  { icon: '🔙', label: '背部', tags: ['back'] },
  { icon: '🔥', label: 'HIIT', tags: ['hiit'] },
  { icon: '🧘', label: '瑜伽/柔韧', tags: ['flexibility'] },
  { icon: '🏃', label: '跑步', tags: ['cardio'] },
  { icon: '🦾', label: '上肢力量', tags: ['upper', 'strength'] },
  { icon: '🧘‍♂️', label: '拉伸', tags: ['flexibility'] },
  { icon: '🏊', label: '游泳', tags: ['cardio'] },
];

export interface WorkoutLog {
  planId: string;
  planName: string;
  durationMinutes: number;
  completed: boolean;
}

export interface ExerciseDaySummary {
  date: string;
  durationMinutes: number;
  steps: number;
  workouts: WorkoutLog[];
}

export interface DietMacros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

// ---- New Types for Enhanced Features ----

export interface WeightGoal {
  targetWeight: number;     // kg
  startWeight: number;      // kg
  startDate: string;        // 'YYYY-MM-DD'
  targetDate: string;       // 'YYYY-MM-DD'
}

export interface ExerciseCompletion {
  exerciseId: string;
  exerciseName: string;
  icon: string;
  completed: boolean;
  targetSets: number;
  targetReps: number;
  targetWeight?: number;   // kg, planned weight for this exercise
  actualSets?: number;
  actualReps?: number;
  actualWeight?: number;   // kg, actual weight lifted
  notes?: string;          // user notes about this exercise (e.g. "最后一组吃力")
}

export interface TrainingRecord {
  id: string;
  date: string;
  planId: string;
  planName: string;
  durationMinutes: number;
  exercises: ExerciseCompletion[];
  createdAt: string;
}

export interface TrainingGoal {
  objective: 'muscle' | 'fatloss' | 'shape' | 'endurance';
  targetArea: 'full' | 'upper' | 'lower' | 'core';
  level: 'beginner' | 'intermediate' | 'advanced';
  daysPerWeek: number;
}

// Alias for backward compatibility
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'late_night';

// ---- Static Data: Exercise Library ----

const exerciseLibrary: Exercise[] = [
  { id: 'e1', name: '俯卧撑', category: 'strength', description: '锻炼胸肌和三头肌', icon: '💪', sets: 3, reps: 15 },
  { id: 'e2', name: '深蹲', category: 'strength', description: '锻炼腿部和臀部', icon: '🦵', sets: 3, reps: 20 },
  { id: 'e3', name: '平板支撑', category: 'strength', description: '锻炼核心肌群', icon: '🧘', durationSeconds: 60 },
  { id: 'e4', name: '开合跳', category: 'cardio', description: '全身有氧热身', icon: '⭐', durationSeconds: 60 },
  { id: 'e5', name: '波比跳', category: 'hiit', description: '高强度全身运动', icon: '🔥', sets: 3, reps: 10 },
  { id: 'e6', name: '仰卧起坐', category: 'strength', description: '锻炼腹肌', icon: '🔄', sets: 3, reps: 20 },
  { id: 'e7', name: '弓步蹲', category: 'strength', description: '锻炼腿部力量', icon: '🏃', sets: 3, reps: 12 },
  { id: 'e8', name: '跳绳', category: 'cardio', description: '高效燃脂运动', icon: '⭕', durationSeconds: 120 },
  { id: 'e9', name: '哑铃弯举', category: 'strength', description: '锻炼肱二头肌', icon: '🏋️', sets: 3, reps: 12, weight: 8 },
  { id: 'e10', name: '登山者', category: 'hiit', description: '锻炼核心+有氧', icon: '⛰️', sets: 3, reps: 20 },
  { id: 'e11', name: '下犬式', category: 'flexibility', description: '拉伸背部与腿部', icon: '🧘', durationSeconds: 45 },
  { id: 'e12', name: '蝴蝶拉伸', category: 'flexibility', description: '拉伸髋部', icon: '🦋', durationSeconds: 30 },
  { id: 'e13', name: '高抬腿', category: 'cardio', description: '提升心率', icon: '🦿', durationSeconds: 45 },
  { id: 'e14', name: '俄罗斯转体', category: 'strength', description: '锻炼腹斜肌', icon: '💫', sets: 3, reps: 20 },
  { id: 'e15', name: '臀桥', category: 'strength', description: '激活臀部肌肉', icon: '🌉', sets: 3, reps: 15 },
  { id: 'e16', name: '肩部推举', category: 'strength', description: '锻炼肩部三角肌', icon: '⬆️', sets: 3, reps: 12, weight: 10 },
  { id: 'e17', name: '猫牛式', category: 'flexibility', description: '灵活脊柱', icon: '🐱', durationSeconds: 30 },
  { id: 'e18', name: '高膝跑', category: 'cardio', description: '原地有氧运动', icon: '🏃', durationSeconds: 60 },
  { id: 'e19', name: '三头臂屈伸', category: 'strength', description: '锻炼肱三头肌', icon: '💪', sets: 3, reps: 12, weight: 5 },
  { id: 'e20', name: '侧平板', category: 'strength', description: '锻炼侧腹肌', icon: '📏', durationSeconds: 30 },
  { id: 'e21', name: '引体向上', category: 'strength', description: '锻炼背阔肌和肱二头肌', icon: '⬆️', sets: 3, reps: 8 },
  { id: 'e22', name: '俯身划船', category: 'strength', description: '锻炼背部中束和菱形肌', icon: '🚣', sets: 3, reps: 12, weight: 12 },
  { id: 'e23', name: '硬拉', category: 'strength', description: '锻炼下背部和腿后链', icon: '🏋️', sets: 3, reps: 10, weight: 40 },
  { id: 'e24', name: '超人式', category: 'flexibility', description: '强化下背部和竖脊肌', icon: '🦸', durationSeconds: 30 },
  { id: 'e25', name: '反向飞鸟', category: 'strength', description: '锻炼三角肌后束和上背', icon: '🕊️', sets: 3, reps: 12, weight: 5 },
  { id: 'e26', name: '臀推', category: 'strength', description: '锻炼臀大肌的王牌动作', icon: '🍑', sets: 3, reps: 15, weight: 20 },
  { id: 'e27', name: '侧平举', category: 'strength', description: '锻炼三角肌中束，加宽肩部', icon: '🏋️', sets: 3, reps: 12, weight: 5 },
  { id: 'e28', name: '鸟狗式', category: 'strength', description: '锻炼核心抗旋转与背部稳定', icon: '🐦', sets: 3, reps: 10 },
  { id: 'e29', name: '相扑深蹲', category: 'strength', description: '锻炼大腿内侧与臀部', icon: '🦵', sets: 3, reps: 15 },
  { id: 'e30', name: '驴踢', category: 'strength', description: '孤立刺激臀大肌', icon: '🦶', sets: 3, reps: 15 },
];

// ---- Static Data: Workout Plans ----

const workoutPlans: WorkoutPlan[] = [
  {
    id: 'p1', name: '全身力量训练', category: 'strength', difficulty: 'intermediate',
    durationMinutes: 45, icon: '🏋️',
    exercises: [exerciseLibrary[0], exerciseLibrary[1], exerciseLibrary[8], exerciseLibrary[21], exerciseLibrary[5], exerciseLibrary[13], exerciseLibrary[14]],
  },
  {
    id: 'p2', name: '有氧燃脂跑', category: 'cardio', difficulty: 'beginner',
    durationMinutes: 30, icon: '💦',
    exercises: [exerciseLibrary[3], exerciseLibrary[7], exerciseLibrary[12], exerciseLibrary[17]],
  },
  {
    id: 'p3', name: '瑜伽拉伸', category: 'flexibility', difficulty: 'beginner',
    durationMinutes: 25, icon: '🧘',
    exercises: [exerciseLibrary[10], exerciseLibrary[11], exerciseLibrary[16], exerciseLibrary[2]],
  },
  {
    id: 'p4', name: 'HIIT高强度间歇', category: 'hiit', difficulty: 'advanced',
    durationMinutes: 20, icon: '🔥',
    exercises: [exerciseLibrary[4], exerciseLibrary[9], exerciseLibrary[3], exerciseLibrary[12], exerciseLibrary[7]],
  },
  {
    id: 'p5', name: '核心训练', category: 'strength', difficulty: 'intermediate',
    durationMinutes: 30, icon: '🏋️',
    exercises: [exerciseLibrary[2], exerciseLibrary[5], exerciseLibrary[13], exerciseLibrary[19], exerciseLibrary[23]],
  },
  {
    id: 'p6', name: '快走减脂', category: 'cardio', difficulty: 'beginner',
    durationMinutes: 40, icon: '💦',
    exercises: [exerciseLibrary[3], exerciseLibrary[12], exerciseLibrary[17]],
  },
  {
    id: 'p7', name: '上肢力量', category: 'strength', difficulty: 'beginner',
    durationMinutes: 35, icon: '🏋️',
    exercises: [exerciseLibrary[0], exerciseLibrary[8], exerciseLibrary[15], exerciseLibrary[18], exerciseLibrary[24]],
  },
  {
    id: 'p8', name: '晨间唤醒瑜伽', category: 'flexibility', difficulty: 'beginner',
    durationMinutes: 15, icon: '🌅',
    exercises: [exerciseLibrary[10], exerciseLibrary[16], exerciseLibrary[11]],
  },
  {
    id: 'p9', name: '背部训练', category: 'strength', difficulty: 'intermediate',
    durationMinutes: 40, icon: '🏋️',
    exercises: [exerciseLibrary[20], exerciseLibrary[21], exerciseLibrary[22], exerciseLibrary[23], exerciseLibrary[24]],
  },
];

// ---- Static Data: Science-Based Gender-Specific Recommendation Plans ----
// Designed with proper progression for real training results.
// Male plans: upper-body & strength emphasis; Female plans: glute & lower-body emphasis.

const recommendPlans: WorkoutPlan[] = [
  // ======================== 男性计划 ========================
  {
    id: 'rm1', name: '男士全身力量入门', category: 'strength', difficulty: 'beginner',
    durationMinutes: 45, icon: '🏋️', gender: 'male',
    exercises: [
      exerciseLibrary[1],   // 深蹲 3x20
      exerciseLibrary[0],   // 俯卧撑 3x15
      exerciseLibrary[21],  // 俯身划船 3x12
      exerciseLibrary[15],  // 肩部推举 3x12
      exerciseLibrary[2],   // 平板支撑 3x60s
      exerciseLibrary[14],  // 臀桥 3x15
      exerciseLibrary[3],   // 开合跳 1x60s
    ],
  },
  {
    id: 'rm2', name: '男士上肢增肌进阶', category: 'strength', difficulty: 'intermediate',
    durationMinutes: 50, icon: '💪', gender: 'male',
    exercises: [
      exerciseLibrary[0],   // 俯卧撑 3x20
      exerciseLibrary[20],  // 引体向上 3x8
      exerciseLibrary[15],  // 肩部推举 3x12
      exerciseLibrary[21],  // 俯身划船 3x12
      exerciseLibrary[8],   // 哑铃弯举 3x12
      exerciseLibrary[18],  // 三头臂屈伸 3x12
      exerciseLibrary[24],  // 反向飞鸟 3x12
      exerciseLibrary[26],  // 侧平举 3x12
    ],
  },
  {
    id: 'rm3', name: '男士下肢力量进阶', category: 'strength', difficulty: 'intermediate',
    durationMinutes: 45, icon: '🦵', gender: 'male',
    exercises: [
      exerciseLibrary[1],   // 深蹲 3x20
      exerciseLibrary[6],   // 弓步蹲 3x12
      exerciseLibrary[22],  // 硬拉 3x10
      exerciseLibrary[14],  // 臀桥 3x15
      exerciseLibrary[4],   // 波比跳 3x10
      exerciseLibrary[28],  // 相扑深蹲 3x15
      exerciseLibrary[12],  // 高抬腿 1x45s
    ],
  },
  {
    id: 'rm4', name: '男士高强度增肌提升', category: 'strength', difficulty: 'advanced',
    durationMinutes: 60, icon: '🔥', gender: 'male',
    exercises: [
      exerciseLibrary[0],   // 俯卧撑 4x20
      exerciseLibrary[20],  // 引体向上 4x10
      exerciseLibrary[15],  // 肩部推举 4x12
      exerciseLibrary[1],   // 深蹲 4x20
      exerciseLibrary[22],  // 硬拉 4x10
      exerciseLibrary[21],  // 俯身划船 4x12
      exerciseLibrary[8],   // 哑铃弯举 4x10
      exerciseLibrary[18],  // 三头臂屈伸 4x12
      exerciseLibrary[9],   // 登山者 3x20
    ],
  },
  {
    id: 'rm5', name: '男士减脂塑形入门', category: 'hiit', difficulty: 'beginner',
    durationMinutes: 35, icon: '💦', gender: 'male',
    exercises: [
      exerciseLibrary[3],   // 开合跳 1x60s
      exerciseLibrary[7],   // 跳绳 1x120s
      exerciseLibrary[12],  // 高抬腿 1x45s
      exerciseLibrary[4],   // 波比跳 3x10
      exerciseLibrary[9],   // 登山者 3x20
      exerciseLibrary[2],   // 平板支撑 3x60s
      exerciseLibrary[5],   // 仰卧起坐 3x20
    ],
  },

  // ======================== 女性计划 ========================
  {
    id: 'rf1', name: '女士全身塑形入门', category: 'strength', difficulty: 'beginner',
    durationMinutes: 40, icon: '✨', gender: 'female',
    exercises: [
      exerciseLibrary[14],  // 臀桥 3x15
      exerciseLibrary[1],   // 深蹲 3x15
      exerciseLibrary[6],   // 弓步蹲 3x12
      exerciseLibrary[0],   // 俯卧撑 3x10
      exerciseLibrary[21],  // 俯身划船 3x12
      exerciseLibrary[2],   // 平板支撑 3x45s
      exerciseLibrary[10],  // 下犬式 1x45s
    ],
  },
  {
    id: 'rf2', name: '女士翘臀美腿进阶', category: 'strength', difficulty: 'intermediate',
    durationMinutes: 45, icon: '🍑', gender: 'female',
    exercises: [
      exerciseLibrary[25],  // 臀推 4x15
      exerciseLibrary[1],   // 深蹲 3x20
      exerciseLibrary[28],  // 相扑深蹲 3x15
      exerciseLibrary[6],   // 弓步蹲 3x12
      exerciseLibrary[14],  // 臀桥 3x20
      exerciseLibrary[29],  // 驴踢 3x15
      exerciseLibrary[22],  // 硬拉 3x12
    ],
  },
  {
    id: 'rf3', name: '女士上肢线条进阶', category: 'strength', difficulty: 'intermediate',
    durationMinutes: 40, icon: '💪', gender: 'female',
    exercises: [
      exerciseLibrary[15],  // 肩部推举 3x12
      exerciseLibrary[24],  // 反向飞鸟 3x15
      exerciseLibrary[26],  // 侧平举 3x12
      exerciseLibrary[21],  // 俯身划船 3x12
      exerciseLibrary[0],   // 俯卧撑 3x15
      exerciseLibrary[18],  // 三头臂屈伸 3x12
      exerciseLibrary[2],   // 平板支撑 3x60s
      exerciseLibrary[27],  // 鸟狗式 3x10
    ],
  },
  {
    id: 'rf4', name: '女士比基尼身材提升', category: 'strength', difficulty: 'advanced',
    durationMinutes: 55, icon: '👙', gender: 'female',
    exercises: [
      exerciseLibrary[25],  // 臀推 4x15
      exerciseLibrary[1],   // 深蹲 4x20
      exerciseLibrary[6],   // 弓步蹲 3x12
      exerciseLibrary[28],  // 相扑深蹲 3x15
      exerciseLibrary[29],  // 驴踢 3x15
      exerciseLibrary[15],  // 肩部推举 3x12
      exerciseLibrary[26],  // 侧平举 3x15
      exerciseLibrary[24],  // 反向飞鸟 3x15
      exerciseLibrary[13],  // 俄罗斯转体 3x20
      exerciseLibrary[9],   // 登山者 3x20
    ],
  },
  {
    id: 'rf5', name: '女士燃脂有氧入门', category: 'cardio', difficulty: 'beginner',
    durationMinutes: 30, icon: '💦', gender: 'female',
    exercises: [
      exerciseLibrary[3],   // 开合跳 1x60s
      exerciseLibrary[12],  // 高抬腿 1x45s
      exerciseLibrary[7],   // 跳绳 1x120s
      exerciseLibrary[6],   // 弓步蹲 3x12
      exerciseLibrary[14],  // 臀桥 3x20
      exerciseLibrary[9],   // 登山者 3x15
      exerciseLibrary[10],  // 下犬式 1x45s
      exerciseLibrary[16],  // 猫牛式 1x30s
    ],
  },

  // ======================== 通用计划（男女皆宜） ========================
  {
    id: 'ru1', name: '核心强化训练', category: 'strength', difficulty: 'beginner',
    durationMinutes: 25, icon: '🎯', gender: 'unisex',
    exercises: [
      exerciseLibrary[2],   // 平板支撑 3x60s
      exerciseLibrary[19],  // 侧平板 2x30s
      exerciseLibrary[13],  // 俄罗斯转体 3x20
      exerciseLibrary[27],  // 鸟狗式 3x10
      exerciseLibrary[5],   // 仰卧起坐 3x20
      exerciseLibrary[23],  // 超人式 3x30s
    ],
  },
  {
    id: 'ru2', name: '瑜伽柔韧拉伸', category: 'flexibility', difficulty: 'beginner',
    durationMinutes: 30, icon: '🧘', gender: 'unisex',
    exercises: [
      exerciseLibrary[10],  // 下犬式 1x45s
      exerciseLibrary[11],  // 蝴蝶拉伸 1x30s
      exerciseLibrary[16],  // 猫牛式 1x30s
      exerciseLibrary[23],  // 超人式 1x30s
      exerciseLibrary[2],   // 平板支撑 1x60s
      exerciseLibrary[10],  // 下犬式 (repeat)
    ],
  },
  {
    id: 'ru3', name: 'HIIT全身燃脂', category: 'hiit', difficulty: 'intermediate',
    durationMinutes: 20, icon: '🔥', gender: 'unisex',
    exercises: [
      exerciseLibrary[3],   // 开合跳 1x45s
      exerciseLibrary[4],   // 波比跳 3x10
      exerciseLibrary[9],   // 登山者 3x20
      exerciseLibrary[7],   // 跳绳 1x120s
      exerciseLibrary[12],  // 高抬腿 1x45s
      exerciseLibrary[1],   // 深蹲 3x20
      exerciseLibrary[9],   // 登山者 3x20
    ],
  },
];

// ---- Food Library ----
// Data source: 中国食物成分表 (第6版), USDA FoodData Central
// Values per typical Chinese portion size

const foodLibrary: FoodItem[] = [
  // ==================== 主食谷物 Staples & Grains ====================
  { id: 'f1',  name: '米饭',       portion: '200g（1碗）',    calories: 232, protein: 5,  carbs: 52,  fat: 1   },
  { id: 'f21', name: '杂粮饭',     portion: '200g（1碗）',    calories: 210, protein: 6,  carbs: 45,  fat: 1.5 },
  { id: 'f22', name: '小米粥',     portion: '300g（1碗）',    calories: 138, protein: 4,  carbs: 25,  fat: 2   },
  { id: 'f23', name: '白粥',       portion: '300g（1碗）',    calories: 120, protein: 3,  carbs: 26,  fat: 0.5 },
  { id: 'f24', name: '馒头',       portion: '100g（1个）',    calories: 223, protein: 7,  carbs: 44,  fat: 1   },
  { id: 'f25', name: '花卷',       portion: '80g（1个）',     calories: 170, protein: 5,  carbs: 35,  fat: 1.5 },
  { id: 'f26', name: '肉包子',     portion: '100g（1个）',    calories: 230, protein: 9,  carbs: 30,  fat: 8   },
  { id: 'f27', name: '菜包子',     portion: '100g（1个）',    calories: 170, protein: 6,  carbs: 32,  fat: 3   },
  { id: 'f9',  name: '面条',       portion: '200g（1碗）',    calories: 280, protein: 8,  carbs: 56,  fat: 2   },
  { id: 'f28', name: '荞麦面',     portion: '200g（1碗）',    calories: 200, protein: 10, carbs: 38,  fat: 1.5 },
  { id: 'f29', name: '意大利面',   portion: '200g（1盘）',    calories: 262, protein: 10, carbs: 50,  fat: 2   },
  { id: 'f30', name: '饺子',       portion: '200g（10个）',   calories: 340, protein: 14, carbs: 42,  fat: 12  },
  { id: 'f31', name: '馄饨',       portion: '200g（10个）',   calories: 280, protein: 12, carbs: 36,  fat: 9   },
  { id: 'f32', name: '汤圆',       portion: '100g（5个）',    calories: 250, protein: 4,  carbs: 46,  fat: 7   },
  { id: 'f33', name: '粽子',       portion: '150g（1个）',    calories: 280, protein: 6,  carbs: 52,  fat: 6   },
  { id: 'f4',  name: '全麦面包',   portion: '70g（2片）',     calories: 160, protein: 8,  carbs: 30,  fat: 3   },
  { id: 'f34', name: '白面包',     portion: '70g（2片）',     calories: 180, protein: 6,  carbs: 34,  fat: 3   },
  { id: 'f14', name: '燕麦片',     portion: '50g（干重）',    calories: 190, protein: 7,  carbs: 34,  fat: 3   },
  { id: 'f35', name: '玉米',       portion: '200g（1根）',    calories: 172, protein: 6,  carbs: 34,  fat: 2   },
  { id: 'f20', name: '红薯',       portion: '200g（1个）',    calories: 172, protein: 3,  carbs: 40,  fat: 0   },
  { id: 'f17', name: '土豆',       portion: '200g（1个）',    calories: 160, protein: 4,  carbs: 37,  fat: 0   },
  { id: 'f36', name: '山药',       portion: '150g',           calories: 85,  protein: 2,  carbs: 19,  fat: 0   },
  { id: 'f37', name: '紫薯',       portion: '200g（1个）',    calories: 164, protein: 4,  carbs: 36,  fat: 0.5 },
  { id: 'f38', name: '芋头',       portion: '150g',           calories: 90,  protein: 2,  carbs: 20,  fat: 0.5 },
  { id: 'f39', name: '糙米饭',     portion: '200g（1碗）',    calories: 220, protein: 5,  carbs: 46,  fat: 1.5 },
  { id: 'f40', name: '年糕',       portion: '150g',           calories: 230, protein: 4,  carbs: 50,  fat: 1   },

  // ==================== 肉类禽蛋 Meat, Poultry & Eggs ====================
  { id: 'f2',  name: '鸡胸肉',     portion: '150g',           calories: 200, protein: 35, carbs: 0,   fat: 6   },
  { id: 'f41', name: '鸡腿肉',     portion: '150g（去骨）',   calories: 240, protein: 28, carbs: 0,   fat: 14  },
  { id: 'f42', name: '鸡翅',       portion: '100g（3个）',    calories: 200, protein: 17, carbs: 0,   fat: 14  },
  { id: 'f43', name: '鸡爪',       portion: '100g（5个）',    calories: 185, protein: 14, carbs: 3,   fat: 13  },
  { id: 'f44', name: '鸭肉',       portion: '150g',           calories: 270, protein: 23, carbs: 0,   fat: 20  },
  { id: 'f10', name: '牛肉（瘦）', portion: '150g',           calories: 210, protein: 32, carbs: 0,   fat: 9   },
  { id: 'f45', name: '牛肉（肥牛）',portion: '100g',           calories: 250, protein: 18, carbs: 0,   fat: 20  },
  { id: 'f46', name: '牛腱子',     portion: '150g',           calories: 195, protein: 34, carbs: 0,   fat: 6   },
  { id: 'f47', name: '牛排',       portion: '200g',           calories: 340, protein: 42, carbs: 0,   fat: 18  },
  { id: 'f48', name: '猪肉（瘦肉）',portion: '150g',           calories: 270, protein: 30, carbs: 0,   fat: 16  },
  { id: 'f49', name: '猪肉（五花肉）',portion:'100g',          calories: 350, protein: 14, carbs: 0,   fat: 32  },
  { id: 'f50', name: '猪排骨',     portion: '200g（带骨）',   calories: 280, protein: 22, carbs: 0,   fat: 22  },
  { id: 'f51', name: '猪蹄',       portion: '150g',           calories: 340, protein: 24, carbs: 0,   fat: 27  },
  { id: 'f52', name: '猪肝',       portion: '100g',           calories: 129, protein: 19, carbs: 5,   fat: 3   },
  { id: 'f53', name: '腊肉/腊肠',  portion: '50g',            calories: 230, protein: 9,  carbs: 1,   fat: 21  },
  { id: 'f54', name: '火腿肠',     portion: '60g（1根）',     calories: 130, protein: 8,  carbs: 6,   fat: 8   },
  { id: 'f55', name: '培根',       portion: '50g（2片）',     calories: 160, protein: 7,  carbs: 1,   fat: 14  },
  { id: 'f56', name: '羊肉',       portion: '150g',           calories: 240, protein: 28, carbs: 0,   fat: 14  },
  { id: 'f57', name: '兔肉',       portion: '150g',           calories: 150, protein: 30, carbs: 0,   fat: 3   },
  { id: 'f7',  name: '鸡蛋',       portion: '100g（2个）',    calories: 144, protein: 13, carbs: 2,   fat: 9   },
  { id: 'f58', name: '鸡蛋白',     portion: '100g（3个）',    calories: 60,  protein: 11, carbs: 1,   fat: 0   },
  { id: 'f59', name: '鸡蛋黄',     portion: '40g（2个）',     calories: 130, protein: 6,  carbs: 1,   fat: 11  },
  { id: 'f60', name: '鹌鹑蛋',     portion: '50g（5个）',     calories: 80,  protein: 6,  carbs: 1,   fat: 5   },
  { id: 'f61', name: '咸鸭蛋',     portion: '60g（1个）',     calories: 110, protein: 8,  carbs: 2,   fat: 8   },
  { id: 'f62', name: '皮蛋',       portion: '60g（1个）',     calories: 90,  protein: 8,  carbs: 2,   fat: 5   },

  // ==================== 水产海鲜 Seafood ====================
  { id: 'f8',  name: '三文鱼',     portion: '150g',           calories: 280, protein: 30, carbs: 0,   fat: 18  },
  { id: 'f63', name: '鳕鱼',       portion: '150g',           calories: 130, protein: 26, carbs: 0,   fat: 3   },
  { id: 'f64', name: '金枪鱼',     portion: '100g',           calories: 130, protein: 28, carbs: 0,   fat: 2   },
  { id: 'f65', name: '带鱼',       portion: '150g',           calories: 200, protein: 25, carbs: 0,   fat: 11  },
  { id: 'f66', name: '鲈鱼',       portion: '200g',           calories: 180, protein: 32, carbs: 0,   fat: 6   },
  { id: 'f67', name: '鲫鱼',       portion: '200g',           calories: 160, protein: 28, carbs: 0,   fat: 5   },
  { id: 'f68', name: '鲤鱼',       portion: '200g',           calories: 200, protein: 30, carbs: 0,   fat: 8   },
  { id: 'f18', name: '虾仁',       portion: '100g',           calories: 99,  protein: 24, carbs: 0,   fat: 1   },
  { id: 'f69', name: '基围虾',     portion: '200g（带壳）',   calories: 140, protein: 26, carbs: 2,   fat: 2   },
  { id: 'f70', name: '小龙虾',     portion: '300g（带壳）',   calories: 200, protein: 28, carbs: 0,   fat: 8   },
  { id: 'f71', name: '螃蟹',       portion: '300g（1只）',    calories: 180, protein: 26, carbs: 2,   fat: 7   },
  { id: 'f72', name: '蛤蜊',       portion: '200g（带壳）',   calories: 90,  protein: 15, carbs: 4,   fat: 1   },
  { id: 'f73', name: '生蚝',       portion: '150g（带壳）',   calories: 80,  protein: 10, carbs: 4,   fat: 2   },
  { id: 'f74', name: '鱿鱼',       portion: '150g',           calories: 150, protein: 26, carbs: 2,   fat: 3   },
  { id: 'f75', name: '八爪鱼',     portion: '150g',           calories: 130, protein: 24, carbs: 2,   fat: 2   },
  { id: 'f76', name: '鲍鱼',       portion: '100g',           calories: 90,  protein: 16, carbs: 4,   fat: 1   },
  { id: 'f77', name: '海参',       portion: '100g',           calories: 55,  protein: 12, carbs: 1,   fat: 0.5 },
  { id: 'f78', name: '鱼丸',       portion: '100g（5个）',    calories: 120, protein: 12, carbs: 8,   fat: 5   },

  // ==================== 豆类豆制品 Legumes & Soy Products ====================
  { id: 'f13', name: '豆腐',       portion: '200g',           calories: 120, protein: 12, carbs: 4,   fat: 6   },
  { id: 'f79', name: '嫩豆腐',     portion: '200g',           calories: 80,  protein: 8,  carbs: 4,   fat: 3   },
  { id: 'f80', name: '豆腐干',     portion: '80g',            calories: 120, protein: 13, carbs: 4,   fat: 6   },
  { id: 'f81', name: '千张/干豆腐',portion: '80g',            calories: 130, protein: 14, carbs: 3,   fat: 7   },
  { id: 'f82', name: '腐竹',       portion: '30g（干）',      calories: 120, protein: 12, carbs: 4,   fat: 6   },
  { id: 'f83', name: '豆浆',       portion: '300ml（1杯）',   calories: 100, protein: 7,  carbs: 6,   fat: 5   },
  { id: 'f84', name: '毛豆',       portion: '100g',           calories: 130, protein: 13, carbs: 8,   fat: 5   },
  { id: 'f85', name: '黄豆',       portion: '30g（干）',      calories: 120, protein: 11, carbs: 9,   fat: 5   },
  { id: 'f86', name: '红豆',       portion: '30g（干）',      calories: 100, protein: 7,  carbs: 19,  fat: 0.5 },
  { id: 'f87', name: '绿豆',       portion: '30g（干）',      calories: 100, protein: 7,  carbs: 18,  fat: 0.5 },
  { id: 'f88', name: '鹰嘴豆',     portion: '30g（干）',      calories: 110, protein: 7,  carbs: 17,  fat: 2   },
  { id: 'f89', name: '纳豆',       portion: '50g',            calories: 90,  protein: 8,  carbs: 7,   fat: 4   },

  // ==================== 蔬菜菌菇 Vegetables & Mushrooms ====================
  { id: 'f3',  name: '西兰花',     portion: '150g',           calories: 50,  protein: 5,  carbs: 9,   fat: 0.5 },
  { id: 'f90', name: '花菜',       portion: '150g',           calories: 40,  protein: 4,  carbs: 7,   fat: 0   },
  { id: 'f11', name: '菠菜',       portion: '150g',           calories: 35,  protein: 4,  carbs: 5,   fat: 0.5 },
  { id: 'f91', name: '生菜',       portion: '100g',           calories: 15,  protein: 1.5,carbs: 3,   fat: 0   },
  { id: 'f92', name: '油麦菜',     portion: '150g',           calories: 25,  protein: 3,  carbs: 3,   fat: 0   },
  { id: 'f93', name: '空心菜',     portion: '150g',           calories: 30,  protein: 3,  carbs: 6,   fat: 0   },
  { id: 'f94', name: '大白菜',     portion: '150g',           calories: 25,  protein: 2,  carbs: 4,   fat: 0   },
  { id: 'f95', name: '娃娃菜',     portion: '150g',           calories: 30,  protein: 3,  carbs: 5,   fat: 0   },
  { id: 'f96', name: '卷心菜',     portion: '150g',           calories: 35,  protein: 3,  carbs: 7,   fat: 0   },
  { id: 'f97', name: '芹菜',       portion: '100g',           calories: 20,  protein: 1,  carbs: 4,   fat: 0   },
  { id: 'f98', name: '番茄',       portion: '200g（1个）',    calories: 40,  protein: 2,  carbs: 8,   fat: 0   },
  { id: 'f99', name: '黄瓜',       portion: '200g（1根）',    calories: 30,  protein: 2,  carbs: 6,   fat: 0   },
  { id: 'f16', name: '胡萝卜',     portion: '100g',           calories: 41,  protein: 1,  carbs: 10,  fat: 0   },
  { id: 'f100',name: '白萝卜',     portion: '150g',           calories: 25,  protein: 1,  carbs: 5,   fat: 0   },
  { id: 'f101',name: '青椒',       portion: '100g（1个）',    calories: 25,  protein: 1,  carbs: 5,   fat: 0   },
  { id: 'f102',name: '彩椒',       portion: '150g',           calories: 35,  protein: 2,  carbs: 7,   fat: 0   },
  { id: 'f103',name: '茄子',       portion: '200g',           calories: 50,  protein: 2,  carbs: 12,  fat: 0   },
  { id: 'f104',name: '冬瓜',       portion: '200g',           calories: 20,  protein: 1,  carbs: 4,   fat: 0   },
  { id: 'f105',name: '南瓜',       portion: '200g',           calories: 50,  protein: 2,  carbs: 11,  fat: 0   },
  { id: 'f106',name: '苦瓜',       portion: '150g',           calories: 25,  protein: 2,  carbs: 5,   fat: 0   },
  { id: 'f107',name: '丝瓜',       portion: '200g',           calories: 35,  protein: 2,  carbs: 7,   fat: 0   },
  { id: 'f108',name: '豆芽',       portion: '150g',           calories: 30,  protein: 4,  carbs: 4,   fat: 0.5 },
  { id: 'f109',name: '豆角',       portion: '150g',           calories: 50,  protein: 4,  carbs: 8,   fat: 0   },
  { id: 'f110',name: '四季豆',     portion: '150g',           calories: 50,  protein: 3,  carbs: 9,   fat: 0   },
  { id: 'f111',name: '豌豆',       portion: '100g',           calories: 80,  protein: 5,  carbs: 14,  fat: 0.5 },
  { id: 'f112',name: '莲藕',       portion: '150g',           calories: 80,  protein: 2,  carbs: 18,  fat: 0   },
  { id: 'f113',name: '竹笋',       portion: '100g',           calories: 20,  protein: 2,  carbs: 3,   fat: 0   },
  { id: 'f114',name: '芦笋',       portion: '150g',           calories: 30,  protein: 4,  carbs: 5,   fat: 0   },
  { id: 'f115',name: '秋葵',       portion: '100g',           calories: 35,  protein: 2,  carbs: 7,   fat: 0   },
  { id: 'f116',name: '洋葱',       portion: '100g',           calories: 40,  protein: 1,  carbs: 9,   fat: 0   },
  { id: 'f117',name: '大蒜',       portion: '10g（2瓣）',     calories: 15,  protein: 0.5,carbs: 3,   fat: 0   },
  { id: 'f118',name: '生姜',       portion: '10g',            calories: 5,   protein: 0,  carbs: 1,   fat: 0   },
  { id: 'f119',name: '香菜',       portion: '10g',            calories: 3,   protein: 0,  carbs: 0.5, fat: 0   },
  { id: 'f120',name: '香菇',       portion: '100g（鲜）',     calories: 25,  protein: 2,  carbs: 5,   fat: 0   },
  { id: 'f121',name: '金针菇',     portion: '100g',           calories: 30,  protein: 2,  carbs: 6,   fat: 0   },
  { id: 'f122',name: '杏鲍菇',     portion: '100g',           calories: 30,  protein: 2,  carbs: 6,   fat: 0   },
  { id: 'f123',name: '木耳',       portion: '50g（泡发）',    calories: 15,  protein: 1,  carbs: 3,   fat: 0   },
  { id: 'f124',name: '海带',       portion: '100g',           calories: 15,  protein: 1,  carbs: 3,   fat: 0   },
  { id: 'f125',name: '紫菜',       portion: '10g（干）',      calories: 25,  protein: 2,  carbs: 3,   fat: 0.5 },
  { id: 'f126',name: '玉米粒',     portion: '100g',           calories: 100, protein: 3,  carbs: 20,  fat: 1   },
  { id: 'f127',name: '泡菜',       portion: '50g',            calories: 15,  protein: 1,  carbs: 3,   fat: 0   },

  // ==================== 水果 Fruits ====================
  { id: 'f6',  name: '苹果',       portion: '200g（1个）',    calories: 95,  protein: 1,  carbs: 25,  fat: 0   },
  { id: 'f12', name: '香蕉',       portion: '120g（1根）',    calories: 105, protein: 1,  carbs: 27,  fat: 0   },
  { id: 'f128',name: '橙子',       portion: '200g（1个）',    calories: 80,  protein: 2,  carbs: 18,  fat: 0   },
  { id: 'f129',name: '橘子',       portion: '150g（2个）',    calories: 70,  protein: 1,  carbs: 16,  fat: 0   },
  { id: 'f130',name: '柚子',       portion: '300g（3瓣）',    calories: 90,  protein: 2,  carbs: 20,  fat: 0   },
  { id: 'f131',name: '葡萄',       portion: '200g（1串）',    calories: 90,  protein: 1,  carbs: 22,  fat: 0   },
  { id: 'f132',name: '西瓜',       portion: '300g（1块）',    calories: 75,  protein: 2,  carbs: 17,  fat: 0   },
  { id: 'f133',name: '草莓',       portion: '200g（15颗）',   calories: 60,  protein: 1,  carbs: 14,  fat: 0.5 },
  { id: 'f134',name: '蓝莓',       portion: '100g',           calories: 55,  protein: 1,  carbs: 14,  fat: 0   },
  { id: 'f135',name: '猕猴桃',     portion: '100g（1个）',    calories: 55,  protein: 1,  carbs: 13,  fat: 0.5 },
  { id: 'f136',name: '火龙果',     portion: '300g（1个）',    calories: 120, protein: 2,  carbs: 26,  fat: 1   },
  { id: 'f137',name: '芒果',       portion: '200g（1个）',    calories: 100, protein: 1,  carbs: 24,  fat: 0.5 },
  { id: 'f138',name: '菠萝',       portion: '200g',           calories: 80,  protein: 1,  carbs: 20,  fat: 0   },
  { id: 'f139',name: '木瓜',       portion: '200g',           calories: 70,  protein: 1,  carbs: 16,  fat: 0   },
  { id: 'f140',name: '梨',         portion: '200g（1个）',    calories: 85,  protein: 1,  carbs: 22,  fat: 0   },
  { id: 'f141',name: '桃子',       portion: '200g（1个）',    calories: 85,  protein: 2,  carbs: 20,  fat: 0   },
  { id: 'f142',name: '樱桃',       portion: '100g',           calories: 50,  protein: 1,  carbs: 12,  fat: 0   },
  { id: 'f143',name: '榴莲',       portion: '100g',           calories: 147, protein: 2,  carbs: 27,  fat: 4   },
  { id: 'f144',name: '荔枝',       portion: '200g（10颗）',   calories: 120, protein: 2,  carbs: 30,  fat: 0.5 },
  { id: 'f145',name: '龙眼',       portion: '100g（15颗）',   calories: 70,  protein: 1,  carbs: 18,  fat: 0   },
  { id: 'f146',name: '山竹',       portion: '150g（3个）',    calories: 70,  protein: 1,  carbs: 18,  fat: 0   },
  { id: 'f147',name: '牛油果',     portion: '100g（半个）',   calories: 160, protein: 2,  carbs: 9,   fat: 15  },
  { id: 'f148',name: '冬枣',       portion: '100g（8颗）',    calories: 80,  protein: 1,  carbs: 20,  fat: 0   },
  { id: 'f149',name: '柿子',       portion: '150g（1个）',    calories: 80,  protein: 1,  carbs: 20,  fat: 0   },
  { id: 'f150',name: '百香果',     portion: '50g（2个）',     calories: 30,  protein: 1,  carbs: 6,   fat: 0   },
  { id: 'f151',name: '柠檬',       portion: '50g（半个）',    calories: 10,  protein: 0,  carbs: 3,   fat: 0   },
  { id: 'f152',name: '椰子水',     portion: '300ml',          calories: 60,  protein: 0,  carbs: 15,  fat: 0   },

  // ==================== 坚果种子 Nuts & Seeds ====================
  { id: 'f19', name: '混合坚果',   portion: '30g（1把）',     calories: 180, protein: 5,  carbs: 6,   fat: 16  },
  { id: 'f153',name: '核桃',       portion: '30g（3个）',     calories: 200, protein: 5,  carbs: 4,   fat: 19  },
  { id: 'f154',name: '巴旦木',     portion: '30g（约15颗）',  calories: 175, protein: 6,  carbs: 6,   fat: 15  },
  { id: 'f155',name: '腰果',       portion: '30g（约15颗）',  calories: 170, protein: 5,  carbs: 9,   fat: 13  },
  { id: 'f156',name: '开心果',     portion: '30g（约30颗）',  calories: 160, protein: 6,  carbs: 8,   fat: 13  },
  { id: 'f157',name: '花生',       portion: '30g',            calories: 170, protein: 8,  carbs: 6,   fat: 13  },
  { id: 'f158',name: '瓜子',       portion: '30g（带壳）',    calories: 130, protein: 6,  carbs: 4,   fat: 11  },
  { id: 'f159',name: '芝麻',       portion: '10g',            calories: 55,  protein: 2,  carbs: 2,   fat: 5   },
  { id: 'f160',name: '奇亚籽',     portion: '15g（1勺）',     calories: 70,  protein: 3,  carbs: 7,   fat: 4   },

  // ==================== 饮品 Beverages ====================
  { id: 'f5',  name: '全脂牛奶',   portion: '250ml',          calories: 150, protein: 8,  carbs: 12,  fat: 8   },
  { id: 'f161',name: '脱脂牛奶',   portion: '250ml',          calories: 90,  protein: 9,  carbs: 13,  fat: 0.5 },
  { id: 'f162',name: '豆奶',       portion: '250ml',          calories: 100, protein: 7,  carbs: 8,   fat: 4   },
  { id: 'f15', name: '原味酸奶',   portion: '200ml',          calories: 120, protein: 6,  carbs: 18,  fat: 3   },
  { id: 'f163',name: '希腊酸奶',   portion: '150ml',          calories: 120, protein: 15, carbs: 6,   fat: 4   },
  { id: 'f164',name: '蛋白粉奶昔', portion: '300ml',          calories: 220, protein: 30, carbs: 15,  fat: 4   },
  { id: 'f165',name: '橙汁',       portion: '300ml',          calories: 120, protein: 2,  carbs: 28,  fat: 0   },
  { id: 'f166',name: '苹果汁',     portion: '300ml',          calories: 130, protein: 0,  carbs: 32,  fat: 0   },
  { id: 'f167',name: '无糖可乐',   portion: '330ml',          calories: 0,   protein: 0,  carbs: 0,   fat: 0   },
  { id: 'f168',name: '普通可乐',   portion: '330ml',          calories: 140, protein: 0,  carbs: 35,  fat: 0   },
  { id: 'f169',name: '运动饮料',   portion: '500ml',          calories: 120, protein: 0,  carbs: 30,  fat: 0   },
  { id: 'f170',name: '拿铁咖啡',   portion: '350ml（中杯）',  calories: 150, protein: 8,  carbs: 12,  fat: 7   },
  { id: 'f171',name: '美式咖啡',   portion: '350ml（中杯）',  calories: 15,  protein: 0,  carbs: 3,   fat: 0   },
  { id: 'f172',name: '奶茶',       portion: '500ml（中杯）',  calories: 300, protein: 4,  carbs: 38,  fat: 15  },
  { id: 'f173',name: '珍珠奶茶',   portion: '500ml（中杯）',  calories: 420, protein: 4,  carbs: 60,  fat: 18  },
  { id: 'f174',name: '绿茶',       portion: '300ml',          calories: 0,   protein: 0,  carbs: 0,   fat: 0   },
  { id: 'f175',name: '啤酒',       portion: '500ml',          calories: 150, protein: 2,  carbs: 13,  fat: 0   },
  { id: 'f176',name: '红酒',       portion: '150ml',          calories: 120, protein: 0,  carbs: 4,   fat: 0   },
  { id: 'f177',name: '白酒',       portion: '50ml（1两）',    calories: 140, protein: 0,  carbs: 0,   fat: 0   },

  // ==================== 中餐菜品 Chinese Dishes ====================
  { id: 'f178',name: '番茄炒蛋',   portion: '200g（1份）',    calories: 180, protein: 10, carbs: 8,   fat: 12  },
  { id: 'f179',name: '麻婆豆腐',   portion: '200g（1份）',    calories: 200, protein: 12, carbs: 8,   fat: 14  },
  { id: 'f180',name: '宫保鸡丁',   portion: '200g（1份）',    calories: 280, protein: 24, carbs: 10,  fat: 16  },
  { id: 'f181',name: '红烧肉',     portion: '150g（1份）',    calories: 400, protein: 18, carbs: 8,   fat: 32  },
  { id: 'f182',name: '糖醋排骨',   portion: '200g（1份）',    calories: 350, protein: 20, carbs: 15,  fat: 22  },
  { id: 'f183',name: '回锅肉',     portion: '200g（1份）',    calories: 380, protein: 18, carbs: 5,   fat: 32  },
  { id: 'f184',name: '水煮鱼',     portion: '300g（1份）',    calories: 350, protein: 28, carbs: 3,   fat: 26  },
  { id: 'f185',name: '清蒸鱼',     portion: '250g（1条）',    calories: 200, protein: 35, carbs: 2,   fat: 6   },
  { id: 'f186',name: '红烧鱼',     portion: '250g',           calories: 280, protein: 30, carbs: 5,   fat: 16  },
  { id: 'f187',name: '鱼香肉丝',   portion: '200g（1份）',    calories: 260, protein: 16, carbs: 8,   fat: 18  },
  { id: 'f188',name: '炒青菜',     portion: '200g（1份）',    calories: 60,  protein: 3,  carbs: 6,   fat: 3   },
  { id: 'f189',name: '蒜蓉西兰花', portion: '150g（1份）',    calories: 70,  protein: 5,  carbs: 8,   fat: 3   },
  { id: 'f190',name: '干煸四季豆', portion: '150g（1份）',    calories: 120, protein: 4,  carbs: 10,  fat: 8   },
  { id: 'f191',name: '地三鲜',     portion: '200g（1份）',    calories: 200, protein: 4,  carbs: 22,  fat: 12  },
  { id: 'f192',name: '醋溜白菜',   portion: '150g（1份）',    calories: 45,  protein: 2,  carbs: 6,   fat: 2   },
  { id: 'f193',name: '酸辣土豆丝', portion: '150g（1份）',    calories: 130, protein: 3,  carbs: 24,  fat: 4   },
  { id: 'f194',name: '凉拌黄瓜',   portion: '150g（1份）',    calories: 40,  protein: 2,  carbs: 5,   fat: 2   },
  { id: 'f195',name: '皮蛋豆腐',   portion: '150g（1份）',    calories: 140, protein: 12, carbs: 6,   fat: 8   },
  { id: 'f196',name: '红烧牛肉',   portion: '200g（1份）',    calories: 300, protein: 32, carbs: 5,   fat: 16  },
  { id: 'f197',name: '口水鸡',     portion: '200g（1份）',    calories: 280, protein: 28, carbs: 3,   fat: 18  },
  { id: 'f198',name: '白切鸡',     portion: '200g（1份）',    calories: 260, protein: 30, carbs: 0,   fat: 16  },
  { id: 'f199',name: '红烧鸡块',   portion: '200g（1份）',    calories: 280, protein: 26, carbs: 6,   fat: 16  },
  { id: 'f200',name: '蛋炒饭',     portion: '300g（1盘）',    calories: 420, protein: 14, carbs: 52,  fat: 16  },
  { id: 'f201',name: '扬州炒饭',   portion: '300g（1盘）',    calories: 450, protein: 16, carbs: 50,  fat: 20  },
  { id: 'f202',name: '盖浇饭',     portion: '400g（1份）',    calories: 500, protein: 20, carbs: 60,  fat: 20  },
  { id: 'f203',name: '黄焖鸡米饭', portion: '400g（1份）',    calories: 520, protein: 28, carbs: 55,  fat: 22  },
  { id: 'f204',name: '麻辣香锅',   portion: '300g（1份）',    calories: 450, protein: 22, carbs: 15,  fat: 35  },
  { id: 'f205',name: '火锅（肉类为主）',portion:'400g',        calories: 600, protein: 35, carbs: 10,  fat: 45  },
  { id: 'f206',name: '麻辣烫',     portion: '400g（1碗）',    calories: 450, protein: 20, carbs: 25,  fat: 30  },
  { id: 'f207',name: '兰州拉面',   portion: '400g（1碗）',    calories: 420, protein: 16, carbs: 60,  fat: 12  },
  { id: 'f208',name: '炸酱面',     portion: '300g（1碗）',    calories: 420, protein: 15, carbs: 55,  fat: 16  },
  { id: 'f209',name: '热干面',     portion: '300g（1碗）',    calories: 450, protein: 12, carbs: 58,  fat: 18  },
  { id: 'f210',name: '肉夹馍',     portion: '150g（1个）',    calories: 280, protein: 14, carbs: 28,  fat: 12  },
  { id: 'f211',name: '煎饼果子',   portion: '200g（1个）',    calories: 400, protein: 12, carbs: 48,  fat: 18  },
  { id: 'f212',name: '小笼包',     portion: '150g（6个）',    calories: 280, protein: 14, carbs: 28,  fat: 12  },
  { id: 'f213',name: '春卷',       portion: '100g（4个）',    calories: 250, protein: 6,  carbs: 22,  fat: 16  },
  { id: 'f214',name: '烧卖',       portion: '150g（6个）',    calories: 300, protein: 12, carbs: 30,  fat: 14  },
  { id: 'f215',name: '肠粉',       portion: '250g（1份）',    calories: 200, protein: 6,  carbs: 38,  fat: 4   },
  { id: 'f216',name: '叉烧包',     portion: '100g（2个）',    calories: 220, protein: 8,  carbs: 34,  fat: 6   },
  { id: 'f217',name: '蛋挞',       portion: '60g（1个）',     calories: 150, protein: 4,  carbs: 14,  fat: 9   },
  { id: 'f218',name: '烧鹅/烤鸭',  portion: '150g（1份）',    calories: 320, protein: 26, carbs: 2,   fat: 24  },
  { id: 'f219',name: '白灼虾',     portion: '200g',           calories: 140, protein: 26, carbs: 2,   fat: 2   },
  { id: 'f220',name: '蒜蓉粉丝蒸扇贝',portion:'150g',         calories: 140, protein: 14, carbs: 12,  fat: 4   },

  // ==================== 西式快餐 Western Fast Food ====================
  { id: 'f221',name: '汉堡',       portion: '200g（1个）',    calories: 450, protein: 25, carbs: 35,  fat: 22  },
  { id: 'f222',name: '芝士汉堡',   portion: '220g（1个）',    calories: 520, protein: 28, carbs: 36,  fat: 28  },
  { id: 'f223',name: '炸鸡翅',     portion: '100g（4个）',    calories: 250, protein: 18, carbs: 6,   fat: 18  },
  { id: 'f224',name: '炸鸡腿',     portion: '120g（1个）',    calories: 300, protein: 20, carbs: 8,   fat: 22  },
  { id: 'f225',name: '薯条',       portion: '100g（中份）',   calories: 300, protein: 4,  carbs: 36,  fat: 16  },
  { id: 'f226',name: '披萨',       portion: '200g（2片）',    calories: 480, protein: 22, carbs: 52,  fat: 20  },
  { id: 'f227',name: '热狗',       portion: '120g（1个）',    calories: 290, protein: 10, carbs: 24,  fat: 18  },
  { id: 'f228',name: '三明治',     portion: '200g（1个）',    calories: 350, protein: 18, carbs: 36,  fat: 14  },
  { id: 'f229',name: '鸡肉卷',     portion: '200g（1个）',    calories: 380, protein: 22, carbs: 34,  fat: 16  },
  { id: 'f230',name: '炸鸡排',     portion: '150g（1块）',    calories: 350, protein: 22, carbs: 10,  fat: 24  },
  { id: 'f231',name: '鸡米花',     portion: '100g',           calories: 280, protein: 16, carbs: 12,  fat: 18  },

  // ==================== 零食糕点 Snacks & Bakery ====================
  { id: 'f232',name: '薯片',       portion: '50g（1包）',     calories: 270, protein: 3,  carbs: 25,  fat: 18  },
  { id: 'f233',name: '饼干',       portion: '50g（5片）',     calories: 230, protein: 4,  carbs: 32,  fat: 10  },
  { id: 'f234',name: '奥利奥',     portion: '50g（5块）',     calories: 240, protein: 3,  carbs: 34,  fat: 11  },
  { id: 'f235',name: '巧克力',     portion: '30g（1小块）',   calories: 160, protein: 2,  carbs: 18,  fat: 10  },
  { id: 'f236',name: '蛋糕',       portion: '100g（1块）',    calories: 350, protein: 5,  carbs: 40,  fat: 20  },
  { id: 'f237',name: '面包',       portion: '80g（1个）',     calories: 230, protein: 6,  carbs: 38,  fat: 6   },
  { id: 'f238',name: '甜甜圈',     portion: '60g（1个）',     calories: 250, protein: 3,  carbs: 30,  fat: 13  },
  { id: 'f239',name: '月饼',       portion: '80g（1个）',     calories: 320, protein: 6,  carbs: 40,  fat: 16  },
  { id: 'f240',name: '绿豆糕',     portion: '50g（2块）',     calories: 180, protein: 3,  carbs: 28,  fat: 7   },
  { id: 'f241',name: '冰淇淋',     portion: '100g（1球）',    calories: 180, protein: 3,  carbs: 24,  fat: 10  },
  { id: 'f242',name: '果冻',       portion: '100g',           calories: 70,  protein: 0,  carbs: 18,  fat: 0   },
  { id: 'f243',name: '牛肉干',     portion: '50g',            calories: 160, protein: 24, carbs: 4,   fat: 6   },
  { id: 'f244',name: '鱿鱼丝',     portion: '30g',            calories: 90,  protein: 15, carbs: 3,   fat: 2   },
  { id: 'f245',name: '海苔',       portion: '10g（1包）',     calories: 30,  protein: 3,  carbs: 2,   fat: 1   },
  { id: 'f246',name: '爆米花',     portion: '50g',            calories: 190, protein: 4,  carbs: 28,  fat: 8   },
  { id: 'f247',name: '辣条',       portion: '50g（1包）',     calories: 230, protein: 4,  carbs: 20,  fat: 15  },

  // ==================== 调味酱料 Condiments ====================
  { id: 'f248',name: '食用油',     portion: '10g（1勺）',     calories: 90,  protein: 0,  carbs: 0,   fat: 10  },
  { id: 'f249',name: '橄榄油',     portion: '10g（1勺）',     calories: 90,  protein: 0,  carbs: 0,   fat: 10  },
  { id: 'f250',name: '沙拉酱',     portion: '20g（1勺）',     calories: 120, protein: 0,  carbs: 2,   fat: 13  },
  { id: 'f251',name: '蛋黄酱',     portion: '20g（1勺）',     calories: 140, protein: 0,  carbs: 1,   fat: 15  },
  { id: 'f252',name: '番茄酱',     portion: '20g（1勺）',     calories: 20,  protein: 0,  carbs: 5,   fat: 0   },
  { id: 'f253',name: '花生酱',     portion: '20g（1勺）',     calories: 120, protein: 5,  carbs: 3,   fat: 10  },
  { id: 'f254',name: '老干妈',     portion: '15g（1勺）',     calories: 80,  protein: 1,  carbs: 3,   fat: 7   },
  { id: 'f255',name: '芝麻酱',     portion: '20g（1勺）',     calories: 120, protein: 4,  carbs: 3,   fat: 10  },
  { id: 'f256',name: '蚝油',       portion: '10g',            calories: 10,  protein: 0,  carbs: 2,   fat: 0   },
  { id: 'f257',name: '酱油',       portion: '10ml',           calories: 6,   protein: 1,  carbs: 1,   fat: 0   },
  { id: 'f258',name: '醋',         portion: '10ml',           calories: 3,   protein: 0,  carbs: 1,   fat: 0   },
  { id: 'f259',name: '白砂糖',     portion: '5g（1小勺）',    calories: 20,  protein: 0,  carbs: 5,   fat: 0   },
  { id: 'f260',name: '蜂蜜',       portion: '10g（1小勺）',   calories: 30,  protein: 0,  carbs: 8,   fat: 0   },
  { id: 'f261',name: '黄油',       portion: '10g',            calories: 72,  protein: 0,  carbs: 0,   fat: 8   },
  { id: 'f262',name: '咖喱块',     portion: '20g',            calories: 60,  protein: 1,  carbs: 10,  fat: 2   },

  // ==================== 中式早餐 Chinese Breakfast ====================
  { id: 'f263',name: '油条',       portion: '60g（1根）',     calories: 230, protein: 4,  carbs: 24,  fat: 13  },
  { id: 'f264',name: '豆浆油条套餐',portion:'350ml+60g',      calories: 330, protein: 11, carbs: 30,  fat: 18  },
  { id: 'f265',name: '豆腐脑',     portion: '300g（1碗）',    calories: 80,  protein: 8,  carbs: 4,   fat: 3   },
  { id: 'f266',name: '茶叶蛋',     portion: '50g（1个）',     calories: 70,  protein: 6,  carbs: 1,   fat: 4   },
  { id: 'f267',name: '葱油饼',     portion: '100g（1个）',    calories: 280, protein: 6,  carbs: 36,  fat: 12  },
  { id: 'f268',name: '鸡蛋灌饼',   portion: '150g（1个）',    calories: 330, protein: 10, carbs: 34,  fat: 16  },
  { id: 'f269',name: '粢饭团',     portion: '200g（1个）',    calories: 380, protein: 10, carbs: 52,  fat: 14  },
  { id: 'f270',name: '米粉/米线',  portion: '350g（1碗）',    calories: 380, protein: 10, carbs: 56,  fat: 12  },
  { id: 'f271',name: '酸辣粉',     portion: '350g（1碗）',    calories: 400, protein: 8,  carbs: 50,  fat: 18  },
  { id: 'f272',name: '螺蛳粉',     portion: '400g（1碗）',    calories: 500, protein: 12, carbs: 55,  fat: 25  },
  { id: 'f273',name: '刀削面',     portion: '350g（1碗）',    calories: 400, protein: 14, carbs: 58,  fat: 12  },
];

export function getWorkoutPlans(): WorkoutPlan[] {
  return workoutPlans;
}

export function getRecommendPlans(): WorkoutPlan[] {
  return recommendPlans;
}

export function getExerciseLibrary(): Exercise[] {
  return exerciseLibrary;
}

export function getFoodLibrary(): FoodItem[] {
  return foodLibrary;
}

export function getFoodById(id: string): FoodItem | undefined {
  return foodLibrary.find(f => f.id === id);
}

export function getPlanById(id: string): WorkoutPlan | undefined {
  return workoutPlans.find(p => p.id === id);
}
