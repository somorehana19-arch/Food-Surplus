import { useState } from "react";
import api from "./api";

function ConfirmPickup() {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");

  const confirm = async () => {
    try {
      const res = await api.post("/reservations/confirm/", { code });
      setMsg(res.data.detail);
      setCode("");
    } catch (err) {
      setMsg(err.response?.data?.detail || "Failed");
    }
  };

  return (
    <div className="card" style={{ marginBottom: 18 }}>
      <h4>Confirm pickup</h4>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <input
          style={{ flex: 1, minWidth: 140 }}
          placeholder="6-digit code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <button onClick={confirm}>Confirm</button>
      </div>
      {msg && <p className="meta">{msg}</p>}
    </div>
  );
}

export default ConfirmPickup;