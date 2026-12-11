import { useEffect, useState } from "react";
import api from "./api";

const DEEP = "#0e3b2e";
const FOREST = "#174d38";
const GREEN = "#2e7d5b";
const PALE = "#d6f7e8";
const CARD_TINT = "#f2faf6";

const STATUS = {
  pending_payment: { label: "Awaiting payment", background: "#fff4d6", color: "#8a5a00" },
  paid: { label: "Paid · ready for pickup", background: PALE, color: FOREST },
  awaiting_confirmation: { label: "Confirm collection", background: "#dcecff", color: "#1f4f8a" },
  collected: { label: "Collected", background: PALE, color: DEEP },
  cancelled: { label: "Cancelled", background: "#eee", color: "#666" },
  no_show: { label: "No show", background: "#fde2e0", color: "#a8322a" },
};

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString([], {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

const money = (value) => `KES ${Number(value || 0).toLocaleString()}`;

function MyReservations() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);

  const load = () =>
    api
      .get("/reservations/mine/")
      .then((res) => setItems(res.data))
      .catch(() => {});

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, []);

  const confirmCollected = async (id) => {
    setBusyId(id);
    try {
      await api.post(`/reservations/buyer/confirm/${id}/`);
      await load();
    } catch (err) {
      alert(err.response?.data?.detail || "Could not confirm collection.");
    } finally {
      setBusyId(null);
    }
  };

  const paidItems = items.filter((r) => r.payment_status === "paid");
  const totalSpent = paidItems.reduce((sum, r) => sum + Number(r.amount || 0), 0);

  const visible =
    filter === "paid"
      ? paidItems
      : filter === "other"
      ? items.filter((r) => r.payment_status !== "paid")
      : items;

  const tabs = [
    ["all", "All"],
    ["paid", "Paid"],
    ["other", "Unpaid / cancelled"],
  ];

  return (
    <section
      style={{
        background: "#fff",
        borderRadius: 18,
        overflow: "hidden",
        boxShadow: "0 4px 16px rgba(14, 59, 46, 0.08)",
        marginBottom: 18,
      }}
    >
      {/* Matching Dark Forest Header */}
      <div
        style={{
          background: FOREST,
          padding: "11px 18px",
        }}
      >
        <h3 style={{ margin: 0, color: "#ffffff", fontSize: "0.98rem" }}>
          My reservations &amp; payments
        </h3>
        <p style={{ margin: "1px 0 0", color: "#cfeede", fontSize: 11.5 }}>
          Track your pickup codes and M-Pesa receipts
        </p>
      </div>

      {/* Body */}
      <div style={{ padding: "14px 18px 16px" }}>
        {/* Compact Summary Metrics Row */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div
            style={{
              background: CARD_TINT,
              borderRadius: 12,
              padding: "9px 12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ color: "#5d8574", fontSize: 11.5, fontWeight: 600 }}>
              Total paid
            </span>
            <strong style={{ color: DEEP, fontSize: 14 }}>
              {money(totalSpent)}
            </strong>
          </div>

          <div
            style={{
              background: CARD_TINT,
              borderRadius: 12,
              padding: "9px 12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ color: "#5d8574", fontSize: 11.5, fontWeight: 600 }}>
              Paid orders
            </span>
            <strong style={{ color: GREEN, fontSize: 14 }}>
              {paidItems.length}
            </strong>
          </div>
        </div>

        {/* Filter Pills */}
        <div
          style={{
            display: "flex",
            gap: 6,
            flexWrap: "wrap",
            marginBottom: 10,
          }}
        >
          {tabs.map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              style={{
                border: "none",
                borderRadius: 999,
                padding: "5px 11px",
                fontSize: 11.5,
                fontWeight: 600,
                cursor: "pointer",
                background: filter === key ? FOREST : PALE,
                color: filter === key ? "#fff" : DEEP,
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Scrollable Reservation List */}
        {visible.length === 0 ? (
          <p className="meta" style={{ fontSize: 12.5, margin: 0 }}>
            Nothing here yet.
          </p>
        ) : (
          <div
            style={{
              display: "grid",
              gap: 8,
              maxHeight: 205,
              overflowY: "auto",
              paddingRight: 4,
            }}
          >
            {visible.map((r) => {
              const s = STATUS[r.status] || STATUS.cancelled;
              const showCode =
                r.pickup_code &&
                (r.status === "paid" || r.status === "awaiting_confirmation");

              return (
                <div
                  key={r.id}
                  style={{
                    padding: "9px 12px",
                    borderRadius: 12,
                    background: CARD_TINT,
                    display: "flex",
                    flexDirection: "column",
                    gap: 5,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 10,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: DEEP, fontSize: 13 }}>
                        {r.title} × {r.quantity}
                      </div>
                      <div style={{ color: "#5d8574", fontSize: 11.5 }}>
                        {r.business_name} · Reserved {formatDate(r.created_at)}
                      </div>
                    </div>
                    <div
                      style={{
                        fontWeight: 700,
                        color: DEEP,
                        fontSize: 13,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {money(r.amount)}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span
                        style={{
                          background: s.background,
                          color: s.color,
                          borderRadius: 999,
                          padding: "2px 10px",
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      >
                        {s.label}
                      </span>

                      {showCode && (
                        <span
                          style={{
                            background: "#fff",
                            border: `1px solid ${PALE}`,
                            color: DEEP,
                            borderRadius: 8,
                            padding: "2px 10px",
                            fontSize: 11.5,
                            fontWeight: 800,
                            letterSpacing: 2,
                          }}
                        >
                          {r.pickup_code}
                        </span>
                      )}
                    </div>

                    {r.status === "awaiting_confirmation" && (
                      <button
                        className="btn-accent"
                        style={{
                          margin: 0,
                          width: "auto",
                          padding: "5px 12px",
                          fontSize: 11.5,
                          borderRadius: 8,
                        }}
                        onClick={() => confirmCollected(r.id)}
                        disabled={busyId === r.id}
                      >
                        {busyId === r.id ? "Confirming..." : "I've collected my food"}
                      </button>
                    )}
                  </div>

                  {r.payment_status === "paid" && (
                    <div style={{ color: "#5d8574", fontSize: 11, lineHeight: 1.4 }}>
                      Paid {formatDate(r.paid_at)}
                      {r.mpesa_phone && <> · M-Pesa {r.mpesa_phone}</>}
                      {r.mpesa_receipt_number && <> · Receipt {r.mpesa_receipt_number}</>}
                      {r.collected_at && <> · Collected {formatDate(r.collected_at)}</>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default MyReservations;