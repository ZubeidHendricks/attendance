import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertEmployeeSchema, insertAttendanceRecordSchema } from "@shared/schema";
import { spawn } from "child_process";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from 'url';

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Extend session interface
declare module 'express-session' {
  interface SessionData {
    userId?: number;
    role?: string;
  }
}

// Configure multer for file uploads
const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      const user = await storage.getUserByUsername(username);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Store user session
      (req.session as any).userId = user.id;
      (req.session as any).role = user.role;
      
      res.json({ 
        user: { 
          id: user.id, 
          username: user.username, 
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName 
        } 
      });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Failed to logout" });
      }
      res.clearCookie('connect.sid');
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    try {
      if (!(req.session as any)?.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser((req.session as any).userId);
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      res.json({ 
        user: { 
          id: user.id, 
          username: user.username, 
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName 
        } 
      });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Employee routes
  app.get("/api/employees", async (req, res) => {
    try {
      const employees = await storage.getAllEmployees();
      res.json(employees);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch employees" });
    }
  });

  app.post("/api/employees", upload.single('photo'), async (req, res) => {
    try {
      const employeeData = insertEmployeeSchema.parse(req.body);
      
      const employee = await storage.createEmployee(employeeData);
      
      // If photo was uploaded, process it for facial recognition
      if (req.file) {
        try {
          const pythonProcess = spawn('python3', [
            path.join(__dirname, 'facial-recognition.py'),
            'register',
            req.file.path,
            employee.id.toString()
          ]);

          pythonProcess.stdout.on('data', async (data) => {
            try {
              const result = JSON.parse(data.toString());
              if (result.success && result.encodings) {
                await storage.updateEmployeeFaceEncodings(employee.id, JSON.stringify(result.encodings));
              }
            } catch (err) {
              console.error('Failed to parse Python output:', err);
            }
          });

          pythonProcess.stderr.on('data', (data) => {
            console.error('Python script error:', data.toString());
          });

          // Clean up uploaded file
          fs.unlinkSync(req.file.path);
        } catch (error) {
          console.error('Facial recognition processing failed:', error);
        }
      }

      res.json(employee);
    } catch (error) {
      res.status(400).json({ message: "Failed to create employee" });
    }
  });

  // Facial recognition attendance
  app.post("/api/attendance/facial-recognition", upload.single('image'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No image uploaded" });
      }

      const { departmentId } = req.body;
      if (!departmentId) {
        return res.status(400).json({ message: "Department ID is required" });
      }

      // Process image with facial recognition
      const pythonProcess = spawn('python3', [
        path.join(__dirname, 'facial-recognition.py'),
        'recognize',
        req.file.path
      ]);

      let pythonOutput = '';
      
      pythonProcess.stdout.on('data', (data) => {
        pythonOutput += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        console.error('Python script error:', data.toString());
      });

      pythonProcess.on('close', async (code) => {
        try {
          // Clean up uploaded file
          fs.unlinkSync(req.file!.path);

          if (code !== 0) {
            return res.status(500).json({ message: "Facial recognition failed" });
          }

          const result = JSON.parse(pythonOutput);
          
          if (!result.success) {
            return res.status(400).json({ message: result.error || "Recognition failed" });
          }

          // Mark attendance for recognized employees
          const attendanceRecords = [];
          const now = new Date();

          for (const recognition of result.recognitions) {
            const employee = await storage.getEmployee(recognition.employeeId);
            if (employee) {
              const attendanceRecord = {
                employeeId: employee.id,
                departmentId: parseInt(departmentId),
                date: now,
                status: 'present' as const,
                timeIn: now,
                recognitionConfidence: recognition.confidence,
                markedBy: (req.session as any)?.userId || null,
              };

              attendanceRecords.push(attendanceRecord);
            }
          }

          if (attendanceRecords.length > 0) {
            const createdRecords = await storage.markMultipleAttendance(attendanceRecords);
            
            // Create notifications for managers
            for (const record of createdRecords) {
              const employee = await storage.getEmployee(record.employeeId);
              if (employee?.managerId) {
                await storage.createNotification({
                  userId: employee.managerId,
                  type: 'attendance',
                  title: `${employee.firstName} marked present`,
                  message: `${employee.firstName} ${employee.lastName} was automatically marked present using facial recognition`,
                  employeeId: employee.id,
                });
              }
            }
          }

          res.json({
            success: true,
            recognizedEmployees: result.recognitions.length,
            attendanceMarked: attendanceRecords.length,
            recognitions: result.recognitions
          });

        } catch (error) {
          console.error('Failed to process recognition results:', error);
          res.status(500).json({ message: "Failed to process recognition results" });
        }
      });

    } catch (error) {
      console.error('Facial recognition error:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Attendance routes
  app.get("/api/attendance/department/:departmentId/date/:date", async (req, res) => {
    try {
      const { departmentId, date } = req.params;
      const attendanceDate = new Date(date);
      
      const records = await storage.getAttendanceByDepartmentAndDate(parseInt(departmentId), attendanceDate);
      res.json(records);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch attendance records" });
    }
  });

  app.get("/api/attendance/employee/:employeeId", async (req, res) => {
    try {
      const { employeeId } = req.params;
      const stats = await storage.getEmployeeAttendanceStats(parseInt(employeeId));
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch employee attendance" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/manager/:managerId", async (req, res) => {
    try {
      const { managerId } = req.params;
      const stats = await storage.getManagerStats(parseInt(managerId));
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch manager stats" });
    }
  });

  app.get("/api/dashboard/employee/:employeeId", async (req, res) => {
    try {
      const { employeeId } = req.params;
      const stats = await storage.getEmployeeStats(parseInt(employeeId));
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch employee stats" });
    }
  });

  app.get("/api/dashboard/admin/:adminId", async (req, res) => {
    try {
      const { adminId } = req.params;
      const stats = await storage.getAdminStats(parseInt(adminId));
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  // Notifications
  app.get("/api/notifications/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const notifications = await storage.getNotificationsByUserId(parseInt(userId));
      res.json(notifications);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.patch("/api/notifications/:id/read", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.markNotificationAsRead(parseInt(id));
      res.json({ message: "Notification marked as read" });
    } catch (error) {
      res.status(500).json({ message: "Failed to update notification" });
    }
  });

  // Initialize sample data
  app.post("/api/init-sample-data", async (req, res) => {
    try {
      // Create sample admin
      const admin = await storage.createUser({
        username: "admin",
        password: "password123",
        role: "admin",
        firstName: "John",
        lastName: "Anderson",
        email: "admin@company.com"
      });

      // Create sample manager
      const manager = await storage.createUser({
        username: "manager1",
        password: "password123",
        role: "manager",
        firstName: "Sarah",
        lastName: "Mitchell",
        email: "sarah.mitchell@company.com"
      });

      // Create sample department
      const itDepartment = await storage.createDepartment({
        name: "Information Technology",
        description: "IT Department",
        managerId: manager.id,
        location: "Building A - Floor 3",
        shift: "Day Shift",
        schedule: JSON.stringify({ startTime: "09:00", endTime: "17:00", days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] })
      });

      // Create sample employees
      const sampleEmployees = [
        {
          employeeId: "EMP001",
          firstName: "Alex",
          lastName: "Johnson",
          department: "Information Technology",
          position: "Software Engineer",
          managerId: manager.id,
          profileImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d",
          isActive: true
        },
        {
          employeeId: "EMP002",
          firstName: "Sarah",
          lastName: "Chen",
          department: "Information Technology",
          position: "UX Designer",
          managerId: manager.id,
          profileImage: "https://pixabay.com/get/g247a71a9ae678e2a2ca77efd4385cfc0ec7336459f88cbf286ea1feb1984f732832bd152613a7c40114cf2f7ca4d2e6b8b747595b2fdd8f4ad6aeee2fddfd778_1280.jpg",
          isActive: true
        },
        {
          employeeId: "EMP003",
          firstName: "Marcus",
          lastName: "Williams",
          department: "Information Technology",
          position: "DevOps Engineer",
          managerId: manager.id,
          profileImage: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e",
          isActive: true
        },
        {
          employeeId: "EMP004",
          firstName: "Emma",
          lastName: "Davis",
          department: "Information Technology",
          position: "Project Manager",
          managerId: manager.id,
          profileImage: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80",
          isActive: true
        },
        {
          employeeId: "EMP005",
          firstName: "Michael",
          lastName: "Brown",
          department: "Information Technology",
          position: "Data Analyst",
          managerId: manager.id,
          profileImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e",
          isActive: true
        }
      ];

      const createdEmployees = [];
      for (const employeeData of sampleEmployees) {
        const employee = await storage.createEmployee(employeeData);
        createdEmployees.push(employee);
      }

      res.json({ 
        message: "Sample data initialized successfully",
        admin,
        manager,
        itDepartment,
        employees: createdEmployees
      });
    } catch (error) {
      console.error('Failed to initialize sample data:', error);
      res.status(500).json({ message: "Failed to initialize sample data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
