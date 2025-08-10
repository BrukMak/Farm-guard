#!/bin/bash

echo "⚛️  Starting Crop Disease Detection Frontend..."
echo "=================================="

# Navigate to frontend directory
cd frontend

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing Node.js dependencies..."
    npm install
fi

echo "🚀 Starting React development server on http://localhost:3000"
echo "🔄 Hot reload enabled - changes will be reflected automatically"
echo "❌ Press Ctrl+C to stop the server"
echo "=================================="

# Start the React development server
npm start 