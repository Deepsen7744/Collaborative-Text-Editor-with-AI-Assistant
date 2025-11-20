const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimiter');
const geminiService = require('../services/geminiService');

const router = express.Router();

// All routes require authentication
router.use(authenticate);
router.use(aiLimiter);

// @route   POST /api/ai/grammar-check
// @desc    Check grammar and style
// @access  Private
router.post(
  '/grammar-check',
  [
    body('text')
      .notEmpty()
      .withMessage('Text is required')
      .isLength({ max: 10000 })
      .withMessage('Text cannot exceed 10000 characters'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { text } = req.body;
      const result = await geminiService.checkGrammarAndStyle(text);

      res.json({
        success: true,
        result,
      });
    } catch (error) {
      console.error('Grammar check error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to check grammar',
      });
    }
  }
);

// @route   POST /api/ai/enhance
// @desc    Enhance writing quality
// @access  Private
router.post(
  '/enhance',
  [
    body('text')
      .notEmpty()
      .withMessage('Text is required')
      .isLength({ max: 10000 })
      .withMessage('Text cannot exceed 10000 characters'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { text, tone, clarity, readability } = req.body;
      const result = await geminiService.enhanceText(text, { tone, clarity, readability });

      res.json({
        success: true,
        result,
      });
    } catch (error) {
      console.error('Text enhancement error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to enhance text',
      });
    }
  }
);

// @route   POST /api/ai/summarize
// @desc    Summarize text
// @access  Private
router.post(
  '/summarize',
  [
    body('text')
      .notEmpty()
      .withMessage('Text is required')
      .isLength({ max: 50000 })
      .withMessage('Text cannot exceed 50000 characters'),
    body('maxLength')
      .optional()
      .isInt({ min: 50, max: 1000 })
      .withMessage('Max length must be between 50 and 1000'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { text, maxLength } = req.body;
      const result = await geminiService.summarizeText(text, maxLength || 200);

      res.json({
        success: true,
        result,
      });
    } catch (error) {
      console.error('Summarization error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to summarize text',
      });
    }
  }
);

// @route   POST /api/ai/complete
// @desc    Auto-complete text
// @access  Private
router.post(
  '/complete',
  [
    body('text')
      .notEmpty()
      .withMessage('Text is required')
      .isLength({ max: 5000 })
      .withMessage('Text cannot exceed 5000 characters'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { text, context } = req.body;
      const result = await geminiService.autoComplete(text, context || '');

      res.json({
        success: true,
        suggestions: result,
      });
    } catch (error) {
      console.error('Auto-complete error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to generate completions',
      });
    }
  }
);

// @route   POST /api/ai/suggestions
// @desc    Get content suggestions
// @access  Private
router.post(
  '/suggestions',
  [
    body('text')
      .notEmpty()
      .withMessage('Text is required')
      .isLength({ max: 10000 })
      .withMessage('Text cannot exceed 10000 characters'),
    body('type')
      .optional()
      .isIn(['general', 'structure', 'vocabulary', 'flow'])
      .withMessage('Type must be one of: general, structure, vocabulary, flow'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { text, type } = req.body;
      const result = await geminiService.getSuggestions(text, type || 'general');

      res.json({
        success: true,
        suggestions: result,
      });
    } catch (error) {
      console.error('Get suggestions error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to get suggestions',
      });
    }
  }
);

module.exports = router;

