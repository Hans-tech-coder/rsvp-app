// Scroll reveals of the landing page. CSS keeps everything visible; only what
// is still below the viewport when this runs gets a hidden start, and each
// reveal plays once. Three kinds: rise (text), frame (media, inside its fixed
// rounded frame) and sequence (related items, along their row or column).
//
// Markup: data-reveal="<kind>" and optional data-reveal-delay (ms). Items
// inside a [data-reveal-group] start together when the group is about to enter.

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'; // --ease-smooth-out
const MAX_DELAY = 240;
const KINDS: Record<string, { transform: string; duration: number }> = {
  rise: { transform: 'translateY(16px)', duration: 550 },
  frame: { transform: 'scale(1.04)', duration: 750 },
  'sequence-x': { transform: 'translateX(-20px)', duration: 600 },
  'sequence-y': { transform: 'translateY(20px)', duration: 600 },
};

/** Starts watching; returns the cleanup, which leaves everything visible. */
export function installReveals(root: HTMLElement): () => void {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Map<HTMLElement, Animation>();
  const groups = new Map<Element, HTMLElement[]>();

  for (const element of root.querySelectorAll<HTMLElement>('[data-reveal]')) {
    const trigger = element.closest('[data-reveal-group]') ?? element;
    groups.set(trigger, [...(groups.get(trigger) ?? []), element]);
  }

  const finish = (element: HTMLElement) => {
    element.dataset.revealPlayed = 'true';
    const animation = animations.get(element);
    animations.delete(element);
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
    }
  };

  // The positive bottom margin starts a reveal just before its group is seen.
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const skip = reduced.matches || document.visibilityState === 'hidden' || entry.boundingClientRect.bottom <= 0;
      for (const element of groups.get(entry.target) ?? []) {
        element.dataset.revealPlayed = 'true';
        if (skip) finish(element);
        else animations.get(element)?.play();
      }
    }
  }, { threshold: 0, rootMargin: '0px 0px 96px 0px' });

  for (const [trigger, elements] of groups) {
    // Already seen, or above a restored scroll position: never hide it.
    const show = reduced.matches || document.visibilityState === 'hidden' || trigger.getBoundingClientRect().top < innerHeight;
    let waiting = false;
    for (const element of elements) {
      if (element.dataset.revealPlayed === 'true') continue;
      const kind = KINDS[element.dataset.reveal ?? ''];
      if (show || !kind) {
        finish(element);
        continue;
      }
      const animation = element.animate(
        [{ opacity: 0, transform: kind.transform }, { opacity: 1, transform: 'none' }],
        { duration: kind.duration, delay: Math.min(Number(element.dataset.revealDelay ?? 0), MAX_DELAY), easing: EASE, fill: 'backwards' },
      );
      animation.pause();
      animation.onfinish = () => finish(element);
      animations.set(element, animation);
      waiting = true;
    }
    if (waiting) observer.observe(trigger);
  }

  const onPreference = () => {
    if (!reduced.matches) return;
    observer.disconnect();
    for (const elements of groups.values()) elements.forEach(finish);
  };
  reduced.addEventListener('change', onPreference);

  return () => {
    observer.disconnect();
    for (const animation of animations.values()) {
      animation.onfinish = null;
      animation.cancel();
    }
    animations.clear();
    reduced.removeEventListener('change', onPreference);
  };
}
