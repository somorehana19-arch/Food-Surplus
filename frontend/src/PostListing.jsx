import { useState } from "react";
import api from "./api";

const DEEP = "#0e3b2e";
const FOREST = "#174d38";
const GREEN = "#2e7d5b";
const PALE = "#d6f7e8";
const CARD_TINT = "#f2faf6";

const wide = {
  width: "100%",
  maxWidth: "none",
  minWidth: 0,
  boxSizing: "border-box",
  padding: "8px 11px",
  borderRadius: 10,
  border: `1.5px solid ${PALE}`,
  fontSize: 12.5,
  margin: 0,
  background: "#fff",
  color: DEEP,
};

const twoCol = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 10,
};

const threeCol = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: 10,
};

const labelStyle = {
  display: "block",
  fontSize: 11.5,
  fontWeight: 600,
  color: "#5d8574",
  marginBottom: 4,
};

function PostListing({ onPosted }) {
  const empty = {
    title: "",
    category: "Dairy",
    quantity: 1,
    original_price: "",
    discounted_price: "",
    is_free_for_charity: false,
    pickup_start: "",
    pickup_end: "",
    expires_at: "",
  };
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async () => {
    try {
      await api.post("/listings/create/", form);
      setForm(empty);
      setMsg("Posted!");
      onPosted();
    } catch (err) {
      setMsg(JSON.stringify(err.response?.data || "Failed"));
    }
  };

  return (
    <section
      style={{
        background: "#fff",
        borderRadius: 18,
        overflow: "hidden",
        boxShadow: "0 4px 16px rgba(14, 59, 46, 0.08)",
        marginBottom: 16,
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
          Post surplus food
        </h3>
        <p style={{ margin: "1px 0 0", color: "#cfeede", fontSize: 11.5 }}>
          List available items for buyers and local charities
        </p>
      </div>

      {/* Form Body */}
      <div style={{ padding: "14px 18px 16px" }}>
        {/* Row 1: Title & Category */}
        <div style={twoCol}>
          <div style={{ minWidth: 0 }}>
            <label style={labelStyle}>Food title</label>
            <input
              style={wide}
              placeholder="e.g., Fresh Milk (1L)"
              value={form.title}
              onChange={set("title")}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <label style={labelStyle}>Category</label>
            <select style={wide} value={form.category} onChange={set("category")}>
              <option value="Dairy">Dairy</option>
              <option value="Bakery">Bakery</option>
              <option value="Produce">Fresh Produce</option>
              <option value="Snacks">Snacks &amp; Packaged</option>
              <option value="Prepared Meals">Prepared Meals</option>
            </select>
          </div>
        </div>

        {/* Row 2: Quantity & Prices */}
        <div style={{ ...threeCol, marginTop: 10 }}>
          <div style={{ minWidth: 0 }}>
            <label style={labelStyle}>Quantity</label>
            <input
              style={wide}
              type="number"
              min="1"
              value={form.quantity}
              onChange={set("quantity")}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <label style={labelStyle}>Original price</label>
            <input
              style={wide}
              type="number"
              placeholder="100"
              value={form.original_price}
              onChange={set("original_price")}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <label style={labelStyle}>Discounted price</label>
            <input
              style={wide}
              type="number"
              placeholder="50"
              value={form.discounted_price}
              onChange={set("discounted_price")}
            />
          </div>
        </div>

        {/* Row 3: Pickup Start & End */}
        <div style={{ ...twoCol, marginTop: 10 }}>
          <div style={{ minWidth: 0 }}>
            <label style={labelStyle}>Pickup start</label>
            <input
              style={wide}
              type="datetime-local"
              value={form.pickup_start}
              onChange={set("pickup_start")}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <label style={labelStyle}>Pickup end</label>
            <input
              style={wide}
              type="datetime-local"
              value={form.pickup_end}
              onChange={set("pickup_end")}
            />
          </div>
        </div>

        {/* Row 4: Expiry & Charity Toggle Side-by-Side */}
        <div
          style={{
            ...twoCol,
            marginTop: 10,
            alignItems: "end",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <label style={labelStyle}>Expires at</label>
            <input
              style={wide}
              type="datetime-local"
              value={form.expires_at}
              onChange={set("expires_at")}
            />
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              height: 36,
              padding: "0 11px",
              background: CARD_TINT,
              borderRadius: 10,
              fontSize: 11.5,
              fontWeight: 600,
              color: DEEP,
              cursor: "pointer",
              margin: 0,
            }}
          >
            <input
              type="checkbox"
              style={{ width: "auto", margin: 0, accentColor: GREEN }}
              checked={form.is_free_for_charity}
              onChange={(e) =>
                setForm({ ...form, is_free_for_charity: e.target.checked })
              }
            />
            Free for charities (30m head start)
          </label>
        </div>

        <button
          onClick={submit}
          style={{
            width: "100%",
            marginTop: 12,
            padding: "9px 16px",
            borderRadius: 999,
            background: GREEN,
            color: "#fff",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          + Post listing
        </button>

        {msg && (
          <p
            style={{
              margin: "8px 0 0",
              fontSize: 12,
              fontWeight: 600,
              color: msg === "Posted!" ? GREEN : "#a8322a",
            }}
          >
            {msg}
          </p>
        )}
      </div>
    </section>
  );
}

export default PostListing;