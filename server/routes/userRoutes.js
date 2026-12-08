import { Router } from 'express';
import {
  changePassword,
  getProfile,
  updateProfile,
} from '../controllers/userController.js';
import { protectCustomer } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  changePasswordValidator,
  updateProfileValidator,
} from '../validators/authValidator.js';

const router = Router();

router.use(protectCustomer);

router.get('/profile', getProfile);
router.patch('/profile', updateProfileValidator, validateRequest, updateProfile);
router.patch('/change-password', changePasswordValidator, validateRequest, changePassword);

export default router;
