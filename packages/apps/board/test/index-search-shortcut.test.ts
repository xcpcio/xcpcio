import ContestIndexView from "@board/components/ContestIndexView.vue";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createI18n } from "vue-i18n";
import { createMemoryHistory, createRouter } from "vue-router";

// jsdom does not implement scrollIntoView.
const scrollIntoView = vi.fn();
beforeAll(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
});

const CONTEST_INDEX = {
  icpc: {
    "51st": {
      shanghai: {
        config: {
          contest_name: "Shanghai",
          start_time: 1760000000,
          end_time: 1760003600,
          frozen_time: 0,
        },
        board_link: "/icpc/51st/shanghai",
      },
    },
  },
};

async function mountIndexView() {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(CONTEST_INDEX))));

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: { template: "<div />" } },
      { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push("/");
  await router.isReady();

  const i18n = createI18n({
    legacy: false,
    locale: "en",
    messages: {
      en: {
        "common": { loading: "Loading" },
        "index": {
          all_contests: "All Contests",
          contest_count: "{count} contests",
        },
        "not-found": "Not found",
      },
    },
  });

  const wrapper = mount(ContestIndexView, {
    attachTo: document.body,
    global: {
      plugins: [router, i18n],
      stubs: {
        ContestIndexUI: true,
        IndexBrowseDrawer: true,
      },
    },
  });

  await flushPromises();
  return wrapper;
}

function dispatchKeydown(init: KeyboardEventInit) {
  const event = new KeyboardEvent("keydown", {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  document.dispatchEvent(event);
  return event;
}

afterEach(() => {
  vi.unstubAllGlobals();
  scrollIntoView.mockClear();
  document.body.innerHTML = "";
});

describe("index search shortcut", () => {
  it("focuses and reveals the search box on ctrl+f", async () => {
    const wrapper = await mountIndexView();
    const input = wrapper.get<HTMLInputElement>("input[aria-label=\"Search\"]");

    input.element.blur();
    expect(document.activeElement).not.toBe(input.element);

    const event = dispatchKeydown({ key: "f", ctrlKey: true });

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(input.element);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", behavior: "smooth" });

    wrapper.unmount();
  });

  it("focuses the search box on meta+f and uppercase F", async () => {
    const wrapper = await mountIndexView();
    const input = wrapper.get<HTMLInputElement>("input[aria-label=\"Search\"]");

    input.element.blur();
    dispatchKeydown({ key: "F", metaKey: true });
    expect(document.activeElement).toBe(input.element);

    wrapper.unmount();
  });

  it("leaves plain f and other shortcuts alone", async () => {
    const wrapper = await mountIndexView();
    const input = wrapper.get<HTMLInputElement>("input[aria-label=\"Search\"]");

    input.element.blur();

    const plain = dispatchKeydown({ key: "f" });
    expect(plain.defaultPrevented).toBe(false);
    expect(document.activeElement).not.toBe(input.element);

    const withAlt = dispatchKeydown({ key: "f", ctrlKey: true, altKey: true });
    expect(withAlt.defaultPrevented).toBe(false);
    expect(document.activeElement).not.toBe(input.element);

    wrapper.unmount();
  });
});
