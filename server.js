require('dotenv').config(); // Loads your secret password
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Sentiment = require('sentiment');
const path = require('path');

const app = express();
const sentiment = new Sentiment();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Connect to MongoDB Atlas
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB Atlas!'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Define the Database Structure
const feedbackSchema = new mongoose.Schema({
    text: String,
    sentiment: String,
    createdAt: { type: Date, default: Date.now }
});
const Feedback = mongoose.model('Feedback', feedbackSchema);

// --- API ENDPOINTS ---

// 1. Submit Feedback (For Public Users)
app.post('/api/feedback', async (req, res) => {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Text is required' });

    // Calculate sentiment
    const result = sentiment.analyze(text);
    let sentimentLabel = 'Neutral';
    if (result.score > 0) sentimentLabel = 'Positive';
    if (result.score < 0) sentimentLabel = 'Negative';

    // Save to MongoDB
    try {
        const newFeedback = new Feedback({ text, sentiment: sentimentLabel });
        await newFeedback.save();
        res.json({ message: 'Feedback saved!', sentiment: sentimentLabel });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Get All Feedback (For Admin)
app.get('/api/admin/feedback', async (req, res) => {
    try {
        const feedbacks = await Feedback.find().sort({ createdAt: -1 });
        const formatted = feedbacks.map(f => ({
            feedback_id: f._id,
            text: f.text,
            sentiment: f.sentiment
        }));
        res.json(formatted);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});