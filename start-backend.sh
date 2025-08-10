#!/bin/bash

echo "🌾 Starting Crop Disease Detection Backend..."
echo "=================================="

# Navigate to backend directory
cd backend

# Activate virtual environment if it exists
if [ -d "venv" ]; then
    echo "📦 Activating virtual environment..."
    source venv/bin/activate
else
    echo "⚠️  No virtual environment found. Creating one..."
    python3 -m venv venv
    source venv/bin/activate
    echo "📦 Installing Python dependencies..."
    pip install -r requirements.txt
fi

echo "🚀 Starting FastAPI server on http://localhost:8000"
echo "📖 API documentation will be available at http://localhost:8000/docs"
echo "❌ Press Ctrl+C to stop the server"
echo "=================================="

# Start the FastAPI server
python main.py 