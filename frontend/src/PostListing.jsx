import { useState } from "react";
import api from "./api";

const wide = {
  width: "100%",
  maxWidth: "none",
  minWidth: 0,
  boxSizing: "border-box",
};

const twoCol = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 12,
};

const threeCol = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: 10,
};

const labelStyle = {
  display: "block",
  fontSize: 12,
  fontWeight: 600,
  color: "#475569",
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
    <div className="card" style={{ marginBottom: 18, overflow: "hidden" }}>
      <h4 style={{ marginTop: 0, marginBottom: 14 }}>Post surplus food</h4>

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
            <option value="Snacks">Snacks & Packaged</option>
            <option value="Prepared Meals">Prepared Meals</option>
          </select>
        </div>
      </div>

      {/* Row 2: Quantity & Prices */}
      <div style={{ ...threeCol, marginTop: 12 }}>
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
      <div style={{ ...twoCol, marginTop: 12 }}>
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

      {/* Row 4: Expiry */}
      <div style={{ marginTop: 12, minWidth: 0 }}>
        <label style={labelStyle}>Expires at</label>
        <input
          style={wide}
          type="datetime-local"
          value={form.expires_at}
          onChange={set("expires_at")}
        />
      </div>

      {/* Charity Priority Toggle */}
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          margin: "14px 0",
          padding: "8px 12px",
          background: "#f0fdf4",
          borderRadius: 8,
          fontSize: 13,
          fontWeight: 500,
          color: "#166534",
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          style={{ width: "auto", margin: 0 }}
          checked={form.is_free_for_charity}
          onChange={(e) =>
            setForm({ ...form, is_free_for_charity: e.target.checked })
          }
        />
        Free for charities (30-min head start)
      </label>

      <button
        onClick={submit}
        style={{
          width: "100%",
          padding: "10px 16px",
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        + Post listing
      </button>

      {msg && (
        <p className="meta" style={{ marginTop: 8 }}>
          {msg}
        </p>
      )}
    </div>
  );
}

export default PostListing;