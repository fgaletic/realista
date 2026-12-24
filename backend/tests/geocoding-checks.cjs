const test = require("node:test");
const assert = require("node:assert/strict");

const servicePath = require.resolve("../src/service/geocoding-service");

const loadService = () => {
    delete require.cache[servicePath];
    return require(servicePath);
};

test("Build private and public addresses", () => {
    const { buildAddresses } = loadService();

    const result = buildAddresses({
        roadName: " Calle Mayor ",
        roadNumber: "25",
        floor: "2",
        door: "1",
        location: "Barcelona"
    });

    assert.equal(
        result.address,
        "Calle Mayor, 25, 2, 1, Barcelona"
    );

    assert.equal(result.publicAddress, "Barcelona");

    assert.equal(
        result.geocodingAddress,
        "Calle Mayor, 25, Barcelona"
    );
});

test("Ignore empty address fields", () => {
    const { buildAddresses } = loadService();

    const result = buildAddresses({
        roadName: "",
        roadNumber: null,
        district: " ",
        location: "Barcelona"
    });

    assert.equal(result.address, "Barcelona");
    assert.equal(result.publicAddress, "Barcelona");
    assert.equal(result.geocodingAddress, "Barcelona");
});

test("Build GeoJSON coordinates in correct order", () => {
    const { buildLocationData } = loadService();

    const result = buildLocationData(
        { lat: 41.4, lng: 2.17, approximate: false },
        { lat: 41.3874, lng: 2.1686, approximate: true }
    );

    assert.deepEqual(
        result.mapLocation.coordinates,
        [2.17, 41.4]
    );

    assert.deepEqual(
        result.publicMapLocation.coordinates,
        [2.1686, 41.3874]
    );

    assert.equal(result.realLocationApproximate, false);
    assert.equal(result.publicLocationApproximate, true);
});
test("Reuse cached coordinates", async (t) => {
    const { geocode } = loadService();

    const fetchMock = t.mock.method(globalThis, "fetch", async () => {
        return new Response(JSON.stringify([
            { lat: "41.3874", lon: "2.1686" }
        ]));
    });

    const first = await geocode("Barcelona");
    const second = await geocode("Barcelona");

    assert.deepEqual(first, second);
    assert.equal(fetchMock.mock.callCount(), 1);
});

test("Share simultaneous requests", async (t) => {
    const { geocode } = loadService();

    const fetchMock = t.mock.method(globalThis, "fetch", async () => {
        return new Response(JSON.stringify([
            { lat: "41.3874", lon: "2.1686" }
        ]));
    });

    const results = await Promise.all([
        geocode("Barcelona"),
        geocode("Barcelona"),
        geocode("Barcelona")
    ]);

    assert.deepEqual(results[0], results[1]);
    assert.deepEqual(results[1], results[2]);
    assert.equal(fetchMock.mock.callCount(), 1);
});

test("Fall back to city coordinates", async (t) => {
    const { geocodeWithFallback } = loadService();

    const fetchMock = t.mock.method(globalThis, "fetch", async (url) => {
        const address = url.searchParams.get("q");

        const results = address === "Barcelona"
            ? [{ lat: "41.3874", lon: "2.1686" }]
            : [];

        return new Response(JSON.stringify(results));
    });

    const result = await geocodeWithFallback(
        "Calle inexistente, Barcelona",
        "Barcelona"
    );

    assert.deepEqual(result, {
        lat: 41.3874,
        lng: 2.1686,
        approximate: true
    });

    assert.equal(fetchMock.mock.callCount(), 2);
});

test("Reject invalid coordinates", async (t) => {
    const { geocode } = loadService();

    t.mock.method(globalThis, "fetch", async () => {
        return new Response(JSON.stringify([
            { lat: null, lon: "" }
        ]));
    });

    await assert.rejects(
        geocode("Barcelona"),
        /Invalid geocoding coordinates/
    );
});

test("Respect provider rate limit", async (t) => {
    const { geocode } = loadService();

    const fetchMock = t.mock.method(globalThis, "fetch", async () => {
        return new Response(null, {
            status: 429,
            headers: { "Retry-After": "120" }
        });
    });

    await assert.rejects(
        geocode("Barcelona"),
        /Nominatim rate limit exceeded/
    );

    await assert.rejects(
        geocode("Rubi"),
        /Geocoding service temporarily unavailable/
    );

    assert.equal(fetchMock.mock.callCount(), 1);
});
test("Limit requests to one per second", async (t) => {
    const { geocode } = loadService();
    const timestamps = [];

    t.mock.method(globalThis, "fetch", async () => {
        timestamps.push(Date.now());

        return new Response(JSON.stringify([
            { lat: "41.3874", lon: "2.1686" }
        ]));
    });

    await Promise.all([
        geocode("Barcelona"),
        geocode("Rubi"),
        geocode("Sabadell")
    ]);

    assert.equal(timestamps.length, 3);
    assert.ok(timestamps[1] - timestamps[0] >= 1000);
    assert.ok(timestamps[2] - timestamps[1] >= 1000);
});

test("Do not send street address to external provider", async (t) => {
    const previousUrl = process.env.NOMINATIM_URL;
    const previousExact = process.env.GEOCODING_ALLOW_EXACT_ADDRESS;

    t.after(() => {
        if (previousUrl === undefined) {
            delete process.env.NOMINATIM_URL;
        } else {
            process.env.NOMINATIM_URL = previousUrl;
        }

        if (previousExact === undefined) {
            delete process.env.GEOCODING_ALLOW_EXACT_ADDRESS;
        } else {
            process.env.GEOCODING_ALLOW_EXACT_ADDRESS = previousExact;
        }
    });

    process.env.NOMINATIM_URL = "https://nominatim.example";
    process.env.GEOCODING_ALLOW_EXACT_ADDRESS = "true";

    const { geocodeRealEstate } = loadService();

    const fetchMock = t.mock.method(globalThis, "fetch", async (url, options) => {
        assert.equal(url.searchParams.get("q"), "Barcelona");
        assert.equal(options.redirect, "error");

        return new Response(JSON.stringify([
            { lat: "41.3874", lon: "2.1686" }
        ]));
    });

    const result = await geocodeRealEstate({
        roadName: "Calle Mayor",
        roadNumber: "25",
        location: "Barcelona"
    });

    assert.equal(result.realLocationApproximate, true);
    assert.equal(result.publicLocationApproximate, true);
    assert.equal(fetchMock.mock.callCount(), 1);
});

test("Continue processing after provider error", async (t) => {
    const { geocode } = loadService();
    let calls = 0;

    t.mock.method(globalThis, "fetch", async () => {
        calls++;

        if (calls === 1) {
            return new Response(null, { status: 500 });
        }

        return new Response(JSON.stringify([
            { lat: "41.3874", lon: "2.1686" }
        ]));
    });

    const results = await Promise.allSettled([
        geocode("Barcelona"),
        geocode("Rubi")
    ]);

    assert.equal(results[0].status, "rejected");
    assert.equal(results[1].status, "fulfilled");
    assert.equal(calls, 2);
});