<script setup lang="ts">
import type { Rank, SelectOptionItem, SubmissionRun, Submissions } from "@xcpcio/core";
import type { Lang, SubmissionStatus } from "@xcpcio/types";

import { Pagination } from "@board/composables/pagination";
import { Submission } from "@xcpcio/core";
import { SubmissionStatusToSimpleString, SubmissionStatusToString } from "@xcpcio/types";

import "@board/styles/submission-status-filter.css";

interface FilterOptions {
  orgIds: string[];
  teamIds: string[];
  languages: string[];
  statuses: SubmissionStatus[];
}

interface EnableFilterOptions {
  organization?: boolean;
  team?: boolean;
  language?: boolean;
  status?: boolean;
}

const props = defineProps<{
  rank: Rank;
  submissions: Submissions;
  pageSize?: number;
  removeBorder?: boolean;
  enableFilter?: EnableFilterOptions;
}>();

const { t, locale } = useI18n();
const lang = computed(() => locale.value as unknown as Lang);

const rank = computed(() => props.rank);
const enableFilter = computed(() => props.enableFilter);
const enableFilterButton = computed(() => {
  if (!enableFilter.value) {
    return false;
  }

  for (const [_k, v] of Object.entries(enableFilter.value)) {
    if (v === true) {
      return true;
    }
  }

  return false;
});

const filterOptions = ref<FilterOptions>({
  orgIds: [],
  teamIds: [],
  languages: [],
  statuses: [],
});

const orgOptions = computed(() => {
  const res = rank.value.organizations.map((o) => {
    return {
      value: o.id,
      text: o.name.getOrDefault(lang.value),
    };
  });

  return res;
});

const orgSelectedItems = ref<Array<SelectOptionItem>>([]);
const orgLastSelectItem = ref({});

function orgOnSelect(selectedItems: Array<SelectOptionItem>, lastSelectItem: SelectOptionItem) {
  orgSelectedItems.value = selectedItems;
  orgLastSelectItem.value = lastSelectItem;
}

const teamsOptions = computed(() => {
  const res = rank.value.originTeams.map((t) => {
    const teamName = t.name.getOrDefault(lang.value);
    const orgName = t.organization?.name.getOrDefault(lang.value);
    return {
      value: t.id,
      text: orgName ? `${teamName} - ${orgName}` : teamName,
    };
  });

  return res;
});

const teamsSelectedItems = ref<Array<SelectOptionItem>>([]);
const teamsLastSelectItem = ref({});

function teamsOnSelect(selectedItems: Array<SelectOptionItem>, lastSelectItem: SelectOptionItem) {
  teamsSelectedItems.value = selectedItems;
  teamsLastSelectItem.value = lastSelectItem;
}

const languageOptions = computed(() => {
  const languages = rank.value.languages;

  const res = languages.map((l) => {
    return {
      value: l,
      text: l,
    };
  });

  return res;
});

const languageSelectedItems = ref<Array<SelectOptionItem>>([]);
const languageLastSelectItem = ref({});

function languageOnSelect(selectedItems: Array<SelectOptionItem>, lastSelectItem: SelectOptionItem) {
  languageSelectedItems.value = selectedItems;
  languageLastSelectItem.value = lastSelectItem;
}

const statusOptions = computed(() => {
  const statuses = rank.value.statuses;

  const res = statuses.map((s) => {
    return {
      value: s,
      text: SubmissionStatusToString[s],
    };
  });

  return res;
});

const statusSelectedItems = ref<Array<SelectOptionItem>>([]);
const statusLastSelectItem = ref({});

function statusOnSelect(selectedItems: Array<SelectOptionItem>, lastSelectItem: SelectOptionItem) {
  statusSelectedItems.value = selectedItems;
  statusLastSelectItem.value = lastSelectItem;
}

function statusCustomAttr(option: SelectOptionItem) {
  return option.value.toString();
}

const submissions = computed(() => {
  const ss = props.submissions;
  return ss.filter((s) => {
    const o = filterOptions.value;

    if (o.teamIds.length > 0 && !o.teamIds.includes(s.teamId)) {
      return false;
    }

    if (o.orgIds.length > 0) {
      const orgId = rank.value.teamsMap.get(s.teamId)?.organization?.id;
      if (orgId === undefined || !o.orgIds.includes(orgId)) {
        return false;
      }
    }

    if (o.languages.length > 0 && (s.language === undefined || !o.languages.includes(s.language))) {
      return false;
    }

    if (o.statuses.length > 0 && !o.statuses.includes(s.status)) {
      return false;
    }

    return true;
  }).sort(Submission.compare).reverse();
});

function onFilter() {
  const newFilterOptions: FilterOptions = {
    orgIds: [],
    teamIds: [],
    languages: [],
    statuses: [],
  };

  newFilterOptions.orgIds = orgSelectedItems.value.map(o => o.value);
  newFilterOptions.teamIds = teamsSelectedItems.value.map(t => t.value);
  newFilterOptions.languages = languageSelectedItems.value.map(l => l.value);
  newFilterOptions.statuses = statusSelectedItems.value.map(s => s.value as SubmissionStatus);

  filterOptions.value = newFilterOptions;
}

const p = ref(new Pagination());

p.value.currentPage = 0;
p.value.pageSize = props.pageSize ?? 16;
p.value.totalSize = submissions.value.length;

watch(submissions, () => {
  p.value.totalSize = submissions.value.length;

  if (p.value.currentPage >= p.value.totalPage) {
    p.value.currentPage = p.value.totalPage - 1;
  }
});

const currentSubmissions = computed(() => {
  return submissions.value.slice(p.value.currentLeft, p.value.currentRight);
});

const notShowing = ref(false);

const columnCount = computed(() => {
  let count = 4; // problem, team, status, submit time

  if (rank.value.contest.options.enableOrganization) {
    count++;
  }

  if (rank.value.contest.options.submissionHasTimeField) {
    count++;
  }

  if (notShowing.value) {
    count++;
  }

  if (rank.value.contest.options.submissionHasLanguageField) {
    count++;
  }

  if (rank.value.contest.options.submissionEnableActionField) {
    count++;
  }

  return count;
});

interface JudgementGroup {
  id: string;
  runs: SubmissionRun[];
}

const expandedSubmissionIds = ref<Set<string>>(new Set());
const selectedJudgementIndexes = ref<Record<string, number>>({});

function getRuns(s: Submission) {
  return s.runs ?? [];
}

function getJudgementGroups(s: Submission): JudgementGroup[] {
  const groups: JudgementGroup[] = [];
  const groupMap = new Map<string, JudgementGroup>();

  for (const run of getRuns(s)) {
    const id = run.judgementId ?? "";
    let group = groupMap.get(id);

    if (!group) {
      group = { id, runs: [] };
      groupMap.set(id, group);
      groups.push(group);
    }

    group.runs.push(run);
  }

  for (const group of groups) {
    group.runs.sort((lhs, rhs) => lhs.ordinal - rhs.ordinal);
  }

  return groups;
}

function getLatestJudgementIndex(s: Submission) {
  const groups = getJudgementGroups(s);
  let latestIndex = groups.length - 1;
  let latestJudgementId = Number.NaN;

  for (let i = 0; i < groups.length; i++) {
    const judgementId = Number(groups[i].id);

    if (!Number.isNaN(judgementId) && (Number.isNaN(latestJudgementId) || judgementId > latestJudgementId)) {
      latestIndex = i;
      latestJudgementId = judgementId;
    }
  }

  return latestIndex;
}

function isCurrentJudgement(group: JudgementGroup) {
  return group.runs.some(run => run.current === true);
}

function isExplicitlyNotCurrentJudgement(group: JudgementGroup) {
  return group.runs.every(run => run.current === false);
}

function getDefaultJudgementIndex(s: Submission) {
  const groups = getJudgementGroups(s);

  // `current` is a judgement-level flag carried on each run (DOMjudge's `valid`).
  const currentIndex = groups.findIndex(isCurrentJudgement);
  if (currentIndex >= 0) {
    return currentIndex;
  }

  // In the CCS API, `current` defaults to true when absent. If the data marks some
  // judgements as non-current, the unmarked one is the current judgement.
  const hasCurrentFlag = groups.some(group => group.runs.some(run => run.current !== undefined));
  if (hasCurrentFlag) {
    const unmarkedIndex = groups.findIndex(group => !isExplicitlyNotCurrentJudgement(group));
    if (unmarkedIndex >= 0) {
      return unmarkedIndex;
    }
  }

  // Fall back to the latest judgement for data without the flag.
  return getLatestJudgementIndex(s);
}

function getSelectedJudgementIndex(s: Submission) {
  const groups = getJudgementGroups(s);
  const index = selectedJudgementIndexes.value[s.id];

  if (index !== undefined && index >= 0 && index < groups.length) {
    return index;
  }

  return getDefaultJudgementIndex(s);
}

function selectJudgement(s: Submission, index: number) {
  selectedJudgementIndexes.value = {
    ...selectedJudgementIndexes.value,
    [s.id]: index,
  };
}

function getSelectedRuns(s: Submission) {
  const groups = getJudgementGroups(s);
  return groups[getSelectedJudgementIndex(s)]?.runs ?? [];
}

function hasRuns(s: Submission) {
  return getRuns(s).length > 0;
}

function isRunsExpanded(s: Submission) {
  return expandedSubmissionIds.value.has(s.id);
}

function toggleRuns(s: Submission) {
  if (!hasRuns(s)) {
    return;
  }

  const next = new Set(expandedSubmissionIds.value);

  if (next.has(s.id)) {
    next.delete(s.id);
  } else {
    next.add(s.id);
  }

  expandedSubmissionIds.value = next;
}

function getPassedRunCount(s: Submission) {
  return getSelectedRuns(s).filter(run => run.isAccepted()).length;
}

function getTestCount(s: Submission) {
  return rank.value.contest.problemsMap.get(s.problemId)?.testDataCount ?? getSelectedRuns(s).length;
}

function getRunTooltip(run: SubmissionRun) {
  let tooltip = `#${run.ordinal} · ${SubmissionStatusToString[run.status]}`;

  if (run.runTime !== undefined) {
    tooltip += ` · ${run.runTime} s`;
  }

  return tooltip;
}

function getProblem(s: Submission) {
  return rank.value.contest.problemsMap.get(s.problemId);
}

function getProblemDisplayName(s: Submission) {
  const problem = getProblem(s);
  if (!problem) {
    return "";
  }

  const name = problem.name?.getOrDefault(lang.value);
  return name ? `${problem.label} · ${name}` : problem.label;
}

function getProblemLimits(s: Submission) {
  const problem = getProblem(s);
  const limits: string[] = [];

  if (problem?.timeLimit) {
    limits.push(t("submission.time_limit", { time: problem.timeLimit }));
  }

  if (problem?.memoryLimit) {
    limits.push(t("submission.memory_limit", { memory: problem.memoryLimit }));
  }

  return limits;
}

function formatRunTime(runTime: number) {
  return `${Math.round(runTime * 1000)} ms`;
}

function getMaxRunTimeText(s: Submission) {
  const runTimes = getSelectedRuns(s)
    .map(run => run.runTime)
    .filter((runTime): runTime is number => runTime !== undefined);

  if (runTimes.length === 0) {
    return "";
  }

  return t("submission.max_run_time", { time: formatRunTime(Math.max(...runTimes)) });
}

function getProblemLabelColorClass(s: Submission) {
  const defaultClass = "bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-300";

  const pId = s.problemId;
  const p = rank.value.contest.problemsMap.get(pId);

  if (p === null || p === undefined || !p.balloonColor) {
    return defaultClass;
  }
}

function getProblemLabelColorStyle(s: Submission) {
  const pId = s.problemId;
  const p = rank.value.contest.problemsMap.get(pId);

  if (p === null || p === undefined || !p.balloonColor) {
    return undefined;
  }

  return {
    backgroundColor: p.balloonColor.background_color,
    color: p.balloonColor.color,
  };
}

const showVideoModal = ref(false);
const currentReactionSubmissionId = ref("");

const reactionSubmissions = computed(() => submissions.value.filter(s => s.reaction));
const currentReactionIndex = computed(() => {
  return reactionSubmissions.value.findIndex(s => s.id === currentReactionSubmissionId.value);
});
const currentSubmissionReaction = computed(() => {
  return reactionSubmissions.value[currentReactionIndex.value]?.reaction;
});
const hasPreviousReaction = computed(() => currentReactionIndex.value > 0);
const hasNextReaction = computed(() => {
  const index = currentReactionIndex.value;
  return index >= 0 && index < reactionSubmissions.value.length - 1;
});

function openVideoModal(submission: Submission) {
  if (!submission.reaction) {
    return;
  }

  currentReactionSubmissionId.value = submission.id;
  showVideoModal.value = true;
}

function closeVideoModal() {
  showVideoModal.value = false;
  currentReactionSubmissionId.value = "";
}

function showPreviousReaction() {
  if (!hasPreviousReaction.value) {
    return;
  }

  const previous = reactionSubmissions.value[currentReactionIndex.value - 1];
  if (previous) {
    currentReactionSubmissionId.value = previous.id;
  }
}

function showNextReaction() {
  if (!hasNextReaction.value) {
    return;
  }

  const next = reactionSubmissions.value[currentReactionIndex.value + 1];
  if (next) {
    currentReactionSubmissionId.value = next.id;
  }
}

watch(currentReactionIndex, (index) => {
  if (showVideoModal.value && index < 0) {
    closeVideoModal();
  }
});

const showRealtimeStreamModal = ref(false);
const currentRealtimeStreamSubmissionId = ref("");

function openRealtimeStreamModal(submissionId: string) {
  currentRealtimeStreamSubmissionId.value = submissionId;
  showRealtimeStreamModal.value = true;
}

function closeRealtimeStreamModal() {
  showRealtimeStreamModal.value = false;
}
</script>

<template>
  <section>
    <div
      mx-auto w-full
    >
      <div
        v-if="showVideoModal && currentSubmissionReaction"
        flex justify-start items-start
      >
        <ReactionVideoModal
          :is-open="showVideoModal"
          :submission-reaction="currentSubmissionReaction"
          :has-previous="hasPreviousReaction"
          :has-next="hasNextReaction"
          :reaction-video-width="rank.contest.options.reactionVideoWidth"
          :reaction-video-height="rank.contest.options.reactionVideoHeight"
          @close="closeVideoModal"
          @previous="showPreviousReaction"
          @next="showNextReaction"
        />
      </div>

      <div
        v-if="showRealtimeStreamModal"
        flex justify-start items-start
      >
        <RealtimeReactionStreamModal
          :is-open="showRealtimeStreamModal"
          :submission-id="currentRealtimeStreamSubmissionId"
          :rank="rank"
          @close="closeRealtimeStreamModal"
        />
      </div>

      <div
        relative
        bg-white dark:bg-gray-800
        :class="{
          'shadow-md': props.removeBorder !== true,
          'sm:rounded-sm': props.removeBorder !== true,
        }"
      >
        <div
          space-y-3
          flex flex-col
          px-4 py-3
          lg:flex-row lg:items-center lg:justify-between
          lg:space-x-4 lg:space-y-0
        >
          <div
            flex flex-col flex-wrap gap-3
            md:flex-row md:items-center
            lg:justify-end
          >
            <div
              v-if="rank.contest.options.enableOrganization && enableFilter?.organization"
              w-64
            >
              <TheMultiSelect
                :options="orgOptions"
                :selected-options="orgSelectedItems"
                :placeholder="t('standings.organization')"
                @select="orgOnSelect"
              />
            </div>

            <div
              v-if="enableFilter?.team"
              w-64
            >
              <TheMultiSelect
                :options="teamsOptions"
                :selected-options="teamsSelectedItems"
                placeholder="Team"
                @select="teamsOnSelect"
              />
            </div>

            <div
              v-if="enableFilter?.status"
              w-64
            >
              <TheMultiSelect
                :options="statusOptions"
                :selected-options="statusSelectedItems"
                placeholder="Status"
                :custom-attr="statusCustomAttr"
                @select="statusOnSelect"
              />
            </div>

            <div
              v-if="enableFilter?.language && languageOptions.length > 0"
              w-48
            >
              <TheMultiSelect
                :options="languageOptions"
                :selected-options="languageSelectedItems"
                placeholder="Language"
                @select="languageOnSelect"
              />
            </div>

            <div
              v-if="enableFilterButton"
            >
              <button
                type="button"
                class="flex flex-shrink-0 items-center justify-center border border-gray-200 rounded-lg bg-white px-3 py-2 text-sm font-medium text-gray-900 focus:z-10 dark:border-gray-600 dark:bg-gray-800 hover:bg-gray-100 dark:text-gray-400 hover:text-primary-700 focus:outline-none focus:ring-4 focus:ring-gray-200 dark:hover:bg-gray-700 dark:hover:text-white dark:focus:ring-gray-700"
                @click="onFilter"
              >
                <div
                  i-material-symbols-search
                  mr-1 h-5 w-5
                />
                Filter
              </button>
            </div>
          </div>
        </div>

        <div
          class="overflow-x-auto"
        >
          <table
            class="w-full text-left text-sm text-gray-500 dark:text-gray-400"
            font-medium font-mono
          >
            <thead class="bg-gray-50 text-xs uppercase text-gray-700 dark:bg-gray-700 dark:text-gray-400">
              <tr>
                <th
                  scope="col"
                  class="px-4 py-3"
                >
                  Problem
                </th>
                <th
                  v-if="rank.contest.options.enableOrganization"
                  scope="col"
                  class="px-4 py-3"
                >
                  {{ t("standings.organization") }}
                </th>
                <th
                  scope="col"
                  class="px-4 py-3"
                >
                  Team
                </th>
                <th
                  scope="col"
                  class="px-4 py-3"
                >
                  Status
                </th>
                <th
                  v-if="rank.contest.options.submissionHasTimeField"
                  scope="col"
                  class="px-4 py-3"
                >
                  Time
                </th>
                <th
                  v-if="notShowing"
                  scope="col"
                  class="px-4 py-3"
                >
                  Memory
                </th>
                <th
                  v-if="rank.contest.options.submissionHasLanguageField"
                  scope="col"
                  class="px-4 py-3"
                >
                  Answer
                </th>
                <th
                  scope="col"
                  class="px-4 py-3"
                >
                  Submit Time
                </th>
                <th
                  v-if="rank.contest.options.submissionEnableActionField"
                  scope="col"
                  class="px-4 py-3"
                >
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              <template
                v-for="s in currentSubmissions"
                :key="s.id"
              >
                <tr
                  class="border-b dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <td
                    px-4 py-2
                  >
                    <span
                      class="rounded px-2 py-0.5 text-sm"
                      :class="[getProblemLabelColorClass(s)]"
                      :style="getProblemLabelColorStyle(s)"
                    >
                      {{ rank.contest.problemsMap.get(s.problemId)?.label }}
                    </span>
                  </td>

                  <td
                    v-if="rank.contest.options.enableOrganization"
                    class="whitespace-nowrap px-4 py-2 text-gray-900 dark:text-white"
                  >
                    {{ rank.teamsMap.get(s.teamId)?.organization?.name.getOrDefault(lang) }}
                  </td>

                  <td class="whitespace-nowrap px-4 py-2 text-gray-900 dark:text-white">
                    {{ rank.teamsMap.get(s.teamId)?.name.getOrDefault(lang) }}
                  </td>

                  <td
                    scope="row"
                    :class="[s.status.toString(), hasRuns(s) ? 'cursor-pointer select-none' : '']"
                    whitespace-nowrap px-4 py-2
                    flex items-center gap-1
                    font-bold
                    @click="toggleRuns(s)"
                  >
                    {{ SubmissionStatusToString[s.status] }}
                    <span
                      v-if="hasRuns(s)"
                      :class="isRunsExpanded(s) ? 'i-material-symbols-keyboard-arrow-up' : 'i-material-symbols-keyboard-arrow-down'"
                    />
                  </td>

                  <td
                    v-if="rank.contest.options.submissionHasTimeField"
                    class="whitespace-nowrap px-4 py-2 text-gray-900 dark:text-white"
                  >
                    <div flex items-center>
                      {{ s.time !== undefined ? `${s.time} ms` : "-" }}
                    </div>
                  </td>

                  <td
                    v-if="notShowing"
                    class="whitespace-nowrap px-4 py-2 text-gray-900 dark:text-white"
                  >
                    0.47
                  </td>

                  <td
                    v-if="rank.contest.options.submissionHasLanguageField"
                    class="whitespace-nowrap px-4 py-2 text-gray-900 dark:text-white"
                  >
                    <div flex items-center>
                      {{ s.language }}
                    </div>
                  </td>

                  <td class="whitespace-nowrap px-4 py-2 text-gray-900 dark:text-white">
                    <div flex items-center>
                      <Tooltip>
                        {{ s.timestampDisplayFormatWithSecond }}
                        <template #popper>
                          {{ s.timestampDisplayFormatWithMilliSecond }}
                        </template>
                      </Tooltip>
                    </div>
                  </td>

                  <td
                    v-if="rank.contest.options.submissionEnableActionField"
                    class="whitespace-nowrap px-4 py-2 text-gray-900 dark:text-white"
                  >
                    <div flex items-center gap-2>
                      <Tooltip v-if="rank.contest.options.submissionHasRealtimeReactionStreamField">
                        <div
                          flex items-center justify-start
                          text-lg
                          cursor-pointer
                          i-hugeicons-live-streaming-01
                          @click="openRealtimeStreamModal(s.id)"
                        />
                        <template #popper>
                          Realtime Reaction
                        </template>
                      </Tooltip>

                      <Tooltip v-if="s.reaction">
                        <div
                          flex items-center justify-start
                          text-lg
                          cursor-pointer
                          i-material-symbols-slow-motion-video
                          @click="openVideoModal(s)"
                        />
                        <template #popper>
                          Reaction Video
                        </template>
                      </Tooltip>

                      <Tooltip v-if="s.externalUrl">
                        <a
                          :href="s.externalUrl"
                          target="_blank"
                          rel="noopener noreferrer"
                          flex items-center justify-start
                          text-lg
                          cursor-pointer
                          hover:text-primary-600
                        >
                          <span i-material-symbols-link-rounded />
                        </a>
                        <template #popper>
                          View on Source Platform
                        </template>
                      </Tooltip>
                    </div>
                  </td>
                </tr>

                <tr
                  v-if="isRunsExpanded(s)"
                  class="border-b bg-gray-50 dark:border-gray-600 dark:bg-gray-800"
                >
                  <td
                    :colspan="columnCount"
                    class="px-4 py-2"
                  >
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="text-xs font-bold text-gray-500 dark:text-gray-400">
                        {{ t("submission.test_results") }}
                      </span>

                      <span
                        v-if="getProblemDisplayName(s)"
                        class="text-xs font-bold text-gray-700 dark:text-gray-300"
                      >
                        {{ getProblemDisplayName(s) }}
                      </span>

                      <span
                        v-for="limit in getProblemLimits(s)"
                        :key="limit"
                        class="text-xs text-gray-400 dark:text-gray-500"
                      >
                        {{ limit }}
                      </span>

                      <div
                        v-if="getJudgementGroups(s).length > 1"
                        class="flex flex-wrap items-center gap-1"
                      >
                        <button
                          v-for="(group, index) in getJudgementGroups(s)"
                          :key="group.id || index"
                          type="button"
                          class="rounded border px-1.5 py-0.5 text-xs"
                          :class="index === getSelectedJudgementIndex(s)
                            ? 'border-primary-500 bg-primary-50 font-bold text-primary-700 dark:border-primary-400 dark:bg-primary-900 dark:text-primary-300'
                            : 'border-gray-200 text-gray-500 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-700'"
                          @click="selectJudgement(s, index)"
                        >
                          {{ t("submission.judgement", { index: index + 1 }) }}
                        </button>
                      </div>

                      <span class="text-xs text-gray-500 dark:text-gray-400">
                        {{ t("submission.tests_passed", { passed: getPassedRunCount(s), total: getTestCount(s) }) }}
                      </span>

                      <span
                        v-if="getMaxRunTimeText(s)"
                        class="text-xs text-gray-500 dark:text-gray-400"
                      >
                        {{ getMaxRunTimeText(s) }}
                      </span>
                    </div>

                    <div class="mt-1 flex max-h-40 flex-wrap items-center gap-1 overflow-y-auto">
                      <Tooltip
                        v-for="(run, index) in getSelectedRuns(s)"
                        :key="`${run.judgementId ?? ''}-${run.ordinal}-${index}`"
                      >
                        <span
                          class="inline-flex items-center gap-1 rounded border border-gray-200 px-1.5 py-0.5 text-xs dark:border-gray-600"
                        >
                          <span class="text-gray-400">#{{ run.ordinal }}</span>
                          <span
                            class="font-bold"
                            :class="[run.status.toString()]"
                          >
                            {{ SubmissionStatusToSimpleString[run.status] }}
                          </span>
                          <span
                            v-if="run.runTime !== undefined"
                            class="text-gray-400 dark:text-gray-500"
                          >
                            {{ formatRunTime(run.runTime) }}
                          </span>
                        </span>

                        <template #popper>
                          {{ getRunTooltip(run) }}
                        </template>
                      </Tooltip>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>

        <TablePagination
          v-model:pagination="p"
        />
      </div>
    </div>
  </section>
</template>

<style scoped lang="less">
@import "../../styles/submission-status.css";
</style>
