<script setup lang="ts">
import type { SubmissionReaction } from "@xcpcio/types";

const props = defineProps<{
  isOpen: boolean;
  submissionReaction: SubmissionReaction;
  width?: string;
}>();

const emit = defineEmits(["close"]);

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
