# AWS EC2 Deployment Guide

This guide provides step-by-step instructions for deploying the Collaborative Text Editor to AWS EC2.

## Prerequisites

- AWS Account
- EC2 instance (Ubuntu 22.04 LTS recommended)
- Domain name (optional, for SSL)
- Google Gemini API key
- MongoDB Atlas account (recommended) or MongoDB on EC2

## Step 1: Launch EC2 Instance

1. Log in to AWS Console
2. Navigate to EC2 Dashboard
3. Click "Launch Instance"
4. Configure:
   - **Name**: collaborative-text-editor
   - **AMI**: Ubuntu Server 22.04 LTS
   - **Instance Type**: t2.micro (free tier) or t3.small
   - **Key Pair**: Create or select existing key pair
   - **Network Settings**: 
     - Allow SSH (port 22) - Restrict to your IP
     - Allow HTTP (port 80)
     - Allow HTTPS (port 443)
     - Allow Custom TCP (port 5000) - For direct access if needed
   - **Storage**: 20 GB minimum
5. Launch instance

## Step 2: Connect to EC2 Instance

```bash
# Replace with your key file and instance IP
ssh -i your-key.pem ubuntu@your-ec2-ip-address
```

## Step 3: Install Dependencies

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker ubuntu

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installations
docker --version
docker-compose --version

# Logout and login again for docker group to take effect
exit
# SSH back in
```

## Step 4: Install Git and Clone Repository

```bash
# Install Git
sudo apt install git -y

# Clone your repository
git clone <your-repository-url>
cd Text_editor

# Or upload files using SCP
# scp -r -i your-key.pem ./Text_editor ubuntu@your-ec2-ip:/home/ubuntu/
```

## Step 5: Set Up MongoDB

### Option A: MongoDB Atlas (Recommended)

1. Create account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Create database user
4. Whitelist EC2 IP address
5. Get connection string

### Option B: MongoDB on EC2

```bash
# Add MongoDB to docker-compose.yml or run separately
docker run -d \
  --name mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=your-secure-password \
  mongo:7.0
```

## Step 6: Configure Environment Variables

```bash
# Create .env file
nano .env
```

Add the following (replace with your actual values):

```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/collaborative-editor?retryWrites=true&w=majority
JWT_SECRET=your-very-secure-random-secret-key-min-32-characters
JWT_EXPIRE=7d
GEMINI_API_KEY=your-gemini-api-key
CLIENT_URL=http://your-ec2-ip-or-domain
COOKIE_SECRET=your-secure-cookie-secret-min-32-characters
```

Generate secure secrets:
```bash
# Generate random secrets
openssl rand -base64 32
```

## Step 7: Build and Deploy

```bash
# Build and start containers
docker-compose up -d --build

# Check if containers are running
docker-compose ps

# View logs
docker-compose logs -f
```

## Step 8: Set Up Nginx Reverse Proxy (Recommended)

```bash
# Install Nginx
sudo apt install nginx -y

# Create configuration file
sudo nano /etc/nginx/sites-available/collaborative-editor
```

Add configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com or your-ec2-ip;

    # Increase body size for large documents
    client_max_body_size 10M;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # WebSocket support
        proxy_set_header Connection "upgrade";
    }

    # Health check endpoint
    location /health {
        proxy_pass http://localhost:5000/health;
    }
}
```

Enable site:

```bash
# Create symbolic link
sudo ln -s /etc/nginx/sites-available/collaborative-editor /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

## Step 9: Set Up SSL with Let's Encrypt

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Obtain SSL certificate
sudo certbot --nginx -d your-domain.com

# Or if using IP only (not recommended)
# You'll need a domain name for SSL

# Auto-renewal is set up automatically
# Test renewal
sudo certbot renew --dry-run
```

## Step 10: Configure Firewall

```bash
# Allow Nginx
sudo ufw allow 'Nginx Full'

# Allow SSH (restrict to your IP)
sudo ufw allow from your-ip-address to any port 22

# Enable firewall
sudo ufw enable
sudo ufw status
```

## Step 11: Set Up Auto-restart on Reboot

```bash
# Docker Compose already handles this, but verify
docker-compose ps

# If using PM2 instead
npm install -g pm2
pm2 startup
pm2 save
```

## Step 12: Monitor Application

```bash
# View application logs
docker-compose logs -f app

# View MongoDB logs
docker-compose logs -f mongodb

# Check container status
docker-compose ps

# View resource usage
docker stats
```

## Step 13: Update Application

```bash
# Pull latest changes
git pull

# Rebuild and restart
docker-compose up -d --build

# Or restart specific service
docker-compose restart app
```

## Troubleshooting

### Application not accessible
- Check security groups allow HTTP/HTTPS
- Verify Nginx is running: `sudo systemctl status nginx`
- Check application logs: `docker-compose logs app`
- Verify port 5000 is accessible: `curl http://localhost:5000/health`

### MongoDB connection issues
- Verify MongoDB URI in .env
- Check MongoDB is running: `docker-compose ps mongodb`
- Verify network connectivity
- Check MongoDB logs: `docker-compose logs mongodb`

### SSL certificate issues
- Ensure domain points to EC2 IP
- Verify port 80 and 443 are open
- Check Certbot logs: `sudo certbot certificates`

### High memory usage
- Monitor with: `docker stats`
- Consider upgrading instance type
- Optimize MongoDB queries
- Add swap space if needed

## Security Checklist

- [ ] Strong JWT secret (32+ characters)
- [ ] Secure MongoDB password
- [ ] HTTPS enabled
- [ ] Firewall configured
- [ ] SSH key-based authentication only
- [ ] Regular security updates
- [ ] Environment variables secured
- [ ] Rate limiting enabled
- [ ] CORS properly configured
- [ ] Input validation enabled

## Backup Strategy

```bash
# Backup MongoDB
docker exec collaborative-editor-mongodb mongodump --out /backup

# Or use MongoDB Atlas automated backups
```

## Cost Optimization

- Use t2.micro for free tier
- Use MongoDB Atlas free tier
- Set up CloudWatch alarms
- Use S3 for backups (optional)
- Consider Reserved Instances for long-term use

## Performance Tuning

```bash
# Increase Node.js memory if needed
# In docker-compose.yml, add:
environment:
  NODE_OPTIONS: --max-old-space-size=512
```

## Support

For deployment issues:
1. Check application logs
2. Verify environment variables
3. Test connectivity
4. Review security group settings
5. Check DNS configuration (if using domain)

---

**Note**: This deployment guide assumes basic familiarity with AWS EC2 and Linux. Adjust commands as needed for your specific setup.

