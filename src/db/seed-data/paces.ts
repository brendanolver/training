/** Seconds-per-km pace bands from the program brief. Used to seed template sessions. */
export const PACE = {
  recoveryMin: 405, // 6:45/km
  recoveryMax: 425, // 7:05/km
  easyMin: 385, // 6:25/km
  easyMax: 405, // 6:45/km
  longMin: 375, // 6:15/km
  longMax: 400, // 6:40/km
  goalMin: 338, // 5:38/km
  goalMax: 342, // 5:42/km
  tempoMin: 320, // 5:20/km
  tempoMax: 335, // 5:35/km
} as const;

export const GOAL_PACE_SECONDS_PER_KM = 341; // 5:41/km
export const GOAL_TIME_SECONDS = 2 * 60 * 60; // sub 2:00:00
export const HALF_MARATHON_METERS = 21100;
