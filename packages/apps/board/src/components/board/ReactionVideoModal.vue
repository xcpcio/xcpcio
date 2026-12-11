<script setup lang="ts">
import type { SubmissionReaction } from "@xcpcio/types";

const props = defineProps<{
  isOpen: boolean;
  submissionReaction: SubmissionReaction;
  width?: string;
  hasPrevious?: boolean;
  hasNext?: boolean;
}>();

const emit = defineEmits(["close", "previous", "next"]);

const videoPlayer = ref<HTMLVideoElement | null>(null);
const videoAspectRatio = ref<number | null>(null);

function onLoadedMetadata(event: Event) {
  const player = event.currentTarget as HTMLVideoElement;

  if (player.videoWidth > 0 && player.videoHeight > 0) {
    videoAspectRatio.value = player.videoWidth / player.videoHeight;
  }
}

// Cap the panel width so the video is never taller than max-h-[85vh]. Without
// it, object-contain would letterbox tall videos with black bars on the sides.
const panelMaxWidth = computed(() => {
  if (!videoAspectRatio.value) {
    return undefined;
  }

  return `min(calc(100vw - 1rem), calc(85vh * ${videoAspectRatio.value}))`;
});

function closeModal() {
  emit("close");
}

function closeModalOnBackgroundClick(event: MouseEvent) {
  if (event.target === event.currentTarget) {
    closeModal();
  }
}

function showPrevious() {
  if (props.hasPrevious) {
    emit("previous");
  }
}

function showNext() {
  if (props.hasNext) {
    emit("next");
  }
}

onKeyStroke(["ArrowUp", "ArrowDown"], (event) => {
  // Let the native video controls handle arrows when they have focus.
  if (!props.isOpen || event.target instanceof HTMLVideoElement) {
    return;
  }

  event.preventDefault();

  if (event.key === "ArrowUp") {
    showPrevious();
  } else {
    showNext();
  }
});

const isMobileLayout = useMediaQuery("(max-width: 1023.98px)");
const SWIPE_THRESHOLD = 56;

let touchStartX = 0;
let touchStartY = 0;
let touchActive = false;

function isPlayerControl(target: EventTarget | null) {
  return target instanceof Element && target.closest("button, [data-player-control]") !== null;
}

function onTouchStart(event: TouchEvent) {
  if (!isMobileLayout.value || event.touches.length !== 1 || isPlayerControl(event.target)) {
    touchActive = false;
    return;
  }

  const touch = event.touches[0];
  if (!touch) {
    touchActive = false;
    return;
  }

  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
  touchActive = true;
}

function onTouchMove(event: TouchEvent) {
  if (!touchActive || event.touches.length !== 1) {
    return;
  }

  const touch = event.touches[0];
  if (!touch) {
    return;
  }

  const dx = touch.clientX - touchStartX;
  const dy = touch.clientY - touchStartY;

  // Keep the page behind the modal from scrolling while switching videos.
  if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
    event.preventDefault();
  }
}

function onTouchEnd(event: TouchEvent) {
  if (!touchActive) {
    return;
  }

  touchActive = false;

  const touch = event.changedTouches[0];
  if (!touch) {
    return;
  }

  const dx = touch.clientX - touchStartX;
  const dy = touch.clientY - touchStartY;

  if (Math.abs(dy) < SWIPE_THRESHOLD || Math.abs(dy) <= Math.abs(dx)) {
    return;
  }

  if (dy < 0) {
    showNext();
  } else {
    showPrevious();
  }
}

function onTouchCancel() {
  touchActive = false;
}

async function playVideo() {
  await nextTick();

  const player = videoPlayer.value;
  if (!player) {
    return;
  }

  try {
    await player.play();
  } catch {
    // Autoplay can be rejected (e.g. iOS blocks unmuted playback); the native
    // controls still let the user start it.
  }
}

watch(() => props.isOpen, async (newValue) => {
  if (newValue) {
    await playVideo();
  } else if (videoPlayer.value) {
    videoPlayer.value.pause();
    videoPlayer.value.currentTime = 0;
  }
}, { immediate: true });

watch(() => props.submissionReaction.url, () => {
  videoAspectRatio.value = null;

  if (props.isOpen) {
    void playVideo();
  }
});
</script>

<template>
  <div
    v-if="isOpen"
    fixed inset-0 flex items-center justify-center
    p-2 bg-black bg-opacity-50
    z-2999
    @click="closeModalOnBackgroundClick"
  >
    <div
      bg-white
      shadow
      relative overflow-hidden
      class="max-w-[calc(100vw-1rem)]"
      :class="[width ?? 'w-[540px]']"
      :style="{ maxWidth: panelMaxWidth }"
      @click.stop
      @touchstart.capture="onTouchStart"
      @touchmove.capture="onTouchMove"
      @touchend.capture="onTouchEnd"
      @touchcancel.capture="onTouchCancel"
    >
      <video
        ref="videoPlayer"
        :key="submissionReaction.url"
        controls autoplay
        playsinline
        preload="metadata"
        class="block w-full h-auto max-h-[85vh] object-contain bg-black"
        @loadedmetadata="onLoadedMetadata"
      >
        <source
          :src="submissionReaction.url"
          type="video/mp4"
        >
        Your browser does not support the video tag.
      </video>
      <div
        absolute top-0.5 right-0.5
        class="text-white bg-black/45 hover:bg-black/70 rounded-full backdrop-blur"
        p-2 transition-colors duration-300 focus:outline-none
        cursor-pointer
        data-player-control
        @click="closeModal"
      >
        <span
          i-ion-close-circle-outline
          text-2xl
        />
      </div>

      <div
        v-if="hasPrevious || hasNext"
        class="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col gap-2"
      >
        <button
          v-if="hasPrevious"
          type="button"
          class="flex items-center justify-center rounded-full bg-black/45 p-2 text-white backdrop-blur transition-colors hover:bg-black/70"
          aria-label="Previous reaction video"
          title="Previous reaction video"
          @click.stop="showPrevious"
        >
          <span
            i-material-symbols-keyboard-arrow-up
            text-2xl
          />
        </button>

        <button
          v-if="hasNext"
          type="button"
          class="flex items-center justify-center rounded-full bg-black/45 p-2 text-white backdrop-blur transition-colors hover:bg-black/70"
          aria-label="Next reaction video"
          title="Next reaction video"
          @click.stop="showNext"
        >
          <span
            i-material-symbols-keyboard-arrow-down
            text-2xl
          />
        </button>
      </div>
    </div>
  </div>
</template>
