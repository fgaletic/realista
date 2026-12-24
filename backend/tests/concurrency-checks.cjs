const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const mongoose = require("mongoose");

const geocoding = require("../src/service/geocoding-service");
const RealEstate = require("../src/mongo/schemas/realestate");

const authenticatedUserId =
    new mongoose.Types.ObjectId().toString();

process.env.GEOCODING_ENABLED = "true";

let notifyFirstRequest;
let releaseFirstRequest;

const firstRequestStarted = new Promise(resolve => {
    notifyFirstRequest = resolve;
});

const firstRequestCanContinue = new Promise(resolve => {
    releaseFirstRequest = resolve;
});

// Mock geocoding with a controlled delay.
geocoding.geocodeRealEstate = async (data) => {
    if (data.roadName === "Calle A") {
        notifyFirstRequest();
        await firstRequestCanContinue;
    }

    return geocoding.buildLocationData(
        {
            lat: data.roadName === "Calle A" ? 41.5 : 41.4,
            lng: 2 + Number(data.roadNumber) / 100,
            approximate: false
        },
        {
            lat: 41.3874,
            lng: 2.1686,
            approximate: true
        }
    );
};

const { create, update } = require("../src/controllers/realestate");

const createResponse = () => ({
    statusCode: 200,
    body: undefined,

    status(code) {
        this.statusCode = code;
        return this;
    },

    json(body) {
        this.body = body;
        return this;
    },

    send(body) {
        this.body = body;
        return this;
    }
});

const updateProperty = async (id, body) => {
    const res = createResponse();

    await update(
        { params: { id }, body, authenticatedUserId },
        res
    );

    return res;
};

test("Reject concurrent stale property updates", { timeout: 20000 }, async () => {

    const dbName = "realista_test_114_" +
        randomUUID().replace(/-/g, "");

    await mongoose.connect("mongodb://127.0.0.1:27017", {
        dbName,
        serverSelectionTimeoutMS: 5000,
        autoIndex: false
    });

    try {
        const createRes = createResponse();

        await create({
            authenticatedUserId,
            body: {
                realEstateType: "Vivienda",
                realEstateSubtype: "Piso",
                operation: "Comprar",
                shortDescription: "Concurrency test",
                location: "Barcelona",
                roadName: "Calle Original",
                roadNumber: "10",
                metersBuilt: 85,
                price: 250000,
                user: new mongoose.Types.ObjectId().toString(),
                __v: 999
            }
        }, createRes);

        assert.equal(createRes.statusCode, 201);

        const original = await RealEstate.findOne({
            shortDescription: "Concurrency test"
        });

        assert.ok(original);
        assert.equal(original.__v, 0);

        // First request: change the street.
        const first = updateProperty(original.id, {
            roadName: "Calle A"
        });

        try {
            await Promise.race([
                firstRequestStarted,
                first.then(() => {
                    throw new Error("First request finished too early");
                })
            ]);

            // Second request: change the street number.
            const second = await updateProperty(original.id, {
                roadNumber: "25",
                __v: 999
            });

            assert.equal(second.statusCode, 200);
            assert.equal(second.body.__v, 1);

        } finally {
            releaseFirstRequest();
            await first;
        }

        const staleResponse = await first;

        assert.equal(staleResponse.statusCode, 409);

        // Verify the actual stored document.
        const saved = await RealEstate.findById(original.id).lean();

        assert.equal(saved.roadName, "Calle Original");
        assert.equal(saved.roadNumber, "25");
        assert.equal(saved.address, "Calle Original, 25, Barcelona");
        assert.equal(saved.publicAddress, "Barcelona");
        assert.equal(saved.__v, 1);

        assert.deepEqual(saved.realposition, {
            lat: 41.4,
            lng: 2.25
        });

        assert.deepEqual(saved.mapLocation.coordinates, [
            2.25,
            41.4
        ]);

        // Verify compatibility with older documents without a version.
        await RealEstate.collection.updateOne(
            { _id: original._id },
            { $unset: { __v: "" } }
        );

        const legacy = await updateProperty(original.id, {
            price: 260000
        });

        assert.equal(legacy.statusCode, 200);
        assert.equal(legacy.body.__v, 1);
        assert.equal(legacy.body.price, 260000);

    } finally {
        try {
            if (mongoose.connection.name === dbName) {
                await mongoose.connection.dropDatabase();
            }
        } finally {
            await mongoose.disconnect();
        }
    }
});