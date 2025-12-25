#!/bin/bash

echo "🚀 Starting Employee Attendance Tracking System"
echo "================================================"

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found!"
    echo "Please create .env file with your DATABASE_URL"
    echo "See .env.example for template"
    exit 1
fi

# Source the .env file
export $(cat .env | grep -v '^#' | xargs)

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ Error: DATABASE_URL not set in .env file"
    exit 1
fi

echo "✅ Environment variables loaded"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing Node.js dependencies..."
    npm install
fi

# Activate Python virtual environment if it exists
if [ -d "venv" ]; then
    echo "🐍 Activating Python virtual environment..."
    source venv/bin/activate
fi

echo ""
echo "📚 To push database schema: npm run db:push"
echo "🎯 To initialize sample data: curl -X POST http://localhost:5000/api/init-sample-data"
echo ""
echo "🌐 Starting development server..."
echo "   Server will be available at: http://localhost:5000"
echo ""

npm run dev
