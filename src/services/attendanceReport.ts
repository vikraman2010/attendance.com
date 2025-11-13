import { AttendanceHistoryService } from './attendanceHistory';

export interface DetailedAttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  email: string;
  employeeId: string;
  checkInTime: string;
  checkOutTime: string | null;
  duration: string | null;
  checkInLocation: {
    latitude: number;
    longitude: number;
    address: string;
    campusName: string;
    campusStatus: string;
  } | null;
  checkOutLocation: {
    latitude: number;
    longitude: number;
    address: string;
    campusName: string;
    campusStatus: string;
  } | null;
  date: string;
  status: 'active' | 'completed';
  totalHours: number | null;
  attendanceMethod: string;
  deviceInfo: {
    userAgent: string;
    platform: string;
    timestamp: string;
  };
}

export interface AttendanceReport {
  reportGenerated: string;
  totalUsers: number;
  totalSessions: number;
  activeSessions: number;
  completedSessions: number;
  reportPeriod: {
    startDate: string;
    endDate: string;
  };
  summary: {
    totalCheckIns: number;
    totalCheckOuts: number;
    averageSessionDuration: string;
    longestSession: string;
    shortestSession: string;
  };
  attendanceRecords: DetailedAttendanceRecord[];
  campusStatistics: {
    mainCampusCheckIns: number;
    secondaryCampusCheckIns: number;
    outsideCampusAttempts: number;
  };
}

export class AttendanceReportService {
  
  /**
   * Generate comprehensive attendance report
   */
  static async generateAttendanceReport(): Promise<AttendanceReport> {
    const attendanceHistory = await AttendanceHistoryService.loadHistory();
    const manualAttendance = this.getManualAttendanceRecords();
    const loginBasedRecords = this.getLoginBasedRecords();
    
    // Combine all attendance records
    const allRecords = [...attendanceHistory, ...manualAttendance, ...loginBasedRecords];
    
    // Process records into detailed format
    const detailedRecords = this.processAttendanceRecords(allRecords);
    
    // Calculate statistics
    const stats = this.calculateStatistics(detailedRecords);
    
    const report: AttendanceReport = {
      reportGenerated: new Date().toISOString(),
      totalUsers: this.getUniqueUsersCount(detailedRecords),
      totalSessions: detailedRecords.length,
      activeSessions: detailedRecords.filter(r => r.status === 'active').length,
      completedSessions: detailedRecords.filter(r => r.status === 'completed').length,
      reportPeriod: {
        startDate: this.getEarliestDate(detailedRecords),
        endDate: new Date().toISOString().split('T')[0]
      },
      summary: stats.summary,
      attendanceRecords: detailedRecords,
      campusStatistics: stats.campusStats
    };
    
    return report;
  }
  
  /**
   * Get manual attendance records from localStorage
   */
  private static getManualAttendanceRecords(): any[] {
    try {
      const records = localStorage.getItem('attendance_records');
      return records ? JSON.parse(records) : [];
    } catch {
      return [];
    }
  }

  /**
   * Get login-based attendance records (automatic on login)
   */
  private static getLoginBasedRecords(): any[] {
    try {
      const loginRecords = localStorage.getItem('login_attendance_records');
      return loginRecords ? JSON.parse(loginRecords) : [];
    } catch {
      return [];
    }
  }
  
  /**
   * Process raw attendance records into detailed format
   */
  private static processAttendanceRecords(records: any[]): DetailedAttendanceRecord[] {
    const processedRecords: DetailedAttendanceRecord[] = [];
    const userSessions = new Map<string, any>();
    
    // Group records by user and date
    records.forEach(record => {
      const userId = record.userId || record.id;
      const date = record.loginTime ? record.loginTime.split('T')[0] : 
                   record.timestamp ? record.timestamp.split('T')[0] : 
                   new Date().toISOString().split('T')[0];
      
      const sessionKey = `${userId}-${date}`;
      
      if (!userSessions.has(sessionKey)) {
        userSessions.set(sessionKey, {
          userId,
          userName: record.userName || record.name || 'Unknown User',
          email: record.email || 'unknown@email.com',
          employeeId: record.employeeId || 'N/A',
          checkInTime: record.loginTime || record.timestamp,
          checkOutTime: record.logoutTime || null,
          checkInLocation: record.location || null,
          checkOutLocation: null,
          date,
          attendanceMethod: record.method || 'manual'
        });
      } else {
        // Update with logout information
        const session = userSessions.get(sessionKey);
        if (record.logoutTime && !session.checkOutTime) {
          session.checkOutTime = record.logoutTime;
        }
      }
    });
    
    // Convert to detailed records
    userSessions.forEach((session, sessionKey) => {
      const detailedRecord: DetailedAttendanceRecord = {
        id: sessionKey,
        userId: session.userId,
        userName: session.userName,
        email: session.email,
        employeeId: session.employeeId,
        checkInTime: session.checkInTime || new Date().toISOString(),
        checkOutTime: session.checkOutTime,
        duration: session.checkOutTime ? 
          this.calculateDuration(session.checkInTime, session.checkOutTime) : null,
        checkInLocation: session.checkInLocation ? {
          latitude: session.checkInLocation.latitude || 0,
          longitude: session.checkInLocation.longitude || 0,
          address: session.checkInLocation.address || 'Unknown Location',
          campusName: session.checkInLocation.campusStatus?.campusName || 'Unknown Campus',
          campusStatus: session.checkInLocation.campusStatus?.statusText || 'Unknown Status'
        } : null,
        checkOutLocation: session.checkOutLocation,
        date: session.date,
        status: session.checkOutTime ? 'completed' : 'active',
        totalHours: session.checkOutTime ? 
          this.calculateHours(session.checkInTime, session.checkOutTime) : null,
        attendanceMethod: session.attendanceMethod,
        deviceInfo: {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          timestamp: new Date().toISOString()
        }
      };
      
      processedRecords.push(detailedRecord);
    });
    
    return processedRecords.sort((a, b) => 
      new Date(b.checkInTime).getTime() - new Date(a.checkInTime).getTime()
    );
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
    
    return Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100; // Round to 2 decimal places
  }
  
  /**
   * Calculate statistics from detailed records
   */
  private static calculateStatistics(records: DetailedAttendanceRecord[]) {
    const completedSessions = records.filter(r => r.status === 'completed');
    const durations = completedSessions
      .filter(r => r.totalHours !== null)
      .map(r => r.totalHours!);
    
    const campusStats = {
      mainCampusCheckIns: records.filter(r => 
        r.checkInLocation?.campusName?.includes('Main Campus')).length,
      secondaryCampusCheckIns: records.filter(r => 
        r.checkInLocation?.campusName?.includes('Secondary Campus')).length,
      outsideCampusAttempts: records.filter(r => 
        r.checkInLocation?.campusStatus?.includes('Outside')).length
    };
    
    const avgDuration = durations.length > 0 ? 
      durations.reduce((a, b) => a + b, 0) / durations.length : 0;
    
    return {
      summary: {
        totalCheckIns: records.length,
        totalCheckOuts: completedSessions.length,
        averageSessionDuration: avgDuration > 0 ? `${avgDuration.toFixed(1)}h` : '0h',
        longestSession: durations.length > 0 ? `${Math.max(...durations).toFixed(1)}h` : '0h',
        shortestSession: durations.length > 0 ? `${Math.min(...durations).toFixed(1)}h` : '0h'
      },
      campusStats
    };
  }
  
  /**
   * Get unique users count
   */
  private static getUniqueUsersCount(records: DetailedAttendanceRecord[]): number {
    const uniqueUsers = new Set(records.map(r => r.userId));
    return uniqueUsers.size;
  }
  
  /**
   * Get earliest date from records
   */
  private static getEarliestDate(records: DetailedAttendanceRecord[]): string {
    if (records.length === 0) return new Date().toISOString().split('T')[0];
    
    const dates = records.map(r => r.checkInTime).sort();
    return dates[0].split('T')[0];
  }
  
  /**
   * Export attendance report as JSON file
   */
  static async exportAttendanceReport(): Promise<void> {
    try {
      const report = await this.generateAttendanceReport();
      const jsonStr = JSON.stringify(report, null, 2);
      
      // Create downloadable file
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-report-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      console.log('Attendance report exported successfully');
    } catch (error) {
      console.error('Failed to export attendance report:', error);
      throw error;
    }
  }
  
  /**
   * Save attendance report to localStorage
   */
  static async saveAttendanceReport(): Promise<AttendanceReport> {
    const report = await this.generateAttendanceReport();
    localStorage.setItem('detailed_attendance_report', JSON.stringify(report));
    return report;
  }
}
