# Collaborative Text Editor with AI Assistant

A real-time collaborative text editor built with React, Node.js, Socket.io, and Google Gemini AI. Multiple users can simultaneously edit documents, receive AI-powered writing assistance, and collaborate in real-time.

## 🚀 Features

### Core Features
- **Real-time Collaborative Editing** - Multiple users can edit the same document simultaneously
- **Document Management** - Create, save, update, and delete documents
- **User Authentication** - Secure JWT-based authentication with session management
- **AI Writing Assistant** - Powered by Google Gemini API:
  - Grammar & Style Checker
  - Text Enhancement
  - Content Summarization
  - Smart Auto-completion
  - Writing Suggestions
- **Auto-save** - Documents are automatically saved every 30 seconds
- **User Presence** - See who's currently editing the document
- **Document Sharing** - Generate share links for documents

### Security Features
- Input sanitization to prevent XSS attacks
- Rate limiting on all API endpoints
- Secure WebSocket connections
- JWT-based authentication with secure cookies
- Role-based access control (owner, editor, viewer)

## 🛠 Tech Stack

### Frontend
- **React 18** - UI framework
- **React Router** - Client-side routing
- **Quill.js** - Rich text editor
- **Socket.io Client** - Real-time communication
- **Material-UI** - UI components
- **Axios** - HTTP client

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Socket.io** - Real-time WebSocket server
- **JWT** - Authentication
- **Google Gemini API** - AI integration

### Deployment
- **Docker** - Containerization
- **AWS EC2** - Cloud hosting

## 📋 Prerequisites

- Node.js 18+ and npm
- MongoDB (local or cloud instance)
- Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))
- Docker (for containerized deployment)

## 🔧 Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Text_editor
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file in the `server` directory:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/collaborative-editor
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
GEMINI_API_KEY=your-gemini-api-key-here
CLIENT_URL=http://localhost:3000
COOKIE_SECRET=your-cookie-secret-change-this-in-production
```

### 3. Frontend Setup

```bash
cd client
npm install
```

Create a `.env` file in the `client` directory:

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

### 4. Start MongoDB

Make sure MongoDB is running on your system:

```bash
# Using Docker
docker run -d -p 27017:27017 --name mongodb mongo:7.0

# Or use your local MongoDB installation
mongod
```

### 5. Run the Application

#### Development Mode

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm start
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

#### Production Mode with Docker

```bash
# Build and run with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout user

### Documents
- `GET /api/documents` - Get all user's documents
- `POST /api/documents` - Create new document
- `GET /api/documents/:id` - Get specific document
- `PUT /api/documents/:id` - Update document
- `DELETE /api/documents/:id` - Delete document
- `POST /api/documents/:id/share` - Generate share link

### AI Assistant
- `POST /api/ai/grammar-check` - Check grammar and style
- `POST /api/ai/enhance` - Enhance writing quality
- `POST /api/ai/summarize` - Summarize text
- `POST /api/ai/complete` - Auto-complete text
- `POST /api/ai/suggestions` - Get content suggestions

## 🔌 WebSocket Events

### Client → Server
- `join-document` - Join a document editing session
- `leave-document` - Leave a document editing session
- `text-change` - Send text modifications
- `cursor-move` - Update cursor position
- `document-save` - Manually save document

### Server → Client
- `text-change` - Receive text changes from other users
- `cursor-move` - Receive cursor positions from other users
- `user-joined` - User joined notification
- `user-left` - User left notification
- `active-users` - List of active users
- `document-saved` - Document save confirmation
- `save-success` - Save success notification
- `error` - Error notification

## ☁️ AWS EC2 Deployment

### 1. Prepare EC2 Instance

1. Launch an EC2 instance (Ubuntu 22.04 LTS recommended)
2. Configure security groups:
   - SSH (22) - Restrict to your IP
   - HTTP (80) - Open to 0.0.0.0/0
   - HTTPS (443) - Open to 0.0.0.0/0
   - Custom TCP (5000) - Open to 0.0.0.0/0 (or restrict as needed)

### 2. Install Dependencies on EC2

```bash
# SSH into your EC2 instance
ssh -i your-key.pem ubuntu@your-ec2-ip

# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker ubuntu

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Logout and login again for docker group to take effect
```

### 3. Deploy Application

```bash
# Clone your repository
git clone <repository-url>
cd Text_editor

# Create .env file for production
nano .env
# Add all required environment variables

# Build and run
docker-compose up -d --build

# Check logs
docker-compose logs -f
```

### 4. Set Up SSL with Let's Encrypt (Optional but Recommended)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# If using Nginx as reverse proxy
sudo certbot --nginx -d your-domain.com

# Or use standalone mode
sudo certbot certonly --standalone -d your-domain.com
```

### 5. Set Up Nginx Reverse Proxy (Recommended)

```bash
# Install Nginx
sudo apt install nginx -y

# Create Nginx configuration
sudo nano /etc/nginx/sites-available/collaborative-editor

# Add configuration:
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Enable site
sudo ln -s /etc/nginx/sites-available/collaborative-editor /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 6. Process Management with PM2 (Alternative to Docker)

```bash
# Install PM2
npm install -g pm2

# Start backend
cd server
pm2 start server.js --name collaborative-editor-api

# Start frontend (if serving separately)
cd ../client
npm run build
pm2 serve build 3000 --name collaborative-editor-frontend

# Save PM2 configuration
pm2 save
pm2 startup
```

## 🧪 Testing

### Run Tests

```bash
# Backend tests
cd server
npm test

# Frontend tests
cd client
npm test
```

### Manual Testing Checklist

- [ ] User registration and login
- [ ] Create, read, update, delete documents
- [ ] Real-time collaborative editing (open in multiple browsers)
- [ ] AI features (grammar check, enhance, summarize)
- [ ] Auto-save functionality
- [ ] Document sharing
- [ ] User presence indicators

## 🔒 Security Considerations

1. **Environment Variables**: Never commit `.env` files. Use environment variables in production.
2. **JWT Secret**: Use a strong, random secret key in production.
3. **Rate Limiting**: Already implemented, but adjust limits based on your needs.
4. **HTTPS**: Always use HTTPS in production.
5. **CORS**: Configure CORS properly for your domain.
6. **Input Validation**: All inputs are validated and sanitized.
7. **MongoDB**: Use authentication and restrict network access.

## 📊 Performance Optimization

- **Auto-save**: Debounced to every 30 seconds
- **Rate Limiting**: Prevents API abuse
- **Connection Pooling**: MongoDB connection pooling enabled
- **Caching**: Consider adding Redis for session caching
- **CDN**: Serve static assets via CDN in production

## 🐛 Troubleshooting

### MongoDB Connection Issues
```bash
# Check if MongoDB is running
docker ps | grep mongo
# Or
sudo systemctl status mongod
```

### Socket.io Connection Issues
- Ensure CORS is properly configured
- Check firewall settings
- Verify WebSocket support in browser

### AI API Issues
- Verify GEMINI_API_KEY is set correctly
- Check API quota limits
- Review error logs

## 📝 Project Structure

```
Text_editor/
├── server/
│   ├── config/
│   │   ├── database.js
│   │   └── gemini.js
│   ├── models/
│   │   ├── User.js
│   │   └── Document.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── documents.js
│   │   └── ai.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── rateLimiter.js
│   ├── services/
│   │   └── geminiService.js
│   ├── websockets/
│   │   └── documentHandler.js
│   ├── utils/
│   │   ├── jwt.js
│   │   └── sanitize.js
│   ├── server.js
│   └── package.json
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── services/
│   │   └── App.js
│   └── package.json
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## 🎯 Future Improvements

- [ ] Add document version history
- [ ] Implement comments and suggestions
- [ ] Add file upload support
- [ ] Implement document templates
- [ ] Add export functionality (PDF, DOCX)
- [ ] Implement real-time cursors with visual indicators
- [ ] Add document search functionality
- [ ] Implement notification system
- [ ] Add dark mode
- [ ] Improve mobile responsiveness

## 📄 License

This project is created for educational purposes as part of a technical assignment.

## 👥 Contributing

This is an assignment project. For questions or issues, please refer to the assignment guidelines.

## 📞 Support

For technical questions or issues:
- Review the documentation
- Check error logs
- Verify environment variables
- Ensure all dependencies are installed

---

**Note**: This application is built for learning and demonstration purposes. For production use, additional security measures, testing, and optimizations should be implemented.

