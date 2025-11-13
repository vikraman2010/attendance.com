interface AttendanceRecord {
  userId: string;
  name: string;
  email: string;
  loginTime: string;
  logoutTime: string;
}

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  employeeId: string;
}

const HISTORY_FILE = 'attendanceofstudent.json';

export class AttendanceHistoryService {
  static async recordLogin(user?: User) {
    if (!user) return;

    const record: AttendanceRecord = {
      userId: user.id,
      name: user.name,
      email: user.email,
      loginTime: new Date().toISOString(),
      logoutTime: ''
    };

    AttendanceHistoryService.saveRecord(record);
  }

  static async recordLogout(user?: User) {
    if (!user) return;

    const history = await AttendanceHistoryService.loadHistory();
    const record = history.find(r => 
      r.userId === user.id && r.logoutTime === ''
    );

    if (record) {
      record.logoutTime = new Date().toISOString();
      AttendanceHistoryService.saveHistory(history);
    }
  }

  static async exportHistory() {
    const history = await AttendanceHistoryService.loadHistory();
    const jsonStr = JSON.stringify(history, null, 2);
    
    // Create downloadable file
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = HISTORY_FILE;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  static async loadHistory(): Promise<AttendanceRecord[]> {
    try {
      const stored = localStorage.getItem('attendance_history');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  private static saveHistory(history: AttendanceRecord[]) {
    localStorage.setItem('attendance_history', JSON.stringify(history));
  }

  private static async saveRecord(record: AttendanceRecord) {
    const history = await AttendanceHistoryService.loadHistory();
    history.push(record);
    AttendanceHistoryService.saveHistory(history);
  }
};
