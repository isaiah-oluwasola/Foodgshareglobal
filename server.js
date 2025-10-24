import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// Connect to Supabase using .env variables
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

// Test route
app.get('/', (req, res) => {
  res.send('FoodShareGlobal Backend Connected ✅');
});

// Example route to test Supabase connection
app.get('/api/test', async (req, res) => {
  try {
    const { data, error } = await supabase.from('donations').select('*').limit(5);
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Backend running on port ${PORT}`));