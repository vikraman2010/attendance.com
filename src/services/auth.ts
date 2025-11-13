// Mock Authentication Service for Development
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'worker' | 'admin' | 'supervisor';
  employeeId: string;
}

export interface AuthResponse {
  user: User | null;
  error: string | null;
}

// Mock users database
const MOCK_USERS: User[] = [
  {
    id: '1',
    email: 'vikramank23cb@psnacet.edu.in',
    name: 'Vikram Kumar',
    role: 'worker',
    employeeId: 'CW001'
  },
  {
    id: '2',
    email: 'admin@coalmine.com',
    name: 'Mine Administrator',
    role: 'admin',
    employeeId: 'ADM001'
  },
  {
    id: '3',
    email: 'supervisor@coalmine.com',
    name: 'Site Supervisor',
    role: 'supervisor',
    employeeId: 'SUP001'
  }
];

import { AttendanceHistoryService } from "./attendanceHistory";
import { LoginAttendanceService } from "./loginAttendance";
import { CentralizedAttendanceService } from "./centralizedAttendance";

class AuthService {
  private currentUser: User | null = null;

  async signIn(email: string, password: string): Promise<AuthResponse> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Check if password is "psnapsna"
    if (password !== 'psnapsna') {
      return {
        user: null,
        error: 'Invalid password. Use "psnapsna" to login.'
      };
    }

    // Check if email has valid format (contains @ symbol)
    if (!email.includes('@') || email.split('@').length !== 2 || !email.split('@')[1].includes('.')) {
      return {
        user: null,
        error: 'Please enter a valid email address.'
      };
    }

    // Find existing user by email or create a new one
    let user = MOCK_USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
    
    if (!user) {
      // Create a new user for any valid email address
      const name = email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      const employeeId = `EMP${String(MOCK_USERS.length + 1).padStart(3, '0')}`;
      
      user = {
        id: (MOCK_USERS.length + 1).toString(),
        email: email.toLowerCase(),
        name: name,
        role: 'worker',
        employeeId: employeeId
      };
      
      // Add to mock users array
      MOCK_USERS.push(user);
    }

    this.currentUser = user;
    
    // Store in localStorage for persistence
    localStorage.setItem('coal_worker_auth', JSON.stringify(user));

    // Record login in attendance history
    await AttendanceHistoryService.recordLogin(user);
    
    // Record automatic login attendance (for JSON reports)
    await LoginAttendanceService.recordLogin(user);
    
    // Record in centralized attendance file
    await CentralizedAttendanceService.recordUserLogin(user);

    return {
      user,
      error: null
    };
  }

  async signOut(): Promise<void> {
    const currentUser = this.currentUser;
    await AttendanceHistoryService.recordLogout(currentUser);
    
    // Record logout in login attendance
    if (currentUser) {
      await LoginAttendanceService.recordLogout(currentUser);
      
      // Record logout in centralized attendance file
      await CentralizedAttendanceService.recordUserLogout(currentUser);
    }
    
    this.currentUser = null;
    localStorage.removeItem('coal_worker_auth');
  }

  getCurrentUser(): User | null {
    if (this.currentUser) {
      return this.currentUser;
    }

    // Try to restore from localStorage
    const stored = localStorage.getItem('coal_worker_auth');
    if (stored) {
      try {
        this.currentUser = JSON.parse(stored);
        return this.currentUser;
      } catch (e) {
        localStorage.removeItem('coal_worker_auth');
      }
    }

    return null;
  }

  isAuthenticated(): boolean {
    return this.getCurrentUser() !== null;
  }

  hasRole(role: string): boolean {
    const user = this.getCurrentUser();
    return user?.role === role;
  }

  async signUp(email: string, password: string, name: string): Promise<AuthResponse> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Check if password is "psnapsna"
    if (password !== 'psnapsna') {
      return {
        user: null,
        error: 'Invalid password. Use "psnapsna" to signup.'
      };
    }

    // Check if email has valid format (contains @ symbol)
    if (!email.includes('@') || email.split('@').length !== 2 || !email.split('@')[1].includes('.')) {
      return {
        user: null,
        error: 'Please enter a valid email address.'
      };
    }

    // Check if user already exists, if so, just sign them in
    const existingUser = MOCK_USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      this.currentUser = existingUser;
      localStorage.setItem('coal_worker_auth', JSON.stringify(existingUser));
      
      // Record login in attendance history
      await AttendanceHistoryService.recordLogin(existingUser);
      
      // Record automatic login attendance (for JSON reports)
      await LoginAttendanceService.recordLogin(existingUser);
      
      // Record in centralized attendance file
      await CentralizedAttendanceService.recordUserLogin(existingUser);
      
      return {
        user: existingUser,
        error: null
      };
    }

    // Create new user
    const newUser: User = {
      id: (MOCK_USERS.length + 1).toString(),
      email: email.toLowerCase(),
      name: name || email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      role: 'worker',
      employeeId: `EMP${String(MOCK_USERS.length + 1).padStart(3, '0')}`
    };

    MOCK_USERS.push(newUser);
    this.currentUser = newUser;
    
    localStorage.setItem('coal_worker_auth', JSON.stringify(newUser));

    // Record login in attendance history
    await AttendanceHistoryService.recordLogin(newUser);
    
    // Record automatic login attendance (for JSON reports)
    await LoginAttendanceService.recordLogin(newUser);
    
    // Record in centralized attendance file
    await CentralizedAttendanceService.recordUserLogin(newUser);

    return {
      user: newUser,
      error: null
    };
  }

  // Reset password (mock implementation)
  async resetPassword(email: string): Promise<{ error: string | null }> {
    await new Promise(resolve => setTimeout(resolve, 1000));

    const user = MOCK_USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return { error: 'User not found' };
    }

    // In a real implementation, this would send an email
    console.log(`Password reset email sent to ${email}`);
    return { error: null };
  }
}

export const authService = new AuthService();
