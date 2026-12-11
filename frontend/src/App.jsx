import { useCallback, useEffect, useState } from "react";
import api from "./api";
import Auth from "./Auth";
import PostListing from "./PostListing";
import MyReservations from "./MyReservations";
import ConfirmPickup from "./ConfirmPickup";
import BusinessDashboard from "./BusinessDashboard";
import ListingsMap from "./ListingsMap";
import Impact from "./Impact";
import {
  UtensilsCrossed,
  LayoutDashboard,
  PlusCircle,
  PackageCheck,
  Receipt,
  MapPin,
  Leaf,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from "lucide-react";

const POLL_MS = 10000;

const go = (id) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

const twoCols = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(340px, 100%), 1fr))",
  gap: 18,
  alignItems: "stretch", // lets the map grow to match the form's height
  marginBottom: 20,
};

const overlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.5)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1000,
  padding: 16,
};

const modal = {
  background: "#fff",
  color: "#0e3b2e",
  borderRadius: 16,
  padding: 24,
  width: "100%",
  maxWidth: 380,
  boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
};

const input = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid #b9dcc8",
  fontSize: "1rem",
  margin: "6px 0 10px",
  boxSizing: "border-box",
};

const kes = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });

// Accepts 07XXXXXXXX, 01XXXXXXXX, 2547XXXXXXXX, +2541XXXXXXXX
const isValidKenyanPhone = (raw) =>
  /^(?:\+?254|0)[17]\d{8}$/.test(raw.replace(/[\s-]/g, ""));

// Re-renders every minute so "45 min left" counts down without a refresh
function useNow(intervalMs = 60000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

const timeFmt = (d) =>
  d.toLocaleTimeString("en-KE", { hour: "numeric", minute: "2-digit" });

// Turns pickup_start / pickup_end into a short, urgent-when-it-matters line
function pickupInfo(listing, now) {
  const end = listing.pickup_end ? new Date(listing.pickup_end) : null;
  const start = listing.pickup_start ? new Date(listing.pickup_start) : null;
  if (!end || isNaN(end)) return { text: "", urgent: false, over: false };

  const msLeft = end - now;
  if (msLeft <= 0) return { text: "Pickup time has passed", urgent: true, over: true };

  if (start && start > now) {
    const sameDay = start.toDateString() === new Date(now).toDateString();
    return {
      text: `Pickup from ${sameDay ? "" : start.toLocaleDateString("en-KE", { weekday: "short" }) + " "}${timeFmt(start)}`,
      urgent: false,
      over: false,
    };
  }

  const mins = Math.round(msLeft / 60000);
  if (mins < 60) return { text: `Ends in ${mins} min`, urgent: true, over: false };
  const hours = Math.floor(mins / 60);
  if (hours < 24) return { text: `Pick up by ${timeFmt(end)} (${hours}h left)`, urgent: hours < 3, over: false };
  return {
    text: `Pick up by ${end.toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short" })}`,
    urgent: false,
    over: false,
  };
}

function discountPercent(listing) {
  const orig = Number(listing.original_price);
  const now = Number(listing.discounted_price);
  if (!orig || !(now < orig)) return 0;
  return Math.round((1 - now / orig) * 100);
}

// Transparent Overlapping Plates + Sprout Emblem (blends directly into sidebar bg)
function SecondPlateLogo({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ flexShrink: 0, background: "transparent" }}
    >
      <path d="M21.5 14.5A15.5 15.5 0 1 1 39.5 34.5" stroke="#f4b942" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="23.5" cy="31.5" r="15.5" stroke="#ffffff" strokeWidth="3.2" />
      <circle cx="23.5" cy="31.5" r="10.8" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.88" />
      <path d="M23.5 37V30" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      <path d="M23.5 32.2C20.5 32.2 18.7 30.3 18.7 27.6C21.4 27.6 23.5 29.4 23.5 32.2Z" fill="#ffffff" />
      <path d="M23.5 30.2C26.5 30.2 28.3 28.3 28.3 25.6C25.6 25.6 23.5 27.4 23.5 30.2Z" fill="#f4b942" />
    </svg>
  );
}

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
  if (t.includes("apple")) return "/images/apples.png";
  if (t.includes("egg")) return "/images/eggs.png";
  if (t.includes("groceries")) return "/images/veggie.png";

  const categoryFallback = {
    Dairy: "/images/milk.png",
    Bakery: "/images/cupcake.png",
    Produce: "/images/tomatoes.png",
    Snacks: "/images/crisps.png",
    "Prepared Meals": "/images/samosas.png",
  };
  return categoryFallback[listing.category];
};

// Automatically removes outer white/grey/black solid background from veggies.png
function TransparentBagImage({ src, alt, style }) {
  const [cleanSrc, setCleanSrc] = useState(src);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const bgR = data[0];
        const bgG = data[1];
        const bgB = data[2];
        const visited = new Uint8Array(w * h);
        const stack = [];

        const isBg = (idx) => {
          const p = idx * 4;
          if (data[p + 3] < 20) return true;
          const diff =
            Math.abs(data[p] - bgR) + Math.abs(data[p + 1] - bgG) + Math.abs(data[p + 2] - bgB);
          return diff < 75;
        };

        for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
        for (let y = 0; y < h; y++) stack.push(y * w, y * w + (w - 1));

        while (stack.length > 0) {
          const idx = stack.pop();
          if (visited[idx]) continue;
          visited[idx] = 1;
          if (!isBg(idx)) continue;
          data[idx * 4 + 3] = 0;
          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) stack.push(idx - 1);
          if (x < w - 1) stack.push(idx + 1);
          if (y > 0) stack.push(idx - w);
          if (y < h - 1) stack.push(idx + w);
        }

        ctx.putImageData(imgData, 0, 0);
        setCleanSrc(canvas.toDataURL("image/png"));
      } catch {
        setCleanSrc(src);
      }
    };
  }, [src]);

  return (
    <img
      src={cleanSrc}
      alt={alt}
      onError={(e) => {
        e.currentTarget.style.display = "none";
      }}
      style={style}
    />
  );
}

function FoodCard({ listing: l, now, canReserve, reserving, onReserve }) {
  const imgSrc = getFoodImage(l);
  const off = discountPercent(l);
  const qty = Number(l.quantity || 0);
  const pickup = pickupInfo(l, now);
  const soldOut = qty <= 0;
  const unavailable = soldOut || pickup.over;
  const lowStock = qty > 0 && qty <= 3;

  return (
    <article className="food-card-mini" style={{ position: "relative", opacity: unavailable ? 0.6 : 1 }}>
      {off > 0 && (
        <span
          style={{
            position: "absolute",
            top: 6,
            left: 6,
            zIndex: 1,
            background: "#0e3b2e",
            color: "#fff",
            fontSize: "0.7rem",
            fontWeight: 800,
            padding: "2px 7px",
            borderRadius: 999,
          }}
        >
          {off}% off
        </span>
      )}
      {imgSrc && (
        <img
          src={imgSrc}
          alt=""
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      )}
      <div className="food-card-mini-body">
        <h3 title={l.title}>{l.title}</h3>
        <p className="shop" title={`${l.business_name}, ${l.category}`}>
          {l.business_name}
        </p>
        <div className="price-row" style={{ margin: "1px 0", gap: 5 }}>
          <span className="price-new">KES {kes.format(Number(l.discounted_price || 0))}</span>
          {off > 0 && (
            <s style={{ fontSize: "0.7rem" }} aria-label={`was KES ${l.original_price}`}>
              {kes.format(Number(l.original_price))}
            </s>
          )}
        </div>
        <p
          className="meta"
          style={{
            fontSize: "0.72rem",
            margin: "2px 0 0",
            fontWeight: lowStock ? 700 : 400,
            color: lowStock ? "#a8322a" : undefined,
          }}
        >
          {soldOut ? "Sold out" : lowStock ? `Only ${qty} left` : `${qty} left`}
        </p>
        {pickup.text && (
          <p
            className="meta"
            style={{
              fontSize: "0.72rem",
              margin: "1px 0 6px",
              fontWeight: pickup.urgent ? 700 : 400,
              color: pickup.urgent ? "#a8322a" : undefined,
            }}
          >
            {pickup.text}
          </p>
        )}
        {canReserve && (
          <button
            className="btn-reserve"
            disabled={unavailable || reserving}
            aria-label={`Reserve ${l.title} from ${l.business_name}`}
            style={{
              background: unavailable ? "#e5e5e5" : "#f4b942",
              color: unavailable ? "#666" : "#3a2800",
              fontWeight: 700,
              cursor: unavailable || reserving ? "not-allowed" : "pointer",
            }}
            onClick={() => onReserve(l)}
          >
            {reserving ? "Reserving…" : soldOut ? "Sold out" : pickup.over ? "Closed" : "Reserve"}
          </button>
        )}
      </div>
    </article>
  );
}

function App() {
  const [token, setToken] = useState(localStorage.getItem("access"));
  const [role, setRole] = useState("");
  const [username, setUsername] = useState("");
  const [listings, setListings] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeNav, setActiveNav] = useState("listings");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reservingId, setReservingId] = useState(null);
  const now = useNow();

  // Sidebar: "collapsed" = icon-only rail on desktop, "drawerOpen" = slide-in menu on phones
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("sidebarCollapsed") === "1";
    } catch {
      return false;
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem("sidebarCollapsed", c ? "0" : "1");
      } catch {
        /* storage unavailable; still works for this session */
      }
      return !c;
    });
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  // Payment popup state
  const [pay, setPay] = useState(null);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Second Plate";
  }, []);

  const loadListings = useCallback(
    () =>
      api
        .get("/listings/")
        .then((res) => {
          setListings(res.data);
          setError("");
        })
        .catch(() => setError("Couldn’t load listings. Retrying automatically."))
        .finally(() => setLoaded(true)),
    []
  );

  useEffect(() => {
    if (!token) return;
    const tick = () => !document.hidden && loadListings();
    loadListings();
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [token, loadListings]);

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

  // Auto-hide short notices
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    if (!pay || pay.step !== "waiting") return;

    let tries = 0;
    const timer = setInterval(async () => {
      tries += 1;
      try {
        const res = await api.get(`/reservations/pay/status/${pay.reservationId}/`);
        const r = res.data;

        if (r.payment_status === "paid") {
          clearInterval(timer);
          setPay((p) => ({ ...p, step: "done", code: r.pickup_code }));
          return;
        }

        if (r.payment_status === "failed" || r.status === "cancelled") {
          clearInterval(timer);
          setPay((p) => ({
            ...p,
            step: "error",
            message: r.detail || "Payment wasn’t completed. Reserve the item again to retry.",
          }));
          return;
        }
      } catch {
        // ignore one failed check and try again
      }

      if (tries >= 30) {
        clearInterval(timer);
        setPay((p) => ({
          ...p,
          step: "error",
          message:
            "We haven’t received the payment yet. If you paid, check My reservations in a minute.",
        }));
      }
    }, 5000);

    return () => clearInterval(timer);
  }, [pay?.step, pay?.reservationId]);

  // Escape closes the payment popup, except while waiting for M-Pesa
  useEffect(() => {
    if (!pay || pay.step === "waiting") return;
    const onKey = (e) => e.key === "Escape" && closePay();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const reserve = async (listing) => {
    if (reservingId) return;
    setReservingId(listing.id);
    try {
      const res = await api.post("/reservations/", { listing: listing.id, quantity: 1 });
      setPay({
        reservationId: res.data.id,
        title: listing.title,
        amount: listing.discounted_price,
        step: "phone",
        message: "",
      });
    } catch (err) {
      setNotice(err.response?.data?.detail || `Couldn’t reserve ${listing.title}. Try again.`);
    } finally {
      setReservingId(null);
    }
  };

  const startPayment = async (e) => {
    e?.preventDefault();
    if (!isValidKenyanPhone(phone)) {
      setPay((p) => ({ ...p, message: "Enter a Safaricom number like 0712 345 678." }));
      return;
    }
    setBusy(true);
    try {
      const res = await api.post(`/reservations/pay/${pay.reservationId}/`, {
        phone: phone.replace(/[\s-]/g, ""),
      });
      if (res.data.pickup_code) {
        setPay((p) => ({ ...p, step: "done", code: res.data.pickup_code }));
      } else {
        setPay((p) => ({ ...p, step: "waiting", message: "" }));
      }
    } catch (err) {
      setPay((p) => ({
        ...p,
        message: err.response?.data?.detail || "Couldn’t start the M-Pesa payment. Try again.",
      }));
    } finally {
      setBusy(false);
    }
  };

  // Refresh data instead of reloading the whole page
  function closePay() {
    setPay(null);
    setPhone("");
    loadListings();
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(String(pay.code));
      setPay((p) => ({ ...p, copied: true }));
    } catch {
      /* clipboard not available; the code is still visible */
    }
  };

  const logout = () => {
    localStorage.removeItem("access");
    setToken(null);
    setRole("");
    setUsername("");
  };

  const handleNav = (key, targetId) => {
    setActiveNav(key);
    setDrawerOpen(false);
    go(targetId);
  };

  if (!token) return <Auth onLogin={setToken} />;

  const isBusiness = role === "business";
  const isBuyer = role === "buyer" || role === "charity";

  const navItems = [
    { key: "listings", target: "listings", label: "Surplus food", Icon: UtensilsCrossed, show: true },
    { key: "dashboard", target: "biz-dashboard", label: "Dashboard", Icon: LayoutDashboard, show: isBusiness },
    { key: "post", target: "post-listing", label: "Post listing", Icon: PlusCircle, show: isBusiness },
    { key: "pickup", target: "confirm-pickup", label: "Pickup", Icon: PackageCheck, show: isBusiness },
    { key: "reservations", target: "manage", label: "My reservations", Icon: Receipt, show: isBuyer },
    { key: "map", target: "map", label: "Map", Icon: MapPin, show: true },
    { key: "impact", target: "impact-section", label: "Impact", Icon: Leaf, show: true },
  ].filter((i) => i.show);

  const categories = ["All", "Dairy", "Bakery", "Produce", "Snacks", "Prepared Meals"];
  const q = searchQuery.trim().toLowerCase();

  const visibleListings = listings
    .filter((l) => {
      const matchesCategory =
        selectedCategory === "All" ||
        l.category?.toLowerCase() === selectedCategory.toLowerCase();
      const matchesSearch =
        !q ||
        l.title?.toLowerCase().includes(q) ||
        l.business_name?.toLowerCase().includes(q) ||
        l.category?.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    })
    // Available first, then the ones whose pickup ends soonest
    .sort((a, b) => {
      const aOut = Number(a.quantity) <= 0 || new Date(a.pickup_end) < now;
      const bOut = Number(b.quantity) <= 0 || new Date(b.pickup_end) < now;
      if (aOut !== bOut) return aOut ? 1 : -1;
      return new Date(a.pickup_end) - new Date(b.pickup_end);
    });

  return (
    <div className="layout">
      {drawerOpen && (
        <div className="sidebar-backdrop" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
      )}

      <aside
        id="sidebar"
        className={`sidebar${collapsed ? " collapsed" : ""}${drawerOpen ? " open" : ""}`}
      >
        {/* <header> tag avoids index.css div[style*="border"] white card rule */}
        <header className="sidebar-brand">
          <SecondPlateLogo size={36} />
          <span className="brand-text">Second Plate</span>
          <button
            className="drawer-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </header>

        <nav className="nav" aria-label="Main">
          {navItems.map(({ key, target, label, Icon }) => (
            <button
              key={key}
              className={`nav-item ${activeNav === key ? "active" : ""}`}
              aria-current={activeNav === key ? "page" : undefined}
              title={collapsed ? label : undefined}
              aria-label={label}
              onClick={() => handleNav(key, target)}
            >
              <Icon size={20} strokeWidth={2} aria-hidden="true" />
              <span className="nav-label">{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="who">{role}</div>
          <button
            className="nav-item collapse-btn"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : undefined}
          >
            {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            <span className="nav-label">Collapse</span>
          </button>
          <button
            className="btn-ghost logout-btn"
            onClick={logout}
            aria-label="Log out"
            title={collapsed ? "Log out" : undefined}
          >
            <LogOut size={18} aria-hidden="true" />
            <span className="nav-label">Log out</span>
          </button>
        </div>
      </aside>

      <main className="main" id="top">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            marginBottom: 14,
            flexWrap: "wrap",
          }}
        >
          <button
            className="menu-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            aria-controls="sidebar"
          >
            <Menu size={22} />
          </button>
          <input
            type="search"
            aria-label="Search food and businesses"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search food or businesses"
            style={{
              flex: "1 1 220px",
              maxWidth: 420,
              padding: "10px 16px",
              borderRadius: 999,
              border: "1.5px solid #b9dcc8",
              background: "#fff",
              fontSize: "0.92rem",
              margin: 0,
            }}
          />

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#fff",
              padding: "5px 12px 5px 6px",
              borderRadius: 999,
              boxShadow: "0 2px 8px rgba(14, 59, 46, 0.06)",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 26,
                height: 26,
                borderRadius: "50%",
                background: "#2e7d5b",
                color: "#fff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "0.78rem",
                textTransform: "uppercase",
              }}
            >
              {(username || "U")[0]}
            </span>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#0e3b2e" }}>
              {username || "Account"}
            </span>
          </div>
        </div>

        <div
          className="welcome"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            padding: "0 24px 0 28px",
            overflow: "hidden",
            minHeight: 155,
          }}
        >
          <div style={{ padding: "18px 0" }}>
            <h1 style={{ margin: 0, fontSize: "1.65rem" }}>
              Welcome back, <span>{username || (isBusiness ? "Business" : "friend")}</span>
            </h1>
            <p style={{ margin: "6px 0 0", opacity: 0.9 }}>
              {isBusiness
                ? "Post what’s left today and turn it into meals, not waste."
                : "Good food nearby, at a fraction of the price. Reserve before it’s gone."}
            </p>
          </div>

          <TransparentBagImage
            src="/images/veggies.png"
            alt=""
            style={{
              height: 175,
              width: "auto",
              objectFit: "contain",
              flexShrink: 0,
              marginRight: 40,
              transform: "scale(1.22)",
              transformOrigin: "center right",
            }}
          />
        </div>

        <div
          id="listings"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 10,
          }}
        >
          <h2 className="section-title" style={{ margin: 0 }}>
            Available surplus food{loaded ? ` (${visibleListings.length})` : ""}
          </h2>

          <div role="group" aria-label="Filter by category" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {categories.map((cat) => (
              <button
                key={cat}
                aria-pressed={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  borderRadius: 999,
                  padding: "6px 12px",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  background: selectedCategory === cat ? "#2e7d5b" : "#e3f4ea",
                  color: selectedCategory === cat ? "#fff" : "#0e3b2e",
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <p
            role="status"
            style={{ background: "#fde2e0", color: "#a8322a", padding: "8px 14px", borderRadius: 10, fontSize: "0.88rem" }}
          >
            {notice}
          </p>
        )}
        {error && (
          <p role="status" style={{ color: "#a8322a", fontSize: "0.88rem" }}>
            {error}
          </p>
        )}
        {!loaded && <p className="meta">Loading surplus food…</p>}
        {loaded && visibleListings.length === 0 && !error && (
          <div style={{ marginBottom: 20 }}>
            <p className="meta" style={{ margin: "0 0 8px" }}>
              {listings.length === 0
                ? "No surplus food is listed right now. New listings usually appear in the afternoon."
                : "Nothing matches that search or category."}
            </p>
            {(q || selectedCategory !== "All") && (
              <button
                className="btn-ghost"
                style={{ color: "#0e3b2e" }}
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("All");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        <div className="food-grid-compact">
          {visibleListings.map((l) => (
            <FoodCard
              key={l.id}
              listing={l}
              now={now}
              canReserve={isBuyer}
              reserving={reservingId === l.id}
              onReserve={reserve}
            />
          ))}
        </div>

        {isBusiness && (
          <div id="biz-dashboard">
            <BusinessDashboard />
          </div>
        )}

        <div id="impact-section">
          <Impact />
        </div>

        <div style={twoCols} id="manage">
          <div>
            {isBusiness && (
              <>
                <div id="post-listing">
                  <PostListing onPosted={loadListings} />
                </div>
                <div id="confirm-pickup">
                  <ConfirmPickup />
                </div>
              </>
            )}
            {isBuyer && <MyReservations />}
          </div>
          <div id="map">
            <ListingsMap listings={listings} onReserve={isBuyer ? reserve : undefined} />
          </div>
        </div>
      </main>

      {pay && (
        <div style={overlay}>
          <div style={modal} role="dialog" aria-modal="true" aria-labelledby="pay-title">
            {pay.step === "phone" && (
              <form onSubmit={startPayment}>
                <h3 id="pay-title" style={{ marginTop: 0 }}>Pay with M-Pesa</h3>
                <p style={{ margin: "4px 0" }}>
                  {pay.title}, <strong>KES {kes.format(Number(pay.amount || 0))}</strong>
                </p>
                <p className="meta" style={{ fontSize: "0.82rem" }}>
                  We’ll hold this food for 10 minutes while you pay.
                </p>
                <label htmlFor="mpesa-phone" style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                  M-Pesa phone number
                </label>
                <input
                  id="mpesa-phone"
                  style={input}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  autoFocus
                  placeholder="0712 345 678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  aria-invalid={Boolean(pay.message)}
                  aria-describedby="pay-msg"
                />
                <p id="pay-msg" role="status" style={{ color: "#a8322a", fontSize: "0.85rem", minHeight: 18, margin: "0 0 10px" }}>
                  {pay.message}
                </p>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="submit" className="btn-accent" style={{ flex: 1, padding: "10px" }} disabled={busy}>
                    {busy ? "Sending request…" : `Pay KES ${kes.format(Number(pay.amount || 0))}`}
                  </button>
                  <button type="button" className="btn-ghost" style={{ padding: "10px", color: "#0e3b2e" }} onClick={closePay}>
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {pay.step === "waiting" && (
              <>
                <h3 id="pay-title" style={{ marginTop: 0 }}>Check your phone</h3>
                <p>Enter your M-Pesa PIN on your phone to pay KES {kes.format(Number(pay.amount || 0))}.</p>
                <p className="meta" role="status" style={{ fontSize: "0.85rem" }}>
                  Waiting for M-Pesa to confirm. This usually takes under a minute.
                </p>
              </>
            )}

            {pay.step === "done" && (
              <>
                <h3 id="pay-title" style={{ marginTop: 0 }}>Payment confirmed</h3>
                <p>Show this pickup code at the shop:</p>
                <p
                  style={{
                    fontSize: "2rem",
                    fontWeight: 700,
                    letterSpacing: 6,
                    textAlign: "center",
                    margin: "12px 0 6px",
                    color: "#2e7d5b",
                  }}
                >
                  {pay.code}
                </p>
                <p className="meta" style={{ fontSize: "0.82rem", textAlign: "center", margin: "0 0 12px" }}>
                  You can also find it later in My reservations.
                </p>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn-ghost" style={{ flex: 1, padding: "10px", color: "#0e3b2e" }} onClick={copyCode}>
                    {pay.copied ? "Copied" : "Copy code"}
                  </button>
                  <button className="btn-accent" style={{ flex: 1, padding: "10px" }} onClick={closePay}>
                    Done
                  </button>
                </div>
              </>
            )}

            {pay.step === "error" && (
              <>
                <h3 id="pay-title" style={{ marginTop: 0 }}>Payment not confirmed</h3>
                <p>{pay.message}</p>
                <button className="btn-accent" style={{ width: "100%", padding: "10px" }} onClick={closePay}>
                  Close
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;