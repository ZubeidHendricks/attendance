# 🏠 Run Employee Attendance System Locally

## Quick Start (One Command)

```bash
cd /home/zubeid/attendance/Student-Attendance-Tracking-Using-facial-recognition
./setup-and-run.sh
```

This interactive script will:
1. ✅ Create local PostgreSQL database
2. ✅ Create database tables
3. ✅ Optionally initialize sample data
4. ✅ Start the server

**You'll need your sudo password** to create the database.

---

## Manual Setup (Step by Step)

If you prefer to do it manually:

### 1. Create Database
```bash
./setup-local-db.sh
```
(You'll need sudo password)

### 2. Create Tables
```bash
npm run db:push
```

### 3. Start Server
```bash
npm run dev
```

### 4. Initialize Sample Data (Optional)
In a new terminal while server is running:
```bash
curl -X POST http://localhost:5000/api/init-sample-data
```

---

## Access the Application

🌐 **URL:** http://localhost:5000

🔐 **Default Logins** (after initializing sample data):
- **Admin:** 
  - Username: `admin`
  - Password: `password123`
  
- **Manager:**
  - Username: `manager1`
  - Password: `password123`

---

## Database Info

After setup:
- **Database:** attendance
- **User:** zubeid
- **Password:** zubeid
- **Connection:** postgresql://zubeid:zubeid@localhost:5432/attendance

---

## Troubleshooting

### PostgreSQL not running?
```bash
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### Port 5000 in use?
Edit `server/index.ts` and change:
```typescript
const port = 3000; // or any other port
```

### Database connection error?
Check `.env` file has correct DATABASE_URL:
```bash
cat .env
```

### Reset database?
```bash
sudo -u postgres psql -c "DROP DATABASE attendance;"
./setup-local-db.sh
npm run db:push
```

---

## Project Structure

```
├── client/          → React frontend (TypeScript)
├── server/          → Express backend (TypeScript)
│   ├── index.ts              → Server entry
│   ├── routes.ts             → API endpoints
│   ├── storage.ts            → Database operations
│   ├── facial-recognition.py → OpenCV facial recognition
├── shared/          → Shared TypeScript types
│   └── schema.ts             → Database schema (Drizzle ORM)
├── venv/            → Python virtual environment
└── .env             → Environment variables
```

---

## Development Commands

```bash
# Start development server (with auto-reload)
npm run dev

# Build for production
npm run build

# Start production server
npm run start

# Open database GUI
npm run db:studio

# View logs
npm run dev 2>&1 | tee app.log
```

---

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Employees
- `GET /api/employees` - List all employees
- `POST /api/employees` - Create employee (with photo)

### Attendance
- `POST /api/attendance/facial-recognition` - Mark attendance via face
- `GET /api/attendance/department/:deptId/date/:date` - Department attendance
- `GET /api/attendance/employee/:empId` - Employee stats

### Dashboard
- `GET /api/dashboard/manager/:id` - Manager stats
- `GET /api/dashboard/employee/:id` - Employee stats
- `GET /api/dashboard/admin/:id` - Admin stats

### Sample Data
- `POST /api/init-sample-data` - Initialize sample data

---

## Need Help?

1. Check server logs for errors
2. Verify PostgreSQL is running: `pg_isready`
3. Check database exists: `psql -l | grep attendance`
4. See QUICK_START.md for detailed troubleshooting

---

**Ready to start?** Run `./setup-and-run.sh` and follow the prompts! 🚀
