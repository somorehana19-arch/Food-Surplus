import { useEffect, useState } from "react";
import api from "./api";
import Auth from "./Auth";
import PostListing from "./PostListing";
import MyReservations from "./MyReservations";
import ConfirmPickup from "./ConfirmPickup";
import BusinessDashboard from "./BusinessDashboard";
import ListingsMap from "./ListingsMap";
import Impact from "./Impact";

const go = (id) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

const twoCols = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
  gap: 18,
  alignItems: "start",
  marginBottom: 20,
};

const getFoodImage = (listing) => {
  if (listing.image) return listing.image;
  const t = (listing.title || "").toLowerCase();

  if (t.includes("bread")) return "/images/bread.png";
  if (t.includes("bun")) return "/images/buns.png";
  if (t.includes("cupcake") || t.includes("cup cake")) return "/images/cupcake.png";
  if (t.includes("milk")) return "/images/milk.png";
  if (t.includes("banana")) return "/images/bananas.png";
  if (t.includes("garlic")) return "/images/garlic.png";
  if (t.includes("spinach")) return "/images/spinach.png";
  if (t.includes("tomato")) return "/images/tomatoes.png";
  if (t.includes("crisp")) return "/images/crisps.png";
  if (t.includes("samosa")) return "/images/samosas.png";
  if (t.includes("apples")) return "/images/apples.png";


  const categoryFallback = {
    Dairy: "/images/milk.png",
    Bakery: "/images/cupcake.png",
    Produce: "/images/tomatoes.png",
    Snacks: "/images/crisps.png",
    "Prepared Meals": "/images/samosas.png",
  };
  return categoryFallback[listing.category];
};

function App() {
  const [token, setToken] = useState(localStorage.getItem("access"));
  const [role, setRole] = useState("");
  const [username, setUsername] = useState("");
  const [listings, setListings] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    const load = () =>
      api
        .get("/listings/")
        .then((res) => setListings(res.data))
        .catch(() => setError("Could not load listings"));
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [token]);

  useEffect(() => {
    if (token)
      api
        .get("/auth/me/")
        .then((res) => {
          setRole(res.data.role);
          setUsername(res.data.username);
        })
        .catch(() => {});
  }, [token]);

  const reserve = async (id) => {
    try {
      const res = await api.post("/reservations/", { listing: id, quantity: 1 });
      alert(`Reserved! Your pickup code: ${res.data.pickup_code}`);
      window.location.reload();
    } catch (err) {
      alert(err.response?.data?.detail || "Could not reserve");
    }
  };

  const logout = () => {
    localStorage.removeItem("access");
    setToken(null);
    setRole("");
    setUsername("");
  };

  if (!token) return <Auth onLogin={setToken} />;

  const isBusiness = role === "business";
  const isBuyer = role === "buyer" || role === "charity";

  const categories = ["All", "Dairy", "Bakery", "Produce", "Snacks", "Prepared Meals"];
  const visibleListings =
    selectedCategory === "All"
      ? listings
      : listings.filter(
          (l) => l.category?.toLowerCase() === selectedCategory.toLowerCase()
        );

  return (
    <div className="layout">
      <aside className="sidebar">
        <nav className="nav">
          <button className="nav-item active" onClick={() => go("listings")}>
            Surplus Food
          </button>
          {isBusiness && (
            <button className="nav-item" onClick={() => go("biz-dashboard")}>
              Dashboard
            </button>
          )}
          {isBusiness && (
            <button className="nav-item" onClick={() => go("manage")}>
              Post &amp; confirm
            </button>
          )}
          {isBuyer && (
            <button className="nav-item" onClick={() => go("manage")}>
              My reservations
            </button>
          )}
          <button className="nav-item" onClick={() => go("map")}>
            Map
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="who">{role}</div>
          <button className="btn-ghost" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>

      <main className="main" id="top">
        <div className="welcome">
          <h1>
            Welcome back, <span>{username || "..."}</span>
          </h1>
          <p>Together we can reduce food waste.</p>
        </div>

        <div
          id="listings"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 12,
          }}
        >
          <h2 className="section-title" style={{ margin: 0 }}>
            Available surplus food
          </h2>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  border: "none",
                  borderRadius: 999,
                  padding: "5px 12px",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  background: selectedCategory === cat ? "#2e7d5b" : "#e3f4ea",
                  color: selectedCategory === cat ? "#fff" : "#0e3b2e",
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {error && <p>{error}</p>}
        {visibleListings.length === 0 && !error && (
          <p className="meta" style={{ marginBottom: 20 }}>
            No surplus listings available in this category right now.
          </p>
        )}

        <div
          className="grid"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: 14,
            marginBottom: 24,
          }}
        >
          {visibleListings.map((l) => {
            const imgSrc = getFoodImage(l);
            return (
              <div
                key={l.id}
                className="card"
                style={{
                  padding: 0,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  marginBottom: 0,
                }}
              >
                {imgSrc && (
                  <img
                    src={imgSrc}
                    alt={l.title}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                    style={{
                      width: "100%",
                      height: 125,
                      objectFit: "cover",
                      objectPosition: "center 35%",
                      display: "block",
                      borderBottom: "1px solid #e3f4ea",
                    }}
                  />
                )}
                <div
                  style={{
                    padding: 12,
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <h3 style={{ marginTop: 0, marginBottom: 4, fontSize: "1rem" }}>
                    {l.title}
                  </h3>
                  <p className="shop" style={{ fontSize: "0.78rem", marginBottom: 6 }}>
                    {l.business_name} · {l.category}
                  </p>
                  <div className="price-row" style={{ marginBottom: 6 }}>
                    <span className="price-new" style={{ fontSize: "0.95rem" }}>
                      KES {l.discounted_price}
                    </span>
                    <s style={{ fontSize: "0.78rem" }}>KES {l.original_price}</s>
                  </div>
                  {l.is_free_for_charity && (
                    <span
                      className="tag"
                      style={{ fontSize: "0.7rem", marginBottom: 6 }}
                    >
                      Free for charities
                    </span>
                  )}
                  <p className="meta" style={{ fontSize: "0.75rem", margin: "2px 0" }}>
                    {l.quantity} left
                  </p>
                  <p className="meta" style={{ fontSize: "0.72rem", margin: "2px 0" }}>
                    Until {new Date(l.pickup_end).toLocaleDateString()}
                  </p>
                  {isBuyer && (
                    <button
                      className="btn-accent"
                      style={{
                        marginTop: "auto",
                        padding: "7px 10px",
                        fontSize: "0.8rem",
                      }}
                      onClick={() => reserve(l.id)}
                    >
                      Reserve 1
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {isBusiness && (
          <div id="biz-dashboard">
            <BusinessDashboard />
          </div>
        )}

        <Impact />

        <div style={twoCols} id="manage">
          <div>
            {isBusiness && (
              <>
                <PostListing onPosted={() => window.location.reload()} />
                <ConfirmPickup />
              </>
            )}
            {isBuyer && <MyReservations />}
          </div>
          <div id="map">
            <ListingsMap listings={listings} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;