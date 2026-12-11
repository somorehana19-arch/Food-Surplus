import { useState } from "react";
import api from "./api";

const DEEP = "#0e3b2e";
const FOREST = "#174d38";
const GREEN = "#2e7d5b";
const PALE = "#d6f7e8";
const CARD_TINT = "#f2faf6";

function ConfirmPickup() {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);

  const confirm = async () => {
    if (code.length !== 6) {
      setMsg("Please enter the full 6-digit pickup code.");
      setIsError(true);
      return;
    }
    try {
      const res = await api.post("/reservations/confirm/", { code });
      setMsg(res.data.detail || "Pickup confirmed!");
      setIsError(false);
      setCode("");
    } catch (err) {
      setMsg(err.response?.data?.detail || "Invalid or expired code.");
      setIsError(true);
    }
  };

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
          Confirm pickup
        </h3>
        <p style={{ margin: "1px 0 0", color: "#cfeede", fontSize: 11.5 }}>
          Enter the buyer&apos;s 6-digit collection code
        </p>
      </div>

      {/* Side-by-Side Input & Button Row */}
      <div style={{ padding: "14px 18px 16px" }}>
        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            flexWrap: "wrap",
            background: CARD_TINT,
            padding: "8px 10px",
            borderRadius: 12,
          }}
        >
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="6-digit code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
              if (msg) setMsg("");
            }}
            style={{
              flex: 1,
              minWidth: 140,
              maxWidth: "none",
              padding: "8px 12px",
              borderRadius: 10,
              border: `1.5px solid ${PALE}`,
              background: "#fff",
              color: DEEP,
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: 3,
              margin: 0,
            }}
          />
          <button
            type="button"
            onClick={confirm}
            style={{
              background: GREEN,
              color: "#ffffff",
              border: "none",
              borderRadius: 999,
              padding: "9px 20px",
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Confirm
          </button>
        </div>

        {msg && (
          <p
            style={{
              margin: "8px 0 0",
              fontSize: 12,
              fontWeight: 600,
              color: isError ? "#a8322a" : GREEN,
            }}
          >
            {msg}
          </p>
        )}
      </div>
    </section>
  );
}

export default ConfirmPickup;