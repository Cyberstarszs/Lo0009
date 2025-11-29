
const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authMiddleware } = require('../controllers/authController');

router.post('/', authMiddleware, bookingController.createBooking);
router.get('/', authMiddleware, bookingController.getMyBookings);
router.get('/:id', authMiddleware, bookingController.getBookingDetail);
// router.put('/:id/cancel', authMiddleware, bookingController.cancelBooking); // optional

module.exports = router;
