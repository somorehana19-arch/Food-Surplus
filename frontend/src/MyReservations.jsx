import { useEffect, useState } from "react";
import api from "./api";

const pill = {
  active: { background: "#fff4d6", color: "#8a5a00" },
  collected: { background: "#d6f7e8", color: "#246649" },
  no_show: { background: "#fde2e0", color: "#a8322a" },
  cancelled: { background: "#eee", color: "#666" },
};

function MyReservations() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api.get("/reservations/mine/").then((res) => setItems(res.data));
  }, []);

  return (
    <div className="card" style={{ marginBottom: 18 }}>
      <h4>My reservations</h4>
      {items.length === 0 && <p className="meta">No reservations yet.</p>}

      {items.map((r) => (
        <div
          key={r.id}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            padding: "12px 0",
            borderTop: "1px solid #e3f4ea",
          }}
        >
          <div>
            <div style={{ fontWeight: 600, color: "#0e3b2e" }}>
              {r.title} x{r.quantity}
            </div>
            <div className="meta">{r.business_name}</div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                ...(pill[r.status] || pill.cancelled),
                borderRadius: 999,
                padding: "3px 12px",
                fontSize: "0.75rem",
                fontWeight: 600,
                textTransform: "capitalize",
              }}
            >
              {r.status.replace("_", " ")}
            </span>
            {r.status === "active" && (
              <span
                style={{
                  background: "#d6f7e8",
                  color: "#0e3b2e",
                  borderRadius: 12,
                  padding: "4px 12px",
                  fontWeight: 700,
                  letterSpacing: 2,
                }}
              >
                {r.pickup_code}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default MyReservations;