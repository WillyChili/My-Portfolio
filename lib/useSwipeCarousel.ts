"use client";
import { useEffect, type RefObject } from "react";

const AUTO_SPEED = 30; // px per second
// Time to look at the screen you swiped to before the strip moves on.
const RESUME_DELAY = 1500; // ms
// How quickly a swipe loses momentum, and auto-scroll picks up again.
const GLIDE = 0.325; // seconds
const MAX_FLING = 2500; // px per second

/**
 * Endless strip that moves on its own and can also be moved by hand: swipe on
 * touch screens, drag with a mouse, or scroll sideways on a trackpad. The
 * track must hold `sets` identical sets of slides, so jumping by exactly one
 * set is invisible in both directions. Two are enough unless a single set is
 * narrower than the widest screens; then the strip needs three to fill them.
 *
 * Touch needs `touch-action: pan-y` on the strip (see .carousel in
 * globals.css): sideways swipes come here, vertical ones scroll the page.
 */
export function useSwipeCarousel(
  trackRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  sets = 2
) {
  useEffect(() => {
    const track = trackRef.current;
    const strip = track?.parentElement;
    if (!enabled || !track || !strip) return;

    let frame = 0;
    let lastFrame = performance.now();
    let pos = 0;
    let velocity = AUTO_SPEED;
    let resumeAt = 0;
    let pointer: number | null = null;
    let pointerX = 0;
    let pointerTime = 0;
    let lead = 0;
    let setWidth = 0;

    const measure = () => {
      const slides = track.children as HTMLCollectionOf<HTMLElement>;
      const secondSet = slides[slides.length / sets];
      if (!secondSet) return;
      lead = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      setWidth = secondSet.offsetLeft - slides[0].offsetLeft;
    };

    const step = (now: number) => {
      const dt = Math.min(Math.max(now - lastFrame, 0) / 1000, 0.05);
      lastFrame = now;

      if (pointer === null) {
        const target = now >= resumeAt ? AUTO_SPEED : 0;
        velocity = target + (velocity - target) * Math.exp(-dt / GLIDE);
        pos += velocity * dt;
      }

      // Stay between "first set at the left edge" and "second set at the left
      // edge". Those two look the same, and the track's own left padding is
      // always out of view.
      if (setWidth > 0) {
        pos = lead + ((((pos - lead) % setWidth) + setWidth) % setWidth);
      }
      track.style.transform = `translate3d(${-pos}px, 0, 0)`;
      frame = requestAnimationFrame(step);
    };

    const onDown = (e: PointerEvent) => {
      if (pointer !== null || e.button !== 0) return;
      pointer = e.pointerId;
      pointerX = e.clientX;
      pointerTime = e.timeStamp;
      velocity = 0;
      strip.setPointerCapture(e.pointerId);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      const dx = e.clientX - pointerX;
      const dt = Math.max(e.timeStamp - pointerTime, 1) / 1000;
      pos -= dx;
      velocity = 0.7 * (-dx / dt) + 0.3 * velocity;
      pointerX = e.clientX;
      pointerTime = e.timeStamp;
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      // Held still before letting go: stay put instead of flinging.
      if (e.timeStamp - pointerTime > 80) velocity = 0;
      velocity = Math.min(Math.max(velocity, -MAX_FLING), MAX_FLING);
      resumeAt = performance.now() + RESUME_DELAY;
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      // Also stops the browser's swipe-to-go-back gesture over the strip.
      e.preventDefault();
      pos += e.deltaX;
      velocity = 0;
      resumeAt = performance.now() + RESUME_DELAY;
    };

    // Browsers start dragging a copy of the image under the mouse otherwise.
    const onDragStart = (e: DragEvent) => e.preventDefault();

    const resize = new ResizeObserver(measure);
    resize.observe(strip);
    measure();

    strip.addEventListener("pointerdown", onDown);
    strip.addEventListener("pointermove", onMove);
    strip.addEventListener("pointerup", onUp);
    strip.addEventListener("pointercancel", onUp);
    strip.addEventListener("wheel", onWheel, { passive: false });
    strip.addEventListener("dragstart", onDragStart);
    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      strip.removeEventListener("pointerdown", onDown);
      strip.removeEventListener("pointermove", onMove);
      strip.removeEventListener("pointerup", onUp);
      strip.removeEventListener("pointercancel", onUp);
      strip.removeEventListener("wheel", onWheel);
      strip.removeEventListener("dragstart", onDragStart);
      track.style.transform = "";
    };
  }, [trackRef, enabled, sets]);
}
