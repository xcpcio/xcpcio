import type { Rank, Submissions, Team } from "@xcpcio/core";
import type { Options } from "highcharts";
import { getTimeDiff, isAccepted, isRejected } from "@xcpcio/core";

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

export interface TeamPlaceChartLabels {
  title: string;
  timeAxis: string;
  placeAxis: string;
  lastSolvedProblem: string;
}

export function getTeamPlaceChart(_rank: Rank, team: Team, labels: TeamPlaceChartLabels) {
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
      lastSolved: p.lastSolvedProblem?.label ? `${labels.lastSolvedProblem} ${p.lastSolvedProblem?.label}` : "",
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
      text: labels.title,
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
          text: labels.timeAxis,
        },
        crosshair: true,
      },
    ],
    yAxis: [
      {
        allowDecimals: false,
        title: {
          text: labels.placeAxis,
        },
        reversed: true,
        gridLineWidth: 1,
      },
    ],
    tooltip: {
      enabled: true,
      headerFormat: "",
      pointFormat: `${labels.timeAxis}: {point.showX} <br/> ${labels.placeAxis}: {point.y} <br/> {point.lastSolved}`,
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

export interface AcceptedTimeChartLabels {
  title: string;
  timeAxis: string;
  submissionsAxis: string;
}

export function getAcceptedTimeChart(submissions: Submissions, durationMinutes: number, labels: AcceptedTimeChartLabels): Options {
  const bucketSize = 10;
  const bucketCount = Math.max(1, Math.ceil((Number.isFinite(durationMinutes) ? durationMinutes : 0) / bucketSize));

  const counts = Array.from<number>({ length: bucketCount }).fill(0);
  for (const submission of submissions) {
    if (!isAccepted(submission.status)) {
      continue;
    }

    const index = Math.min(Math.max(Math.floor(submission.timestampToMinute / bucketSize), 0), bucketCount - 1);
    counts[index]++;
  }

  const categories = Array.from({ length: bucketCount }, (_, index) => `${index * bucketSize}-${(index + 1) * bucketSize}`);

  return {
    chart: {
      type: "column",
      backgroundColor: "transparent",
    },
    title: {
      text: labels.title,
    },
    xAxis: {
      categories,
      title: {
        text: labels.timeAxis,
      },
    },
    yAxis: {
      min: 0,
      allowDecimals: false,
      title: {
        text: labels.submissionsAxis,
      },
    },
    tooltip: {
      headerFormat: "",
      pointFormat: `${labels.timeAxis}: <b>{point.key}</b><br/>${labels.submissionsAxis}: <b>{point.y}</b>`,
    },
    plotOptions: {
      column: {
        color: "#37da58",
      },
    },
    series: [
      {
        type: "column",
        name: labels.submissionsAxis,
        data: counts,
        showInLegend: false,
      },
    ],
    credits: {
      enabled: false,
    },
  };
}

export interface AttemptsBeforeAcceptedChartLabels {
  title: string;
  attemptsAxis: string;
  teamsAxis: string;
}

export function getAttemptsBeforeAcceptedChart(submissions: Submissions, labels: AttemptsBeforeAcceptedChartLabels): Options {
  const firstAcceptedTimestamps = new Map<string, number>();
  for (const submission of submissions) {
    if (!isAccepted(submission.status)) {
      continue;
    }

    const previous = firstAcceptedTimestamps.get(submission.teamId);
    if (previous === undefined || submission.timestamp < previous) {
      firstAcceptedTimestamps.set(submission.teamId, submission.timestamp);
    }
  }

  const attemptsByTeam = new Map<string, number>();
  for (const submission of submissions) {
    const acceptedAt = firstAcceptedTimestamps.get(submission.teamId);
    if (acceptedAt === undefined || !isRejected(submission.status)) {
      continue;
    }

    if (submission.timestamp >= acceptedAt) {
      continue;
    }

    attemptsByTeam.set(submission.teamId, (attemptsByTeam.get(submission.teamId) ?? 0) + 1);
  }

  // The last bucket collects teams with four or more wrong attempts.
  const categories = ["0", "1", "2", "3", "4+"];
  const counts = Array.from<number>({ length: categories.length }).fill(0);
  for (const teamId of firstAcceptedTimestamps.keys()) {
    counts[Math.min(attemptsByTeam.get(teamId) ?? 0, categories.length - 1)]++;
  }

  return {
    chart: {
      type: "column",
      backgroundColor: "transparent",
    },
    title: {
      text: labels.title,
    },
    xAxis: {
      categories,
      title: {
        text: labels.attemptsAxis,
      },
    },
    yAxis: {
      min: 0,
      allowDecimals: false,
      title: {
        text: labels.teamsAxis,
      },
    },
    tooltip: {
      headerFormat: "",
      pointFormat: `${labels.attemptsAxis}: <b>{point.key}</b><br/>${labels.teamsAxis}: <b>{point.y}</b>`,
    },
    plotOptions: {
      column: {
        color: "#f59e0b",
      },
    },
    series: [
      {
        type: "column",
        name: labels.teamsAxis,
        data: counts,
        showInLegend: false,
      },
    ],
    credits: {
      enabled: false,
    },
  };
}

export interface FirstSolveTimeChartLabels {
  title: string;
  problemAxis: string;
  minutesAxis: string;
  firstSolve: string;
}

export function getFirstSolveTimeChart(rank: Rank, durationMinutes: number, labels: FirstSolveTimeChartLabels): Options {
  const entries = rank.contest.problems
    .map((problem, index) => {
      const firstSolve = problem.statistics.firstSolveSubmissions[0];

      return {
        index,
        label: problem.label,
        minutes: firstSolve ? firstSolve.timestampToSecond / 60 : null,
        timeText: firstSolve ? getTimeDiff(firstSolve.timestampToSecond) : "",
      };
    })
    .sort((a, b) => {
      if (a.minutes === null && b.minutes === null) {
        return a.index - b.index;
      }

      if (a.minutes === null) {
        return 1;
      }

      if (b.minutes === null) {
        return -1;
      }

      return a.minutes - b.minutes || a.index - b.index;
    });

  const categories = entries.map(entry => entry.label);
  // Show the first solve time on the contest timeline, one row per problem.
  const data = entries.map((entry, row) => (entry.minutes === null
    ? null
    : {
        x: entry.minutes,
        y: row,
        label: entry.label,
        timeText: entry.timeText,
      }));

  const maxMinutes = Number.isFinite(durationMinutes) && durationMinutes > 0
    ? durationMinutes
    : Math.max(1, ...entries.map(entry => entry.minutes ?? 0));

  return {
    chart: {
      type: "scatter",
      backgroundColor: "transparent",
      height: `${Math.max(320, categories.length * 40)}px`,
    },
    title: {
      text: labels.title,
    },
    xAxis: {
      min: 0,
      max: maxMinutes,
      title: {
        text: labels.minutesAxis,
      },
    },
    yAxis: {
      categories,
      reversed: true,
      gridLineWidth: 1,
      gridLineColor: "rgba(148, 163, 184, 0.25)",
      title: {
        text: labels.problemAxis,
      },
    },
    tooltip: {
      formatter(this: any) {
        return `<b>${this.point.label}</b><br/>${labels.firstSolve}: <b>${this.point.timeText}</b>`;
      },
    },
    plotOptions: {
      scatter: {
        marker: {
          radius: 5,
          symbol: "circle",
        },
        dataLabels: {
          enabled: true,
          format: "{point.timeText}",
          align: "left",
          x: 8,
          y: 3,
          crop: false,
          overflow: "allow",
          style: {
            fontSize: "12px",
            fontWeight: "normal",
          },
        },
      },
    },
    series: [
      {
        type: "scatter",
        name: labels.firstSolve,
        color: "#8b5cf6",
        data,
        showInLegend: false,
      },
    ],
    credits: {
      enabled: false,
    },
  };
}

export interface SolvedOverTimeChartLabels {
  title: string;
  timeAxis: string;
  solvedAxis: string;
}

export function getSolvedOverTimeChart(rank: Rank, labels: SolvedOverTimeChartLabels): Options {
  const solvesByMinute = new Map<number, number>();

  for (const team of rank.teams) {
    for (const p of team.problemStatistics) {
      if (!p.isSolved) {
        continue;
      }

      const minute = p.solvedTimestampToMinute;
      solvesByMinute.set(minute, (solvesByMinute.get(minute) ?? 0) + 1);
    }
  }

  let solved = solvesByMinute.get(0) ?? 0;
  const data: { x: number; y: number }[] = [{ x: 0, y: solved }];

  for (const minute of [...solvesByMinute.keys()].sort((a, b) => a - b)) {
    if (minute === 0) {
      continue;
    }

    solved += solvesByMinute.get(minute) ?? 0;
    data.push({ x: minute, y: solved });
  }

  const durationMinutes = Math.max(0, rank.contest.getEndTime().diff(rank.contest.getStartTime(), "minute"));
  if (durationMinutes > data[data.length - 1].x) {
    data.push({ x: durationMinutes, y: solved });
  }

  return {
    chart: {
      type: "line",
      backgroundColor: "transparent",
    },
    title: {
      text: labels.title,
    },
    xAxis: {
      min: 0,
      max: durationMinutes > 0 ? durationMinutes : undefined,
      title: {
        text: labels.timeAxis,
        style: {
          fontSize: "14px",
        },
      },
      labels: {
        style: {
          fontSize: "12px",
        },
      },
    },
    yAxis: {
      min: 0,
      allowDecimals: false,
      title: {
        text: labels.solvedAxis,
        style: {
          fontSize: "14px",
        },
      },
      labels: {
        style: {
          fontSize: "12px",
        },
      },
    },
    tooltip: {
      headerFormat: "",
      pointFormat: `${labels.timeAxis}: <b>{point.x}</b><br/>${labels.solvedAxis}: <b>{point.y}</b>`,
    },
    plotOptions: {
      line: {
        step: "left",
        marker: {
          enabled: false,
        },
      },
    },
    series: [
      {
        type: "line",
        name: labels.solvedAxis,
        data,
        color: "rgb(124, 181, 236)",
        showInLegend: false,
      },
    ],
    credits: {
      enabled: false,
    },
  };
}
