const express = require('express');
const {
  getAdminListings,
  approveListing,
  removeListing,
  getAdminUsers,
  toggleBlockUser,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/listings', getAdminListings);
router.patch('/listings/:id/approve', approveListing);
router.patch('/listings/:id/remove', removeListing);
router.get('/users', getAdminUsers);
router.patch('/users/:id/block', toggleBlockUser);

module.exports = router;
