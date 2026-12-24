interface ObservedAnimation {
  element: HTMLElement | SVGElement;
  intersecting: boolean;
}

const animations = new Map<Element, ObservedAnimation>();
let observer: IntersectionObserver | null = null;
let reducedMotion: MediaQueryList | null = null;

function updateAnimation(animation: ObservedAnimation) {
  const running =
    animation.intersecting && document.visibilityState === "visible" && !reducedMotion?.matches;
  animation.element.style.setProperty("--visible-animation-state", running ? "running" : "paused");
  animation.element.style.setProperty(
    "--visible-animation-will-change",
    running ? "transform" : "auto",
  );
}

function updateAnimations() {
  for (const animation of animations.values()) updateAnimation(animation);
}

export function observeVisibleAnimation(element: HTMLElement | SVGElement | null) {
  if (element === null) return;
  element.style.setProperty("--visible-animation-state", "paused");
  element.style.setProperty("--visible-animation-will-change", "auto");
  if (typeof IntersectionObserver === "undefined") return;

  if (observer === null) {
    reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.addEventListener("change", updateAnimations);
    document.addEventListener("visibilitychange", updateAnimations);
    observer = new IntersectionObserver((entries, source) => {
      if (source !== observer) return;
      for (const entry of entries) {
        const animation = animations.get(entry.target);
        if (!animation) continue;
        animation.intersecting = entry.isIntersecting;
        updateAnimation(animation);
      }
    });
  }

  const animation = { element, intersecting: false };
  animations.set(element, animation);
  observer.observe(element);

  return () => {
    if (animations.get(element) !== animation) return;
    animations.delete(element);
    observer?.unobserve(element);
    element.style.setProperty("--visible-animation-state", "paused");
    element.style.setProperty("--visible-animation-will-change", "auto");
    if (animations.size === 0) {
      observer?.disconnect();
      observer = null;
      reducedMotion?.removeEventListener("change", updateAnimations);
      reducedMotion = null;
      document.removeEventListener("visibilitychange", updateAnimations);
    }
  };
}

const TURN_TICK_MS = 48;
const turning = new Map<HTMLElement, number>();
let turnTimer: number | undefined;

function turn() {
  if (document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const now = performance.now();
  for (const [element, turnMs] of turning) {
    element.style.transform = `rotate(${((now % turnMs) / turnMs) * 360}deg)`;
  }
}

/**
 * Turns a spinner that stays up while an agent works. An endless CSS animation, even a stepped one,
 * wakes the compositor on every display refresh. One shared timer wakes it about 20 times a second.
 */
export function turnOnTimer(element: HTMLElement | null, turnMs: number) {
  if (element === null) return;
  turning.set(element, turnMs);
  turnTimer ??= window.setInterval(turn, TURN_TICK_MS);
  return () => {
    turning.delete(element);
    if (turning.size > 0) return;
    window.clearInterval(turnTimer);
    turnTimer = undefined;
  };
}
