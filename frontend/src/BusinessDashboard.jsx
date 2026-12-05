import { useEffect, useState } from "react";
import api from "./api";

const pill = {
  active: { background: "#fff4d6", color: "#8a5a00" },
  collected: { background: "#d6f7e8", color: "#246649" },
  no_show: { background: "#fde2e0", color: "#a8322a" },
  cancelled: { background: "#eee", color: "#666" },
  live: { background: "#d6f7e8", color: "#246649" },
  soldout: { background: "#fff4d6", color: "#8a5a00" },
  ended: { background: "#eee", color: "#666" },
};

const pillBase = {
  borderRadius: 999,
  padding: "2px 10px",
  fontSize: "0.72rem",
  fontWeight: 600,
  textTransform: "capitalize",
  whiteSpace: "nowrap",
};

const rowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 8,
  padding: "8px 0",
  borderTop: "1px solid #e3f4ea",
};

const tiles = {
  display: "grid",
  gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
  gap: 8,
  marginBottom: 14,
};

const twoSquares = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
  gap: 16,
  alignItems: "stretch",
  marginBottom: 20,
};

const scrollBox = {
  maxHeight: 240,
  overflowY: "auto",
  paddingRight: 4,
};

function Tile({ num, label, bg, color }) {
  return (
    <div style={{ background: bg, color, borderRadius: 12, padding: "8px 10px" }}>
      <div style={{ fontSize: "1.1rem", fontWeight: 700, lineHeight: 1.1 }}>
        {num}
      </div>
      <div style={{ fontSize: "0.68rem", opacity: 0.9, marginTop: 2 }}>{label}</div>
    </div>
  );
}

function BusinessDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [resFilter, setResFilter] = useState("all");

  useEffect(() => {
    const load = () =>
      api
        .get("/reservations/business/")
        .then((res) => setData(res.data))
        .catch((err) =>
          setError(err.response?.data?.detail || "Could not load dashboard")
        );
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, []);

  if (error) return <p>{error}</p>;
  if (!data) return null;

  const filteredReservations = data.reservations.filter((r) => {
    if (resFilter === "pending") return r.status === "active";
    if (resFilter === "collected") return r.status === "collected";
    return true;
  });

  return (
    <div style={twoSquares}>
      {/* SQUARE 1: Store Stats + My Listings */}
      <div className="card" style={{ marginBottom: 0, display: "flex", flexDirection: "column" }}>
        <h4 style={{ marginTop: 0, marginBottom: 12 }}>
          {data.business_name} dashboard
        </h4>

        <div style={tiles}>
          <Tile num={data.meals_saved} label="meals saved" bg="#2e7d5b" color="#fff" />
          <Tile
            num={`KES ${data.revenue.toFixed(0)}`}
            label="recovered"
            bg="#5ebe97"
            color="#0e3b2e"
          />
          <Tile num={data.live_listings} label="live" bg="#d6f7e8" color="#0e3b2e" />
          <Tile num={data.waiting_pickup} label="waiting" bg="#fff4d6" color="#8a5a00" />
          <Tile num={data.no_shows} label="no-shows" bg="#fde2e0" color="#a8322a" />
        </div>

        <h4 style={{ marginTop: 4, marginBottom: 8, fontSize: "0.95rem" }}>
          My listings ({data.listings.length})
        </h4>
        <div style={scrollBox}>
          {data.listings.length === 0 && <p className="meta">No listings yet.</p>}
          {data.listings.map((l) => {
            const state = l.live
              ? "live"
              : l.status === "reserved"
              ? "soldout"
              : "ended";
            return (
              <div key={l.id} style={rowStyle}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "#0e3b2e" }}>
                    {l.title}
                  </div>
                  <div className="meta" style={{ fontSize: "0.75rem" }}>
                    {l.quantity} left · exp {new Date(l.expires_at).toLocaleDateString()}
                  </div>
                </div>
                <span style={{ ...pillBase, ...pill[state] }}>
                  {state === "soldout" ? "sold out" : state}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* SQUARE 2: Reservations on My Listings */}
      <div className="card" style={{ marginBottom: 0, display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            marginBottom: 10,
          }}
        >
          <h4 style={{ margin: 0 }}>
            Reservations ({filteredReservations.length})
          </h4>

          <div style={{ display: "flex", gap: 4 }}>
            {["all", "pending", "collected"].map((tab) => (
              <button
                key={tab}
                onClick={() => setResFilter(tab)}
                style={{
                  border: "none",
                  borderRadius: 999,
                  padding: "4px 10px",
                  fontSize: "0.72rem",
                  fontWeight: 600,
                  textTransform: "capitalize",
                  cursor: "pointer",
                  background: resFilter === tab ? "#2e7d5b" : "#e3f4ea",
                  color: resFilter === tab ? "#fff" : "#0e3b2e",
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div style={{ ...scrollBox, maxHeight: 330 }}>
          {filteredReservations.length === 0 && (
            <p className="meta">No reservations in this view.</p>
          )}
          {filteredReservations.map((r) => (
            <div key={r.id} style={rowStyle}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "#0e3b2e" }}>
                  {r.title} x{r.quantity}
                </div>
                <div className="meta" style={{ fontSize: "0.75rem" }}>
                  {r.buyer} · {new Date(r.created_at).toLocaleString()}
                </div>
              </div>
              <span style={{ ...pillBase, ...(pill[r.status] || pill.cancelled) }}>
                {r.status.replace("_", " ")}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default BusinessDashboard;