# Employee Attendance Tracking System - Quick Start Guide

## Prerequisites Check
✅ Node.js installed
✅ Python 3 installed  
✅ PostgreSQL installed
✅ Dependencies installed (npm & Python packages)

## Setup Steps

### 1. Database Setup

You need to create a PostgreSQL database. Choose ONE of these options:

**Option A: Local PostgreSQL Database**
```bash
# Create database (you'll need sudo password)
sudo -u postgres createdb attendance

# Update .env file with:
DATABASE_URL=postgresql://postgres@localhost:5432/attendance
```

**Option B: Use a Cloud Database (Recommended)**
Sign up for a free database at:
- [Neon](https://neon.tech) (Free PostgreSQL)
- [Supabase](https://supabase.com) (Free PostgreSQL)
- [Railway](https://railway.app) (Free tier available)

Then update `.env` with your database URL:
```bash
DATABASE_URL=your_database_url_here
```

### 2. Push Database Schema
```bash
npm run db:push
```

This creates all the necessary tables (employees, departments, attendance_records, etc.)

### 3. Start the Application
```bash
npm run dev
```

The server will start on **http://localhost:5000**

### 4. Initialize Sample Data (Optional)

Once the server is running, initialize sample data by sending a POST request:

```bash
curl -X POST http://localhost:5000/api/init-sample-data
```

This creates:
- Admin user (username: admin, password: password123)
- Manager user (username: manager1, password: password123)
- IT Department
- 5 sample employees

### 5. Login

Navigate to http://localhost:5000 and login with:
- **Admin**: username: `admin`, password: `password123`
- **Manager**: username: `manager1`, password: `password123`

## Project Structure

```
├── client/          # React frontend
├── server/          # Express backend
│   ├── index.ts     # Server entry point
│   ├── routes.ts    # API routes
│   ├── storage.ts   # Database operations
│   ├── db.ts        # Database connection
│   └── facial-recognition.py  # Python facial recognition
├── shared/          # Shared TypeScript types
│   └── schema.ts    # Database schema
├── venv/            # Python virtual environment
└── .env             # Environment variables
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run db:push` - Push schema to database
- `npm run db:studio` - Open Drizzle Studio (database GUI)

## API Endpoints

### Authentication
- POST `/api/auth/login` - Login
- POST `/api/auth/logout` - Logout
- GET `/api/auth/me` - Get current user

### Employees
- GET `/api/employees` - List all employees
- POST `/api/employees` - Create new employee (with photo upload)

### Attendance
- POST `/api/attendance/facial-recognition` - Mark attendance via face recognition
- GET `/api/attendance/department/:departmentId/date/:date` - Get attendance by department
- GET `/api/attendance/employee/:employeeId` - Get employee attendance stats

### Dashboard
- GET `/api/dashboard/manager/:managerId` - Manager dashboard stats
- GET `/api/dashboard/employee/:employeeId` - Employee dashboard stats
- GET `/api/dashboard/admin/:adminId` - Admin dashboard stats

## Facial Recognition

The system uses OpenCV for facial recognition. When registering an employee or marking attendance:

1. **Register Employee**: POST to `/api/employees` with a photo
2. **Mark Attendance**: POST to `/api/attendance/facial-recognition` with a photo of employee(s)

The Python script (`server/facial-recognition.py`) processes images and returns recognized employees with confidence scores.

## Troubleshooting

### Database Connection Error
- Make sure PostgreSQL is running
- Check your DATABASE_URL in `.env`
- Verify database exists: `psql -U postgres -l`

### Python Error
- Activate virtual environment: `source venv/bin/activate`
- Check Python packages: `pip list`
- Reinstall: `pip install -r requirements.txt`

### Port 5000 Already in Use
Change the port in `server/index.ts`:
```typescript
const port = 3000; // or any available port
```

## Next Steps

1. ✅ Set up your database
2. ✅ Run `npm run db:push`
3. ✅ Start the server: `npm run dev`
4. ✅ Initialize sample data
5. ✅ Login and explore!

---

**Need Help?** Check the console output for error messages and make sure all prerequisites are met.
