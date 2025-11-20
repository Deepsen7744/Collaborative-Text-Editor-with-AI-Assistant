# How to Run Client and Server

## 🚀 Quick Start (Step-by-Step)

### Prerequisites
1. **Node.js 18+** installed
   ```bash
   node --version  # Should show v18 or higher
   ```

2. **MongoDB** running
   - Local MongoDB, OR
   - MongoDB Atlas (cloud), OR
   - Docker MongoDB container

3. **Google Gemini API Key** (optional for AI features)
   - Get one at: https://makersuite.google.com/app/apikey

---

## 📦 Step 1: Install Dependencies

### Install Backend Dependencies
```bash
cd server
npm install
```

### Install Frontend Dependencies
```bash
cd client
npm install
```

---

## ⚙️ Step 2: Configure Environment Variables

### Backend Configuration

Create a `.env` file in the `server` folder:

```bash
cd server
# Create .env file (copy from .env.example if it exists)
```

Add these variables to `server/.env`:

```env
PORT=5000
NODE_ENV=development

# MongoDB Connection
# Option 1: Local MongoDB
MONGODB_URI=mongodb://localhost:27017/collaborative-editor

# Option 2: MongoDB Atlas (cloud)
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/collaborative-editor?retryWrites=true&w=majority

# JWT Secret (generate a random string)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d

# Google Gemini API Key (optional - AI features won't work without it)
GEMINI_API_KEY=your-gemini-api-key-here

# Client URL
CLIENT_URL=http://localhost:3000

# Cookie Secret
COOKIE_SECRET=your-cookie-secret-change-this-in-production
```

**Quick way to generate secrets:**
```bash
# Generate random secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Frontend Configuration

Create a `.env` file in the `client` folder:

```bash
cd client
```

Create `client/.env` with:

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

---

## 🗄️ Step 3: Start MongoDB

### Option A: Using Docker (Easiest)
```bash
docker run -d -p 27017:27017 --name mongodb mongo:7.0
```

### Option B: Local MongoDB Installation
```bash
# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Windows
# Start MongoDB service from Services panel
```

### Option C: MongoDB Atlas (Cloud - No Installation Needed)
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account
3. Create a free cluster
4. Get connection string
5. Update `MONGODB_URI` in `server/.env`

---

## 🖥️ Step 4: Run the Application

You need **TWO terminal windows** - one for server, one for client.

### Terminal 1: Start Backend Server

```bash
cd server
npm run dev
```

You should see:
```
Server running on port 5000
MongoDB Connected: localhost:27017
Environment: development
```

**If you see errors:**
- Check MongoDB is running
- Verify `.env` file exists and has correct values
- Check if port 5000 is already in use

### Terminal 2: Start Frontend Client

```bash
cd client
npm start
```

This will:
- Start the React development server
- Automatically open http://localhost:3000 in your browser
- Show hot-reload when you make changes

You should see:
```
Compiled successfully!
You can now view collaborative-text-editor-client in the browser.
  Local:            http://localhost:3000
```

---

## ✅ Step 5: Access the Application

1. **Open your browser** and go to: http://localhost:3000

2. **Register a new account:**
   - Click "Register here"
   - Enter username, email, and password
   - Click "Register"

3. **Create your first document:**
   - Click "New Document"
   - Enter a title
   - Start editing!

4. **Test real-time collaboration:**
   - Open http://localhost:3000 in another browser (or incognito window)
   - Login with a different account
   - Open the same document
   - See real-time updates!

---

## 🐳 Alternative: Run with Docker (All-in-One)

If you prefer to run everything with Docker:

```bash
# From project root directory
docker-compose up -d

# View logs
docker-compose logs -f

# Stop everything
docker-compose down
```

Access at: http://localhost:5000

---

## 🔧 Common Issues & Solutions

### Issue: "Port 5000 already in use"
**Solution:**
```bash
# Change port in server/.env
PORT=5001

# Update client/.env
REACT_APP_API_URL=http://localhost:5001/api
REACT_APP_SOCKET_URL=http://localhost:5001
```

### Issue: "MongoDB connection error"
**Solution:**
```bash
# Check if MongoDB is running
docker ps | grep mongo
# OR
mongosh  # Should connect if MongoDB is running

# Verify connection string in server/.env
```

### Issue: "Cannot find module" errors
**Solution:**
```bash
# Delete node_modules and reinstall
cd server
rm -rf node_modules package-lock.json
npm install

cd ../client
rm -rf node_modules package-lock.json
npm install
```

### Issue: "CORS error" in browser
**Solution:**
- Make sure `CLIENT_URL=http://localhost:3000` in `server/.env`
- Check that server is running on port 5000
- Verify frontend is running on port 3000

### Issue: "AI features not working"
**Solution:**
- Verify `GEMINI_API_KEY` is set in `server/.env`
- Check API key is valid
- Review server logs for AI-related errors

---

## 📋 Quick Command Reference

### Start Everything
```bash
# Terminal 1
cd server && npm run dev

# Terminal 2  
cd client && npm start
```

### Stop Everything
- Press `Ctrl+C` in both terminals
- Or close the terminal windows

### Check if Running
```bash
# Check server
curl http://localhost:5000/health

# Check MongoDB
docker ps | grep mongo
# OR
mongosh
```

### View Logs
```bash
# Server logs (in terminal 1)
# Already visible when running npm run dev

# Client logs (in terminal 2)
# Already visible when running npm start
```

---

## 🎯 What to Expect

### When Server Starts Successfully:
```
✓ Server running on port 5000
✓ MongoDB Connected: localhost:27017
✓ Google Gemini AI initialized successfully
✓ Environment: development
```

### When Client Starts Successfully:
```
✓ Compiled successfully!
✓ Webpack compiled successfully
✓ Browser opens automatically to http://localhost:3000
```

### When Everything Works:
- ✅ Can register/login
- ✅ Can create documents
- ✅ Can edit documents
- ✅ See "Saving..." indicator
- ✅ Real-time collaboration works
- ✅ AI features work (if API key set)

---

## 🆘 Still Having Issues?

1. **Check all environment variables are set**
2. **Verify MongoDB is running**
3. **Check both terminals for error messages**
4. **Review browser console (F12) for errors**
5. **Make sure ports 3000 and 5000 are not in use**

---

**Happy coding! 🚀**

