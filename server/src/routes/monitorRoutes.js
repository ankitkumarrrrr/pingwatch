const router = require('express').Router();
const { body, param } = require('express-validator');
const {
  createMonitor, getMonitors, getMonitor, updateMonitor, deleteMonitor,
} = require('../controllers/monitorController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const idRule = param('id').isMongoId().withMessage('Invalid monitor ID');
const nameRule = body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters');
const urlRule = body('url')
  .trim()
  .isURL({ protocols: ['http', 'https'], require_protocol: true })
  .withMessage('A valid http(s) URL is required');
const intervalRule = body('intervalMinutes')
  .isIn([1, 5, 10])
  .withMessage('Interval must be 1, 5 or 10 minutes')
  .toInt();

router.use(protect); // every monitor route needs a logged-in user

router.route('/')
  .get(getMonitors)
  .post([nameRule, urlRule, intervalRule.optional()], validate, createMonitor);

router.route('/:id')
  .get([idRule], validate, getMonitor)
  .put(
    [
      idRule,
      nameRule.optional(),
      urlRule.optional(),
      intervalRule.optional(),
      body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
    ],
    validate,
    updateMonitor
  )
  .delete([idRule], validate, deleteMonitor);

module.exports = router;