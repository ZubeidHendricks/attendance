#!/bin/bash

clear
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║                                                               ║"
echo "║   🏢 Employee Attendance System - Local Setup                 ║"
echo "║                                                               ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

PROJECT_DIR="/home/zubeid/attendance/Student-Attendance-Tracking-Using-facial-recognition"
cd "$PROJECT_DIR"

# Step 1: Setup Database
echo "Step 1/4: Setting up PostgreSQL database..."
echo "==========================================="
echo ""
echo "This will:"
echo "  • Create database 'attendance'"
echo "  • Create user 'zubeid' with password 'zubeid'"
echo "  • Update .env file"
echo ""
read -p "Press Enter to continue (you'll need sudo password)..."

./setup-local-db.sh

if [ $? -ne 0 ]; then
    echo ""
    echo "❌ Database setup failed. Please check errors above."
    exit 1
fi

# Step 2: Push Database Schema
echo ""
echo "Step 2/4: Creating database tables..."
echo "==========================================="
echo ""
npm run db:push

if [ $? -ne 0 ]; then
    echo ""
    echo "❌ Database schema push failed. Please check errors above."
    exit 1
fi

# Step 3: Initialize Sample Data
echo ""
echo "Step 3/4: Do you want to initialize sample data?"
echo "==========================================="
echo ""
echo "This will create:"
echo "  • Admin user (username: admin, password: password123)"
echo "  • Manager user (username: manager1, password: password123)"
echo "  • IT Department"
echo "  • 5 Sample employees"
echo ""
read -p "Initialize sample data? (y/n) " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "Starting server temporarily to initialize data..."
    npm run dev > /tmp/server.log 2>&1 &
    SERVER_PID=$!
    
    echo "Waiting for server to start..."
    sleep 5
    
    echo "Initializing sample data..."
    curl -X POST http://localhost:5000/api/init-sample-data
    
    echo ""
    echo "Stopping temporary server..."
    kill $SERVER_PID 2>/dev/null
    wait $SERVER_PID 2>/dev/null
    
    echo ""
    echo "✅ Sample data initialized!"
fi

# Step 4: Ready to Start
echo ""
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║                                                               ║"
echo "║   ✅ SETUP COMPLETE! Ready to start the application           ║"
echo "║                                                               ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""
echo "🚀 TO START THE APPLICATION:"
echo "   npm run dev"
echo ""
echo "🌐 ACCESS AT:"
echo "   http://localhost:5000"
echo ""
echo "🔐 DEFAULT LOGINS (if you initialized sample data):"
echo "   Admin:   username: admin      password: password123"
echo "   Manager: username: manager1   password: password123"
echo ""
echo "📚 API ENDPOINTS:"
echo "   • POST /api/auth/login - Login"
echo "   • GET /api/employees - List employees"
echo "   • POST /api/attendance/facial-recognition - Mark attendance"
echo ""
read -p "Start the server now? (y/n) " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "🌐 Starting server at http://localhost:5000"
    echo "   Press Ctrl+C to stop"
    echo ""
    npm run dev
else
    echo ""
    echo "To start later, run:"
    echo "  cd $PROJECT_DIR"
    echo "  npm run dev"
fi
