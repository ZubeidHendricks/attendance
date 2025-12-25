import { 
  users, 
  employees, 
  departments, 
  attendanceRecords, 
  notifications,
  type User, 
  type InsertUser,
  type Employee,
  type InsertEmployee,
  type Department,
  type InsertDepartment,
  type AttendanceRecord,
  type InsertAttendanceRecord,
  type Notification,
  type InsertNotification
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, count } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Employee methods
  getEmployee(id: number): Promise<Employee | undefined>;
  getEmployeeByEmployeeId(employeeId: string): Promise<Employee | undefined>;
  getEmployeesByManagerId(managerId: number): Promise<Employee[]>;
  getAllEmployees(): Promise<Employee[]>;
  createEmployee(employee: InsertEmployee): Promise<Employee>;
  updateEmployeeFaceEncodings(id: number, encodings: string): Promise<Employee | undefined>;

  // Department methods
  getDepartment(id: number): Promise<Department | undefined>;
  getDepartmentsByManagerId(managerId: number): Promise<Department[]>;
  createDepartment(departmentData: InsertDepartment): Promise<Department>;

  // Attendance methods
  getAttendanceRecord(id: number): Promise<AttendanceRecord | undefined>;
  getAttendanceByEmployeeAndDate(employeeId: number, date: Date): Promise<AttendanceRecord[]>;
  getAttendanceByDepartmentAndDate(departmentId: number, date: Date): Promise<AttendanceRecord[]>;
  getEmployeeAttendanceStats(employeeId: number): Promise<any>;
  createAttendanceRecord(record: InsertAttendanceRecord): Promise<AttendanceRecord>;
  markMultipleAttendance(records: InsertAttendanceRecord[]): Promise<AttendanceRecord[]>;

  // Notification methods
  getNotificationsByUserId(userId: number): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(id: number): Promise<void>;

  // Dashboard stats
  getManagerStats(managerId: number): Promise<any>;
  getEmployeeStats(employeeId: number): Promise<any>;
  getAdminStats(adminId: number): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  // Employee methods
  async getEmployee(id: number): Promise<Employee | undefined> {
    const [employee] = await db.select().from(employees).where(eq(employees.id, id));
    return employee || undefined;
  }

  async getEmployeeByEmployeeId(employeeId: string): Promise<Employee | undefined> {
    const [employee] = await db.select().from(employees).where(eq(employees.employeeId, employeeId));
    return employee || undefined;
  }

  async getEmployeesByManagerId(managerId: number): Promise<Employee[]> {
    return await db.select().from(employees).where(eq(employees.managerId, managerId));
  }

  async getAllEmployees(): Promise<Employee[]> {
    return await db.select().from(employees).where(eq(employees.isActive, true));
  }

  async createEmployee(insertEmployee: InsertEmployee): Promise<Employee> {
    const [employee] = await db
      .insert(employees)
      .values(insertEmployee)
      .returning();
    return employee;
  }

  async updateEmployeeFaceEncodings(id: number, encodings: string): Promise<Employee | undefined> {
    const [employee] = await db
      .update(employees)
      .set({ faceEncodings: encodings })
      .where(eq(employees.id, id))
      .returning();
    return employee || undefined;
  }

  // Department methods
  async getDepartment(id: number): Promise<Department | undefined> {
    const [departmentData] = await db.select().from(departments).where(eq(departments.id, id));
    return departmentData || undefined;
  }

  async getDepartmentsByManagerId(managerId: number): Promise<Department[]> {
    return await db.select().from(departments).where(eq(departments.managerId, managerId));
  }

  async createDepartment(insertDepartment: InsertDepartment): Promise<Department> {
    const [departmentData] = await db
      .insert(departments)
      .values(insertDepartment)
      .returning();
    return departmentData;
  }

  // Attendance methods
  async getAttendanceRecord(id: number): Promise<AttendanceRecord | undefined> {
    const [record] = await db.select().from(attendanceRecords).where(eq(attendanceRecords.id, id));
    return record || undefined;
  }

  async getAttendanceByEmployeeAndDate(employeeId: number, date: Date): Promise<AttendanceRecord[]> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return await db
      .select()
      .from(attendanceRecords)
      .where(
        and(
          eq(attendanceRecords.employeeId, employeeId),
          sql`${attendanceRecords.date} >= ${startOfDay}`,
          sql`${attendanceRecords.date} <= ${endOfDay}`
        )
      );
  }

  async getAttendanceByDepartmentAndDate(departmentId: number, date: Date): Promise<AttendanceRecord[]> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return await db
      .select({
        id: attendanceRecords.id,
        employeeId: attendanceRecords.employeeId,
        departmentId: attendanceRecords.departmentId,
        date: attendanceRecords.date,
        status: attendanceRecords.status,
        timeIn: attendanceRecords.timeIn,
        timeOut: attendanceRecords.timeOut,
        recognitionConfidence: attendanceRecords.recognitionConfidence,
        notes: attendanceRecords.notes,
        markedBy: attendanceRecords.markedBy,
        createdAt: attendanceRecords.createdAt,
        employee: {
          id: employees.id,
          employeeId: employees.employeeId,
          firstName: employees.firstName,
          lastName: employees.lastName,
        }
      })
      .from(attendanceRecords)
      .leftJoin(employees, eq(attendanceRecords.employeeId, employees.id))
      .where(
        and(
          eq(attendanceRecords.departmentId, departmentId),
          sql`${attendanceRecords.date} >= ${startOfDay}`,
          sql`${attendanceRecords.date} <= ${endOfDay}`
        )
      );
  }

  async getEmployeeAttendanceStats(employeeId: number): Promise<any> {
    const totalDays = await db
      .select({ count: count() })
      .from(attendanceRecords)
      .where(eq(attendanceRecords.employeeId, employeeId));

    const presentDays = await db
      .select({ count: count() })
      .from(attendanceRecords)
      .where(
        and(
          eq(attendanceRecords.employeeId, employeeId),
          eq(attendanceRecords.status, 'present')
        )
      );

    const lateDays = await db
      .select({ count: count() })
      .from(attendanceRecords)
      .where(
        and(
          eq(attendanceRecords.employeeId, employeeId),
          eq(attendanceRecords.status, 'late')
        )
      );

    const total = totalDays[0]?.count || 0;
    const present = presentDays[0]?.count || 0;
    const late = lateDays[0]?.count || 0;
    const absent = total - present - late;

    return {
      totalDays: total,
      presentDays: present,
      absentDays: absent,
      lateDays: late,
      attendancePercentage: total > 0 ? ((present + late) / total * 100).toFixed(1) : 0
    };
  }

  async createAttendanceRecord(insertRecord: InsertAttendanceRecord): Promise<AttendanceRecord> {
    const [record] = await db
      .insert(attendanceRecords)
      .values(insertRecord)
      .returning();
    return record;
  }

  async markMultipleAttendance(records: InsertAttendanceRecord[]): Promise<AttendanceRecord[]> {
    return await db
      .insert(attendanceRecords)
      .values(records)
      .returning();
  }

  // Notification methods
  async getNotificationsByUserId(userId: number): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const [notification] = await db
      .insert(notifications)
      .values(insertNotification)
      .returning();
    return notification;
  }

  async markNotificationAsRead(id: number): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id));
  }

  // Dashboard stats
  async getManagerStats(managerId: number): Promise<any> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get all employees under this manager
    const managedEmployees = await db
      .select()
      .from(employees)
      .where(eq(employees.managerId, managerId));

    if (managedEmployees.length === 0) {
      return {
        totalEmployees: 0,
        presentToday: 0,
        absentToday: 0,
        attendanceRate: 0
      };
    }

    const employeeIds = managedEmployees.map(e => e.id);

    // Get today's attendance for all employees
    const todayAttendance = employeeIds.length > 0 ? await db
      .select()
      .from(attendanceRecords)
      .where(
        and(
          sql`${attendanceRecords.employeeId} IN (${sql.join(employeeIds.map(id => sql`${id}`), sql`, `)})`,
          sql`${attendanceRecords.date} >= ${today}`
        )
      ) : [];

    const presentToday = todayAttendance.filter(a => a.status === 'present' || a.status === 'late').length;

    return {
      totalEmployees: managedEmployees.length,
      presentToday,
      absentToday: managedEmployees.length - presentToday,
      attendanceRate: managedEmployees.length > 0 ? 
        (presentToday / managedEmployees.length * 100).toFixed(1) : 0
    };
  }

  async getEmployeeStats(employeeId: number): Promise<any> {
    return await this.getEmployeeAttendanceStats(employeeId);
  }

  async getAdminStats(adminId: number): Promise<any> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const totalEmployees = await db
      .select({ count: count() })
      .from(employees)
      .where(eq(employees.isActive, true));

    // Get today's attendance
    const todayAttendance = await db
      .select()
      .from(attendanceRecords)
      .where(sql`${attendanceRecords.date} >= ${today}`);

    const presentToday = todayAttendance.filter(a => a.status === 'present' || a.status === 'late').length;

    return {
      totalEmployees: totalEmployees[0]?.count || 0,
      presentToday,
      absentToday: (totalEmployees[0]?.count || 0) - presentToday,
      attendanceRate: totalEmployees[0]?.count > 0 ? 
        (presentToday / totalEmployees[0].count * 100).toFixed(1) : 0
    };
  }
}

export const storage = new DatabaseStorage();
