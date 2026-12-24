import api from "./apiWrapper";
import { getUserToken } from "./localStorage";

const getAuthConfig = () => {
    const token = getUserToken();

    return token
        ? { headers: { Authorization: `Bearer ${token}` } }
        : {};
};

export const GetRealEstate = (id) => {
    return api.get(`realestates/${id}`)
        .then((res) => res.data)
        .catch((e) => console.log(e));
}

const GetByUserId = (id) => {
    return api.get(`realestates/user/${id}`, getAuthConfig())
        .then(res => res.data);
};

const ListRealState = (query) => {
    let q = "?"
    if (query.operation)
        q += `operation=${query.operation}`
    if (query.location)
        q += `&location=${query.location}`
    if (query.realestatetype)
        q += `&realEstateType=${query.realestatetype}`
    if (query.price)
        q += `&price=${query.price}`
    if (query.states)
        q += `&state=${query.states}`
    if (query.rooms)
        q += `&rooms=${query.rooms}`
    if (query.bathrooms)
        q += `&bathrooms=${query.bathrooms}`

    return api.get(`realestates${q}`)
        .then(res => res.data)
        .catch(e => console.log(e));
}

export const CreateRealEstate = async (data) => {
    const response = await api.post(
        `/realestates`, data, getAuthConfig()
    );
    return response.data;
};

export const UpdateRealEstate = async (id, data) => {
    const response = await api.patch(
        `/realestates/${id}`, data, getAuthConfig()
    );
    return response.data;
};

const GetRealEstateBuyOperations = () => {
    try {
        return api.get(`masterdata/realestate/buyoperations`)
            .then(response => response.data)
            .catch((error) => console.log(error.message));
    } catch(error) {
        console.log("Error in realEstateApi.js:", error.message);
    }
}

const GetRealEstateStates = () => {
    try {
        return api.get(`masterdata/realestate/states`)
            .then(response => response.data)
            .catch((error) => console.log(error.message));
    } catch(error) {
        console.log("Error in realEstateApi.js:", error.message);
    }
}

const GetRealEstateTypes = () => {
    try {
        return api.get(`masterdata/realestate/types`)
            .then(response => response.data)
            .catch((error) => console.log(error.message));
    } catch(error) {
        console.log("Error in realEstateApi.js:", error.message);
    }
}

export default {
    GetByUserId,
    ListRealState,
    GetRealEstateBuyOperations,
    GetRealEstateStates,
    GetRealEstateTypes
};