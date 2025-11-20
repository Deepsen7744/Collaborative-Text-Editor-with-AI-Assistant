# Quick Start Guide

Get the Collaborative Text Editor up and running in 5 minutes!

## Prerequisites Check

- [ ] Node.js 18+ installed (`node --version`)
- [ ] MongoDB running locally or MongoDB Atlas account
- [ ] Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))

## Step 1: Install Dependencies

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

## Step 2: Configure Environment

### Backend (.env in server folder)
```bash
cd server
cp .env.example .env
# Edit .env with your values
```

Minimum required:
```env
MONGODB_URI=mongodb://localhost:27017/collaborative-editor
JWT_SECRET=your-secret-key-here
GEMINI_API_KEY=your-gemini-api-key
```

### Frontend (.env in client folder)
```bash
cd client
# Create .env file
echo "REACT_APP_API_URL=http://localhost:5000/api" > .env
echo "REACT_APP_SOCKET_URL=http://localhost:5000" >> .env
```

## Step 3: Start MongoDB

**Option A: Local MongoDB**
```bash
# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Or using Docker
docker run -d -p 27017:27017 --name mongodb mongo:7.0
```

**Option B: MongoDB Atlas**
- Create free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- Get connection string
- Update `MONGODB_URI` in server/.env

## Step 4: Start the Application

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

## Step 5: Access the Application

1. Open browser: http://localhost:3000
2. Register a new account
3. Create your first document
4. Open the same document in another browser/incognito to test collaboration!

## Using Docker (Alternative)

```bash
# From project root
docker-compose up -d

# View logs
docker-compose logs -f

# Access at http://localhost:5000
```

## Troubleshooting

### MongoDB Connection Error
- Verify MongoDB is running: `docker ps | grep mongo` or `mongosh`
- Check connection string in `.env`

### Port Already in Use
- Change `PORT` in server/.env
- Update `REACT_APP_API_URL` in client/.env

### AI Features Not Working
- Verify `GEMINI_API_KEY` is set correctly
- Check API quota limits
- Review server logs for errors

### CORS Errors
- Ensure `CLIENT_URL` in server/.env matches frontend URL
- Check browser console for specific errors

## Next Steps

- Read [README.md](README.md) for detailed documentation
- Check [DEPLOYMENT.md](DEPLOYMENT.md) for AWS EC2 deployment
- Review [LEARNING_LOG.md](LEARNING_LOG.md) for technical insights

## Need Help?

1. Check server logs for errors
2. Verify all environment variables are set
3. Ensure MongoDB is accessible
4. Review browser console for frontend errors

Happy coding! 🚀

