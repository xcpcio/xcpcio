<script setup lang="ts">
import type { Problem, Rank } from "@xcpcio/core";
import type { Lang } from "@xcpcio/types";

import AsyncLoading from "@board/components/common/AsyncLoading.vue";

const props = defineProps<{
  isHidden: boolean;

  rank: Rank;
  problem: Problem;
}>();

const emit = defineEmits(["update:isHidden"]);

const ProblemStatistics = defineAsyncComponent({
  loader: () => import("@board/components/board/ProblemStatistics.vue"),
  loadingComponent: AsyncLoading,
  delay: 150,
  timeout: 15000,
});

const { t, locale } = useI18n();
const lang = computed(() => locale.value as unknown as Lang);

const isHidden = computed({
  get() {
    return props.isHidden;
  },
  set(value) {
    emit("update:isHidden", value);
  },
});

const currentType = ref("submissions");

const rank = computed(() => props.rank);
const problem = computed(() => props.problem);

const headerTitle = computed(() => {
  let title = `Problem ${problem.value.label}`;
  if (problem.value.name) {
    title += ` - ${problem.value.name.getOrDefault(lang.value)}`;
  }
  return title;
});

const submissions = computed(() => {
  return rank.value.getSubmissions().filter(s => s.problemId === problem.value.id);
});

const subtitleItems = computed(() => {
  const items: string[] = [];

  if (problem.value.testDataCount !== undefined) {
    items.push(t("problem.test_cases", { count: problem.value.testDataCount }));
  }

  if (problem.value.timeLimit) {
    items.push(t("problem.time_limit", { time: problem.value.timeLimit }));
  }

  if (problem.value.memoryLimit) {
    items.push(t("problem.memory_limit", { memory: problem.value.memoryLimit }));
  }

  return items;
});

const TYPE_SUBMISSIONS = "submissions";
const TYPE_STATISTICS = "statistics";
const types = [TYPE_SUBMISSIONS, TYPE_STATISTICS];
</script>

<template>
  <Modal
    v-model:is-hidden="isHidden"
  >
    <template #header>
      <div
        w-full max-w-screen-xl
        px-4 mx-auto lg:px-12
      >
        <div
          relative overflow-hidden
          bg-white dark:bg-gray-800
        >
          <div
            flex flex-col items-center justify-between
            md:flex-row
            space-y-3 md:space-y-0
          >
            <div
              flex flex-col
              space-y-1
            >
              <h3
                text-gray-900 dark:text-white
                text-2xl
                font-sans font-semibold italic
              >
                {{ headerTitle }}
              </h3>

              <div
                v-if="subtitleItems.length > 0"
                class="text-sm text-gray-500 dark:text-gray-400"
              >
                {{ subtitleItems.join(" · ") }}
              </div>
            </div>

            <ModalMenu
              v-model:current-type="currentType"
              :types="types"
            />
          </div>
        </div>
      </div>
    </template>

    <div
      w-full
      font-bold font-mono
      flex items-center justify-center
    >
      <div
        v-if="currentType === TYPE_SUBMISSIONS"
        w-full
        class="mt-[-12px]"
      >
        <SubmissionsTable
          w-full
          :rank="rank"
          :submissions="submissions"
          :page-size="8"
          :remove-border="true"
          :enable-filter="{
            organization: true,
            team: true,
            language: true,
            status: true,
          }"
        />
      </div>

      <div
        v-if="currentType === TYPE_STATISTICS"
        w-full
      >
        <ProblemStatistics
          :rank="rank"
          :problem="problem"
        />
      </div>
    </div>
  </Modal>
</template>
