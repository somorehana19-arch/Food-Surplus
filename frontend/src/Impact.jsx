import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import api from "./api";

const COLORS = ["#2E7D5B", "#5EBE97", "#F4B942"];

const row = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
  gap: 16,
  marginBottom: 20,
  alignItems: "stretch",
};

function Impact() {
  const [data, setData] = useState(null);

  useEffect(() => {
    const load = () =>
      api.get("/impact/").then((res) => setData(res.data)).catch(() => {});
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, []);

  if (!data) return null;

  return (
    <div style={row}>
      <div style={{ display: "grid", gap: 16 }}>
        <div className="stat one">
          <div className="num">{data.meals_saved}</div>
          <div className="lbl">meals saved from waste</div>
        </div>
        <div className="stat two">
          <div className="num">{data.money_recovered.toFixed(0)}</div>
          <div className="lbl">KES saved by community</div>
        </div>
      </div>

      <div className="card">
        <h4>Meals saved per day</h4>
        {data.daily.length === 0 ? (
          <p className="meta">No pickups yet.</p>
        ) : (
          <div style={{ height: 190 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.daily}>
                <XAxis dataKey="day" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
                <Tooltip cursor={{ fill: "rgba(94,190,151,0.15)" }} />
                <Bar dataKey="meals" barSize={40} radius={[10, 10, 0, 0]}>
                  {data.daily.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

export default Impact;