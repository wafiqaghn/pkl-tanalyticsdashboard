// Original display fixtures, not verified business observations. Never use as a production fallback.
const KPI = [
  {
    label: "Net Revenue",
    value: "Rp 58.2B",
    badge: "↗ +8.4%",
    foot: "Target: Rp 53.7B",
    metric: "108.3% Pace",
    color: "green",
  },
  {
    label: "Gross Margin",
    value: "42.4%",
    badge: "⌁ -1.6%",
    foot: "Target: Rp 53.7B",
    metric: "108.3% Pace",
    color: "yellow",
  },
  {
    label: "Financial Exposure",
    value: "Rp 8.6B",
    badge: "14.7% CapEx",
    foot: "High risk tranches",
    metric: "14.7% Total",
    color: "red",
  },
  {
    label: "Critical Projects",
    value: "12 Projects",
    badge: "●",
    foot: "Immediate action needed",
    metric: "4 Segments",
    color: "red",
  },
  {
    label: "Watchlist",
    value: "27 Projects",
    badge: "+4 WoW",
    foot: "Close monitoring",
    metric: "6 Regions",
    color: "yellow",
  },
  {
    label: "Provisioning Backlog",
    value: "4,820 Units",
    badge: "88% Pace",
    foot: "On-track for Q4 rollout",
    metric: "92% Target",
    color: "cyan",
  },
  {
    label: "Active Assurance",
    value: "1,284 Tickets",
    badge: "86 Breaches",
    foot: "Mean MTTR: 3.4 hrs",
    metric: "SLA 4.0h",
    color: "red",
  },
];
const QUICK_METRICS = [
  {
    title: "Total RE",
    value: "150 Units",
    delta: "+5.2%",
    label: "from yesterday",
  },
  {
    title: "Total PI",
    value: "34 Units",
    delta: "+5.2%",
    label: "from yesterday",
  },
  {
    title: "Total Ticket",
    value: "150 Tickets",
    delta: "+5.2%",
    label: "from yesterday",
  },
  {
    title: "Total PS",
    value: "30 Units",
    delta: "-9.2%",
    label: "from yesterday",
    negative: true,
  },
  {
    title: "Technician Productivity",
    value: "34%",
    delta: "+5.2%",
    label: "from yesterday",
  },
  {
    title: "Total Problem",
    value: "30 Problems",
    delta: "-9.2%",
    label: "from yesterday",
    negative: true,
  },
];
const REVENUE = [
  { title: "Revenue", value: "58jt", delta: "+5.2%" },
  { title: "Gross Profit", value: "34jt", delta: "+5.2%" },
  { title: "COGS", value: "24jt", delta: "-9.2%", negative: true },
  {
    title: "Trend COGS",
    chart: {
      weeks: ["Minggu 1", "Minggu 2", "Minggu 3", "Minggu 4"],
      variants: [
        {
          label: "Non-Material",
          value: "Rp 8.6jt",
          delta: "+2.4%",
          points: [5.8, 6.5, 6.1, 8.6],
        },
        {
          label: "Operasional",
          value: "Rp 15.4jt",
          delta: "-1.8%",
          negative: true,
          points: [17.2, 16.7, 17.5, 15.4],
        },
      ],
    },
  },
];
const OPERATIONAL_FIXTURES = [
  {
    title: "Banda Aceh",
    values: ["12%", "8%", "35%", "45%"],
    tones: ["critical", "critical", "warning", "warning"],
  },
  {
    title: "Sumatera Utara",
    values: ["9%", "18%", "42%", "58%"],
    tones: ["critical", "warning", "warning", "healthy"],
  },
  {
    title: "Kalimantan Tengah",
    values: ["5%", "27%", "63%", "72%"],
    tones: ["warning", "warning", "healthy", "healthy"],
  },
  {
    title: "Kalimantan Selatan",
    values: ["16%", "11%", "24%", "38%"],
    tones: ["critical", "critical", "warning", "warning"],
  },
  {
    title: "Sulawesi Selatan",
    values: ["3%", "51%", "77%", "81%"],
    tones: ["healthy", "healthy", "healthy", "healthy"],
  },
  {
    title: "Papua Barat",
    values: ["8%", "22%", "48%", "59%"],
    tones: ["critical", "warning", "warning", "healthy"],
  },
];
const FINANCE_FIXTURES = [
  {
    title: "Banda Aceh",
    values: ["58jt", "34jt", "24jt", "12,5jt"],
    tones: ["healthy", "healthy", "warning", "healthy"],
  },
  {
    title: "Sumatera Utara",
    values: ["44jt", "20jt", "29jt", "9,8jt"],
    tones: ["warning", "warning", "critical", "warning"],
  },
  {
    title: "Kalimantan Tengah",
    values: ["72jt", "49jt", "23jt", "14,6jt"],
    tones: ["healthy", "healthy", "healthy", "healthy"],
  },
  {
    title: "Kalimantan Selatan",
    values: ["39jt", "17jt", "26jt", "7,8jt"],
    tones: ["warning", "critical", "critical", "warning"],
  },
  {
    title: "Sulawesi Selatan",
    values: ["63jt", "38jt", "25jt", "12,6jt"],
    tones: ["healthy", "healthy", "warning", "healthy"],
  },
  {
    title: "Papua Barat",
    values: ["31jt", "12jt", "19jt", "6,2jt"],
    tones: ["critical", "critical", "warning", "warning"],
  },
];
const OPERATIONAL_METRICS = ["Register", "Provisioning", "PI", "Tech. Prod."];
const FINANCE_METRICS = ["Revenue", "Gross Profit", "COGS", "Pengambilan Material"];
const severityScore = { critical: 20, warning: 60, healthy: 95 };

function createDemoCard(fixture, index, domain) {
  const metricLabels =
    domain === "finance" ? FINANCE_METRICS : OPERATIONAL_METRICS;
  const items = fixture.tones.map((tone, metricIndex) => ({
    label: metricLabels[metricIndex],
    value: fixture.values[metricIndex],
    tone,
    arrow: tone === "critical" ? "↓" : "↑",
  }));
  const score = Math.round(
    items.reduce((total, item) => total + severityScore[item.tone], 0) /
      items.length,
  );
  const status = score < 40 ? "critical" : score < 70 ? "watch" : "healthy";
  return {
    id: `${domain}-demo-slot-${index + 1}`,
    regionId: fixture.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title: fixture.title,
    sectionTitle:
      domain === "finance" ? "Financial Breakdown" : "Risk Breakdown",
    items,
    score,
    status,
    summary: `${fixture.title}: ${status === "critical" ? "indikator memerlukan tindakan segera" : status === "watch" ? "indikator perlu dipantau" : "indikator berada pada kondisi baik"}. Skor demo dihitung dari tingkat severity indikator.`,
    explanationSource: "demo",
  };
}

const keyOf = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const DEMO_OPERATIONAL_CARDS = OPERATIONAL_FIXTURES.map(
  (fixture, index) => createDemoCard(fixture, index, "operational"),
).sort((first, second) => first.score - second.score);
export const DEMO_FINANCE_CARDS = FINANCE_FIXTURES.map((fixture, index) =>
  createDemoCard(fixture, index, "finance"),
).sort((first, second) => first.score - second.score);
export const DEMO_ALERTS = DEMO_OPERATIONAL_CARDS.map((card) => {
  const [register, provisioning, pi, productivity] = card.items;
  return {
    id: card.id,
    regionId: card.regionId,
    city: card.title,
    register: register.value,
    provisioning: provisioning.value,
    pi: pi.value,
    productivity: productivity.value,
    score: card.score,
    status: card.status,
    summary: card.summary,
    explanationSource: card.explanationSource,
  };
});
export const dashboardDemo = {
  kpis: KPI.map((item) => ({
    ...item,
    key: keyOf(item.label),
    availability: "demo",
  })),
  quickMetrics: QUICK_METRICS.map((item) => ({
    ...item,
    key: keyOf(item.title),
    availability: "demo",
  })),
  finance: REVENUE.map((item) => ({
    ...item,
    key: keyOf(item.title),
    availability: "demo",
  })).concat({
    key: "material",
    title: "Nilai Material",
    materials: [
      {
        key: "pengambilan-nilai-material",
        title: "Pengambilan Nilai Material",
        value: "Rp 12.500.000",
        color: "#f6c445",
        emphasis: true,
        points: [9.6, 10.2, 11.1, 12.5],
        comparisons: [
          { period: "vs kemarin", value: "+2.4%" },
          { period: "vs minggu lalu", value: "+1.8%" },
          { period: "vs bulan lalu", value: "+5.2%" },
        ],
      },
      {
        key: "posting-material",
        title: "Nilai Posting Material",
        value: "Rp 9.800.000",
        color: "#9a8cff",
        points: [8.9, 9.3, 9.1, 9.8],
        comparisons: [
          { period: "vs kemarin", value: "-1.2%" },
          { period: "vs minggu lalu", value: "+0.9%" },
          { period: "vs bulan lalu", value: "+3.1%" },
        ],
      },
      {
        key: "material-intech",
        title: "Nilai Material Intech",
        value: "Rp 3.200.000",
        color: "#44eb79",
        points: [2.5, 2.7, 2.8, 3.2],
        comparisons: [
          { period: "vs kemarin", value: "+4.6%" },
          { period: "vs minggu lalu", value: "+3.2%" },
          { period: "vs bulan lalu", value: "-0.8%" },
        ],
      },
    ],
    weeks: ["Minggu 1", "Minggu 2", "Minggu 3", "Minggu 4"],
    availability: "demo",
  }),
  regions: [
    {
      id: "banda-aceh",
      name: "Banda Aceh",
      status: "critical",
      availability: "demo",
    },
    {
      id: "sumatera-utara",
      name: "Sumatera Utara",
      status: "watch",
      availability: "demo",
    },
    {
      id: "kalimantan-tengah",
      name: "Kalimantan Tengah",
      status: "healthy",
      availability: "demo",
    },
    {
      id: "kalimantan-selatan",
      name: "Kalimantan Selatan",
      status: "critical",
      availability: "demo",
    },
    {
      id: "sulawesi-selatan",
      name: "Sulawesi Selatan",
      status: "healthy",
      availability: "demo",
    },
    {
      id: "sulawesi-utara",
      name: "Sulawesi Utara",
      status: "watch",
      availability: "demo",
    },
    {
      id: "papua-barat",
      name: "Papua Barat",
      status: "critical",
      availability: "demo",
    },
    {
      id: "maluku-utara",
      name: "Maluku Utara",
      status: "watch",
      availability: "demo",
    },
    {
      id: "jawa-timur",
      name: "Jawa Timur",
      status: "healthy",
      availability: "demo",
    },
  ],
  operationalCards: DEMO_OPERATIONAL_CARDS,
  financeCards: DEMO_FINANCE_CARDS,
  alerts: DEMO_ALERTS,
};
