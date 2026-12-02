const express = require('express');
const router = express.Router();
const notificationsController = require('../controllers/notificationsController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, notificationsController.getUserNotifications);
router.put('/read/:id', verifyToken, notificationsController.markAsRead);
router.delete('/:id', verifyToken, notificationsController.deleteNotification);

module.exports = router;
