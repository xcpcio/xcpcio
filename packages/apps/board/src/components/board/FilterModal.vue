<script setup lang="ts">
import type { Rank, RankOptions, SelectOptionItem } from "@xcpcio/core";
import type { Lang } from "@xcpcio/types";
import type { ModalCloseReason } from "./Modal.vue";
import _ from "lodash";

const props = defineProps<{
  isHidden: boolean;
  rank: Rank;
  rankOptions: RankOptions;
}>();

const emit = defineEmits([
  "update:isHidden",
  "update:rankOptions",
]);

const beforeRankOptions = _.cloneDeep(props.rankOptions);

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

const rankOptions = computed({
  get() {
    return props.rankOptions;
  },
  set(value) {
    emit("update:rankOptions", value);
  },
});

const title = computed(() => {
  return t("type_menu.filter");
});

const rank = computed(() => props.rank);

const TEAM_OPTION_PREFIX = "team:";
const ORGANIZATION_OPTION_PREFIX = "organization:";

const organizationOptions = computed<Array<SelectOptionItem>>(() => {
  if (!rank.value.contest.options.enableOrganization) {
    return [];
  }

  return rank.value.organizations.map((o) => {
    return {
      value: `${ORGANIZATION_OPTION_PREFIX}${o.id}`,
      text: `[${t("standings.organization")}] ${o.name.getOrDefault(lang.value)}`,
    };
  });
});

const teamOptions = computed<Array<SelectOptionItem>>(() => {
  return rank.value.originTeams.map((team) => {
    const teamName = team.name.getOrDefault(lang.value);
    const orgName = team.organization?.name.getOrDefault(lang.value) ?? team.organizationName;
    const details = [team.id, teamName, orgName].filter(Boolean).join(" · ");

    return {
      value: `${TEAM_OPTION_PREFIX}${team.id}`,
      text: `[${t("standings.team")}] ${details}`,
    };
  });
});

const allOptions = computed(() => [
  ...organizationOptions.value,
  ...teamOptions.value,
]);

const filterPlaceholder = computed(() => {
  // Don't reuse the standings table headers here: they stay in English in
  // zh-CN (like the scoreboard terms), while the filter placeholder should be
  // localized.
  const parts = [t("filter_modal.team"), t("team_info.team_id")];

  if (rank.value.contest.options.enableOrganization) {
    parts.push(t("filter_modal.organization"));
  }

  return parts.join(" / ");
});

function buildInitialSelectedItems(): Array<SelectOptionItem> {
  const res: Array<SelectOptionItem> = [];
  const selectedValues = new Set<string>();
  const optionByValue = new Map(allOptions.value.map(option => [option.value, option]));

  function add(value: string, fallbackText: string) {
    if (selectedValues.has(value)) {
      return;
    }

    selectedValues.add(value);
    res.push(optionByValue.get(value) ?? { value, text: fallbackText });
  }

  props.rankOptions.filterOrganizations.forEach((item) => {
    add(`${ORGANIZATION_OPTION_PREFIX}${item.value}`, item.text);
  });

  // Team and Team ID were separate filters before they were merged; keep
  // selections made under both of them.
  [...props.rankOptions.filterTeams, ...props.rankOptions.filterTeamIds].forEach((item) => {
    add(`${TEAM_OPTION_PREFIX}${item.value}`, item.text);
  });

  return res;
}

const selectedItems = ref<Array<SelectOptionItem>>(buildInitialSelectedItems());

function splitSelectedItems(items: Array<SelectOptionItem>) {
  const organizations: Array<SelectOptionItem> = [];
  const teams: Array<SelectOptionItem> = [];

  for (const item of items) {
    if (item.value.startsWith(ORGANIZATION_OPTION_PREFIX)) {
      organizations.push({
        value: item.value.slice(ORGANIZATION_OPTION_PREFIX.length),
        text: item.text,
      });
    } else if (item.value.startsWith(TEAM_OPTION_PREFIX)) {
      teams.push({
        value: item.value.slice(TEAM_OPTION_PREFIX.length),
        text: item.text,
      });
    }
  }

  return { organizations, teams };
}

function applySelectedItems(items: Array<SelectOptionItem>) {
  selectedItems.value = items;

  const { organizations, teams } = splitSelectedItems(items);
  rankOptions.value.setFilterOrganizations(organizations);
  rankOptions.value.setFilterTeams(teams);
  // Team ID selections are folded into filterTeams now.
  rankOptions.value.setFilterTeamIds([]);
}

const selectedGroups = computed(() => {
  const teams = selectedItems.value.filter(item => item.value.startsWith(TEAM_OPTION_PREFIX));
  const organizations = selectedItems.value.filter(item => item.value.startsWith(ORGANIZATION_OPTION_PREFIX));

  return [
    { title: t("standings.teams"), items: teams },
    { title: t("standings.organizations"), items: organizations },
  ].filter(group => group.items.length > 0);
});

function getItemText(item: SelectOptionItem) {
  return item.text.replace(/^\[[^\]]*\]\s*/, "");
}

function removeSelectedItem(item: SelectOptionItem) {
  applySelectedItems(selectedItems.value.filter(selected => selected.value !== item.value));
}

async function onCancel() {
  rankOptions.value.setSelf(beforeRankOptions);
  await nextTick();
  isHidden.value = true;
}

const localStorageKeyForFilterOrganizations = getLocalStorageKeyForFilterOrganizations();
const localStorageKeyForFilterTeams = getLocalStorageKeyForFilterTeams();
const localStorageKeyForFilterTeamIds = getLocalStorageKeyForFilterTeamIds();

function persistFilters() {
  const { organizations, teams } = splitSelectedItems(selectedItems.value);

  // can't use useStorage, maybe it's a bug
  localStorage.setItem(localStorageKeyForFilterOrganizations, JSON.stringify(organizations));
  localStorage.setItem(localStorageKeyForFilterTeams, JSON.stringify(teams));
  // The Team ID filter was merged into the team list.
  localStorage.removeItem(localStorageKeyForFilterTeamIds);
}

async function onBeforeClose(reason: ModalCloseReason) {
  if (reason === "outside") {
    // Click outside: confirm and save changes
    applySelectedItems(selectedItems.value);
    persistFilters();
  } else {
    // Esc key or X button: cancel and restore previous state
    rankOptions.value.setSelf(beforeRankOptions);
    await nextTick();
  }
}

function confirmAndClose() {
  applySelectedItems(selectedItems.value);
  persistFilters();
  isHidden.value = true;
}

// The Ctrl/Cmd+F shortcut toggles this modal: closing it keeps the filters
// that are already applied, like clicking outside or pressing Confirm.
defineExpose({ confirmAndClose });
</script>

<template>
  <Modal
    v-model:is-hidden="isHidden"
    :title="title"
    width="w-200"
    mt="mt-4"
    :scrollable="false"
    @on-before-close="onBeforeClose"
  >
    <div
      w-full
      font-sans text-base
      flex flex-col gap-4
      items-center justify-center
    >
      <div
        flex flex-col w-full
        gap-3
      >
        <TheMultiSelect
          hide-selected-options
          :placeholder="filterPlaceholder"
          :options="allOptions"
          :selected-options="selectedItems"
          @select="applySelectedItems"
        />

        <div
          v-for="group in selectedGroups"
          :key="group.title"
          flex flex-col gap-2
        >
          <div text-sm op60 font-normal>
            {{ group.title }}
          </div>

          <div flex flex-wrap gap-2>
            <span
              v-for="item in group.items"
              :key="item.value"
              inline-flex items-center gap-1
              border="~ gray-300 dark:gray-500"
              px-2 py-0.5
              rounded
              text-xs font-normal
            >
              <span class="max-w-[32rem] truncate">{{ getItemText(item) }}</span>

              <button
                type="button"
                class="op40 hover:op100"
                :aria-label="`Remove ${getItemText(item)}`"
                @click="removeSelectedItem(item)"
              >
                <span i-carbon-close aria-hidden="true" />
              </button>
            </span>
          </div>
        </div>
      </div>

      <div
        w-full
        flex flex-row-reverse items-center
        gap-x-4
      >
        <button
          type="submit"
          class="text-white bg-primary-700 hover:bg-primary-800 focus:ring-4 focus:outline-none focus:ring-primary-300 px-5 py-2.5 text-center dark:bg-primary-600 dark:hover:bg-primary-700 dark:focus:ring-primary-800"
          font-medium text-sm
          rounded-md
          @click="confirmAndClose"
        >
          {{ t("button.confirm") }}
        </button>
        <button
          type="reset"
          class="py-2.5 px-5 text-gray-900 focus:outline-none bg-white border border-gray-200 hover:bg-gray-100 hover:text-primary-700 focus:z-10 focus:ring-4 focus:ring-gray-200 dark:focus:ring-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600 dark:hover:text-white dark:hover:bg-gray-700"
          font-medium text-sm
          rounded-md
          @click="onCancel"
        >
          {{ t("button.cancel") }}
        </button>
      </div>
    </div>
  </Modal>
</template>
