import type { Contest as IContest, Team as ITeam } from "@xcpcio/types";
import FilterModal from "@board/components/board/FilterModal.vue";
import TheMultiSelect from "@board/components/common/TheMultiSelect.vue";
import { flushPromises, mount } from "@vue/test-utils";
import { createContest, createTeams, Rank, RankOptions } from "@xcpcio/core";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";
import { createI18n } from "vue-i18n";
import { createMemoryHistory, createRouter } from "vue-router";

const ROUTE_PATH = "/icpc/test";

// jsdom does not implement ResizeObserver, which Modal uses for a
// non-scrollable body.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeAll(() => {
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
});

const messages = {
  "en": {
    button: { confirm: "Confirm", cancel: "Cancel" },
    filter_modal: {
      team: "Team",
      organization: "Organization",
    },
    standings: {
      team: "Team",
      teams: "Teams",
      organization: "Organization",
      organizations: "Organizations",
    },
    team_info: { team_id: "Team ID" },
    type_menu: { filter: "Filter" },
  },
  "zh-CN": {
    button: { confirm: "确认", cancel: "取消" },
    filter_modal: {
      team: "队伍",
      organization: "组织",
    },
    standings: {
      team: "Team",
      teams: "队伍",
      organization: "Organization",
      organizations: "组织",
    },
    team_info: { team_id: "队伍 ID" },
    type_menu: { filter: "筛选" },
  },
};

async function mountFilterModal(rankOptions = new RankOptions(), locale = "en") {
  const contest = createContest({
    contest_name: "Test Contest",
    start_time: 1760000000,
    end_time: 1760003600,
    penalty: 1200,
    problems: [],
    options: { enable_organization: true },
  } as IContest);

  const teams = createTeams([
    { team_id: "1", name: "Alpha", organization: "Org A" },
    { team_id: "2", name: "Beta", organization: "Org B" },
  ] as Array<ITeam>);

  const rank = new Rank(contest, teams, []);

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: "/:pathMatch(.*)*", component: { template: "<div />" } }],
  });
  await router.push(ROUTE_PATH);
  await router.isReady();

  const wrapper = mount(FilterModal, {
    props: { isHidden: false, rank, rankOptions },
    global: {
      plugins: [
        router,
        createI18n({ legacy: false, locale, messages }),
      ],
    },
  });

  await flushPromises();

  return { wrapper, rankOptions };
}

function getOptions(wrapper: ReturnType<typeof mount>) {
  return wrapper.getComponent(TheMultiSelect).props("options") as Array<{ value: string; text: string }>;
}

beforeEach(() => {
  localStorage.clear();
});

describe("filter modal", () => {
  it("renders one combined team and organization select", async () => {
    const { wrapper } = await mountFilterModal();

    const selects = wrapper.findAllComponents(TheMultiSelect);
    expect(selects).toHaveLength(1);

    const options = getOptions(wrapper);
    expect(options.map(option => option.value)).toEqual([
      "organization:Org A",
      "organization:Org B",
      "team:1",
      "team:2",
    ]);
    expect(options[0].text).toBe("[Organization] Org A");
    expect(options[2].text).toBe("[Team] 1 · Alpha · Org A");

    wrapper.unmount();
  });

  it("localizes the combined select placeholder", async () => {
    const { wrapper } = await mountFilterModal(new RankOptions(), "zh-CN");
    const select = wrapper.getComponent(TheMultiSelect);

    expect(select.props("placeholder")).toBe("队伍 / 队伍 ID / 组织");

    wrapper.unmount();
  });

  it("splits selected options back into organization and team filters", async () => {
    const { wrapper, rankOptions } = await mountFilterModal();
    const select = wrapper.getComponent(TheMultiSelect);
    const options = getOptions(wrapper);
    const organization = options.find(option => option.value === "organization:Org A")!;
    const team = options.find(option => option.value === "team:2")!;

    select.vm.$emit("select", [organization, team], team);
    await nextTick();

    expect(rankOptions.filterOrganizations.map(item => item.value)).toEqual(["Org A"]);
    expect(rankOptions.filterTeams.map(item => item.value)).toEqual(["2"]);
    expect(rankOptions.filterTeamIds).toEqual([]);

    wrapper.unmount();
  });

  it("lists the current team and organization filters outside the select", async () => {
    const rankOptions = new RankOptions();
    rankOptions.setFilterOrganizations([{ value: "Org A", text: "[Organization] Org A" }]);
    rankOptions.setFilterTeams([{ value: "1", text: "[Team] 1 · Alpha · Org A" }]);

    const { wrapper } = await mountFilterModal(rankOptions);
    const select = wrapper.getComponent(TheMultiSelect);

    expect(select.props("hideSelectedOptions")).toBe(true);
    expect(select.props("placeholder")).toBe("Team / Team ID / Organization");

    expect(wrapper.text()).toContain("Teams");
    expect(wrapper.text()).toContain("Organizations");

    const removeButtons = wrapper.findAll("button[aria-label^=\"Remove\"]");
    expect(removeButtons.map(button => button.attributes("aria-label"))).toEqual([
      "Remove 1 · Alpha · Org A",
      "Remove Org A",
    ]);

    await removeButtons[0].trigger("click");

    expect(rankOptions.filterTeams).toEqual([]);
    expect(rankOptions.filterOrganizations.map(item => item.value)).toEqual(["Org A"]);

    wrapper.unmount();
  });

  it("folds existing team ID selections into the merged list", async () => {
    const rankOptions = new RankOptions();
    rankOptions.setFilterTeams([{ value: "1", text: "old team" }]);
    rankOptions.setFilterTeamIds([
      { value: "1", text: "old team id" },
      { value: "2", text: "old team id" },
    ]);

    const { wrapper } = await mountFilterModal(rankOptions);
    const selected = wrapper.getComponent(TheMultiSelect).props("selectedOptions") as Array<{ value: string; text: string }>;

    expect(selected.map(item => item.value)).toEqual(["team:1", "team:2"]);
    expect(selected[0].text).toBe("[Team] 1 · Alpha · Org A");

    wrapper.unmount();
  });

  it("persists the merged selection and drops the team ID key on confirm", async () => {
    const rankOptions = new RankOptions();
    rankOptions.setFilterTeamIds([{ value: "2", text: "old team id" }]);

    const { wrapper } = await mountFilterModal(rankOptions);
    const select = wrapper.getComponent(TheMultiSelect);
    const options = getOptions(wrapper);
    const organization = options.find(option => option.value === "organization:Org A")!;

    select.vm.$emit("select", [organization, options.find(option => option.value === "team:2")!], organization);
    await nextTick();

    (wrapper.vm as unknown as { confirmAndClose: () => void }).confirmAndClose();
    await nextTick();

    expect(localStorage.getItem(`filter-organizations-${ROUTE_PATH}`))
      .toBe(JSON.stringify([{ value: "Org A", text: "[Organization] Org A" }]));
    expect(localStorage.getItem(`filter-teams-${ROUTE_PATH}`))
      .toBe(JSON.stringify([{ value: "2", text: "[Team] 2 · Beta · Org B" }]));
    expect(localStorage.getItem(`filter-team-ids-${ROUTE_PATH}`)).toBeNull();
    expect(rankOptions.filterTeamIds).toEqual([]);
    expect(wrapper.emitted("update:isHidden")?.at(-1)).toEqual([true]);

    wrapper.unmount();
  });
});
