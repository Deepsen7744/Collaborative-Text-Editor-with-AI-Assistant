const Document = require('../models/Document');
const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');

// Store active users per document
const activeUsers = new Map(); // documentId -> Set of userIds
const userSockets = new Map(); // userId -> Set of socketIds
const documentSockets = new Map(); // documentId -> Set of socketIds

const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return next(new Error('Authentication required'));
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return next(new Error('User not found'));
    }

    socket.userId = user._id.toString();
    socket.user = {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
    };

    next();
  } catch (error) {
    next(new Error('Invalid authentication token'));
  }
};

const handleDocumentConnection = (io) => {
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.username} (${socket.id})`);

    // Track user sockets
    if (!userSockets.has(socket.userId)) {
      userSockets.set(socket.userId, new Set());
    }
    userSockets.get(socket.userId).add(socket.id);

    // Handle joining a document
    socket.on('join-document', async (data) => {
      try {
        const { documentId } = data;

        if (!documentId) {
          socket.emit('error', { message: 'Document ID is required' });
          return;
        }

        // Check if user has access to document
        const document = await Document.findById(documentId);
        if (!document) {
          socket.emit('error', { message: 'Document not found' });
          return;
        }

        const hasAccess = 
          document.owner.toString() === socket.userId ||
          document.permissions.some(p => p.user.toString() === socket.userId);

        if (!hasAccess) {
          socket.emit('error', { message: 'You do not have access to this document' });
          return;
        }

        // Join document room
        socket.join(documentId);
        socket.currentDocument = documentId;

        // Track active users
        if (!activeUsers.has(documentId)) {
          activeUsers.set(documentId, new Set());
        }
        activeUsers.get(documentId).add(socket.userId);

        if (!documentSockets.has(documentId)) {
          documentSockets.set(documentId, new Set());
        }
        documentSockets.get(documentId).add(socket.id);

        // Notify others that user joined
        socket.to(documentId).emit('user-joined', {
          user: socket.user,
          timestamp: new Date().toISOString(),
        });

        // Send current active users to the new user
        const currentUsers = Array.from(activeUsers.get(documentId))
          .filter(id => id !== socket.userId);
        
        if (currentUsers.length > 0) {
          const users = await User.find({ _id: { $in: currentUsers } })
            .select('username email');
          socket.emit('active-users', {
            users: users.map(u => ({
              id: u._id.toString(),
              username: u.username,
              email: u.email,
            })),
          });
        }

        console.log(`User ${socket.user.username} joined document ${documentId}`);
      } catch (error) {
        console.error('Join document error:', error);
        socket.emit('error', { message: 'Failed to join document' });
      }
    });

    // Handle leaving a document
    socket.on('leave-document', (data) => {
      const { documentId } = data || {};
      const docId = documentId || socket.currentDocument;

      if (docId) {
        socket.leave(docId);

        // Remove from active users
        if (activeUsers.has(docId)) {
          activeUsers.get(docId).delete(socket.userId);
          if (activeUsers.get(docId).size === 0) {
            activeUsers.delete(docId);
          }
        }

        if (documentSockets.has(docId)) {
          documentSockets.get(docId).delete(socket.id);
          if (documentSockets.get(docId).size === 0) {
            documentSockets.delete(docId);
          }
        }

        // Notify others
        socket.to(docId).emit('user-left', {
          user: socket.user,
          timestamp: new Date().toISOString(),
        });

        console.log(`User ${socket.user.username} left document ${docId}`);
      }
    });

    // Handle text changes
    socket.on('text-change', async (data) => {
      try {
        const { documentId, delta, content } = data;

        if (!documentId || !delta) {
          return;
        }

        // Verify user has access
        const document = await Document.findById(documentId);
        if (!document) {
          return;
        }

        const hasAccess = 
          document.owner.toString() === socket.userId ||
          document.permissions.some(
            p => p.user.toString() === socket.userId && 
            (p.role === 'owner' || p.role === 'editor')
          );

        if (!hasAccess) {
          socket.emit('error', { message: 'You do not have permission to edit this document' });
          return;
        }

        // Broadcast to other users in the document
        socket.to(documentId).emit('text-change', {
          delta,
          content,
          userId: socket.userId,
          username: socket.user.username,
          timestamp: new Date().toISOString(),
        });

        // Auto-save to database (debounced on client side)
        if (content !== undefined) {
          document.content = content;
          document.lastModified = new Date();
          await document.save();
        }
      } catch (error) {
        console.error('Text change error:', error);
        socket.emit('error', { message: 'Failed to sync text change' });
      }
    });

    // Handle cursor movement
    socket.on('cursor-move', (data) => {
      const { documentId, position, selection } = data;

      if (!documentId) {
        return;
      }

      // Broadcast cursor position to other users
      socket.to(documentId).emit('cursor-move', {
        userId: socket.userId,
        username: socket.user.username,
        position,
        selection,
        timestamp: new Date().toISOString(),
      });
    });

    // Handle document save
    socket.on('document-save', async (data) => {
      try {
        const { documentId, content } = data;

        if (!documentId || content === undefined) {
          socket.emit('error', { message: 'Document ID and content are required' });
          return;
        }

        const document = await Document.findById(documentId);
        if (!document) {
          socket.emit('error', { message: 'Document not found' });
          return;
        }

        const hasAccess = 
          document.owner.toString() === socket.userId ||
          document.permissions.some(
            p => p.user.toString() === socket.userId && 
            (p.role === 'owner' || p.role === 'editor')
          );

        if (!hasAccess) {
          socket.emit('error', { message: 'You do not have permission to save this document' });
          return;
        }

        document.content = content;
        document.lastModified = new Date();
        await document.save();

        // Notify all users in the document
        io.to(documentId).emit('document-saved', {
          documentId,
          savedBy: socket.user.username,
          timestamp: new Date().toISOString(),
        });

        socket.emit('save-success', {
          message: 'Document saved successfully',
          timestamp: new Date().toISOString(),
        });
      } catch (error) {
        console.error('Document save error:', error);
        socket.emit('error', { message: 'Failed to save document' });
      }
    });

    // Handle AI analysis request
    socket.on('ai-analyze-text', async (data) => {
      try {
        const { documentId, text, type } = data;

        if (!text) {
          socket.emit('error', { message: 'Text is required for AI analysis' });
          return;
        }

        // Emit processing status
        socket.emit('ai-processing', {
          status: 'processing',
          type,
        });

        // This would typically call the AI service
        // For now, we'll just acknowledge the request
        // The actual AI processing should be done via HTTP API for better error handling
        
        socket.emit('ai-suggestions-ready', {
          type,
          message: 'AI analysis completed. Use the HTTP API for detailed results.',
        });
      } catch (error) {
        console.error('AI analysis error:', error);
        socket.emit('error', { message: 'Failed to process AI request' });
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user?.username} (${socket.id})`);

      // Remove from user sockets
      if (userSockets.has(socket.userId)) {
        userSockets.get(socket.userId).delete(socket.id);
        if (userSockets.get(socket.userId).size === 0) {
          userSockets.delete(socket.userId);
        }
      }

      // Handle leaving document
      if (socket.currentDocument) {
        const docId = socket.currentDocument;

        if (activeUsers.has(docId)) {
          activeUsers.get(docId).delete(socket.userId);
          if (activeUsers.get(docId).size === 0) {
            activeUsers.delete(docId);
          }
        }

        if (documentSockets.has(docId)) {
          documentSockets.get(docId).delete(socket.id);
          if (documentSockets.get(docId).size === 0) {
            documentSockets.delete(docId);
          }
        }

        // Notify others
        socket.to(docId).emit('user-left', {
          user: socket.user,
          timestamp: new Date().toISOString(),
        });
      }
    });
  });
};

module.exports = handleDocumentConnection;

