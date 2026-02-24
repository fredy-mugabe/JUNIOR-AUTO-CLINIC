# Environment Variables Templates

## API Environment Variables (.env.production)
Create this file in the `api/` directory:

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

## Web Environment Variables (.env.production)
Create this file in the `web/` directory:

```env
VITE_API_URL=https://your-app-name.vercel.app/api
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## How to Get These Values:

### Supabase Configuration:
1. Go to your Supabase project dashboard
2. Settings → API
3. Copy the Project URL, anon key, and service_role key

### JWT Secret:
1. Generate a secure random string
2. Use: `openssl rand -base64 32` or an online generator
3. Keep this secret and secure

### VITE_API_URL:
After deploying to Vercel, replace `your-app-name` with your actual Vercel app name
