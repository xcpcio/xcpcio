<script setup lang="ts">
import type { Rank } from "@xcpcio/core";

import SubmissionCharts from "@board/components/board/SubmissionCharts.vue";
import { STATISTICS_TABS as TABS, useQueryForStatisticsTab } from "@board/composables/query";
import { Chart } from "highcharts-vue";

const props = defineProps<{
  rank: Rank;
}>();

const { t } = useI18n();

const currentTab = useQueryForStatisticsTab();

const rank = computed(() => props.rank);
const allSubmissions = computed(() => rank.value.getSubmissions());
const durationMinutes = computed(() =>
  rank.value.contest.getEndTime().diff(rank.value.contest.getStartTime(), "minute"),
);

const problemChartLabels = computed(() => ({
  title: t("standings.statistics.problem_difficulty"),
  solvedTeams: t("standings.statistics.solved_teams"),
  submissions: t("standings.statistics.head_data.submissions"),
  acceptanceRate: t("standings.statistics.acceptance_rate"),
  problemAxis: t("standings.statistics.problem"),
  teamsAxis: t("standings.statistics.head_data.teams"),
  submissionsAxis: t("standings.statistics.head_data.submissions"),
}));

const submitChartLabels = computed(() => ({
  title: t("standings.statistics.submission_classification"),
  problemAxis: t("standings.statistics.problem"),
  submissionsAxis: t("standings.statistics.head_data.submissions"),
}));

const firstSolveTimeChartLabels = computed(() => ({
  title: t("standings.statistics.first_solve_time_chart"),
  problemAxis: t("standings.statistics.problem"),
  minutesAxis: t("standings.statistics.minutes"),
  firstSolve: t("problem_statistics.first_solve"),
}));

const teamChartLabels = computed(() => ({
  title: t("standings.statistics.team_solved_count"),
  solvedProblemsAxis: t("standings.statistics.solved_problems"),
  teamsAxis: t("standings.statistics.head_data.teams"),
}));

const solvedOverTimeChartLabels = computed(() => ({
  title: t("standings.statistics.cumulative_solved"),
  timeAxis: t("standings.statistics.minutes"),
  solvedAxis: t("standings.statistics.solved_problems"),
}));

const headData = computed(() => {
  const res = [];

  res.push({
    title: "standings.statistics.head_data.problems",
    data: rank.value.contest.problems.length,
  });

  if (rank.value.organizations.length > 0) {
    res.push({
      title: "standings.statistics.head_data.organizations",
      data: rank.value.organizations.length,
    });
  }

  res.push({
    title: "standings.statistics.head_data.teams",
    data: rank.value.teams.length,
  });

  res.push({
    title: "standings.statistics.head_data.submissions",
    data: rank.value.getSubmissions().length,
  });

  return res;
});
</script>

<template>
  <div
    class="w-full"
    flex flex-col
  >
    <div class="flex justify-center px-4 pt-4 sm:pt-6">
      <div
        role="tablist"
        class="flex max-w-full flex-wrap justify-center gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-800 sm:inline-flex sm:flex-nowrap"
      >
        <button
          v-for="tab in TABS"
          :key="tab"
          type="button"
          role="tab"
          :aria-selected="currentTab === tab"
          class="whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium transition-colors"
          :class="currentTab === tab
            ? 'bg-white text-primary-700 shadow dark:bg-gray-700 dark:text-white'
            : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'"
          @click="currentTab = tab"
        >
          {{ t(`standings.statistics.tabs.${tab}`) }}
        </button>
      </div>
    </div>

    <template v-if="currentTab === 'overview'">
      <section>
        <div
          class="sm:w-full md:w-[92%]"
          mx-auto px-4 py-4 lg:px-6 lg:py-6
        >
          <div
            grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 xl:gap-20
            place-items-center
          >
            <div v-for="h in headData" :key="h.title" class="w-full max-w-[16rem]">
              <div
                w-full
                p-4 sm:p-6 xl:p-8
                flex flex-col
                border border-gray-100 dark:border-gray-600
                text-center test-gray-900
                bg-white dark:bg-gray-800
                dark:text-white
                shadow rounded-md
              >
                <h3
                  mb-2 text-xl font-semibold sm:mb-4 sm:text-2xl
                >
                  {{ t(h.title) }}
                </h3>
                <div class="my-4 flex items-baseline justify-center sm:my-8">
                  <span class="text-4xl font-extrabold sm:text-5xl">{{ h.data }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div
        mt-4 gap-8
        flex flex-col
      >
        <div>
          <SubmitHeatMap
            :rank="rank"
          />
        </div>

        <div>
          <Chart
            :options="getSolvedOverTimeChart(rank, solvedOverTimeChartLabels)"
          />
        </div>
      </div>
    </template>

    <template v-else-if="currentTab === 'problems'">
      <div
        mt-8 gap-8
        flex flex-col
      >
        <div>
          <Chart
            :options="getProblemChart(rank, problemChartLabels)"
          />
        </div>

        <div>
          <Chart
            :options="getSubmitChart(rank, submitChartLabels)"
          />
        </div>

        <div>
          <Chart
            :options="getFirstSolveTimeChart(rank, durationMinutes, firstSolveTimeChartLabels)"
          />
        </div>
      </div>
    </template>

    <template v-else-if="currentTab === 'submissions'">
      <div mt-8>
        <SubmissionCharts
          :submissions="allSubmissions"
          :duration-minutes="durationMinutes"
          :sections="['verdict', 'time']"
        />
      </div>
    </template>

    <template v-else-if="currentTab === 'languages'">
      <div mt-8>
        <SubmissionCharts
          :submissions="allSubmissions"
          :duration-minutes="durationMinutes"
          :sections="['language', 'language-verdict']"
        />
      </div>
    </template>

    <template v-else>
      <div mt-8>
        <Chart
          :options="getTeamChart(rank, teamChartLabels)"
        />
      </div>
    </template>
  </div>
</template>
