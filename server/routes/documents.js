const express = require('express');
const { body, validationResult } = require('express-validator');
const Document = require('../models/Document');
const { authenticate, authorize } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiter');
const { sanitizeInput, sanitizeHTML } = require('../utils/sanitize');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/documents
// @desc    Get all documents for the current user
// @access  Private
router.get('/', apiLimiter, async (req, res) => {
  try {
    const documents = await Document.find({
      $or: [
        { owner: req.user._id },
        { 'permissions.user': req.user._id },
      ],
    })
      .populate('owner', 'username email')
      .populate('permissions.user', 'username email')
      .sort({ lastModified: -1 });

    res.json({
      success: true,
      count: documents.length,
      documents,
    });
  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching documents',
    });
  }
});

// @route   POST /api/documents
// @desc    Create a new document
// @access  Private
router.post(
  '/',
  apiLimiter,
  [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ max: 200 })
      .withMessage('Title cannot exceed 200 characters'),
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

      const { title, content } = req.body;

      const document = await Document.create({
        title: sanitizeInput(title),
        content: content ? sanitizeHTML(content) : '',
        owner: req.user._id,
      });

      await document.populate('owner', 'username email');

      res.status(201).json({
        success: true,
        message: 'Document created successfully',
        document,
      });
    } catch (error) {
      console.error('Create document error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while creating document',
      });
    }
  }
);

// @route   GET /api/documents/:id
// @desc    Get a specific document
// @access  Private
router.get('/:id', apiLimiter, authorize(), async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('owner', 'username email')
      .populate('permissions.user', 'username email');

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    res.json({
      success: true,
      document,
    });
  } catch (error) {
    console.error('Get document error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching document',
    });
  }
});

// @route   PUT /api/documents/:id
// @desc    Update a document
// @access  Private (requires editor or owner role)
router.put(
  '/:id',
  apiLimiter,
  [
    body('title')
      .optional()
      .trim()
      .isLength({ max: 200 })
      .withMessage('Title cannot exceed 200 characters'),
  ],
  authorize('owner', 'editor'),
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

      const { title, content } = req.body;
      const updateData = {};

      if (title !== undefined) {
        updateData.title = sanitizeInput(title);
      }
      if (content !== undefined) {
        updateData.content = sanitizeHTML(content);
      }

      const document = await Document.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      )
        .populate('owner', 'username email')
        .populate('permissions.user', 'username email');

      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Document not found',
        });
      }

      res.json({
        success: true,
        message: 'Document updated successfully',
        document,
      });
    } catch (error) {
      console.error('Update document error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while updating document',
      });
    }
  }
);

// @route   DELETE /api/documents/:id
// @desc    Delete a document
// @access  Private (requires owner role)
router.delete('/:id', apiLimiter, authorize('owner'), async (req, res) => {
  try {
    const document = await Document.findByIdAndDelete(req.params.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    res.json({
      success: true,
      message: 'Document deleted successfully',
    });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting document',
    });
  }
});

// @route   POST /api/documents/:id/share
// @desc    Generate share link for a document
// @access  Private (requires owner or editor role)
router.post('/:id/share', apiLimiter, authorize('owner', 'editor'), async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    const shareLink = document.generateShareLink();
    await document.save();

    res.json({
      success: true,
      message: 'Share link generated successfully',
      shareLink: `${process.env.CLIENT_URL || 'http://localhost:3000'}/share/${shareLink}`,
    });
  } catch (error) {
    console.error('Generate share link error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while generating share link',
    });
  }
});

// @route   POST /api/documents/accept-share/:shareLink
// @desc    Accept a document share invitation using share link
// @access  Private (requires authentication)
router.post('/accept-share/:shareLink', apiLimiter, async (req, res) => {
  try {
    const { shareLink } = req.params;

    if (!shareLink) {
      return res.status(400).json({
        success: false,
        message: 'Share link is required',
      });
    }

    const document = await Document.findOne({ shareLink })
      .populate('owner', 'username email')
      .populate('permissions.user', 'username email');

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Invalid or expired share link',
      });
    }

    // Check if user is already in permissions
    const alreadyHasAccess =
      document.owner.toString() === req.user._id.toString() ||
      document.permissions.some((p) => p.user.toString() === req.user._id.toString());

    if (!alreadyHasAccess) {
      document.permissions.push({
        user: req.user._id,
        role: 'viewer',
      });
      await document.save();
    }

    res.json({
      success: true,
      message: alreadyHasAccess
        ? 'You already have access to this document'
        : 'Access granted. You have been added as a collaborator.',
      documentId: document._id,
      document,
    });
  } catch (error) {
    console.error('Accept share link error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while accepting share link',
    });
  }
});

module.exports = router;

