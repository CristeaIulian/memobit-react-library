/**
 * The calorie budget: a day's target split into meals, the meal the clock falls in, and how much is
 * left. NutriTrack owns the rules; they live here so that every app showing "calories left"
 * (NutriTrack, Glance) gets the same number.
 *
 * Pure functions, no React.
 */

/** The parts of a day food is logged under. A snack has no hours and no share of the target. */
export type MealPeriod = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export const mealPeriods: readonly MealPeriod[] = ['breakfast', 'lunch', 'snack', 'dinner'];

/**
 * Clock hours each meal period covers. `until` is exclusive, so lunch runs 11:00 to 15:59.
 *
 * Dinner ends at midnight rather than wrapping: the small hours still count as dinner for picking
 * the current period, but nothing needs to clamp a time into them.
 *
 * A snack has no hours of its own: it can be eaten at any time, so it is never the current period
 * and its time is never clamped.
 */
export const foodPeriodHours: Record<MealPeriod, { from: number; until: number }> = {
    breakfast: { from: 5, until: 11 },
    lunch: { from: 11, until: 16 },
    snack: { from: 0, until: 24 },
    dinner: { from: 16, until: 24 },
};

export const getFoodPeriodOfDay = (date: Date = new Date()): MealPeriod => {
    const currentHour = date.getHours();

    if (currentHour >= foodPeriodHours.breakfast.from && currentHour < foodPeriodHours.breakfast.until) {
        return 'breakfast';
    }

    if (currentHour >= foodPeriodHours.lunch.from && currentHour < foodPeriodHours.lunch.until) {
        return 'lunch';
    }

    return 'dinner';
};

/** Calories of the coffee drunk at breakfast and at lunch, set aside before the day is split into meals. */
const coffeeCalories = 73;

/** Each meal's share of the day: the day minus two coffees, in thirds, with the coffee added back to the two meals it is drunk at. */
export const getMealCalorieTargets = (targetCalories: number): Record<MealPeriod, number> => {
    const perMeal = (targetCalories - coffeeCalories * 2) / 3;

    return { breakfast: perMeal + coffeeCalories, lunch: perMeal + coffeeCalories, snack: 0, dinner: perMeal };
};

/** Calories left in the day: a workout's burn adds to the day, so eaten + left = target + burned. */
export const getDayCaloriesLeft = (targetCalories: number, eaten: number, burned: number): number => Math.round(targetCalories - eaten + burned);

export type BudgetStatus = 'ok' | 'tight' | 'exhausted' | 'over';

export interface NutrientBudget {
    consumed: number;
    /** The full-day ceiling this nutrient should stay under. */
    dailyLimit: number;
    /** Hard ceiling — past this the day is not merely off-plan but bad. */
    hardLimit: number;
    /** Left before the daily limit, never negative. */
    remaining: number;
    /** How far past the daily limit, 0 when still inside it. */
    overBy: number;
    /**
     * Left for the hours actually still ahead. Capped by the per-period allowances of the periods
     * that have not happened yet, so an evening allowance cannot be spent at breakfast and a
     * blown morning cannot be "made up" later.
     */
    remainingForRestOfDay: number;
    /** Allowance for the current period alone, after what has already been eaten in it. */
    remainingThisPeriod: number;
    percentUsed: number;
    status: BudgetStatus;
}

export interface BudgetConfig {
    dailyLimit: number;
    hardLimit: number;
    /** Allowance per period. The periods are consumed in order: breakfast, lunch, dinner. */
    perPeriod: Record<MealPeriod, number>;
}

const clampAtZero = (value: number): number => (value > 0 ? value : 0);
const round2 = (value: number): number => Math.round(value * 100) / 100;

export const getBudgetStatus = (consumed: number, dailyLimit: number, hardLimit: number): BudgetStatus => {
    if (consumed >= hardLimit) {
        return 'over';
    }

    if (consumed >= dailyLimit) {
        return 'exhausted';
    }

    if (dailyLimit - consumed <= dailyLimit * 0.15) {
        return 'tight';
    }

    return 'ok';
};

/**
 * Remaining-budget model for anything capped over a whole day (calories, sugar, salt): how much is
 * left, for the rest of the day and for the period happening now.
 *
 * @param consumed            total eaten so far today
 * @param consumedThisPeriod  of that, how much fell in the current period
 * @param periodOfDay         the period happening now
 * @param isDayInProgress     false when reviewing a past day, where "remaining" is meaningless and
 *                            the whole day's allowance is the right frame
 * @param config
 */
export const getNutrientBudget = (
    consumed: number,
    consumedThisPeriod: number,
    periodOfDay: MealPeriod,
    isDayInProgress: boolean,
    config: BudgetConfig
): NutrientBudget => {
    const remaining = clampAtZero(config.dailyLimit - consumed);
    const overBy = clampAtZero(consumed - config.dailyLimit);

    const periodsAhead = isDayInProgress ? mealPeriods.slice(mealPeriods.indexOf(periodOfDay)) : mealPeriods;
    const headroomAhead = periodsAhead.reduce((sum, period) => sum + config.perPeriod[period], 0);
    const remainingForRestOfDay = Math.min(remaining, headroomAhead);
    const remainingThisPeriod = isDayInProgress ? Math.min(remaining, clampAtZero(config.perPeriod[periodOfDay] - consumedThisPeriod)) : remaining;

    const percentUsed = config.dailyLimit ? (consumed / config.dailyLimit) * 100 : 0;

    return {
        consumed: round2(consumed),
        dailyLimit: config.dailyLimit,
        hardLimit: config.hardLimit,
        remaining: round2(remaining),
        overBy: round2(overBy),
        remainingForRestOfDay: round2(remainingForRestOfDay),
        remainingThisPeriod: round2(remainingThisPeriod),
        percentUsed: round2(percentUsed),
        status: getBudgetStatus(consumed, config.dailyLimit, config.hardLimit),
    };
};

/**
 * Calories as a budget, the same model as the capped nutrients. The per-period split is
 * getMealCalorieTargets. There is no separate ceiling past the target, so the hard limit is the
 * target itself: a day over target reads as over, never as merely exhausted.
 */
export const getCaloriesBudgetConfig = (targetCalories: number): BudgetConfig => ({
    dailyLimit: targetCalories,
    hardLimit: targetCalories,
    perPeriod: getMealCalorieTargets(targetCalories),
});

export interface CaloriesLeftInput {
    targetCalories: number;
    /** Today's food log: each entry's meal and its calories at the logged quantity. */
    entries: { category: string; calories: number }[];
    /** Calories today's workouts burned. */
    burned: number;
    now?: Date;
}

export interface CaloriesLeft {
    eaten: number;
    /** Left in the day, workouts included. Negative when over. */
    dayLeft: number;
    /** The meal the clock falls in. */
    period: MealPeriod;
    /** That meal's share of the day, rounded. */
    mealTarget: number;
    /** Left of that share. Negative when over. */
    mealLeft: number;
}

/** "Calories left" as NutriTrack's day card shows it: the day, and the meal happening now. Null when no target is set. */
export const getCaloriesLeft = ({ targetCalories, entries, burned, now = new Date() }: CaloriesLeftInput): CaloriesLeft | null => {
    if (targetCalories <= 0) {
        return null;
    }

    const period = getFoodPeriodOfDay(now);
    const eaten = entries.reduce((sum, entry) => sum + entry.calories, 0);
    const mealEaten = entries.filter(entry => entry.category === period).reduce((sum, entry) => sum + entry.calories, 0);
    const mealTarget = Math.round(getMealCalorieTargets(targetCalories)[period]);

    return {
        eaten: Math.round(eaten),
        dayLeft: getDayCaloriesLeft(targetCalories, eaten, burned),
        period,
        mealTarget,
        mealLeft: Math.round(mealTarget - mealEaten),
    };
};
