import { MapContainer, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function LeafletMap({ center, zoom, style, children }) {
    const isValidCenter =
        center &&
        Number.isFinite(center.lat) &&
        Number.isFinite(center.lng) &&
        Math.abs(center.lat) <= 90 &&
        Math.abs(center.lng) <= 180;

    const mapCenter = isValidCenter
        ? [center.lat, center.lng]
        : [39.54671316857557, -3.3729938758247497];

    const mapZoom = isValidCenter ? zoom : 6;
    return (
        <MapContainer
            center={mapCenter}
            zoom={mapZoom}
            style={style}
        >
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {children}
        </MapContainer>
    );
}

export default LeafletMap;