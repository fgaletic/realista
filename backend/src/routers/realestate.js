const express = require('express');
const realestateController = require('../controllers/realestate');
const requireAuth = require("../middleware/requireAuth");

const realestateRouter = express.Router();

realestateRouter.get('/', realestateController.getAll)
realestateRouter.get('/:id', realestateController.getId);
realestateRouter.get('/user/:id', requireAuth, realestateController.getByUserId);
realestateRouter.post('/', requireAuth, realestateController.create);
realestateRouter.patch('/:id', requireAuth, realestateController.update);
realestateRouter.delete('/:id', requireAuth, realestateController.remove);

module.exports = realestateRouter;