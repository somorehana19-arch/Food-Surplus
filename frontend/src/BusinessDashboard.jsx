import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "./api";

const DEEP = "#0e3b2e";
const FOREST = "#174d38";
const GREEN = "#2e7d5b";
const PALE = "#d6f7e8";
const CARD_TINT = "#f2faf6";
const MUTED = "#4f7565"; // darker than before so small text passes contrast
const AMBER = "#f4b942";
const AMBER_BORDER = "#e5a930";

const POLL_MS = 10000;

// TODO: match this to the endpoint ConfirmPickup.jsx already uses.
const verifyPickupRequest = (reservationId, code) =>
  api.post(`/reservations/${reservationId}/verify-pickup/`, { code });

const kes = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });

const statusColors = {
  active: ["#fff4d6", "#8a5a00"],
  pending_payment: ["#fff4d6", "#8a5a00"],
  paid: ["#dceeff", "#175b96"],
  collected: [PALE, FOREST],
  no_show: ["#fde2e0", "#a8322a"],
  cancelled: ["#eee", "#555"],
  live: [PALE, FOREST],
  soldout: ["#fff4d6", "#8a5a00"],
  ended: ["#eee", "#555"],
};

const FILTERS = {
  all: () => true,
  pending: (s) => s === "active" || s === "pending_payment",
  paid: (s) => s === "paid",
  collected: (s) => s === "collected",
};

const norm = (s) => String(s || "").toLowerCase();

// "Expires in 3h" / "Expired" / "Exp 20 Dec", so urgent stock stands out
function expiryInfo(expiresAt) {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt) - Date.now();
  if (ms <= 0) return { text: "Expired", urgent: true };
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 1) return { text: `Expires in ${Math.max(1, Math.round(ms / 60_000))} min`, urgent: true };
  if (hours < 24) return { text: `Expires in ${hours}h`, urgent: true };
  return {
    text: `Exp ${new Date(expiresAt).toLocaleDateString("en-KE", { day: "numeric", month: "short" })}`,
    urgent: false,
  };
}

function Badge({ status }) {
  const key = norm(status) || "cancelled";
  const [background, color] = statusColors[key] || statusColors.cancelled;
  return (
    <span
      style={{
        background,
        color,
        borderRadius: 999,
        padding: "3px 9px",
        fontSize: 11,
        fontWeight: 700,
        whiteSpace: "nowrap",
        textTransform: "capitalize",
      }}
    >
      {key.replaceAll("_", " ")}
    </span>
  );
}

function ProgressRow({ label, rightText, badge, percent, subtext, urgent }) {
  const clamped = Math.max(0, Math.min(100, percent || 0));
  return (
    <div style={{ padding: "5px 0" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: 10,
          marginBottom: 5,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <span style={{ color: DEEP, fontSize: 13, fontWeight: 600 }}>{label}</span>
          {subtext && (
            <span
              style={{
                color: urgent ? "#a8322a" : MUTED,
                fontWeight: urgent ? 700 : 400,
                fontSize: 12,
                marginLeft: 6,
              }}
            >
              {subtext}
            </span>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          <span style={{ color: DEEP, fontSize: 13, fontWeight: 700 }}>{rightText}</span>
          {badge}
        </div>
      </div>
      <span
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        style={{
          display: "block",
          width: "100%",
          height: 5,
          borderRadius: 999,
          background: "#dfeee6",
          overflow: "hidden",
        }}
      >
        <span
          style={{
            display: "block",
            width: `${clamped}%`,
            height: "100%",
            borderRadius: 999,
            background: urgent ? "#c2410c" : GREEN,
            transition: "width 0.35s ease",
          }}
        />
      </span>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div
      style={{
        background: AMBER,
        border: `1.5px solid ${AMBER_BORDER}`,
        borderRadius: 14,
        padding: "10px 14px",
      }}
    >
      <span style={{ color: FOREST, fontSize: 12.5, fontWeight: 700 }}>{label}</span>
      <strong style={{ display: "block", color: DEEP, fontSize: 22, fontWeight: 800, marginTop: 2 }}>
        {value}
      </strong>
    </div>
  );
}

function Section({ title, subtitle, children, style = {} }) {
  return (
    <section
      style={{
        background: "#fff",
        borderRadius: 18,
        overflow: "hidden",
        boxShadow: "0 4px 16px rgba(14, 59, 46, 0.08)",
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      <div style={{ background: FOREST, padding: "11px 18px" }}>
        <h3 style={{ margin: 0, color: "#fff", fontSize: "0.98rem" }}>{title}</h3>
        {subtitle && (
          <p style={{ margin: "2px 0 0", color: "#cfeede", fontSize: 12.5 }}>{subtitle}</p>
        )}
      </div>
      <div style={{ padding: "12px 18px 14px" }}>{children}</div>
    </section>
  );
}

function VerifyPickupModal({ reservation, onClose, onVerified }) {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("idle"); // idle | checking | error | done
  const [message, setMessage] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    if (code.length !== 6 || status === "checking") return;
    setStatus("checking");
    setMessage("");
    try {
      await verifyPickupRequest(reservation.id, code);
      setStatus("done");
      setMessage("Pickup confirmed. The order is marked as collected.");
      onVerified();
      setTimeout(onClose, 1200);
    } catch (err) {
      setStatus("error");
      setMessage(
        err.response?.data?.detail ||
          "That code doesn’t match this order. Check the code on the buyer’s phone and try again."
      );
    }
  };

  const ready = code.length === 6 && status !== "checking" && status !== "done";

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(7, 29, 22, 0.65)",
        display: "grid",
        placeItems: "center",
        padding: 20,
        zIndex: 999,
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="verify-title"
        onSubmit={submit}
        style={{ background: "#fff", padding: 24, borderRadius: 20, width: "100%", maxWidth: 420 }}
      >
        <h3 id="verify-title" style={{ color: DEEP, marginTop: 0 }}>
          Verify customer pickup
        </h3>
        <p style={{ color: DEEP, margin: "0 0 12px" }}>
          {reservation.title} × {reservation.quantity}
          {reservation.buyer ? ` for ${reservation.buyer}` : ""}
        </p>

        <label htmlFor="pickup-code" style={{ fontSize: 13, color: MUTED }}>
          Customer’s 6-digit pickup code
        </label>
        <input
          id="pickup-code"
          ref={inputRef}
          value={code}
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
            if (status === "error") setStatus("idle");
          }}
          placeholder="000000"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          aria-invalid={status === "error"}
          aria-describedby="verify-message"
          style={{
            display: "block",
            width: "100%",
            boxSizing: "border-box",
            padding: 14,
            fontSize: 22,
            letterSpacing: 8,
            textAlign: "center",
            margin: "8px 0 10px",
            border: `1.5px solid ${status === "error" ? "#a8322a" : PALE}`,
            borderRadius: 10,
          }}
        />

        <p
          id="verify-message"
          role="status"
          style={{
            minHeight: 18,
            fontSize: 13,
            margin: "0 0 14px",
            color: status === "error" ? "#a8322a" : FOREST,
          }}
        >
          {message}
        </p>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              flex: 1,
              padding: 12,
              border: `1px solid ${PALE}`,
              borderRadius: 10,
              background: "#fff",
              color: DEEP,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!ready}
            style={{
              flex: 1,
              padding: 12,
              border: 0,
              borderRadius: 10,
              background: ready ? GREEN : "#9bbfae",
              color: "#fff",
              fontWeight: 700,
              cursor: ready ? "pointer" : "not-allowed",
            }}
          >
            {status === "checking" ? "Checking…" : status === "done" ? "Confirmed" : "Verify code"}
          </button>
        </div>
      </form>
    </div>
  );
}

function BusinessDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedReservation, setSelectedReservation] = useState(null);
  const mounted = useRef(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/reservations/business/");
      if (mounted.current) {
        setData(res.data);
        setError("");
      }
    } catch (err) {
      if (mounted.current) {
        setError(err.response?.data?.detail || "Couldn’t load your business dashboard.");
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const tick = () => !document.hidden && load();
    load();
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      mounted.current = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [load]);

  const reservations = useMemo(() => data?.reservations || [], [data]);
  const listings = useMemo(() => data?.listings || [], [data]);

  const counts = useMemo(() => {
    const c = { all: reservations.length, pending: 0, paid: 0, collected: 0 };
    reservations.forEach((r) => {
      const s = norm(r.status);
      if (FILTERS.pending(s)) c.pending++;
      if (FILTERS.paid(s)) c.paid++;
      if (FILTERS.collected(s)) c.collected++;
    });
    return c;
  }, [reservations]);

  const filteredReservations = useMemo(() => {
    const term = search.trim().toLowerCase();
    return reservations.filter((r) => {
      const matchesSearch =
        !term || `${r.title || ""} ${r.buyer || ""} ${r.id || ""}`.toLowerCase().includes(term);
      return FILTERS[filter](norm(r.status)) && matchesSearch;
    });
  }, [reservations, filter, search]);

  // Soonest-expiring stock first, so urgent items are at the top
  const sortedListings = useMemo(
    () =>
      [...listings].sort(
        (a, b) =>
          (b.live ? 1 : 0) - (a.live ? 1 : 0) ||
          new Date(a.expires_at || 8.64e15) - new Date(b.expires_at || 8.64e15)
      ),
    [listings]
  );

  if (error && !data) {
    return (
      <div className="card" role="alert">
        <p style={{ color: "#a8322a" }}>{error}</p>
        <button onClick={load}>Try again</button>
      </div>
    );
  }

  if (!data) return <p style={{ color: MUTED }}>Loading your business dashboard…</p>;

  const liveListings = listings.filter((l) => l.live).length;
  const totalOrders = Math.max(reservations.length, 1);

  const maxStock = Math.max(
    ...listings.map((l) => Number(l.initial_quantity || l.quantity || 0)),
    10
  );

  return (
    <div style={{ display: "grid", gap: 16, color: DEEP, minWidth: 0, marginBottom: 18 }}>
      {error && (
        <p
          role="status"
          style={{ margin: 0, padding: "8px 14px", borderRadius: 10, background: "#fde2e0", color: "#a8322a", fontSize: 13 }}
        >
          Couldn’t refresh just now. Showing the last loaded data and retrying automatically.
        </p>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))",
          gap: 16,
          alignItems: "stretch",
        }}
      >
        <Section title="Business overview" subtitle="Your listings, payments and pickups">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
            <Stat label="Meals saved" value={kes.format(Number(data.meals_saved || 0))} />
            <Stat label="Revenue" value={`KES ${kes.format(Number(data.revenue || 0))}`} />
          </div>
          <div style={{ display: "grid", gap: 4 }}>
            <ProgressRow
              label="Live listings"
              rightText={`${liveListings} / ${listings.length}`}
              percent={(liveListings / Math.max(listings.length, 1)) * 100}
            />
            <ProgressRow
              label="Awaiting pickup"
              rightText={`${counts.paid}`}
              percent={(counts.paid / totalOrders) * 100}
            />
            <ProgressRow
              label="Collected"
              rightText={`${counts.collected}`}
              percent={(counts.collected / totalOrders) * 100}
            />
          </div>
        </Section>

        <Section title={`My listings (${listings.length})`} subtitle="Stock left, soonest-expiring first">
          {listings.length === 0 ? (
            <p style={{ color: MUTED, fontSize: 13, margin: 0 }}>
              No listings yet. Post your first surplus item below.
            </p>
          ) : (
            <div style={{ display: "grid", gap: 4, maxHeight: 260, overflowY: "auto", paddingRight: 4 }}>
              {sortedListings.map((l) => {
                const status = l.live ? "live" : norm(l.status) === "reserved" ? "soldout" : "ended";
                const qty = Number(l.quantity || 0);
                const capacity = Number(l.initial_quantity || maxStock);
                const exp = l.live ? expiryInfo(l.expires_at) : null;
                return (
                  <ProgressRow
                    key={l.id}
                    label={l.title}
                    subtext={exp?.text}
                    urgent={exp?.urgent}
                    rightText={`${qty} left`}
                    badge={<Badge status={status} />}
                    percent={capacity > 0 ? (qty / capacity) * 100 : 0}
                  />
                );
              })}
            </div>
          )}
        </Section>
      </div>

      <Section
        title={`Reservations (${filteredReservations.length})`}
        subtitle="Track payments and verify customer collections"
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 10,
          }}
        >
          <input
            type="search"
            aria-label="Search reservations"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search buyer, item or order number"
            style={{
              flex: "1 1 200px",
              maxWidth: 300,
              padding: "8px 14px",
              borderRadius: 999,
              border: `1.5px solid ${PALE}`,
              fontSize: 13,
              margin: 0,
            }}
          />
          <div role="group" aria-label="Filter reservations" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {Object.keys(FILTERS).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                aria-pressed={filter === tab}
                style={{
                  border: "none",
                  borderRadius: 999,
                  padding: "7px 12px",
                  fontSize: 12.5,
                  cursor: "pointer",
                  background: filter === tab ? FOREST : PALE,
                  color: filter === tab ? "#fff" : DEEP,
                  fontWeight: 600,
                  textTransform: "capitalize",
                }}
              >
                {tab} ({counts[tab]})
              </button>
            ))}
          </div>
        </div>

        {filteredReservations.length === 0 ? (
          <p style={{ color: MUTED, fontSize: 13, margin: 0 }}>
            {reservations.length === 0
              ? "No reservations yet. They’ll appear here as soon as buyers reserve your food."
              : "No reservations match this search or filter."}
          </p>
        ) : (
          <div style={{ maxHeight: 220, overflowY: "auto", paddingRight: 4, display: "grid", gap: 6 }}>
            {filteredReservations.map((r) => (
              <div
                key={r.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: CARD_TINT,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <strong style={{ fontSize: 13.5, color: DEEP }}>
                    {r.title} × {r.quantity}
                  </strong>
                  <span style={{ display: "block", color: MUTED, fontSize: 12 }}>
                    {r.buyer}
                    {r.created_at &&
                      `, ${new Date(r.created_at).toLocaleString("en-KE", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}`}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  <Badge status={r.status} />
                  {norm(r.status) === "paid" && (
                    <button
                      onClick={() => setSelectedReservation(r)}
                      style={{
                        background: GREEN,
                        color: "#fff",
                        border: 0,
                        padding: "8px 14px",
                        borderRadius: 8,
                        fontSize: 12.5,
                        fontWeight: 700,
                        cursor: "pointer",
                        minHeight: 36,
                      }}
                    >
                      Verify pickup
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {selectedReservation && (
        <VerifyPickupModal
          reservation={selectedReservation}
          onClose={() => setSelectedReservation(null)}
          onVerified={load}
        />
      )}
    </div>
  );
}

export default BusinessDashboard;