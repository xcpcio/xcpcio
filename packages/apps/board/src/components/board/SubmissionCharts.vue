<script setup lang="ts">
import type { Submissions } from "@xcpcio/core";
import type { SubmissionStatus } from "@xcpcio/types";
import type { Options } from "highcharts";

import { SubmissionStatus as Status, SubmissionStatusToString } from "@xcpcio/types";
import { Chart } from "highcharts-vue";

type SubmissionChartsSection = "verdict" | "language" | "language-verdict" | "time";

const props = defineProps<{
  submissions: Submissions;
  durationMinutes: number;
  sections?: SubmissionChartsSection[];
}>();

const ALL_SECTIONS: SubmissionChartsSection[] = ["verdict", "language", "language-verdict", "time"];

const sections = computed(() => new Set<SubmissionChartsSection>(props.sections ?? ALL_SECTIONS));

const { t } = useI18n();

const STATUS_COLOR_VARS: Partial<Record<SubmissionStatus, string>> = {
  [Status.ACCEPTED]: "--theme-status-accepted",
  [Status.CORRECT]: "--theme-status-accepted",
  [Status.PARTIALLY_CORRECT]: "--theme-status-partially-correct",
  [Status.REJECTED]: "--theme-status-wrong-answer",
  [Status.WRONG_ANSWER]: "--theme-status-wrong-answer",
  [Status.NO_OUTPUT]: "--theme-status-wrong-answer",
  [Status.HACKED]: "--theme-status-wrong-answer",
  [Status.COMPILATION_ERROR]: "--theme-status-compilation-error",
  [Status.PRESENTATION_ERROR]: "--theme-status-compilation-error",
  [Status.RUNTIME_ERROR]: "--theme-status-runtime-error",
  [Status.TIME_LIMIT_EXCEEDED]: "--theme-status-time-limit-exceeded",
  [Status.MEMORY_LIMIT_EXCEEDED]: "--theme-status-memory-limit-exceeded",
  [Status.OUTPUT_LIMIT_EXCEEDED]: "--theme-status-output-limit-exceeded",
  [Status.IDLENESS_LIMIT_EXCEEDED]: "--theme-status-output-limit-exceeded",
  [Status.PENDING]: "--theme-status-pending",
  [Status.FROZEN]: "--theme-status-pending",
  [Status.WAITING]: "--theme-status-waiting",
  [Status.PREPARING]: "--theme-status-preparing",
  [Status.COMPILING]: "--theme-status-compiling",
  [Status.RUNNING]: "--theme-status-running",
  [Status.JUDGING]: "--theme-status-running",
  [Status.JUDGEMENT_FAILED]: "--theme-status-judgement-failed",
  [Status.SECURITY_VIOLATED]: "--theme-status-judgement-failed",
  [Status.DENIAL_OF_JUDGEMENT]: "--theme-status-judgement-failed",
  [Status.CONFIGURATION_ERROR]: "--theme-status-configuration-error",
  [Status.FILE_ERROR]: "--theme-status-file-error",
  [Status.SYSTEM_ERROR]: "--theme-status-system-error",
  [Status.CANCELED]: "--theme-status-canceled",
  [Status.SKIPPED]: "--theme-status-skipped",
  [Status.UNKNOWN]: "--theme-status-unknown",
  [Status.UNDEFINED]: "--theme-status-undefined",
};

const FALLBACK_COLORS = {
  light: { status: "#64748b" },
  dark: { status: "#94a3b8" },
};

function readCssColor(variable: string, fallback: string) {
  if (typeof window === "undefined") {
    return fallback;
  }
  return getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || fallback;
}

const statusColors = computed<Partial<Record<SubmissionStatus, string>>>(() => {
  const theme = isDark.value ? "dark" : "light";
  return Object.fromEntries(
    Object.entries(STATUS_COLOR_VARS).map(([status, variable]) => [
      status,
      readCssColor(variable!, FALLBACK_COLORS[theme].status),
    ]),
  ) as Partial<Record<SubmissionStatus, string>>;
});

const LANGUAGE_SLICE_LIMIT = 10;

function getLanguageEntries(submissions: Submissions) {
  const counts = new Map<string, number>();
  for (const submission of submissions) {
    const language = submission.language?.trim();
    if (language) {
      counts.set(language, (counts.get(language) ?? 0) + 1);
    }
  }

  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

const verdictOptions = computed<Options>(() => {
  const counts = new Map<SubmissionStatus, number>();
  for (const submission of props.submissions) {
    counts.set(submission.status, (counts.get(submission.status) ?? 0) + 1);
  }

  const data = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([status, count]) => ({
      name: SubmissionStatusToString[status] ?? status,
      y: count,
      color: statusColors.value[status],
    }));

  return {
    chart: {
      type: "pie",
      backgroundColor: "transparent",
    },
    title: {
      text: t("submission_statistics.verdict_title"),
    },
    tooltip: {
      pointFormat: "<b>{point.y}</b> ({point.percentage:.1f}%)",
    },
    plotOptions: {
      pie: {
        innerSize: "45%",
        dataLabels: {
          format: "{point.name}: {point.y}",
        },
      },
    },
    series: [
      {
        name: t("submission_statistics.submissions"),
        data,
      },
    ],
    credits: {
      enabled: false,
    },
  };
});

const timeOptions = computed<Options>(() => {
  const bucketSize = 10;
  const bucketCount = Math.max(1, Math.ceil((Number.isFinite(props.durationMinutes) ? props.durationMinutes : 0) / bucketSize));

  const byStatus = new Map<SubmissionStatus, number[]>();
  const totals = new Map<SubmissionStatus, number>();

  for (const submission of props.submissions) {
    let counts = byStatus.get(submission.status);
    if (!counts) {
      counts = Array.from<number>({ length: bucketCount }).fill(0);
      byStatus.set(submission.status, counts);
    }

    const index = Math.min(Math.max(Math.floor(submission.timestampToMinute / bucketSize), 0), bucketCount - 1);
    counts[index]++;
    totals.set(submission.status, (totals.get(submission.status) ?? 0) + 1);
  }

  const categories = Array.from({ length: bucketCount }, (_, index) => `${index * bucketSize}-${(index + 1) * bucketSize}`);
  const series = [...byStatus.keys()]
    .sort((a, b) => (totals.get(b) ?? 0) - (totals.get(a) ?? 0))
    .map((status) => {
      return {
        name: SubmissionStatusToString[status] ?? status,
        data: byStatus.get(status)!,
        color: statusColors.value[status],
      };
    });

  return {
    chart: {
      type: "column",
      backgroundColor: "transparent",
    },
    title: {
      text: t("submission_statistics.over_time_title"),
    },
    xAxis: {
      categories,
      title: {
        text: t("submission_statistics.minutes"),
      },
    },
    yAxis: {
      min: 0,
      title: {
        text: t("submission_statistics.submissions"),
      },
    },
    tooltip: {
      shared: true,
      pointFormat: "{series.name}: <b>{point.y}</b><br/>",
    },
    plotOptions: {
      column: {
        stacking: "normal",
      },
    },
    series,
    credits: {
      enabled: false,
    },
  };
});

const languageOptions = computed<Options>(() => {
  const entries = getLanguageEntries(props.submissions);

  // Keep the pie readable by showing the top languages and grouping the rest.
  const topEntries = entries.slice(0, LANGUAGE_SLICE_LIMIT);
  const otherCount = entries.slice(LANGUAGE_SLICE_LIMIT).reduce((sum, [, count]) => sum + count, 0);

  const data = topEntries.map(([language, count]) => ({
    name: language,
    y: count,
  }));

  if (otherCount > 0) {
    data.push({
      name: t("submission_statistics.other_languages"),
      y: otherCount,
    });
  }

  return {
    chart: {
      type: "pie",
      backgroundColor: "transparent",
    },
    title: {
      text: t("submission_statistics.language_title"),
    },
    tooltip: {
      pointFormat: "<b>{point.y}</b> ({point.percentage:.1f}%)",
    },
    plotOptions: {
      pie: {
        innerSize: "45%",
        dataLabels: {
          format: "{point.name}: {point.y}",
        },
      },
    },
    series: [
      {
        name: t("submission_statistics.submissions"),
        data,
      },
    ],
    credits: {
      enabled: false,
    },
  };
});

const languageVerdictOptions = computed<Options>(() => {
  const entries = getLanguageEntries(props.submissions);
  const topEntries = entries.slice(0, LANGUAGE_SLICE_LIMIT);
  const otherEntries = entries.slice(LANGUAGE_SLICE_LIMIT);

  const byLanguage = new Map<string, Map<SubmissionStatus, number>>();
  const totals = new Map<SubmissionStatus, number>();

  for (const submission of props.submissions) {
    const language = submission.language?.trim();
    if (!language) {
      continue;
    }

    let counts = byLanguage.get(language);
    if (!counts) {
      counts = new Map();
      byLanguage.set(language, counts);
    }

    counts.set(submission.status, (counts.get(submission.status) ?? 0) + 1);
    totals.set(submission.status, (totals.get(submission.status) ?? 0) + 1);
  }

  const categories = topEntries.map(([language]) => language);
  if (otherEntries.length > 0) {
    categories.push(t("submission_statistics.other_languages"));
  }

  const series = [...totals.keys()]
    .sort((a, b) => (totals.get(b) ?? 0) - (totals.get(a) ?? 0))
    .map((status) => {
      const data = topEntries.map(([language]) => byLanguage.get(language)?.get(status) ?? 0);
      if (otherEntries.length > 0) {
        data.push(otherEntries.reduce(
          (sum, [language]) => sum + (byLanguage.get(language)?.get(status) ?? 0),
          0,
        ));
      }

      return {
        name: SubmissionStatusToString[status] ?? status,
        data,
        color: statusColors.value[status],
      };
    });

  return {
    chart: {
      type: "column",
      backgroundColor: "transparent",
    },
    title: {
      text: t("submission_statistics.language_verdict_title"),
    },
    xAxis: {
      categories,
    },
    yAxis: {
      min: 0,
      title: {
        text: t("submission_statistics.submissions"),
      },
    },
    tooltip: {
      shared: true,
      pointFormat: "{series.name}: <b>{point.y}</b><br/>",
    },
    plotOptions: {
      column: {
        stacking: "normal",
      },
    },
    series,
    credits: {
      enabled: false,
    },
  };
});
</script>

<template>
  <div class="flex w-full flex-col gap-6">
    <div v-if="submissions.length === 0" class="py-12 text-center text-gray-500 dark:text-gray-400">
      {{ t("submission_statistics.no_submissions") }}
    </div>

    <template v-else>
      <div
        class="grid grid-cols-1 gap-6"
        :class="sections.size > 1 ? 'lg:grid-cols-2' : ''"
      >
        <Chart v-if="sections.has('verdict')" :options="verdictOptions" />
        <Chart v-if="sections.has('language')" :options="languageOptions" />
        <Chart v-if="sections.has('language-verdict')" :options="languageVerdictOptions" />
        <Chart v-if="sections.has('time')" :options="timeOptions" />
      </div>
    </template>
  </div>
</template>
