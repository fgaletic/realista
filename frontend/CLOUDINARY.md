# Cloudinary configuration

Realista uses Cloudinary to upload and store property images.

## Setup

1. Create a free Cloudinary account.
2. Create an unsigned upload preset named `realista_demo`.
3. Configure the allowed image formats: JPG, JPEG, PNG and WebP.
4. Disable overwriting existing assets.
5. Add the following variables to `frontend/.env`:

```env
REACT_APP_CLOUDINARY_CLOUD_NAME=your_cloud_name
REACT_APP_CLOUDINARY_UPLOAD_PRESET=realista_demo
```

Restart the frontend after changing environment variables.

## Upload behavior

- One HTTP request per new image.
- A fresh FormData instance for each file.
- Existing image URLs are preserved without uploading them again.
- Upload errors interrupt property submission.

## Security

Never expose the Cloudinary API secret in frontend code.

Unsigned upload presets are public and may be abused. Monitor storage and usage limits.

## Testing

- Single JPG upload: passed.
- Multiple JPG uploads: passed.
- One request per new image: verified.
- Existing image URL preservation: passed.
- Upload error detection: passed.

Generated PNG test images were rejected. Further format testing is pending.

End-to-end property publication has not yet been verified.