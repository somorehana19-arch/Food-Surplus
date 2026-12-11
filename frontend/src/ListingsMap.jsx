import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const NAIROBI_CENTER = [-1.2864, 36.8172];

// Round green circle pin with white fork & knife SVG (no API key or external images needed)
const foodPin = L.divIcon({
  className: "food-pin",
  html: `
    <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="14" fill="#238653" stroke="#ffffff" stroke-width="2.5"/>
      <g fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M11 8.5v4.5a2.2 2.2 0 0 0 4.4 0V8.5"/>
        <path d="M13.2 8.5v15"/>
        <path d="M21 18V8.5a3.5 3.5 0 0 0-3.5 3.5v4.5c0 .8.6 1.5 1.5 1.5h2Zm0 0v5.5"/>
      </g>
    </svg>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16],
});

// Checks if coordinates fall inside the greater Nairobi metropolitan area
const isWithinNairobi = (lat, lng) =>
  lat >= -1.46 && lat <= -1.14 && lng >= 36.64 && lng <= 37.06;

const toNairobiPoint = (l) => {
  let lat = Number(l.lat);
  let lng = Number(l.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat === 0 && lng === 0) return null;
  if (Math.abs(lat) > 30 && Math.abs(lng) <= 30) [lat, lng] = [lng, lat];
  if (!isWithinNairobi(lat, lng)) return null;
  return [lat, lng];
};

// Fallback Nairobi neighborhood spots if listings don't have Nairobi lat/lng saved yet
const NAIROBI_SPOTS = [
  [-1.2684, 36.8111], // Westlands
  [-1.2921, 36.7820], // Kilimani
  [-1.2833, 36.8219], // Nairobi CBD
  [-1.3090, 36.8155], // Madaraka / Nairobi West
  [-1.2742, 36.8548], // Pangani
];

const discountOf = (l) => {
  const oldP = Number(l.original_price);
  const newP = Number(l.discounted_price);
  if (!oldP || !newP || newP >= oldP) return 0;
  return Math.round(((oldP - newP) / oldP) * 100);
};

function MapHelper({ pointsKey, userPos }) {
  const map = useMap();

  useEffect(() => {
    const resize = () => map.invalidateSize();
    const observer = new ResizeObserver(resize);
    observer.observe(map.getContainer());
    const timer = setTimeout(resize, 350);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [map]);

  useEffect(() => {
    const points = JSON.parse(pointsKey);
    if (points.length === 1) {
      map.setView(points[0], 13);
    } else if (points.length > 1) {
      map.fitBounds(points, { padding: [28, 28], maxZoom: 13 });
    } else {
      map.setView(NAIROBI_CENTER, 12);
    }
  }, [map, pointsKey]);

  useEffect(() => {
    if (userPos) map.flyTo(userPos, 14, { duration: 0.8 });
  }, [map, userPos]);

  return null;
}

const styles = `
  .nairobi-map-card {
    background: #ffffff;
    border-radius: 18px;
    padding: 14px 16px;
    box-shadow: 0 4px 16px rgba(14, 59, 46, 0.08);
    margin-bottom: 18px;
  }

  .nairobi-map-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
  }

  .nairobi-title-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }

  .nairobi-pin-badge {
    color: #238653;
    margin-top: 2px;
    flex-shrink: 0;
  }

  .nairobi-map-header h3 {
    font-size: 0.98rem;
    color: #0e3b2e;
    margin: 0;
    font-weight: 700;
    line-height: 1.2;
  }

  .nairobi-map-header p {
    color: #6b8578;
    font-size: 0.72rem;
    margin: 2px 0 0;
  }

  .fm-locate {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: 1px solid #cce7d8;
    color: #174d38;
    background: #eef8f2;
    border-radius: 10px;
    padding: 5px 10px;
    font-weight: 600;
    font-size: 0.72rem;
    cursor: pointer;
    white-space: nowrap;
  }
  .fm-locate:hover { background: #dff2e7; }
  .fm-locate:disabled { opacity: 0.6; cursor: default; }
  .fm-locate-error { color: #a8322a; font-size: 0.7rem; margin-top: 3px; text-align: right; }

  .nairobi-map-wrapper {
    height: 175px;
    position: relative;
    overflow: hidden;
    border-radius: 14px;
    border: 1px solid #e4efe8;
    background: #f3f7f4;
  }

  .listing-map {
    width: 100%;
    height: 100%;
    z-index: 1;
  }

  .listing-map .leaflet-tile-pane {
    filter: saturate(0.45) brightness(1.06) contrast(0.95);
  }

  .food-pin { background: none !important; border: none !important; }
  .food-pin svg { filter: drop-shadow(0 2px 5px rgba(0,0,0,0.22)); transition: transform 0.15s; }
  .food-pin:hover svg { transform: scale(1.12); }

  .leaflet-control-attribution { font-size: 9px !important; opacity: 0.7; }
  .leaflet-popup-content-wrapper { border-radius: 12px; box-shadow: 0 6px 20px rgba(0,0,0,0.14); }
  .leaflet-popup-content { margin: 9px 12px; }

  .fm-popup { min-width: 155px; font-family: inherit; color: #0e3b2e; }
  .fm-popup strong { display: block; font-size: 0.86rem; margin-bottom: 1px; }
  .fm-popup .fm-shop { color: #5d7a6c; font-size: 0.72rem; margin: 0 0 5px; }
  .fm-popup .fm-row { display: flex; align-items: center; gap: 6px; margin-bottom: 3px; }
  .fm-popup .fm-price { font-weight: 700; color: #1f7a4f; font-size: 0.88rem; }
  .fm-popup .fm-old { color: #9aa9a1; font-size: 0.72rem; text-decoration: line-through; }
  .fm-popup .fm-off {
    background: #e3f4ea; color: #1f7a4f; font-size: 0.65rem; font-weight: 700;
    border-radius: 999px; padding: 1px 6px;
  }
  .fm-popup .fm-left { color: #5d7a6c; font-size: 0.7rem; }
  .fm-popup .fm-reserve {
    margin-top: 7px; width: 100%; border: none; border-radius: 7px;
    background: #f4b942; color: #3a2800; font-weight: 700; font-size: 0.74rem;
    padding: 5px 8px; cursor: pointer;
  }
  .fm-popup .fm-reserve:hover { background: #ffd36e; }
`;

function ListingsMap({ listings = [], onReserve }) {
  const [userPos, setUserPos] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");

  const pins = useMemo(() => {
    return listings.slice(0, 8).map((l, idx) => {
      const exactPoint = toNairobiPoint(l);
      return {
        listing: l,
        point: exactPoint || NAIROBI_SPOTS[idx % NAIROBI_SPOTS.length],
      };
    });
  }, [listings]);

  const pointsKey = JSON.stringify(pins.map((x) => x.point));

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setLocError("Your browser can't share location.");
      return;
    }
    setLocating(true);
    setLocError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos([pos.coords.latitude, pos.coords.longitude]);
        setLocating(false);
      },
      () => {
        setLocError("Location permission was blocked.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <section className="nairobi-map-card" id="map">
      <style>{styles}</style>

      <div className="nairobi-map-header">
        <div className="nairobi-title-row">
          <svg
            className="nairobi-pin-badge"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z" />
          </svg>
          <div>
            <h3>Food around you</h3>
            <p>Discover available listings near your location.</p>
          </div>
        </div>

        <div>
          <button className="fm-locate" onClick={useMyLocation} disabled={locating}>
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            </svg>
            {locating ? "Locating..." : "Use My Location"}
          </button>
          {locError && <div className="fm-locate-error">{locError}</div>}
        </div>
      </div>

      <div className="nairobi-map-wrapper">
        <MapContainer
          center={NAIROBI_CENTER}
          zoom={12}
          scrollWheelZoom={false}
          className="listing-map"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapHelper pointsKey={pointsKey} userPos={userPos} />

          {userPos && (
            <CircleMarker
              center={userPos}
              radius={7}
              pathOptions={{
                color: "#ffffff",
                weight: 2.5,
                fillColor: "#238653",
                fillOpacity: 1,
              }}
            >
              <Popup>You are here</Popup>
            </CircleMarker>
          )}

          {pins.map(({ listing, point }) => {
            const off = discountOf(listing);
            return (
              <Marker key={listing.id} position={point} icon={foodPin}>
                <Popup>
                  <div className="fm-popup">
                    <strong>{listing.title}</strong>
                    <p className="fm-shop">{listing.business_name}</p>
                    <div className="fm-row">
                      <span className="fm-price">KSh {listing.discounted_price}</span>
                      {off > 0 && <span className="fm-old">KSh {listing.original_price}</span>}
                      {off > 0 && <span className="fm-off">{off}% OFF</span>}
                    </div>
                    <div className="fm-left">{listing.quantity} left</div>
                    {onReserve && listing.quantity > 0 && (
                      <button className="fm-reserve" onClick={() => onReserve(listing)}>
                        Reserve Now
                      </button>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </section>
  );
}

export default ListingsMap;