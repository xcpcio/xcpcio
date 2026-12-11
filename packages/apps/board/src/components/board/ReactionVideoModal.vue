<script setup lang="ts">
import type { SubmissionReaction } from "@xcpcio/types";

import { useDeviceViewportOverride } from "@board/composables/viewport";

const props = defineProps<{
  isOpen: boolean;
  submissionReaction: SubmissionReaction;
  width?: string;
}>();

const emit = defineEmits(["close"]);

const { acquire: acquireDeviceViewport, release: releaseDeviceViewport } = useDeviceViewportOverride();

const videoPlayer = ref<HTMLVideoElement | null>(null);

function closeModal() {
  emit("close");
}

function closeModalOnBackgroundClick(event: MouseEvent) {
  if (event.target === event.currentTarget) {
    closeModal();
  }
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
    // Fill the screen on phones with the real device viewport instead of the
    // scaled 980px board viewport.
    acquireDeviceViewport();
    await playVideo();
  } else {
    releaseDeviceViewport();

    if (videoPlayer.value) {
      videoPlayer.value.pause();
      videoPlayer.value.currentTime = 0;
    }
  }
}, { immediate: true });

watch(() => props.submissionReaction.url, () => {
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
    class="max-lg:p-0"
    z-2999
    @click="closeModalOnBackgroundClick"
  >
    <div
      bg-white
      shadow
      relative overflow-hidden
      class="max-w-[calc(100vw-1rem)] max-lg:h-[100dvh] max-lg:max-w-none max-lg:bg-black"
      :class="[width ?? 'w-[540px] max-lg:w-full']"
      @click.stop
    >
      <video
        ref="videoPlayer"
        :key="submissionReaction.url"
        controls autoplay
        playsinline
        preload="metadata"
        class="block w-full h-auto max-h-[85vh] object-contain bg-black max-lg:h-full max-lg:max-h-none"
      >
        <source
          :src="submissionReaction.url"
          type="video/mp4"
        >
        Your browser does not support the video tag.
      </video>
      <div
        absolute top-0.5 right-0.5
        class="text-white bg-black/45 hover:bg-black/70 rounded-full backdrop-blur max-lg:top-[calc(0.5rem+env(safe-area-inset-top))] max-lg:right-[calc(0.5rem+env(safe-area-inset-right))] max-lg:p-3"
        p-2 transition-colors duration-300 focus:outline-none
        cursor-pointer
        @click="closeModal"
      >
        <span
          i-ion-close-circle-outline
          text-2xl
        />
      </div>
    </div>
  </div>
</template>
