# Vercel Deployment Guide - Junior Auto Clinic

## Prerequisites

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **GitHub Account**: Required for Git-based deployments
3. **Supabase Project**: For database and authentication

## Step 1: Prepare Your Project

### 1.1 Install Dependencies
```bash
# Install root dependencies
npm install

# Install web dependencies
npm --prefix web install

# Install API dependencies
npm --prefix api install
```

### 1.2 Test Local Build
```bash
# Build the web application
npm run build:web

# Test the build locally
npm --prefix web run preview
```

## Step 2: Environment Variables Configuration

### 2.1 Create `.env.production` in the `api` directory:
```env
# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# JWT Secret
JWT_SECRET=your_jwt_secret_key

# Environment
NODE_ENV=production
PORT=3001
```

### 2.2 Create `.env.production` in the `web` directory:
```env
VITE_API_URL=https://your-app-name.vercel.app/api
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Step 3: Push to GitHub

### 3.1 Initialize Git (if not already done)
```bash
git init
git add .
git commit -m "Initial commit - Ready for Vercel deployment"
```

### 3.2 Push to GitHub
```bash
git branch -M main
git remote add origin https://github.com/yourusername/junior-auto-clinic.git
git push -u origin main
```

## Step 4: Deploy to Vercel

### 4.1 Method 1: Vercel CLI (Recommended)

1. **Install Vercel CLI**:
```bash
npm i -g vercel
```

2. **Login to Vercel**:
```bash
vercel login
```

3. **Deploy**:
```bash
vercel --prod
```

4. **Follow the prompts**:
   - Link to existing project or create new
   - Confirm settings
   - Add environment variables when prompted

### 4.2 Method 2: Vercel Dashboard

1. **Go to [vercel.com/dashboard](https://vercel.com/dashboard)**
2. **Click "Add New..." → "Project"**
3. **Import your GitHub repository**
4. **Configure the project**:
   - **Framework Preset**: Vite
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `web/dist`
   - **Install Command**: `npm install`

5. **Add Environment Variables**:
   ```
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   JWT_SECRET=your_jwt_secret_key
   NODE_ENV=production
   ```

6. **Click "Deploy"**

## Step 5: Post-Deployment Configuration

### 5.1 Update Supabase CORS Settings
In your Supabase dashboard, add your Vercel URL to the allowed origins:
```
https://your-app-name.vercel.app
```

### 5.2 Verify API Endpoints
Test these endpoints:
- `https://your-app-name.vercel.app/api/health`
- `https://your-app-name.vercel.app/api/auth/login`

### 5.3 Test the Application
- Visit `https://your-app-name.vercel.app`
- Test login functionality
- Verify all dashboard pages load correctly

## Step 6: Custom Domain (Optional)

### 6.1 Add Custom Domain
1. Go to Vercel Dashboard → Your Project → Settings → Domains
2. Add your custom domain
3. Update DNS records as instructed by Vercel

### 6.2 Update Environment Variables
Update `VITE_API_URL` in your web environment variables to use your custom domain.

## Troubleshooting

### Common Issues

1. **Build Failures**:
   - Check `vercel.json` configuration
   - Verify all dependencies are in `package.json`
   - Check build logs in Vercel dashboard

2. **API Connection Issues**:
   - Verify environment variables are set correctly
   - Check CORS settings in Supabase
   - Ensure API routes are properly configured

3. **Authentication Issues**:
   - Verify Supabase keys are correct
   - Check JWT_SECRET is set
   - Ensure session configuration is correct

### Debug Commands

```bash
# Check Vercel logs
vercel logs

# Redeploy with latest changes
vercel --prod

# Check environment variables
vercel env ls
```

## Project Structure for Vercel

```
junior-auto-clinic/
├── vercel.json          # Vercel configuration
├── package.json          # Root package with build scripts
├── api/                  # Express.js API
│   ├── index.js
│   ├── package.json
│   └── .env.production
└── web/                  # React frontend
    ├── src/
    ├── dist/             # Build output
    ├── package.json
    ├── vite.config.js
    └── .env.production
```

## Environment Variables Reference

### API Environment Variables
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key
- `JWT_SECRET`: Secret for JWT token signing
- `NODE_ENV`: Set to 'production'
- `PORT`: API server port (default: 3001)

### Web Environment Variables
- `VITE_API_URL`: Your deployed API URL
- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Supabase anonymous key

## Deployment Checklist

- [ ] All dependencies installed
- [ ] Local build successful
- [ ] Environment variables configured
- [ ] Code pushed to GitHub
- [ ] Vercel project created
- [ ] Environment variables added to Vercel
- [ ] Deployment successful
- [ ] API endpoints tested
- [ ] Frontend functionality verified
- [ ] CORS settings updated in Supabase
- [ ] Custom domain configured (if applicable)

## Support

For additional help:
- Vercel Documentation: [vercel.com/docs](https://vercel.com/docs)
- Supabase Documentation: [supabase.com/docs](https://supabase.com/docs)
- Project Issues: Check GitHub Issues or create new ones
