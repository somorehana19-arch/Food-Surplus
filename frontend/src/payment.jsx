import { useState } from "react";
import api from "./api";

const DEEP = "#0e3b2e";
const FOREST = "#174d38";
const GREEN = "#2e7d5b";
const PALE = "#d6f7e8";
const CARD_TINT = "#f2faf6";

export default function Payment({ reservationId, title, amount, onSuccess }) {
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function pay() {
    if (!phone.trim() || !reservationId) return;
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const res = await api.post(`/reservations/pay/${reservationId}/`, {
        phone: phone.trim(),
      });

      setMessage(
        res.data?.detail || "Check your phone for the M-Pesa STK push prompt."
      );
      setIsError(false);
      if (onSuccess) onSuccess(res.data);
    } catch (err) {
      setMessage(
        err.response?.data?.detail || err.message || "Payment initiation failed."
      );
      setIsError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      style={{
        background: "#fff",
        borderRadius: 18,
        overflow: "hidden",
        boxShadow: "0 4px 16px rgba(14, 59, 46, 0.08)",
        maxWidth: 420,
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
          Pay with M-Pesa
        </h3>
        <p style={{ margin: "1px 0 0", color: "#cfeede", fontSize: 11.5 }}>
          {title
            ? `${title}${amount ? ` · KES ${Number(amount).toLocaleString()}` : ""}`
            : "Complete your reservation payment securely"}
        </p>
      </div>

      {/* Form Body */}
      <div style={{ padding: "14px 18px 16px" }}>
        <div
          style={{
            background: CARD_TINT,
            borderRadius: 12,
            padding: "10px 12px",
            marginBottom: 12,
          }}
        >
          <label
            htmlFor="mpesa-phone"
            style={{
              display: "block",
              fontSize: 11.5,
              fontWeight: 600,
              color: "#5d8574",
              marginBottom: 5,
            }}
          >
            M-Pesa phone number
          </label>
          <input
            id="mpesa-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0712 345 678"
            style={{
              width: "100%",
              maxWidth: "none",
              boxSizing: "border-box",
              padding: "9px 12px",
              borderRadius: 10,
              border: `1.5px solid ${PALE}`,
              background: "#fff",
              color: DEEP,
              fontSize: 13.5,
              fontWeight: 600,
              margin: 0,
            }}
          />
        </div>

        <button
          onClick={pay}
          disabled={loading || !phone.trim()}
          style={{
            width: "100%",
            padding: "10px 16px",
            borderRadius: 999,
            background: loading || !phone.trim() ? "#9ab3a7" : GREEN,
            color: "#fff",
            fontSize: 13,
            fontWeight: 600,
            cursor: loading || !phone.trim() ? "default" : "pointer",
          }}
        >
          {loading ? "Sending prompt..." : "Pay Now"}
        </button>

        {message && (
          <p
            style={{
              margin: "10px 0 0",
              fontSize: 12,
              fontWeight: 600,
              color: isError ? "#a8322a" : GREEN,
            }}
          >
            {message}
          </p>
        )}
      </div>
    </section>
  );
}