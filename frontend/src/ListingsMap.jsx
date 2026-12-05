import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

function ResizeMap() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 200);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

function ListingsMap({ listings = [] }) {
  const validListings = listings.filter(
    (l) => typeof l.lat === "number" && typeof l.lng === "number"
  );

  const center =
    validListings.length > 0
      ? [validListings[0].lat, validListings[0].lng]
      : [-1.2921, 36.8219];

  return (
    <div className="card">
      <h4>Nearby Charities</h4>
      <div style={{ height: 300, borderRadius: 16, overflow: "hidden" }}>
        <MapContainer
          center={center}
          zoom={12}
          scrollWheelZoom={false}
          style={{ height: "100%", width: "100%" }}
        >
          <ResizeMap />
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {validListings.map((l) => (
            <Marker key={l.id} position={[l.lat, l.lng]}>
              <Popup>
                <b>{l.title}</b>
                <br />
                {l.business_name}
                <br />
                KES {l.discounted_price} · {l.quantity} left
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

export default ListingsMap;