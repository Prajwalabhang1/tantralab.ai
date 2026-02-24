// Minimal Express server for testing
import express from 'express';
import cors from 'cors';

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors({ origin: '*' }));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        message: 'Minimal API server is running'
    });
});

// Workflows endpoint (mock data)
app.get('/api/workflows', (req, res) => {
    res.json([
        {
            id: '1',
            name: 'Test Workflow',
            active: true,
            nodes: [],
            connections: []
        }
    ]);
});

// Start server
app.listen(port, () => {
    console.log(`🚀 Minimal server running on port ${port}`);
    console.log(`📍 Health: http://localhost:${port}/api/health`);
    console.log(`📍 Workflows: http://localhost:${port}/api/workflows`);
});
