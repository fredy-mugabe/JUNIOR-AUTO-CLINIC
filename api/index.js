const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// CORS with credentials for session cookies
// Allow all localhost ports for Vite dev server (5173, 5174, 5175, etc.)
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Allow localhost on any port (for Vite dev server)
    if (origin.match(/^http:\/\/localhost:\d+$/)) {
      return callback(null, true);
    }
    
    // Allow configured WEB_URL
    const allowedOrigin = process.env.WEB_URL || 'http://localhost:5173';
    if (origin === allowedOrigin) {
      return callback(null, true);
    }
    
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

app.use(express.json());

// Serve static files (logos)
const path = require('path');
app.use('/logos', express.static(path.join(__dirname, '../logos')));

// Session middleware (must be before routes)
const sessionMiddleware = require('./middleware/session');
app.use(sessionMiddleware);

const PORT = process.env.PORT || 4000;

// Health check (public)
app.get('/health', (req, res) => {
  const supabaseUrlSet = !!process.env.SUPABASE_URL;
  const supabaseKeySet = !!process.env.SUPABASE_ANON_KEY;

  res.json({
    status: 'ok',
    env: {
      supabaseUrlSet,
      supabaseKeySet,
    },
  });
});

// Auth routes
const authRouter = require('./routes/auth');
app.use('/auth', authRouter);

// Jobs routes
const jobsRouter = require('./routes/jobs');
app.use('/jobs', jobsRouter);

// Search + client/vehicle helper routes (receptionist live search)
const searchRouter = require('./routes/search');
app.use('/', searchRouter);

// Stock routes (Storekeeper)
const stockRouter = require('./routes/stock');
app.use('/stock', stockRouter);

// Accountant routes
const accountantRouter = require('./routes/accountant');
app.use('/accountant', accountantRouter);

// Quotation routes (Manager + read-only for Storekeeper/Accountant)
const quotationsRouter = require('./routes/quotations');
app.use('/', quotationsRouter);

// app.listen(PORT, () => {
//   console.log(`API listening on http://localhost:${PORT}`);
// });
module.exports = app; 

