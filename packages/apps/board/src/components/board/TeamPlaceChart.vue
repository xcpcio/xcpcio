<script setup lang="ts">
import type { Rank, Team } from "@xcpcio/core";
import { Chart } from "highcharts-vue";

const props = defineProps<{
  rank: Rank;
  team: Team;
}>();

const { t } = useI18n();

const labels = computed(() => ({
  title: t("team_place_chart.title"),
  timeAxis: t("team_place_chart.time_axis"),
  placeAxis: t("team_place_chart.place_axis"),
  lastSolvedProblem: t("team_place_chart.last_solved_problem"),
}));
</script>

<template>
  <Chart :options="getTeamPlaceChart(props.rank, props.team, labels)" />
</template>
