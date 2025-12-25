#!/bin/bash

echo "🚀 Employee Attendance Tracking System Setup"
echo "=============================================="
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cat > .env << 'EOF'
DATABASE_URL=postgresql://localhost:5432/attendance
SESSION_SECRET=dev-secret-key-change-in-production
NODE_ENV=development
EOF
    echo "✅ .env file created"
else
    echo "✅ .env file already exists"
fi

# Install Node.js dependencies
if [ ! -d "node_modules" ]; then
    echo ""
    echo "📦 Installing Node.js dependencies..."
    npm install
    echo "✅ Node.js dependencies installed"
else
    echo "✅ Node.js dependencies already installed"
fi

# Install Python dependencies
if [ ! -d "venv" ]; then
    echo ""
    echo "🐍 Setting up Python virtual environment..."
    python3 -m venv venv
    source venv/bin/activate
    pip install --upgrade pip -q
    pip install -r requirements.txt
    echo "✅ Python environment setup complete"
else
    echo "✅ Python virtual environment already exists"
fi

echo ""
echo "=============================================="
echo "✨ Setup Complete!"
echo ""
echo "To start the application:"
echo "  1. Make sure you have PostgreSQL running and update DATABASE_URL in .env"
echo "  2. Run: npm run db:push (to create database tables)"
echo "  3. Run: npm run dev (to start the development server)"
echo ""
echo "The application will be available at: http://localhost:5000"
echo "=============================================="
