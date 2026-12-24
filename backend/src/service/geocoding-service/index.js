const NOMINATIM_URL = process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org";

const USER_AGENT = process.env.NOMINATIM_USER_AGENT || "Realista-Demo/1.0 (https://github.com/fgaletic/realista)";

const MAX_PENDING_REQUESTS = 30;
const MAX_CACHE_ENTRIES = 1000;

const REQUEST_INTERVAL = 1000;

const REQUEST_TIMEOUT = 10000;

const normalizeAddress = (address) => {
    if (typeof address !== "string") {
        return "";
    }
    return address
        .split(",")
        .map(part => part.trim())
        .filter(Boolean)
        .join(", ");
};

const buildAddresses = (data) => {
    const address = [
        data.roadName,
        data.roadNumber,
        data.block,
        data.portal,
        data.floor,
        data.door,
        data.urbanization,
        data.district,
        data.location
    ]
            .filter(value => typeof value === "string" && value.trim() !== "")
            .map(value => value.trim())
            .join(", ");

        const publicAddress = [
            data.urbanization,
            data.district,
            data.location
        ]
            .filter(value => typeof value === "string" && value.trim() !== "")
            .map(value => value.trim())
            .join(", ");


    const geocodingAddress = [
        data.roadName,
        data.roadNumber,
        data.urbanization,
        data.district,
        data.location
    ]
        .filter(value => typeof value === "string" && value.trim() !== "")
        .map(value => value.trim())
        .join(", ");

    return { address, publicAddress, geocodingAddress };

    };

const requestCoordinates = async (address) => {
    const url = new URL("/search", NOMINATIM_URL);

    url.searchParams.set("q", address);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");

    const response = await fetch(url, {
        headers: {
            "User-Agent": USER_AGENT,
            "Accept": "application/json"
        },
        redirect: "error",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT)
    });

    if (response.status === 429) {
        const retryAfter = response.headers.get("Retry-After");

        const seconds = Number(retryAfter);

        const retryTime = retryAfter && Number.isFinite(seconds)
            ? Date.now() + seconds * 1000
            : Date.parse(retryAfter);

        blockedUntil = Math.max(
            Date.now() + 60000,
            Number.isFinite(retryTime) ? retryTime : 0
        );

        throw new Error("Nominatim rate limit exceeded");
    }

    if (!response.ok) {
        throw new Error(`Nominatim error: ${response.status}`);
    }

    const results = await response.json();

    if (!Array.isArray(results)) {
        throw new Error("Invalid geocoding response");
    }

    if (results.length === 0) {
        return null;
    }

    const result = results[0];

    if (
        typeof result?.lat !== "string" ||
        typeof result?.lon !== "string" ||
        result.lat.trim() === "" ||
        result.lon.trim() === ""
    ) {
        throw new Error("Invalid geocoding coordinates");
    }

    const lat = Number(result.lat);
    const lng = Number(result.lon);

    if (!Number.isFinite(lat) || !Number.isFinite(lng) ||
        Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        throw new Error("Invalid geocoding coordinates");
    }

    return { lat, lng };
};
const cache = new Map();

const CACHE_TTL = 24 * 60 * 60 * 1000;

const getCachedCoordinates = (address) => {
    const entry = cache.get(address);

    if (!entry) {
        return undefined;
    }

    if (Date.now() >= entry.expiresAt) {
        cache.delete(address);
        return undefined;
    }

    return entry.coordinates;
};

const saveCachedCoordinates = (address, coordinates) => {
    cache.delete(address);

    if (cache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = cache.keys().next().value;
        cache.delete(oldestKey);
    }

    cache.set(address, {
        coordinates,
        expiresAt: Date.now() + CACHE_TTL
    });
};
const queue = [];

let isProcessing = false;

let lastRequestTime = 0;

let blockedUntil = 0;

const wait = (ms) => {
    return new Promise(resolve => setTimeout(resolve, ms));
};

const processQueue = async () => {
    if (isProcessing) {
        return;
    }

    isProcessing = true;

    try {
        while (queue.length > 0) {
            const job = queue.shift();

            try {
                if (Date.now() < blockedUntil) {
                    throw new Error("Geocoding service temporarily unavailable");
                }

                const remaining =
                    lastRequestTime + REQUEST_INTERVAL - Date.now();

                if (remaining > 0) {
                    await wait(remaining);
                }

                lastRequestTime = Date.now();

                const coordinates = await requestCoordinates(job.address);

                saveCachedCoordinates(job.address, coordinates);

                job.resolve(coordinates);

            } catch (error) {
                job.reject(error);
            }
        }
    } finally {
        isProcessing = false;
    }
};
const pendingRequests = new Map();

const geocode = async (address) => {
    const normalizedAddress = normalizeAddress(address);

    if (!normalizedAddress) {
        return null;
    }

    const cached = getCachedCoordinates(normalizedAddress);

    if (cached !== undefined) {
        return cached;
    }

    if (pendingRequests.has(normalizedAddress)) {
        return pendingRequests.get(normalizedAddress);
    }

    if (pendingRequests.size >= MAX_PENDING_REQUESTS) {
        throw new Error("Geocoding service is busy");
    }

    const promise = new Promise((resolve, reject) => {
        queue.push({
            address: normalizedAddress,
            resolve,
            reject
        });
    });

    pendingRequests.set(normalizedAddress, promise);

    void processQueue();

    try {
        return await promise;
    } finally {
        pendingRequests.delete(normalizedAddress);
    }
};
const geocodeWithFallback = async (address, city) => {
    const normalizedAddress = normalizeAddress(address);
    const normalizedCity = normalizeAddress(city);

    if (!normalizedCity) {
        throw new Error("City is required for geocoding");
    }

    if (normalizedAddress && normalizedAddress !== normalizedCity) {
        const coordinates = await geocode(normalizedAddress);

        if (coordinates) {
            return {
                ...coordinates,
                approximate: false
            };
        }
    }

    const cityCoordinates = await geocode(normalizedCity);

    if (!cityCoordinates) {
        throw new Error("City coordinates could not be found");
    }

    return {
        ...cityCoordinates,
        approximate: true
    };
};

const buildLocationData = (realCoordinates, publicCoordinates) => {
    return {

        realLocationApproximate: realCoordinates.approximate,
        publicLocationApproximate: publicCoordinates.approximate,
        realposition: {
            lat: realCoordinates.lat,
            lng: realCoordinates.lng
        },
        publicposition: {
            lat: publicCoordinates.lat,
            lng: publicCoordinates.lng
        },
        mapLocation: {
            type: "Point",
            coordinates: [
                realCoordinates.lng,
                realCoordinates.lat
            ]
        },
        publicMapLocation: {
            type: "Point",
            coordinates: [
                publicCoordinates.lng,
                publicCoordinates.lat
            ]
        }
    };
};


const geocodeRealEstate = async (data) => {
    const { publicAddress, geocodingAddress } = buildAddresses(data);

    const provider = new URL(NOMINATIM_URL);

    const isLocalProvider = [
        "localhost",
        "127.0.0.1",
        "[::1]"
    ].includes(provider.hostname);

    const allowExactAddress =
        process.env.GEOCODING_ALLOW_EXACT_ADDRESS === "true" &&
        isLocalProvider;

    const realCoordinates = await geocodeWithFallback(
        allowExactAddress ? geocodingAddress : publicAddress,
        data.location
    );

    const publicCoordinates = await geocodeWithFallback(
        publicAddress,
        data.location
    );

    const hasStreetAddress =
        typeof data.roadName === "string" &&
        data.roadName.trim() !== "" &&
        typeof data.roadNumber === "string" &&
        data.roadNumber.trim() !== "";

    realCoordinates.approximate =
        realCoordinates.approximate ||
        !allowExactAddress ||
        !hasStreetAddress;

    publicCoordinates.approximate = true;

    return buildLocationData(realCoordinates, publicCoordinates);
};


module.exports = {
    geocode,
    geocodeWithFallback,
    buildLocationData,
    geocodeRealEstate,
    buildAddresses
};