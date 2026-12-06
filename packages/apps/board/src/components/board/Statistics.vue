<script setup lang="ts">
import type { Rank } from "@xcpcio/core";

import SubmissionCharts from "@board/components/board/SubmissionCharts.vue";
import { Chart } from "highcharts-vue";

const props = defineProps<{
  rank: Rank;
}>();

const { t } = useI18n();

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

const teamChartLabels = computed(() => ({
  title: t("standings.statistics.team_solved_count"),
  solvedProblemsAxis: t("standings.statistics.solved_problems"),
  teamsAxis: t("standings.statistics.head_data.teams"),
}));

const wrongAttemptsChartLabels = computed(() => ({
  title: t("standings.statistics.wrong_attempts_before_ac"),
  problemAxis: t("standings.statistics.problem"),
  wrongAttemptsAxis: t("standings.statistics.average_wrong_attempts"),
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
      mt-8 gap-8
      flex flex-col
    >
      <div>
        <SubmitHeatMap
          :rank="rank"
        />
      </div>

      <div>
        <div class="mb-8 text-center text-size-lg font-semibold">
          {{ t("submission_statistics.all_submissions") }}
        </div>
        <SubmissionCharts
          :submissions="allSubmissions"
          :duration-minutes="durationMinutes"
        />
      </div>

      <div>
        <Chart
          :options="getSubmitChart(rank, submitChartLabels)"
        />
      </div>

      <div>
        <Chart
          :options="getProblemChart(rank, problemChartLabels)"
        />
      </div>

      <div>
        <Chart
          :options="getProblemWrongAttemptsChart(rank, wrongAttemptsChartLabels)"
        />
      </div>

      <div>
        <Chart
          :options="getTeamChart(rank, teamChartLabels)"
        />
      </div>
    </div>
  </div>
</template>
