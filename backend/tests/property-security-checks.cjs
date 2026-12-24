const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID, randomBytes } = require("node:crypto");
const mongoose = require("mongoose");
const express = require("express");
const jwt = require("jsonwebtoken");

// Temporary credentials, used only inside this test.
const testSecret = randomBytes(32).toString("hex");

process.env.JWT_SECRET = testSecret;
process.env.JWT_EXPIRES_IN = "1h";
process.env.GEOCODING_ENABLED = "true";

const geocoding = require("../src/service/geocoding-service");

let geocodingCalls = 0;

// Never contact an external geocoding provider.
geocoding.geocodeRealEstate = async () => {
    geocodingCalls++;

    return geocoding.buildLocationData(
        { lat: 41.4, lng: 2.17, approximate: true },
        { lat: 41.4, lng: 2.17, approximate: true }
    );
};

const { createAccessToken } = require("../src/security/jwToken");
const realestateRouter = require("../src/routers/realestate");
const RealEstate = require("../src/mongo/schemas/realestate");
const User = require("../src/mongo/schemas/users");

test("Enforce authentication and property ownership", { timeout: 30000 }, async () => {

    const dbName = "realista_test_128_" +
        randomUUID().replace(/-/g, "");

    let server;

    try {
        await mongoose.connect("mongodb://127.0.0.1:27017", {
            dbName,
            serverSelectionTimeoutMS: 5000,
            autoIndex: false
        });

        const userA = new mongoose.Types.ObjectId();
        const userB = new mongoose.Types.ObjectId();

        const idA = userA.toString();
        const idB = userB.toString();

        await User.collection.insertMany([
            {
                _id: userA,
                name: "Test User A",
                email: "user-a@example.invalid"
            },
            {
                _id: userB,
                name: "Test User B",
                email: "user-b@example.invalid"
            }
        ]);

        // Check that generating tokens does not log the secret.
        const logged = [];
        const originalLog = console.log;

        let tokenA;
        let tokenB;

        try {
            console.log = (...args) => logged.push(args);

            tokenA = createAccessToken({ id: idA });
            tokenB = createAccessToken({ id: idB });

        } finally {
            console.log = originalLog;
        }

        assert.equal(
            logged.flat().some(value =>
                typeof value === "string" &&
                value.includes(testSecret)
            ),
            false
        );

        const app = express();

        app.use(express.json());
        app.use("/realestates", realestateRouter);

        server = await new Promise((resolve, reject) => {
            const listener = app.listen(
                0,
                "127.0.0.1",
                () => resolve(listener)
            );

            listener.once("error", reject);
        });

        const baseURL =
            `http://127.0.0.1:${server.address().port}`;

        const request = async (method, path, token, body) => {
            const headers = {};

            if (token) {
                headers.Authorization = `Bearer ${token}`;
            }

            if (body !== undefined) {
                headers["Content-Type"] = "application/json";
            }

            const response = await fetch(baseURL + path, {
                method,
                headers,
                body: body === undefined
                    ? undefined
                    : JSON.stringify(body),
                signal: AbortSignal.timeout(5000)
            });

            const text = await response.text();

            let data;

            try {
                data = JSON.parse(text);
            } catch {
                data = text;
            }

            return {
                status: response.status,
                data
            };
        };

        const propertyData = {
            realEstateType: "Vivienda",
            realEstateSubtype: "Piso",
            operation: "Comprar",
            shortDescription: "Security test A",
            location: "Barcelona",
            roadName: "Calle de prueba",
            roadNumber: "10",
            metersBuilt: 85,
            price: 250000,
            user: idB
        };

        // Unauthenticated users cannot create properties.
        const anonymous = await request(
            "POST", "/realestates", null, propertyData
        );

        assert.equal(anonymous.status, 401);
        assert.equal(geocodingCalls, 0);

        // Invalid, expired and unknown-user tokens are rejected.
        const expiredToken = jwt.sign(
            { id: idA },
            testSecret,
            { expiresIn: -1, algorithm: "HS256" }
        );

        const unknownUserToken = createAccessToken({
            id: new mongoose.Types.ObjectId().toString()
        });

        for (const token of [
            "invalid-token",
            expiredToken,
            unknownUserToken
        ]) {
            const result = await request(
                "POST", "/realestates", token, propertyData
            );

            assert.equal(result.status, 401);
        }

        // User A creates a property, attempting to assign it to B.
        const createdA = await request(
            "POST", "/realestates", tokenA, propertyData
        );

        assert.equal(createdA.status, 201);

        const listingA = await RealEstate.findOne({
            shortDescription: "Security test A"
        }).lean();

        assert.ok(listingA);
        assert.equal(String(listingA.user), idA);

        // User B creates their own property.
        const createdB = await request(
            "POST", "/realestates", tokenB,
            {
                ...propertyData,
                shortDescription: "Security test B",
                user: idA
            }
        );

        assert.equal(createdB.status, 201);

        const listingB = await RealEstate.findOne({
            shortDescription: "Security test B"
        }).lean();

        assert.ok(listingB);
        assert.equal(String(listingB.user), idB);

        const pathA = `/realestates/${listingA._id}`;

        // Public listings and details remain accessible.
        assert.equal(
            (await request("GET", "/realestates")).status,
            200
        );

        assert.equal(
            (await request("GET", pathA)).status,
            200
        );

        // Only the owner can access their personal listing endpoint.
        const myListings = `/realestates/user/${idA}`;

        assert.equal(
            (await request("GET", myListings)).status,
            401
        );

        assert.equal(
            (await request("GET", myListings, tokenB)).status,
            403
        );

        const ownListings = await request(
            "GET", myListings, tokenA
        );

        assert.equal(ownListings.status, 200);
        assert.equal(ownListings.data.length, 1);

        // Anonymous modification is rejected.
        assert.equal(
            (await request("PATCH", pathA, null, {
                price: 300000
            })).status,
            401
        );

        // User B cannot change A's property.
        assert.equal(
            (await request("PATCH", pathA, tokenB, {
                price: 300000
            })).status,
            403
        );

        const unchanged = await RealEstate.findById(
            listingA._id
        ).lean();

        assert.equal(unchanged.price, 250000);

        // User A can update their own property, but not its owner.
        const updated = await request(
            "PATCH", pathA, tokenA,
            {
                price: 260000,
                user: idB,
                _id: listingB._id.toString(),
                __v: 999
            }
        );

        assert.equal(updated.status, 200);
        assert.equal(updated.data.price, 260000);
        assert.equal(updated.data.user, idA);
        assert.equal(updated.data._id, listingA._id.toString());
        assert.equal(updated.data.__v, 1);

        // Anonymous and unauthorised deletions are rejected.
        assert.equal(
            (await request("DELETE", pathA)).status,
            401
        );

        assert.equal(
            (await request("DELETE", pathA, tokenB)).status,
            403
        );

        assert.ok(await RealEstate.findById(listingA._id));

        // The real owner can delete their own property.
        assert.equal(
            (await request("DELETE", pathA, tokenA)).status,
            201
        );

        assert.equal(
            await RealEstate.findById(listingA._id),
            null
        );

        assert.equal(
            (await request("GET", pathA)).status,
            404
        );

        // The other user's property is unaffected.
        assert.ok(await RealEstate.findById(listingB._id));

        assert.equal(geocodingCalls, 2);

    } finally {
        if (server) {
            await new Promise(resolve => server.close(resolve));
        }

        try {
            if (mongoose.connection.name === dbName) {
                await mongoose.connection.dropDatabase();
            }
        } finally {
            await mongoose.disconnect();
        }
    }
});