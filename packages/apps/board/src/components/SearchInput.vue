<script setup lang="ts">
const HIGHLIGHT_DURATION_MS = 1000;

const { modelValue } = defineModels<{
  modelValue: string | null;
}>();

const inputEl = $ref<HTMLInputElement>();
let isHighlighted = $ref(false);
let shortcutHint = $ref<string | null>(null);
let highlightTimer: ReturnType<typeof setTimeout> | undefined;

onMounted(() => {
  // Detect the platform on the client so the prerendered HTML stays stable.
  // Touch-only devices get no hint (CSS hides it); they have no Ctrl+F.
  const platform = navigator.platform || navigator.userAgent;
  shortcutHint = /mac|iphone|ipad|ipod/i.test(platform) ? "⌘ F" : "Ctrl F";
});

const vFocus = {
  mounted: (el: HTMLElement) => el.focus(),
};

function clear() {
  modelValue.value = null;
  inputEl?.focus();
}

function highlight() {
  isHighlighted = true;
  clearTimeout(highlightTimer);
  highlightTimer = setTimeout(() => {
    isHighlighted = false;
  }, HIGHLIGHT_DURATION_MS);
}

function focus() {
  inputEl?.focus();
  // A focused input does not scroll back into view on its own once it is the
  // active element, so reveal it like a mobile tap would.
  inputEl?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  // The input is auto-focused on mount, so focusing it again is invisible;
  // flash it so the user can tell the shortcut landed here.
  highlight();
}

onUnmounted(() => {
  clearTimeout(highlightTimer);
});

defineExpose({ focus });
</script>

<template>
  <div relative>
    <input
      ref="inputEl"
      v-model="modelValue"
      v-focus
      type="text"
      v-bind="$attrs"
      p="x-4 y-2"
      text="left"
      bg="transparent"
      autocomplete="off"
      w="full"
      border="~ rounded gray-300 dark:gray-500"
      outline="none active:none"
      aria-label="Search"
      placeholder="Search..."
      :class="{ 'search-input-highlight': isHighlighted }"
    >
    <span
      v-if="shortcutHint && !modelValue?.length"
      class="search-shortcut-hint"
      :class="{ 'search-shortcut-hint-active': isHighlighted }"
      aria-hidden="true"
    >
      {{ shortcutHint }}
    </span>
    <button
      v-if="modelValue?.length"
      absolute flex right-2 w-10 top-2 bottom-2 text-xl op30 hover:op90
      aria-label="Clear search"
      @click="clear()"
    >
      <span
        i-carbon-close
        ma
        block
        aria-hidden="true"
      />
    </button>
  </div>
</template>

<style scoped>
.search-shortcut-hint {
  display: none;
  position: absolute;
  top: 50%;
  right: 0.5rem;
  padding: 0.125rem 0.375rem;
  border: 1px solid rgb(209, 213, 219);
  border-radius: 0.25rem;
  color: rgb(156, 163, 175);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.75rem;
  line-height: 1;
  pointer-events: none;
  transform: translateY(-50%);
  user-select: none;
}

@media (hover: hover) and (pointer: fine) {
  .search-shortcut-hint {
    display: block;
  }
}

html.dark .search-shortcut-hint {
  border-color: rgb(107, 114, 128);
}

.search-shortcut-hint-active {
  animation: search-shortcut-press 0.25s ease-out;
}

@keyframes search-shortcut-press {
  45% {
    transform: translateY(-50%) scale(0.88);
  }
}

input.search-input-highlight {
  animation: search-input-highlight 1s ease-out;
}

@keyframes search-input-highlight {
  from {
    box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.45);
  }

  to {
    box-shadow: 0 0 0 12px rgba(13, 148, 136, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  input.search-input-highlight {
    animation: none;
    box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.45);
  }
}
</style>
