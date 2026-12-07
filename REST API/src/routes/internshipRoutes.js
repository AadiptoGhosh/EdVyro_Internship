const express = require('express');
const {
  getAllInternships,
  getInternshipById,
  createInternship,
  updateInternship,
  deleteInternship,
  submitApplication
} = require('../controllers/internshipController');
const { applicationLimiter } = require('../middleware/security');

const router = express.Router();

router.get('/', getAllInternships);
router.get('/:id', getInternshipById);
router.post('/', createInternship);
router.put('/:id', updateInternship);
router.delete('/:id', deleteInternship);
router.post('/:id/applications', applicationLimiter, submitApplication);

module.exports = router;
