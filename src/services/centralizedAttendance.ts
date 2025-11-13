export interface UserAttendanceData {
  userId: string;
  userName: string;
  email: string;
  employeeId: string;
  sessions: AttendanceSession[];
  totalSessions: number;
  totalHours: number;
  lastLogin: string;
  lastLogout: string | null;
  currentStatus: 'active' | 'offline';
}

export interface AttendanceSession {
  sessionId: string;
  checkInTime: string;
  checkOutTime: string | null;
  duration: string | null;
  totalHours: number | null;
  checkInLocation: {
    latitude: number;
    longitude: number;
    address: string;
    campusName: string;
    campusStatus: string;
  };
  checkOutLocation: {
    latitude: number;
    longitude: number;
    address: string;
    campusName: string;
    campusStatus: string;
  } | null;
  deviceInfo: {
    userAgent: string;
    platform: string;
    ipAddress?: string;
  };
  attendanceMethod: string;
  status: 'active' | 'completed';
}

export interface CentralizedAttendanceData {
  attendanceData: {
    reportGenerated: string;
    totalUsers: number;
    totalSessions: number;
    activeSessions: number;
    completedSessions: number;
    users: UserAttendanceData[];
  };
  metadata: {
    fileDescription: string;
    lastUpdated: string;
    version: string;
    campusLocation: string;
    geofenceCoordinates: number[][];
  };
}

export class CentralizedAttendanceService {
  private static readonly FILE_PATH = '../all-users-attendance.json';
  
  /**
   * Load centralized attendance data
   */
  static async loadAttendanceData(): Promise<CentralizedAttendanceData> {
    try {
      // In a real app, this would read from the actual file
      // For now, we'll use localStorage as a simulation
      const stored = localStorage.getItem('centralized_attendance_data');
      if (stored) {
        return JSON.parse(stored);
      }
      
      // Return default structure if no data exists
      return {
        attendanceData: {
          reportGenerated: new Date().toISOString(),
          totalUsers: 0,
          totalSessions: 0,
          activeSessions: 0,
          completedSessions: 0,
          users: []
        },
        metadata: {
          fileDescription: "Centralized attendance data for all users",
          lastUpdated: new Date().toISOString(),
          version: "1.0",
          campusLocation: "Rectangle Campus Boundary",
          geofenceCoordinates: [
            [77.8975071887516, 10.415281854976968],
            [77.90268758270668, 10.415281854976968],
            [77.90268758270668, 10.417965489366665],
            [77.8975071887516, 10.417965489366665],
            [77.8975071887516, 10.415281854976968]
          ]
        }
      };
    } catch (error) {
      console.error('Error loading centralized attendance data:', error);
      throw error;
    }
  }
  
  /**
   * Save centralized attendance data
   */
  static async saveAttendanceData(data: CentralizedAttendanceData): Promise<void> {
    try {
      // Update metadata
      data.metadata.lastUpdated = new Date().toISOString();
      data.attendanceData.reportGenerated = new Date().toISOString();
      
      // Calculate totals
      data.attendanceData.totalUsers = data.attendanceData.users.length;
      data.attendanceData.totalSessions = data.attendanceData.users.reduce(
        (total, user) => total + user.totalSessions, 0
      );
      data.attendanceData.activeSessions = data.attendanceData.users.reduce(
        (total, user) => total + user.sessions.filter(s => s.status === 'active').length, 0
      );
      data.attendanceData.completedSessions = data.attendanceData.users.reduce(
        (total, user) => total + user.sessions.filter(s => s.status === 'completed').length, 0
      );
      
      // Save to localStorage (simulating file write)
      localStorage.setItem('centralized_attendance_data', JSON.stringify(data, null, 2));
      
      // Also create downloadable file
      await this.exportToFile(data);
      
      console.log('Centralized attendance data saved successfully');
    } catch (error) {
      console.error('Error saving centralized attendance data:', error);
      throw error;
    }
  }
  
  /**
   * Record user login/check-in
   */
  static async recordUserLogin(user: any, location?: any): Promise<void> {
    try {
      const data = await this.loadAttendanceData();
      
      // Find or create user
      let userData = data.attendanceData.users.find(u => u.userId === user.id);
      if (!userData) {
        userData = {
          userId: user.id,
          userName: user.name,
          email: user.email,
          employeeId: user.employeeId,
          sessions: [],
          totalSessions: 0,
          totalHours: 0,
          lastLogin: new Date().toISOString(),
          lastLogout: null,
          currentStatus: 'active'
        };
        data.attendanceData.users.push(userData);
      }
      
      // Close any active sessions for this user
      userData.sessions.forEach(session => {
        if (session.status === 'active') {
          session.status = 'completed';
          session.checkOutTime = new Date().toISOString();
          session.duration = this.calculateDuration(session.checkInTime, session.checkOutTime);
          session.totalHours = this.calculateHours(session.checkInTime, session.checkOutTime);
        }
      });
      
      // Create new session
      const newSession: AttendanceSession = {
        sessionId: `session_${user.id}_${Date.now()}`,
        checkInTime: new Date().toISOString(),
        checkOutTime: null,
        duration: null,
        totalHours: null,
        checkInLocation: {
          latitude: location?.latitude || 0,
          longitude: location?.longitude || 0,
          address: location?.address || 'Unknown Location',
          campusName: location?.campusStatus?.campusName || 'Campus',
          campusStatus: location?.campusStatus?.statusText || 'Unknown Status'
        },
        checkOutLocation: null,
        deviceInfo: {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          ipAddress: 'N/A'
        },
        attendanceMethod: 'automatic_login',
        status: 'active'
      };
      
      userData.sessions.push(newSession);
      userData.totalSessions = userData.sessions.length;
      userData.lastLogin = newSession.checkInTime;
      userData.currentStatus = 'active';
      
      // Recalculate total hours
      userData.totalHours = userData.sessions
        .filter(s => s.totalHours !== null)
        .reduce((total, s) => total + (s.totalHours || 0), 0);
      
      await this.saveAttendanceData(data);
      
      console.log(`Login recorded for user: ${user.name}`);
    } catch (error) {
      console.error('Error recording user login:', error);
    }
  }
  
  /**
   * Record user logout/check-out
   */
  static async recordUserLogout(user: any, location?: any): Promise<void> {
    try {
      const data = await this.loadAttendanceData();
      
      const userData = data.attendanceData.users.find(u => u.userId === user.id);
      if (!userData) return;
      
      // Find active session
      const activeSession = userData.sessions.find(s => s.status === 'active');
      if (activeSession) {
        activeSession.status = 'completed';
        activeSession.checkOutTime = new Date().toISOString();
        activeSession.duration = this.calculateDuration(activeSession.checkInTime, activeSession.checkOutTime);
        activeSession.totalHours = this.calculateHours(activeSession.checkInTime, activeSession.checkOutTime);
        
        if (location) {
          activeSession.checkOutLocation = {
            latitude: location.latitude || 0,
            longitude: location.longitude || 0,
            address: location.address || 'Unknown Location',
            campusName: location.campusStatus?.campusName || 'Campus',
            campusStatus: location.campusStatus?.statusText || 'Unknown Status'
          };
        }
        
        userData.lastLogout = activeSession.checkOutTime;
        userData.currentStatus = 'offline';
        
        // Recalculate total hours
        userData.totalHours = userData.sessions
          .filter(s => s.totalHours !== null)
          .reduce((total, s) => total + (s.totalHours || 0), 0);
      }
      
      await this.saveAttendanceData(data);
      
      console.log(`Logout recorded for user: ${user.name}`);
    } catch (error) {
      console.error('Error recording user logout:', error);
    }
  }
  
  /**
   * Export data to downloadable JSON file
   */
  static async exportToFile(data: CentralizedAttendanceData): Promise<void> {
    try {
      const jsonStr = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      // Update the physical file by triggering download
      const a = document.createElement('a');
      a.href = url;
      a.download = 'all-users-attendance.json';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting to file:', error);
    }
  }
  
  /**
   * Get all users attendance data
   */
  static async getAllUsersData(): Promise<UserAttendanceData[]> {
    const data = await this.loadAttendanceData();
    return data.attendanceData.users;
  }
  
  /**
   * Get specific user attendance data
   */
  static async getUserData(userId: string): Promise<UserAttendanceData | null> {
    const data = await this.loadAttendanceData();
    return data.attendanceData.users.find(u => u.userId === userId) || null;
  }
  
  /**
   * Calculate duration between two timestamps
   */
  private static calculateDuration(startTime: string, endTime: string): string {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diffMs = end.getTime() - start.getTime();
    
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  }
  
  /**
   * Calculate hours between two timestamps
   */
  private static calculateHours(startTime: string, endTime: string): number {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diffMs = end.getTime() - start.getTime();
    
    return Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100;
  }
  
  /**
   * Clear all attendance data (for testing)
   */
  static async clearAllData(): Promise<void> {
    localStorage.removeItem('centralized_attendance_data');
    console.log('All centralized attendance data cleared');
  }
}
