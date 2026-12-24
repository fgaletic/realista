const express = require('express');
const mongoose = require('mongoose');
const RealEstate = require('../mongo/schemas/realestate');
const { geocodeRealEstate, buildAddresses } = require('../service/geocoding-service');


const formatQuery = (queryParams) => {
    if (queryParams === "") return "";

    let query = {};
    if (queryParams.hasOwnProperty("operation")) query.operation = queryParams.operation;
    if (queryParams.hasOwnProperty("location")) query.location = queryParams.location;
    if (queryParams.hasOwnProperty("realEstateType")) query.realEstateType = queryParams.realEstateType;

    if (queryParams.hasOwnProperty("price")) {
        const priceValues = queryParams.price.split(",");
        const priceMin = priceValues[0];
        const priceMax = priceValues[1];
        query.price = { "$gte": priceMin, "$lte": priceMax }
    }

    if (queryParams.hasOwnProperty("state")) {
        const stateValues = queryParams.state.split(",");
        const state = [];
        for (i = 0; i <= stateValues.length - 1; i++) {
            state.push({ "state": stateValues[i] });
        }
        query.$or = state
    }

    if (queryParams.hasOwnProperty("rooms")) query.rooms = { "$gte": Number(queryParams.rooms) }
    if (queryParams.hasOwnProperty("bathrooms")) query.bathrooms = { "$gte": Number(queryParams.bathrooms) }

    return query;
}

const getAll = async (req, res) => {
    try {
        const queryStrings = req.query || {};
        const response = await RealEstate.find(formatQuery(queryStrings));
        if (response) res.status(200).json(response)
        else res.status(400).send()
    } catch (error) {
        console.log("Error in realestate.js getAll():", error.message);
        res.status(500).send(error.message);
    }
}

const getId = async (req, res) => {
    try {
        const response = await RealEstate.findById(req.params.id);
        if (response) res.status(200).json(response)
        else res.status(404).send()
    } catch (error) {
        console.log("Error in realestate.js getId():", error.message);
        res.status(500).send(error.message);
    }
}

const getByUserId = async (req, res) => {
    try {
        if (req.params.id !== req.authenticatedUserId) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const realestates = await RealEstate.find({
            user: req.authenticatedUserId
        });
        if (realestates) res.status(200).json(realestates)
        else res.status(404).send()
    } catch (error) {
        res.status(500).send(error.message);
    }

};


const validatePropertyData = (data) => {
    const requiredTextFields = [
        "realEstateType",
        "realEstateSubtype",
        "operation",
        "shortDescription",
        "location"
    ];

    for (const field of requiredTextFields) {
        if (typeof data[field] !== "string" ||
            data[field].trim() === "") {
            return `${field} is required`;
        }
    }

    const requiredNumberFields = [
        "metersBuilt",
        "price"
    ];

    for (const field of requiredNumberFields) {
        const value = data[field];

        if (
            (typeof value !== "number" &&
                typeof value !== "string") ||
            String(value).trim() === "" ||
            !Number.isFinite(Number(value)) ||
            Number(value) <= 0
        ) {
            return `${field} must be a positive number`;
        }
    }

    const optionalAddressFields = [
        "roadName",
        "roadNumber",
        "block",
        "portal",
        "floor",
        "door",
        "urbanization",
        "district"
    ];

    for (const field of optionalAddressFields) {
        const value = data[field];

        if (
            value !== undefined &&
            value !== null &&
            typeof value !== "string"
        ) {
            return `${field} must be a string`;
        }
    }

    if (!mongoose.isObjectIdOrHexString(data.user)) {
        return "A valid user ID is required";
    }

    return null;
};


const create = async (req, res) => {
    try {
        if (process.env.GEOCODING_ENABLED !== "true") {
            return res.status(503).json({
                message: "Geocoding service is disabled"
            });
        }


        const { address, publicAddress } = buildAddresses(req.body);

        const newRealEstateData = {
            ...req.body,
            user: req.authenticatedUserId,
            address,
            publicAddress
        };


        const validationError = validatePropertyData(newRealEstateData);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const locationData = await geocodeRealEstate(
            newRealEstateData
        );

        const newRealEstate = new RealEstate({
            ...newRealEstateData,
            ...locationData,
            __v: 0
        });

        await newRealEstate.save();

        return res.status(201).json(
            "RealEstate successfully created"
        );

    } catch (error) {
        console.log("Error in realestate.js create():", error.message);
        res.status(500).send(error.message);
    }
};

const update = async (req, res) => {
    try {
        const existingRealEstate = await RealEstate.findById(
            req.params.id
        );

        if (!existingRealEstate) {
            return res.status(404).send();
        }

        if (String(existingRealEstate.user) !== req.authenticatedUserId) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const updateData = { ...req.body };

        const hasInvalidFields = Object.keys(updateData).some(
            field => field.startsWith("$") || field.includes(".")
        );

        if (hasInvalidFields) {
            return res.status(400).json({
                message: "Invalid update fields"
            });
        }


        delete updateData.realposition;
        delete updateData.publicposition;
        delete updateData.mapLocation;
        delete updateData.publicMapLocation;
        delete updateData.address;
        delete updateData.publicAddress;
        delete updateData.realLocationApproximate;
        delete updateData.publicLocationApproximate;
        delete updateData.__v;
        delete updateData.user;
        delete updateData._id;


        const locationFields = [
            "location",
            "roadName",
            "roadNumber",
            "urbanization",
            "district"
        ];

        const privateAddressFields = [
            "block",
            "portal",
            "floor",
            "door"
        ];

        const locationChanged = locationFields.some(field =>
            Object.prototype.hasOwnProperty.call(updateData, field) &&
            updateData[field] !== existingRealEstate[field]
        );

        const privateAddressChanged = privateAddressFields.some(field =>
            Object.prototype.hasOwnProperty.call(updateData, field) &&
            updateData[field] !== existingRealEstate[field]
        );

        const addressChanged = locationChanged || privateAddressChanged;



        const mergedData = {
            ...existingRealEstate.toObject(),
            ...updateData
        };


        const validationError = validatePropertyData(mergedData);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }


        if (addressChanged) {
            const { address, publicAddress } = buildAddresses(mergedData);

            Object.assign(updateData, {
                address,
                publicAddress
            });
        }

        if (locationChanged) {
            if (process.env.GEOCODING_ENABLED !== "true") {
                return res.status(503).json({
                    message: "Geocoding service is disabled"
                });
            }

            const locationData = await geocodeRealEstate(mergedData);

            Object.assign(updateData, locationData);
        }


        const expectedVersion = existingRealEstate.__v ?? null;

        const response = await RealEstate.findOneAndUpdate(
            {
                _id: existingRealEstate._id,
                __v: expectedVersion,
                user: req.authenticatedUserId
            },
            {
                $set: {
                    ...updateData,
                    __v: (expectedVersion ?? 0) + 1
                }
            },
            { returnDocument: "after", upsert: false, runValidators: true }
        );

        if (response) {
            return res.status(200).json(response);
        }

        const stillExists = await RealEstate.findById(
            existingRealEstate._id
        ).select("user");

        if (!stillExists) {
            return res.status(404).send();
        }

        if (String(stillExists.user) !== req.authenticatedUserId) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        return res.status(409).json({
            message: "Property was modified by another request. Reload and try again."
        });

    } catch (error) {
        console.log("Error in realestate.js update():", error.message);
        res.status(500).send(error.message);
    }
};

const remove = async (req, res) => {
    try {
        const response = await RealEstate.findOneAndDelete({
            _id: req.params.id,
            user: req.authenticatedUserId
        });

        if (response) {
            return res.status(201).json(response);
        }

        const stillExists = await RealEstate.exists({
            _id: req.params.id
        });

        if (!stillExists) {
            return res.status(404).send();
        }

        return res.status(403).json({
            message: "Access denied"
        });

    } catch (error) {
        console.log("Error in realestate.js remove():", error.message);
        return res.status(500).send(error.message);
    }
};

module.exports = { getAll, getId, create, update, remove, getByUserId };