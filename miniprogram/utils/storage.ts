import {
  getWorkoutPlans,
  getRecommendPlans,
  getExerciseLibrary,
  getFoodLibrary,
  type HealthProfile,
  type WeightRecord,
  type BodyMetrics,
  type ExerciseDaySummary,
  type DietDayLog,
  type WorkoutPlan,
  type Exercise,
  type FoodItem,
  type WeightGoal,
  type TrainingRecord,
  type ExerciseCompletion,
} from './mock-data';
import { formatDateStr } from './health';
import { uploadToCloud } from './cloud-sync';

const DATA_VERSION = 2;

const KEYS = {
  initialized: 'sport_initialized',
  dataVersion: 'sport_dataVersion',
  profile: 'sport_profile',
  weightRecords: 'sport_weightRecords',
  bodyMetrics: 'sport_bodyMetrics',
  exerciseSummaries: 'sport_exerciseSummaries',
  dietLogs: 'sport_dietLogs',
  workoutPlans: 'sport_workoutPlans',
  exercises: 'sport_exercises',
  foodLibrary: 'sport_foodLibrary',
  weightGoal: 'sport_weightGoal',
  trainingRecords: 'sport_trainingRecords',
  todayPlanId: 'sport_todayPlanId',
  todayPlanConfig: 'sport_todayPlanConfig',
  userProfile: 'sport_userProfile',
  isLoggedIn: 'sport_isLoggedIn',
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = wx.getStorageSync(key);
    if (raw === '' || raw === undefined || raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  wx.setStorageSync(key, JSON.stringify(value));
  // Sync to cloud asynchronously (best-effort, non-blocking)
  uploadToCloud(key);
}

export function seedReferenceData(): void {
  const isInitialized = read(KEYS.initialized, false);

  if (!isInitialized) {
    // First launch: seed exercises and food library only (plans are user-curated)
    write(KEYS.exercises, getExerciseLibrary());
    write(KEYS.foodLibrary, getFoodLibrary());
    write(KEYS.initialized, true);
    write(KEYS.dataVersion, DATA_VERSION);
    return;
  }

  // Existing user: run migrations
  const currentVersion = read(KEYS.dataVersion, 1);

  // Always dedup workout plans (fix duplicate IDs from old nextId bug)
  dedupPlans();

  if (currentVersion >= DATA_VERSION) return;

  // Migration to v2: add back exercises (e21-e25) and back training plan (p9)
  if (currentVersion < 2) {
    const EXERCISE_IDS = ['e21', 'e22', 'e23', 'e24', 'e25'];

    // Add missing exercises
    const exercises = getExerciseList();
    const allExercises = getExerciseLibrary();
    for (const ex of allExercises) {
      if (EXERCISE_IDS.includes(ex.id) && !exercises.find(e => e.id === ex.id)) {
        exercises.push(ex);
      }
    }
    write(KEYS.exercises, exercises);

    // v2 migration: exercises are handled above, plans are no longer seeded
    write(KEYS.dataVersion, 2);
  }
}

// ---- Profile ----

export function getHealthProfile(): HealthProfile | null {
  return read<HealthProfile | null>(KEYS.profile, null);
}

export function setHealthProfile(profile: HealthProfile): void {
  write(KEYS.profile, profile);
}

// ---- Weight Records ----

export function getWeightRecords(): WeightRecord[] {
  return read<WeightRecord[]>(KEYS.weightRecords, []);
}

export function addWeightRecord(record: WeightRecord): void {
  const records = getWeightRecords();
  const idx = records.findIndex(r => r.date === record.date);
  if (idx >= 0) {
    records[idx] = record;
  } else {
    records.push(record);
  }
  records.sort((a, b) => a.date.localeCompare(b.date));
  write(KEYS.weightRecords, records);
}

export function getLatestWeight(): number | null {
  const records = getWeightRecords();
  return records.length > 0 ? records[records.length - 1].weight : null;
}

// ---- Body Metrics ----

export function getBodyMetricsList(): BodyMetrics[] {
  return read<BodyMetrics[]>(KEYS.bodyMetrics, []);
}

export function getLatestBodyMetrics(): BodyMetrics | null {
  const list = getBodyMetricsList();
  return list.length > 0 ? list[list.length - 1] : null;
}

export function addBodyMetrics(metrics: BodyMetrics): void {
  const list = getBodyMetricsList();
  const idx = list.findIndex(m => m.date === metrics.date);
  if (idx >= 0) {
    list[idx] = metrics;
  } else {
    list.push(metrics);
  }
  list.sort((a, b) => a.date.localeCompare(b.date));
  write(KEYS.bodyMetrics, list);
}

// ---- Exercise Summaries ----

export function getExerciseSummary(date: string): ExerciseDaySummary | null {
  const list = read<ExerciseDaySummary[]>(KEYS.exerciseSummaries, []);
  return list.find(s => s.date === date) || null;
}

export function getAllExerciseSummaries(): ExerciseDaySummary[] {
  return read<ExerciseDaySummary[]>(KEYS.exerciseSummaries, []);
}

export function saveExerciseSummary(summary: ExerciseDaySummary): void {
  const list = read<ExerciseDaySummary[]>(KEYS.exerciseSummaries, []);
  const idx = list.findIndex(s => s.date === summary.date);
  if (idx >= 0) {
    list[idx] = summary;
  } else {
    list.push(summary);
  }
  write(KEYS.exerciseSummaries, list);
}

// ---- Diet Logs ----

export function getDietLog(date: string): DietDayLog | null {
  const list = read<DietDayLog[]>(KEYS.dietLogs, []);
  return list.find(l => l.date === date) || null;
}

export function saveDietLog(log: DietDayLog): void {
  const list = read<DietDayLog[]>(KEYS.dietLogs, []);
  const idx = list.findIndex(l => l.date === log.date);
  if (idx >= 0) {
    list[idx] = log;
  } else {
    list.push(log);
  }
  write(KEYS.dietLogs, list);
}

// ---- Workout Plans & Exercises ----

function dedupPlans(): void {
  const plans = getWorkoutPlansList();
  const seen = new Set<string>();
  const deduped: WorkoutPlan[] = [];
  // Keep last occurrence of each id (most recently added)
  for (let i = plans.length - 1; i >= 0; i--) {
    if (!seen.has(plans[i].id)) {
      seen.add(plans[i].id);
      deduped.push(plans[i]);
    }
  }
  // Restore chronological order
  deduped.reverse();
  if (deduped.length !== plans.length) {
    write(KEYS.workoutPlans, deduped);
  }
}

export function getWorkoutPlansList(): WorkoutPlan[] {
  return read<WorkoutPlan[]>(KEYS.workoutPlans, []);
}

export function getPlanById(id: string): WorkoutPlan | undefined {
  // Search backwards to find the LAST (most recently added) plan with this id
  const plans = getWorkoutPlansList();
  for (let i = plans.length - 1; i >= 0; i--) {
    if (plans[i].id === id) return plans[i];
  }
  const presetPlans = getWorkoutPlans();
  for (let i = presetPlans.length - 1; i >= 0; i--) {
    if (presetPlans[i].id === id) return presetPlans[i];
  }
  const recPlans = getRecommendPlans();
  for (let i = recPlans.length - 1; i >= 0; i--) {
    if (recPlans[i].id === id) return recPlans[i];
  }
  return undefined;
}

export function addWorkoutPlan(plan: WorkoutPlan): void {
  const plans = getWorkoutPlansList();
  // Remove any existing plan with same id (deduplicate)
  const idx = plans.findIndex(p => p.id === plan.id);
  if (idx >= 0) plans.splice(idx, 1);
  plans.push(plan);
  write(KEYS.workoutPlans, plans);
}

export function updateWorkoutPlan(plan: WorkoutPlan): void {
  const plans = getWorkoutPlansList();
  const idx = plans.findIndex(p => p.id === plan.id);
  if (idx >= 0) {
    plans[idx] = plan;
    write(KEYS.workoutPlans, plans);
  }
}

export function movePlanUp(planId: string): void {
  const plans = getWorkoutPlansList();
  const idx = plans.findIndex(p => p.id === planId);
  if (idx <= 0) return;
  [plans[idx - 1], plans[idx]] = [plans[idx], plans[idx - 1]];
  write(KEYS.workoutPlans, plans);
}

export function movePlanDown(planId: string): void {
  const plans = getWorkoutPlansList();
  const idx = plans.findIndex(p => p.id === planId);
  if (idx < 0 || idx >= plans.length - 1) return;
  [plans[idx + 1], plans[idx]] = [plans[idx], plans[idx + 1]];
  write(KEYS.workoutPlans, plans);
}

export function deleteWorkoutPlan(planId: string): void {
  const plans = getWorkoutPlansList();
  const filtered = plans.filter(p => p.id !== planId);
  if (filtered.length !== plans.length) {
    write(KEYS.workoutPlans, filtered);
  }
}

export function savePlanOrder(plans: WorkoutPlan[]): void {
  write(KEYS.workoutPlans, plans);
}

export function getExerciseList(): Exercise[] {
  return read<Exercise[]>(KEYS.exercises, []);
}

// ---- Food Library ----

export function getFoodList(): FoodItem[] {
  return read<FoodItem[]>(KEYS.foodLibrary, []);
}

// ---- Weight Goal ----

export function getWeightGoal(): WeightGoal | null {
  return read<WeightGoal | null>(KEYS.weightGoal, null);
}

export function setWeightGoal(goal: WeightGoal): void {
  write(KEYS.weightGoal, goal);
}

// ---- User Profile (WeChat Login) ----

export interface UserProfile {
  avatarUrl: string;
  nickName: string;
}

export function getUserProfile(): UserProfile | null {
  return read<UserProfile | null>(KEYS.userProfile, null);
}

export function setUserProfile(up: UserProfile): void {
  write(KEYS.userProfile, up);
}

// ---- Login State (separate from profile data) ----

export function getIsLoggedIn(): boolean {
  return read<boolean>(KEYS.isLoggedIn, false);
}

export function setIsLoggedIn(v: boolean): void {
  write(KEYS.isLoggedIn, v);
}

// ---- Today's Plan ----

export function getTodayPlanId(): string | null {
  return read<string | null>(KEYS.todayPlanId, null);
}

export function setTodayPlanId(planId: string): void {
  write(KEYS.todayPlanId, planId);
}

// ---- Today Plan Config (exercise selection + custom exercises) ----

export interface TodayPlanConfig {
  planId: string;
  planName: string;
  planIcon: string;
  planIconImage?: string;
  checkedIds: Record<string, boolean>;
  customExercises: Array<{ id: string; name: string; sets: number; reps: number; weight?: number; icon: string }>;
}

export function getTodayPlanConfig(): TodayPlanConfig | null {
  return read<TodayPlanConfig | null>(KEYS.todayPlanConfig, null);
}

export function setTodayPlanConfig(config: TodayPlanConfig): void {
  write(KEYS.todayPlanConfig, config);
}

export function clearTodayPlanConfig(): void {
  write(KEYS.todayPlanConfig, null);
}

// ---- Training Records ----

export function getTrainingRecords(): TrainingRecord[] {
  return read<TrainingRecord[]>(KEYS.trainingRecords, []);
}

export function getTrainingRecordsForDate(date: string): TrainingRecord[] {
  const records = getTrainingRecords();
  return records.filter(r => r.date === date);
}

export function getTrainingRecordById(id: string): TrainingRecord | null {
  const records = getTrainingRecords();
  return records.find(r => r.id === id) || null;
}

export function getTrainingRecordsForMonth(year: number, month: number): TrainingRecord[] {
  const records = getTrainingRecords();
  const prefix = `${year}-${month.toString().padStart(2, '0')}`;
  return records.filter(r => r.date.startsWith(prefix));
}

export function saveTrainingRecord(record: TrainingRecord): void {
  const records = getTrainingRecords();
  const idx = records.findIndex(r => r.id === record.id);
  if (idx >= 0) {
    records[idx] = record;
  } else {
    records.push(record);
  }
  records.sort((a, b) => b.date.localeCompare(a.date));
  write(KEYS.trainingRecords, records);
}

export function deleteTrainingRecord(id: string): void {
  const records = getTrainingRecords();
  const filtered = records.filter(r => r.id !== id);
  write(KEYS.trainingRecords, filtered);
}

// ---- Meal-based Food Recommendations ----
// Ordered by relevance: most common/typical foods first for each meal type

const mealTypeFoods: Record<string, string[]> = {
  breakfast:  ['f7','f4','f5','f14','f15','f12','f6','f266','f265','f35','f23','f83'],
  lunch:      ['f1','f2','f10','f8','f3','f9','f13','f18','f11','f178','f200','f39','f98','f101','f219'],
  dinner:     ['f1','f2','f8','f3','f13','f18','f11','f20','f185','f188','f189','f120','f98'],
  snack:      ['f15','f6','f12','f19','f5','f128','f135','f142','f133','f153','f154'],
  late_night: ['f5','f15','f12','f19','f6','f161','f174'],
};

/**
 * Return recommended/common foods for a given meal type.
 * Deterministic — always returns the same suggestions for the same meal type.
 */
export function getRecommendedFoods(mealType?: string): FoodItem[] {
  const allFoods = getFoodList();
  const relevantIds = mealType ? (mealTypeFoods[mealType] || []) : [];
  if (relevantIds.length === 0) return [];

  // Map IDs to FoodItem objects in the defined order, skip any missing
  const result: FoodItem[] = [];
  for (const id of relevantIds) {
    const food = allFoods.find(f => f.id === id);
    if (food) result.push(food);
  }
  return result;
}
