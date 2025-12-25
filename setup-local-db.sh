#!/bin/bash

echo "🗄️  Setting up local PostgreSQL database for Employee Attendance System"
echo "========================================================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Create database as postgres user
echo "📦 Creating 'attendance' database..."
echo ""
echo "You'll be prompted for your sudo password to create the database."
echo ""

sudo -u postgres psql << EOF
-- Create database if it doesn't exist
SELECT 'CREATE DATABASE attendance'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'attendance')\gexec

-- Create user zubeid if it doesn't exist
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'zubeid') THEN
    CREATE USER zubeid WITH PASSWORD 'zubeid';
  END IF;
END
\$\$;

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE attendance TO zubeid;

-- Connect to attendance database and grant schema privileges
\c attendance
GRANT ALL ON SCHEMA public TO zubeid;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO zubeid;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO zubeid;

-- Display success
\echo '✅ Database setup complete!'
\echo ''
\echo 'Database: attendance'
\echo 'User: zubeid'
\echo 'Password: zubeid'
EOF

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✅ Database created successfully!${NC}"
    echo ""
    echo "Updating .env file..."
    
    # Update .env file
    cd /home/zubeid/attendance/Student-Attendance-Tracking-Using-facial-recognition
    
    cat > .env << 'ENVEOF'
DATABASE_URL=postgresql://zubeid:zubeid@localhost:5432/attendance
SESSION_SECRET=dev-secret-key-change-in-production-environment
NODE_ENV=development
ENVEOF
    
    echo -e "${GREEN}✅ .env file updated${NC}"
    echo ""
    echo "========================================================================="
    echo ""
    echo "Next steps:"
    echo "1. Push database schema:  cd /home/zubeid/attendance/Student-Attendance-Tracking-Using-facial-recognition && npm run db:push"
    echo "2. Start the server:      npm run dev"
    echo ""
else
    echo ""
    echo -e "${YELLOW}⚠️  Database setup had issues. Please check the errors above.${NC}"
fi
