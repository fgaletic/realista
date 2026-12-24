const mongoose = require("mongoose");
const User = require("../mongo/schemas/users");
const { verifyAccessToken } = require("../security/jwToken");

const requireAuth = async (req, res, next) => {
    const authorization = req.get("Authorization");

    const match = typeof authorization === "string"
        ? authorization.match(/^Bearer\s+(\S+)$/i)
        : null;

    if (!match) {
        return res.status(401).json({
            message: "Authentication required"
        });
    }

    const payload = verifyAccessToken(match[1]);

    if (
        !payload ||
        typeof payload.id !== "string" ||
        !mongoose.isObjectIdOrHexString(payload.id) ||
        typeof payload.exp !== "number"
    ) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }

    try {
        const user = await User.exists({
            _id: payload.id
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid user"
            });
        }

        req.authenticatedUserId = user._id.toString();

        next();

    } catch (error) {
        return res.status(500).json({
            message: "Authentication service error"
        });
    }
};

module.exports = requireAuth;