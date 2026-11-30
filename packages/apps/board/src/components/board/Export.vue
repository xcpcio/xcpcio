<script setup lang="ts">
import type { Rank } from "@xcpcio/core";
import type { Lang } from "@xcpcio/types";
import { CodeforcesGymGhostDATConverter, GeneralExcelConverter, ICPCEventFeedConverter, ICPCStandingsCsvConverter } from "@xcpcio/core";

import FileSaver from "file-saver";
import sleep from "sleep-promise";

import { ModelSelect } from "vue-search-select";
import { useToast } from "vue-toast-notification";

const props = defineProps<{
  rank: Rank;
}>();

const $toast = useToast();
const { locale } = useI18n();
const lang = computed(() => locale.value as unknown as Lang);

const { copy, isSupported } = useClipboard();

const rank = computed(() => props.rank);

const currentItem = ref({ value: "general-xlsx", text: "Excel Table(xlsx)" });
const options = ref([
  {
    value: "general-xlsx",
    text: "Excel Table(xlsx)",
  },
  {
    value: "cf-dat",
    text: "Codeforces Gym Ghost(dat)",
  },
  {
    value: "icpc-standings-csv",
    text: "ICPC Standings(csv)",
  },
  {
    value: "icpc-event-feed",
    text: "ICPC Event Feed(ndjson)",
  },
]);

const btnDisable = ref({
  CfDatDownload: false,
  CfDatCopy: false,
  GeneralXLSXDownload: false,
  ICPCStandingsCsvDownload: false,
  ICPCEventFeedDownload: false,
});

const includeFakeRussianTeams = ref(false);

async function waitDisabled() {
  await nextTick();
  await sleep(16);
}

async function onClickForCfDatDownload() {
  btnDisable.value.CfDatDownload = true;
  await waitDisabled();

  const converter = new CodeforcesGymGhostDATConverter();
  const dat = converter.convert(rank.value, { includeFakeRussianTeams: includeFakeRussianTeams.value });
  const blob = new Blob([dat], { type: "text/plain;charset=utf-8" });
  FileSaver.saveAs(blob, "contest.dat");

  btnDisable.value.CfDatDownload = false;
}

async function onClickForCfDatCopyToClipboard() {
  if (!isSupported.value) {
    $toast.warning("clipboard is not supported");
    return;
  }

  btnDisable.value.CfDatCopy = true;
  await waitDisabled();

  const converter = new CodeforcesGymGhostDATConverter();
  const dat = converter.convert(rank.value, { includeFakeRussianTeams: includeFakeRussianTeams.value });
  copy(dat);

  btnDisable.value.CfDatCopy = false;
  $toast.success("Copy Success");
}

async function onClickForGeneralXLSXDownload() {
  btnDisable.value.GeneralXLSXDownload = true;
  await waitDisabled();

  const converter = new GeneralExcelConverter(lang.value);
  converter.convertAndWrite(rank.value, `${rank.value.contest.name.getOrDefault()}.xlsx`);

  btnDisable.value.GeneralXLSXDownload = false;
}

async function onClickForICPCStandingsCsvDownload() {
  btnDisable.value.ICPCStandingsCsvDownload = true;
  await waitDisabled();

  const converter = new ICPCStandingsCsvConverter();
  const csv = converter.convert(rank.value);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  FileSaver.saveAs(blob, "standings.csv");

  btnDisable.value.ICPCStandingsCsvDownload = false;
}

async function onClickForICPCEventFeedDownload() {
  btnDisable.value.ICPCEventFeedDownload = true;
  await waitDisabled();

  try {
    const converter = new ICPCEventFeedConverter();
    const ndjson = converter.convert(rank.value);
    const blob = new Blob([ndjson], { type: "application/x-ndjson;charset=utf-8" });
    FileSaver.saveAs(blob, "event-feed.ndjson");
  } finally {
    btnDisable.value.ICPCEventFeedDownload = false;
  }
}
</script>

<template>
  <div
    flex flex-col
  >
    <div
      w-160
      font-bold
    >
      <ModelSelect
        v-model="currentItem"
        :options="options"
        placeholder="Export Type"
      />
    </div>

    <div
      mt-8
    >
      <div
        v-if="currentItem.value === 'cf-dat'"
        flex flex-col gap-4
      >
        <div flex justify-center>
          <TheCheckbox v-model="includeFakeRussianTeams">
            <span ml-3 text-sm font-medium text-gray-900 dark:text-gray-300>
              Include fake Russian teams (100 placeholder teams)
            </span>
          </TheCheckbox>
        </div>

        <div flex flex-row justify-center gap-4>
          <button
            :disabled="btnDisable.CfDatDownload"
            btn
            @click="onClickForCfDatDownload"
          >
            Download
          </button>

          <button
            :disabled="btnDisable.CfDatCopy"
            btn
            @click="onClickForCfDatCopyToClipboard"
          >
            Copy to Clipboard
          </button>
        </div>
      </div>

      <div
        v-if="currentItem.value === 'general-xlsx'"
        flex justify-center
      >
        <button
          :disabled="btnDisable.GeneralXLSXDownload"
          btn
          @click="onClickForGeneralXLSXDownload"
        >
          Download
        </button>
      </div>

      <div
        v-if="currentItem.value === 'icpc-standings-csv'"
        flex justify-center
      >
        <button
          :disabled="btnDisable.ICPCStandingsCsvDownload"
          btn
          @click="onClickForICPCStandingsCsvDownload"
        >
          Download
        </button>
      </div>

      <div
        v-if="currentItem.value === 'icpc-event-feed'"
        flex flex-col items-center gap-3
      >
        <p text-sm text-gray-500>
          CCS 2023-06 event feed generated from board data. Source files, accounts, clarifications, and persons are not included.
        </p>

        <button
          :disabled="btnDisable.ICPCEventFeedDownload"
          btn
          @click="onClickForICPCEventFeedDownload"
        >
          Download
        </button>
      </div>
    </div>
  </div>
</template>
