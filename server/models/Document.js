const mongoose = require('mongoose');

const permissionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  role: {
    type: String,
    enum: ['owner', 'editor', 'viewer'],
    default: 'viewer',
  },
});

const documentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a document title'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  content: {
    type: String,
    default: '',
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  permissions: [permissionSchema],
  shareLink: {
    type: String,
    unique: true,
    sparse: true,
  },
  lastModified: {
    type: Date,
    default: Date.now,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Add owner to permissions on creation
documentSchema.pre('save', function (next) {
  if (this.isNew) {
    this.permissions.push({
      user: this.owner,
      role: 'owner',
    });
  }
  this.lastModified = Date.now();
  next();
});

// Generate share link
documentSchema.methods.generateShareLink = function () {
  const randomString = Math.random().toString(36).substring(2, 15) + 
                       Math.random().toString(36).substring(2, 15);
  this.shareLink = randomString;
  return this.shareLink;
};

module.exports = mongoose.model('Document', documentSchema);

