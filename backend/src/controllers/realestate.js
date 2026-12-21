const express = require('express');
const RealEstate = require('../mongo/schemas/realestate');
const { geocodeRealEstate } = require('../service/geocoding-service');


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
        const userId = req.params.id;
        const realestates = await RealEstate.find({ user: userId }).populate("user");
        if (realestates) res.status(200).json(realestates)
        else res.status(404).send()
    } catch (error) {
        res.status(500).send(error.message);
    }

};

const create = async (req, res) => {
    try {
        if (process.env.GEOCODING_ENABLED !== "true") {
            return res.status(503).json({
                message: "Geocoding service is disabled"
            });
        }

        const newRealEstateData = req.body;

        const locationData = await geocodeRealEstate(
            newRealEstateData
        );

        const newRealEstate = new RealEstate({
            ...newRealEstateData,
            ...locationData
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

        const updateData = { ...req.body };

        delete updateData.realposition;
        delete updateData.publicposition;
        delete updateData.mapLocation;
        delete updateData.publicMapLocation;

        const locationFields = [
            "address",
            "publicAddress",
            "location",
            "roadName",
            "roadNumber",
            "urbanization",
            "district"
        ];

        const locationChanged = locationFields.some(field =>
            Object.prototype.hasOwnProperty.call(updateData, field) &&
            updateData[field] !== existingRealEstate[field]
        );

        if (locationChanged) {
            if (process.env.GEOCODING_ENABLED !== "true") {
                return res.status(503).json({
                    message: "Geocoding service is disabled"
                });
            }

            const mergedData = {
                ...existingRealEstate.toObject(),
                ...updateData
            };

            const locationData = await geocodeRealEstate(mergedData);

            Object.assign(updateData, locationData);
        }

        const response = await RealEstate.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, upsert: false, runValidators: true }
        );

        if (response) {
            return res.status(200).json(response);
        }

        return res.status(404).send();

    } catch (error) {
        console.log("Error in realestate.js update():", error.message);
        res.status(500).send(error.message);
    }
};

const remove = async (req, res) => {
    try {
        const response = await RealEstate.findByIdAndDelete(req.params.id);
        if (response) res.status(201).json(response)
        else res.status(404).send()
    } catch (error) {
        console.log("Error in realestate.js remove():", error.message);
        res.status(500).send(error.message);
    }
}

module.exports = { getAll, getId, create, update, remove, getByUserId };