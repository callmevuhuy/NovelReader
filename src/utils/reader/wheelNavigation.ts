export type WheelNavigationState = {
  direction: -1 | 0 | 1;
  accumulatedDelta: number;
  lastEventTime: number;
  triggered: boolean;
};

export const createWheelNavigationState = (): WheelNavigationState => ({
  direction: 0,
  accumulatedDelta: 0,
  lastEventTime: 0,
  triggered: false,
});

const WHEEL_GESTURE_GAP_MS = 260;
const PAGE_TURN_THRESHOLD = 180;

export const normalizeWheelDelta = (
  deltaY: number,
  deltaMode: number,
  viewportHeight: number
) => {
  if (deltaMode === 1) return deltaY * 40;
  if (deltaMode === 2) return deltaY * viewportHeight;
  return deltaY;
};

/** Returns -1/1 only once a deliberate vertical wheel gesture reaches threshold. */
export const getWheelPageTurn = (
  state: WheelNavigationState,
  deltaY: number,
  now: number
): -1 | 0 | 1 => {
  if (!Number.isFinite(deltaY) || deltaY === 0) return 0;

  const direction = deltaY < 0 ? -1 : 1;
  const newGesture =
    now - state.lastEventTime > WHEEL_GESTURE_GAP_MS ||
    (state.direction !== 0 && state.direction !== direction);

  if (newGesture) {
    state.direction = direction;
    state.accumulatedDelta = 0;
    state.triggered = false;
  }
  state.lastEventTime = now;

  if (state.triggered) return 0;

  state.direction = direction;
  state.accumulatedDelta = Math.min(
    PAGE_TURN_THRESHOLD,
    state.accumulatedDelta + Math.abs(deltaY)
  );

  if (state.accumulatedDelta < PAGE_TURN_THRESHOLD) return 0;
  state.triggered = true;
  return direction;
};
