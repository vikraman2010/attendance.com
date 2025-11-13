export interface LoginAttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  email: string;
  employeeId: string;
  loginTime: string;
  logoutTime: string | null;
  location: {
    latitude: number;
    longitude: number;
    address: string;
    campusStatus?: {
      status: string;
      statusText: string;
      campusName: string;
      distance?: number;
    };
  } | null;
  sessionActive: boolean;
  deviceInfo: {
    userAgent: string;
    platform: string;
  };
}

export class LoginAttendanceService {
  
  /**
   * Record user login with location data
   */
  static async recordLogin(user: any, location?: any): Promise<void> {
    try {
      const loginRecord: LoginAttendanceRecord = {
        id: `login_${user.id}_${Date.now()}`,
        userId: user.id,
        userName: user.name,
        email: user.email,
        employeeId: user.employeeId,
        loginTime: new Date().toISOString(),
        logoutTime: null,
        location: location ? {
          latitude: location.latitude || 0,
          longitude: location.longitude || 0,
          address: location.address || 'Unknown Location',
          campusStatus: location.campusStatus || null
        } : null,
        sessionActive: true,
        deviceInfo: {
          userAgent: navigator.userAgent,
          platform: navigator.platform
        }
      };

      // Get existing records
      const existingRecords = this.getLoginRecords();
      
      // Close any active sessions for this user
      existingRecords.forEach(record => {
        if (record.userId === user.id && record.sessionActive) {
          record.sessionActive = false;
          record.logoutTime = new Date().toISOString();
        }
      });

      // Add new login record
      existingRecords.push(loginRecord);

      // Save to localStorage
      localStorage.setItem('login_attendance_records', JSON.stringify(existingRecords));
      
      console.log('Login attendance recorded:', loginRecord);
    } catch (error) {
      console.error('Failed to record login attendance:', error);
    }
  }

  /**
   * Record user logout
   */
  static async recordLogout(user: any): Promise<void> {
    try {
      const existingRecords = this.getLoginRecords();
      
      // Find active session for this user
      const activeSession = existingRecords.find(record => 
        record.userId === user.id && record.sessionActive
      );

      if (activeSession) {
        activeSession.sessionActive = false;
        activeSession.logoutTime = new Date().toISOString();
        
        // Save updated records
        localStorage.setItem('login_attendance_records', JSON.stringify(existingRecords));
        
        console.log('Logout recorded for user:', user.name);
      }
    } catch (error) {
      console.error('Failed to record logout:', error);
    }
  }

  /**
   * Get all login attendance records
   */
  static getLoginRecords(): LoginAttendanceRecord[] {
    try {
      const records = localStorage.getItem('login_attendance_records');
      return records ? JSON.parse(records) : [];
    } catch {
      return [];
    }
  }

  /**
   * Get active sessions
   */
  static getActiveSessions(): LoginAttendanceRecord[] {
    return this.getLoginRecords().filter(record => record.sessionActive);
  }

  /**
   * Get user's login history
   */
  static getUserLoginHistory(userId: string): LoginAttendanceRecord[] {
    return this.getLoginRecords().filter(record => record.userId === userId);
  }

  /**
   * Clear all login records (for testing/reset)
   */
  static clearAllRecords(): void {
    localStorage.removeItem('login_attendance_records');
  }
}
