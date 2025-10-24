import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Supabase with SERVICE ROLE key
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'API is running' });
});

// Get all candidates
app.get('/api/candidates', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('candidates_public')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.json({
      success: true,
      count: data.length,
      data: data
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

// Search candidates
app.get('/api/candidates/search', async (req, res) => {
  try {
    const { city, sector, experience } = req.query;

    let query = supabase.from('candidates_public').select('*');

    if (city) {
      query = query.ilike('city', `%${city}%`);
    }

    if (sector) {
      query = query.ilike('sector', `%${sector}%`);
    }

    if (experience) {
      query = query.eq('years_experience', experience);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.json({
      success: true,
      count: data.length,
      data: data
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

// Get single candidate
app.get('/api/candidates/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('candidates_public')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      return res.status(404).json({ error: 'Candidate not found' });
    }

    res.json({
      success: true,
      data: data
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

// Register candidate
app.post('/api/candidates/register', async (req, res) => {
  try {
    const candidateData = req.body;

    const { data: privateData, error: privateError } = await supabase
      .from('candidates_private')
      .insert([candidateData])
      .select('candidate_id')
      .single();

    if (privateError) {
      return res.status(400).json({ error: privateError.message });
    }

    const publicData = {
      candidate_id: candidateData.candidate_id,
      job_title: candidateData.job_title,
      city: candidateData.city,
      years_experience: candidateData.years_experience,
      sector: candidateData.sector,
      work_type: candidateData.work_type,
      desired_salary: candidateData.desired_salary,
      travel_distance: candidateData.travel_distance,
      open_to_relocation: candidateData.open_to_relocation,
      drivers_license: candidateData.drivers_license,
      own_vehicle: candidateData.own_vehicle,
      machines: candidateData.machines,
      products: candidateData.products,
      materials: candidateData.materials,
      sewing_techniques: candidateData.sewing_techniques,
      status: candidateData.status,
      availability: candidateData.availability,
      weekend_work: candidateData.weekend_work,
      overtime: candidateData.overtime,
      profile_status: candidateData.profile_status
    };

    await supabase
      .from('candidates_public')
      .insert([publicData]);

    res.json({
      success: true,
      message: 'Candidate registered successfully',
      candidate_id: privateData.candidate_id
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`🔍 API endpoints:`);
  console.log(`   GET  /health`);
  console.log(`   GET  /api/candidates`);
  console.log(`   GET  /api/candidates/search`);
  console.log(`   GET  /api/candidates/:id`);
  console.log(`   POST /api/candidates/register`);
});

export default app;
