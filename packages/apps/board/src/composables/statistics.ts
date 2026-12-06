import type { Rank, Team } from "@xcpcio/core";
import type { Options } from "highcharts";
import { getTimeDiff, isAccepted } from "@xcpcio/core";

function getChartObj(title: string, xText: string, yText: string, cat: any, series: any, colors: any): Options {
  return {
    colors,
    chart:
      window.innerWidth < 992
        ? {
            type: "bar",
            backgroundColor: "transparent",
          }
        : {
            type: "column",
            backgroundColor: "transparent",
            height: "420px",
          },
    title: {
      text: title,
    },
    xAxis: {
      categories: cat,
      labels: {
        style: {
          fontSize: "16px",
        },
      },
      title: {
        text: xText,
        style: {
          fontSize: "16px",
        },
      },
    },
    yAxis: {
      min: 0,
      title: {
        text: yText,
        style: {
          fontSize: "16px",
          height: "320px",
        },
      },
      stackLabels: {
        enabled: true,
        style: {
          fontSize: "16px",
        },
      },
    },
    tooltip: {
      enabled: true,
      headerFormat: "",
      pointFormat: "{series.name}: {point.y}",
    },
    plotOptions: {
      bar: {
        stacking: "normal",
      },
      column: {
        stacking: "normal",
      },
    },
    credits: {
      enabled: false,
    },
    series,
  } as Options;
}

export interface ProblemChartLabels {
  title: string;
  solvedTeams: string;
  submissions: string;
  acceptanceRate: string;
  problemAxis: string;
  teamsAxis: string;
  submissionsAxis: string;
}

export function getProblemChart(rank: Rank, labels: ProblemChartLabels): Options {
  const submissionsByProblem = new Map<string, { total: number; accepted: number }>();
  for (const submission of rank.getSubmissions()) {
    let statistics = submissionsByProblem.get(submission.problemId);
    if (!statistics) {
      statistics = { total: 0, accepted: 0 };
      submissionsByProblem.set(submission.problemId, statistics);
    }

    statistics.total++;
    if (isAccepted(submission.status)) {
      statistics.accepted++;
    }
  }

  const problemList = rank.contest.problems.map((p, index) => {
    const statistics = submissionsByProblem.get(p.id);
    const total = statistics?.total ?? 0;

    return {
      label: p.label,
      index,
      solvedTeams: p.statistics.acceptedNum,
      submissions: total,
      acceptanceRate: total > 0 ? ((statistics?.accepted ?? 0) / total) * 100 : 0,
    };
  });

  // Most solved problems first, then keep the label order.
  problemList.sort((a, b) => b.solvedTeams - a.solvedTeams || a.index - b.index);

  const categories = problemList.map(p => p.label);
  const solvedTeams = problemList.map(p => p.solvedTeams);
  const submissions = problemList.map(p => p.submissions);
  const acceptanceRates = problemList.map(p => p.acceptanceRate);
  const isMobile = window.innerWidth < 992;

  return {
    chart: {
      type: "column",
      inverted: isMobile,
      backgroundColor: "transparent",
      height: isMobile ? `${Math.max(360, categories.length * 40)}px` : "420px",
    },
    title: {
      text: labels.title,
    },
    xAxis: {
      categories,
      labels: {
        style: {
          fontSize: "12px",
        },
      },
      title: {
        text: labels.problemAxis,
        style: {
          fontSize: "14px",
        },
      },
    },
    yAxis: [
      {
        min: 0,
        labels: {
          style: {
            fontSize: "12px",
          },
        },
        title: {
          text: labels.teamsAxis,
          style: {
            fontSize: "14px",
          },
        },
      },
      {
        min: 0,
        opposite: true,
        labels: {
          style: {
            fontSize: "12px",
          },
        },
        title: {
          text: labels.submissionsAxis,
          style: {
            fontSize: "14px",
          },
        },
        gridLineWidth: 0,
      },
    ],
    tooltip: {
      shared: true,
      formatter(this: any) {
        const index = this.points?.[0]?.point?.index ?? 0;

        return [
          `<b>${categories[index]}</b>`,
          `${labels.solvedTeams}: <b>${solvedTeams[index]}</b>`,
          `${labels.submissions}: <b>${submissions[index]}</b>`,
          `${labels.acceptanceRate}: <b>${acceptanceRates[index].toFixed(1)}%</b>`,
        ].join("<br/>");
      },
    },
    plotOptions: {
      column: {
        borderRadius: 3,
      },
    },
    series: [
      {
        type: "column",
        name: labels.solvedTeams,
        data: solvedTeams,
        yAxis: 0,
        color: "rgb(124, 181, 236)",
      },
      {
        type: "line",
        name: labels.submissions,
        data: submissions,
        yAxis: 1,
        color: "#f59e0b",
        marker: {
          enabled: true,
          radius: 4,
        },
      },
    ],
    credits: {
      enabled: false,
    },
  };
}

export interface ProblemWrongAttemptsChartLabels {
  title: string;
  problemAxis: string;
  wrongAttemptsAxis: string;
}

export function getProblemWrongAttemptsChart(rank: Rank, labels: ProblemWrongAttemptsChartLabels) {
  const problemList = rank.contest.problems.map((p, index) => {
    const accepted = p.statistics.acceptedNum;
    // The metric is only defined for problems with at least one accepted team.
    const averageWrongAttempts = accepted > 0
      ? Math.round(((p.statistics.attemptedNum - accepted) / accepted) * 100) / 100
      : null;

    return {
      label: p.label,
      index,
      averageWrongAttempts,
    };
  });

  // Most wrong attempts first, then keep the label order; unsolved problems go last.
  problemList.sort((a, b) => {
    if (a.averageWrongAttempts === null && b.averageWrongAttempts === null) {
      return a.index - b.index;
    }

    if (a.averageWrongAttempts === null) {
      return 1;
    }

    if (b.averageWrongAttempts === null) {
      return -1;
    }

    return b.averageWrongAttempts - a.averageWrongAttempts || a.index - b.index;
  });

  const cat = problemList.map(p => p.label);
  const data = problemList.map(p => p.averageWrongAttempts);

  const series = [
    {
      name: labels.wrongAttemptsAxis,
      showInLegend: false,
      data,
    },
  ];

  const colors = ["#f87171"];
  return getChartObj(labels.title, labels.problemAxis, labels.wrongAttemptsAxis, cat, series, colors);
}

export interface TeamChartLabels {
  title: string;
  solvedProblemsAxis: string;
  teamsAxis: string;
}

export function getTeamChart(rank: Rank, labels: TeamChartLabels) {
  const num = rank.rankStatistics.teamSolvedNum.map((n, ix) => {
    return {
      index: ix,
      cnt: n,
    };
  });

  const { cat, series, colors } = (() => {
    const cat: any = [];
    const data: any = [];

    num.forEach((num: any) => {
      cat.push(num.index);
      data.push(num.cnt);
    });

    const series = [
      {
        name: labels.teamsAxis,
        showInLegend: false,
        data,
      },
    ];

    const colors = ["rgb(124, 181, 236)"];
    return { cat, series, colors };
  })();

  return getChartObj(labels.title, labels.solvedProblemsAxis, labels.teamsAxis, cat, series, colors);
}

export interface SubmitChartLabels {
  title: string;
  problemAxis: string;
  submissionsAxis: string;
}

export function getSubmitChart(rank: Rank, labels: SubmitChartLabels) {
  const { cat, series, colors } = (() => {
    const cat: any = [];
    const Accepted: any = [];
    const Rejected: any = [];
    const Pending: any = [];

    rank.contest.problems.forEach((p) => {
      Accepted.push(p.statistics.acceptedNum);
      Rejected.push(p.statistics.rejectedNum);
      Pending.push(p.statistics.pendingNum);
      cat.push(p.label);
    });

    const series = [
      {
        name: "Accepted",
        showInLegend: false,
        data: Accepted,
      },
      {
        name: "Rejected",
        showInLegend: false,
        data: Rejected,
      },
      {
        name: "Pending",
        showInLegend: false,
        data: Pending,
      },
    ];

    const colors = ["#E1FFB5", "#FFD0D0", "#C8D6FA"];
    return { cat, series, colors };
  })();

  return getChartObj(labels.title, labels.problemAxis, labels.submissionsAxis, cat, series, colors);
}

export function getTeamPlaceChart(_rank: Rank, team: Team) {
  const points = team.placeChartPoints;

  const data = points.map((p, index) => {
    const previousPoint = points[index - 1];
    const solvedProblem = index > 0
      && p.lastSolvedProblem !== null
      && p.lastSolvedProblem !== previousPoint.lastSolvedProblem;

    return {
      x: p.timePoint,
      y: p.rank,
      showX: getTimeDiff(p.timePoint * 60),
      lastSolved: p.lastSolvedProblem?.label ? `Last Solved Problem ${p.lastSolvedProblem?.label}` : "",
      marker: {
        enabled: solvedProblem,
      },
    };
  });

  const options: Highcharts.Options = {
    chart: {
      type: "spline",
      backgroundColor: "transparent",
    },
    title: {
      text: "排名变化趋势图",
    },
    series: [
      {
        showInLegend: false,
        allowPointSelect: false,
        name: "rank",
        type: "spline",
        data,
        marker: {
          enabled: false,
          symbol: "circle",
          radius: 4,
          lineWidth: 2,
          fillColor: "yellow",
          lineColor: "yellow",
        },
      },
    ],
    xAxis: [
      {
        allowDecimals: false,
        title: {
          text: "Time(min)",
        },
        crosshair: true,
      },
    ],
    yAxis: [
      {
        allowDecimals: false,
        title: {
          text: "Place",
        },
        reversed: true,
        gridLineWidth: 1,
      },
    ],
    tooltip: {
      enabled: true,
      headerFormat: "",
      pointFormat: "Time: {point.showX} <br/> Place: {point.y} <br/> {point.lastSolved}",
    },
    credits: {
      enabled: false,
    },
    exporting: {
      enabled: true,
    },
    navigation: {
      menuItemStyle: {
        fontSize: "10px",
      },
    },
  };

  return options;
}
