import { onScopeDispose, ref, watchEffect } from "vue";
import { useIsContestIndexPage } from "./indexPage";

const DEVICE_VIEWPORT = "width=device-width, initial-scale=1, viewport-fit=cover";
// The board and the headless resolver/balloon/countdown pages still rely on the
// pre-mobile-adaptation ~980px layout viewport and its scaled desktop layout.
const SCALED_VIEWPORT = "width=980";

// Overlays that need the real device width (e.g. fullscreen video) can force
// the device viewport while they are open, even on the scaled board layout.
const deviceViewportOverrideCount = ref(0);

export function useDeviceViewportOverride() {
  let acquired = false;

  function acquire() {
    if (acquired) {
      return;
    }

    acquired = true;
    deviceViewportOverrideCount.value += 1;
  }

  function release() {
    if (!acquired) {
      return;
    }

    acquired = false;
    deviceViewportOverrideCount.value -= 1;
  }

  onScopeDispose(release);

  return { acquire, release };
}

/**
 * Keep the viewport in sync with the route. The index pages (root and data
 * sub-directories) use a real mobile layout, while contest boards and the
 * headless pages keep the scaled desktop layout. index.html sets the initial
 * value before the app boots; this updates it on client-side navigation.
 */
export function useViewportMeta() {
  const isContestIndexPage = useIsContestIndexPage();

  watchEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    const useDeviceViewport = isContestIndexPage.value || deviceViewportOverrideCount.value > 0;
    const content = useDeviceViewport ? DEVICE_VIEWPORT : SCALED_VIEWPORT;
    let meta = document.querySelector<HTMLMetaElement>("meta[name=viewport]");

    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "viewport";
      document.head.appendChild(meta);
    }

    if (meta.content !== content) {
      meta.content = content;
    }
  });
}
