
import { Marker, Popup } from "react-leaflet";
import L from "leaflet";

import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import imageBathrooms from "../../assets/bano.svg";
import imageM2 from "../../assets/m2.svg";
import imageRooms from "../../assets/cama.svg";

const propertyIcon = L.icon({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIcon2x,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

function LeafletMarker({ realestate }) {
    const position = realestate.publicposition;

    if (!position ||
        !Number.isFinite(position.lat) ||
        !Number.isFinite(position.lng) ||
        Math.abs(position.lat) > 90 ||
        Math.abs(position.lng) > 180) {
        return null;
    }

    return (
        <Marker
            position={[position.lat, position.lng]}
            icon={propertyIcon}
        >
            <Popup maxWidth={300}>
                <a
                    href={`/realestates/${realestate._id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ textDecoration: "none" }}
                >
                    {realestate.images?.[0] && (
                        <img
                            src={realestate.images[0]}
                            alt="Imagen inmueble"
                            style={{
                                width: "100%",
                                height: "170px",
                                objectFit: "cover"
                            }}
                        />
                    )}

                    <h3>
                        {realestate.publicAddress || realestate.location}
                    </h3>

                </a>

                <h3>{realestate.price?.toLocaleString("es-ES")} €</h3>

                <div style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    flexWrap: "wrap"
                }}>
                    <img src={imageRooms} width="24" alt="Habitaciones" />
                    <span>{realestate.rooms} hab.</span>

                    <img src={imageBathrooms} width="24" alt="Baños" />
                    <span>{realestate.bathrooms} baños</span>

                    <img src={imageM2} width="24" alt="Superficie" />
                    <span>{realestate.metersBuilt} m²</span>
                </div>

                <p>{realestate.shortDescription}</p>
                <strong>{realestate.state?.replace("-", " ")}</strong>

                <p style={{ fontSize: "12px", color: "#666" }}>
                    La ubicación mostrada en el mapa es aproximada.
                </p>

            </Popup>
        </Marker>
    );
}

export default LeafletMarker;
