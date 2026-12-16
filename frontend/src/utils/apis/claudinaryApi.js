const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
const uploadPreset = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET;

const uploadFiles = async (images) => {
    const uploadImages = [];

    if (!images.length) {
        return uploadImages;
    }

    if (!cloudName || !uploadPreset) {
        throw new Error("Cloudinary configuration is missing");
    }

    const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

    for (let i = 0; i < images.length; i++) {

        if (typeof images[i] === "string") {
            uploadImages.push(images[i]);
            continue;
        }

        const formData = new FormData();

        formData.append("file", images[i]);
        formData.append("upload_preset", uploadPreset);

        const response = await fetch(url, {
            method: "POST",
            body: formData
        });

        const responseJSON = await response.json();

        if (!response.ok || !responseJSON.secure_url) {
            throw new Error(
                responseJSON.error?.message || "Image upload failed"
            );
        }

        uploadImages.push(responseJSON.secure_url);
    }

    return uploadImages;
};

export default { uploadFiles };