#!/bin/bash

echo "🔧 Fixing database setup..."
echo ""

# Fix the database user
sudo -u postgres psql << 'EOF'
DROP USER IF EXISTS zubeid;
CREATE USER zubeid WITH PASSWORD 'zubeid';
GRANT ALL PRIVILEGES ON DATABASE attendance TO zubeid;
\c attendance
GRANT ALL ON SCHEMA public TO zubeid;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO zubeid;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO zubeid;
\echo '✅ Database user fixed!'
EOF

echo ""
echo "✅ Database setup complete!"
echo ""
echo "Now run: npm run db:push"
