import { useEffect, useId, useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import api from "./api";

const DEEP = "#0e3b2e";
const FOREST = "#174d38";
const GREEN = "#2e7d5b";
const PALE = "#d6f7e8";
const AMBER = "#f4b942";
const AMBER_BORDER = "#e5a930";

const POLL_MS = 10000;

const kes = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });

// Formats a local Date as YYYY-MM-DD without UTC timezone shifting
const toLocalISO = (dt) => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// Always shows the 7 days ending TODAY, so quiet days appear as zeros
// instead of the chart freezing on the last week that had activity.
function buildFullWeekSeries(daily = []) {
  const byDay = new Map(
    daily.map((d) => [String(d.day).slice(0, 10), Number(d.meals || 0)])
  );

  const today = new Date();
  const series = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    series.push({
      day: dt.toLocaleDateString("en-KE", { month: "short", day: "numeric" }),
      meals: byDay.get(toLocalISO(dt)) ?? 0,
    });
  }
  return series;
}

const card = {
  background: "#fff",
  borderRadius: 18,
  overflow: "hidden",
  boxShadow: "0 4px 16px rgba(14, 59, 46, 0.08)",
  display: "flex",
  flexDirection: "column",
};

const tile = {
  background: AMBER,
  border: `1.5px solid ${AMBER_BORDER}`,
  borderRadius: 14,
  padding: "14px 16px",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  minHeight: 84,
};

function CardHeader({ title, subtitle }) {
  return (
    <div style={{ background: FOREST, padding: "11px 18px" }}>
      <h3 style={{ margin: 0, color: "#fff", fontSize: "0.98rem" }}>{title}</h3>
      <p style={{ margin: "2px 0 0", color: "#cfeede", fontSize: 12.5 }}>{subtitle}</p>
    </div>
  );
}

function Stat({ label, value, loading }) {
  return (
    <div style={tile}>
      <span style={{ color: FOREST, fontSize: 13, fontWeight: 700 }}>{label}</span>
      <strong
        style={{ color: DEEP, fontSize: 26, fontWeight: 800, marginTop: 4, lineHeight: 1.1 }}
      >
        {loading ? "—" : value}
      </strong>
    </div>
  );
}

function Impact() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const gradientId = useId().replace(/:/g, "");

  useEffect(() => {
    let active = true;

    const load = () => {
      if (document.hidden) return; // don't poll when the tab is in the background
      api
        .get("/impact/")
        .then((res) => {
          if (!active) return;
          setData(res.data);
          setError(false);
        })
        .catch(() => active && setError(true));
    };

    load();
    const timer = setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  const chartData = useMemo(() => buildFullWeekSeries(data?.daily || []), [data?.daily]);
  const weekTotal = chartData.reduce((sum, d) => sum + d.meals, 0);
  const loading = !data;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))",
        gap: 16,
        marginBottom: 18,
        alignItems: "stretch",
      }}
    >
      <section style={card}>
        <CardHeader title="Community impact" subtitle="Meals and money saved across Nairobi" />
        <div
          style={{
            padding: "14px 18px 16px",
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 12,
            flex: 1,
          }}
        >
          <Stat label="Meals saved" value={kes.format(data?.meals_saved || 0)} loading={loading} />
          <Stat
            label="Community savings"
            value={`KES ${kes.format(Number(data?.money_recovered || 0))}`}
            loading={loading}
          />
        </div>
        {error && (
          <p role="status" style={{ margin: "0 18px 14px", fontSize: 12.5, color: "#9a3412" }}>
            Couldn’t refresh impact numbers. Retrying automatically.
          </p>
        )}
      </section>

      <section style={card}>
        <CardHeader
          title="Meals saved per day"
          subtitle={loading ? "Last 7 days" : `Last 7 days · ${weekTotal} meals saved`}
        />
        <div style={{ padding: "12px 16px 10px 6px", flex: 1 }}>
          <div style={{ height: 160 }} aria-label={`Meals saved per day, last 7 days: ${weekTotal} total`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={GREEN} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={PALE} stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6f2ec" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                  tick={{ fontSize: 11, fill: "#5d8574" }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={28}
                  tick={{ fontSize: 11, fill: "#5d8574" }}
                />
                <Tooltip
                  formatter={(v) => [`${v} meals`, "Saved"]}
                  contentStyle={{ borderRadius: 10, border: `1px solid ${PALE}`, fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="meals"
                  stroke={GREEN}
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill={`url(#${gradientId})`}
                  dot={{ r: 4, fill: FOREST, stroke: "#fff", strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: FOREST }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Impact;