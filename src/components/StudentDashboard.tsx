import React, { useState, useEffect } from 'react';
import { User, MapPin, Navigation, CheckCircle, XCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AttendanceHistory } from './AttendanceHistory';
import { AttendanceReportButton } from './AttendanceReportButton';
import { useToast } from '@/hooks/use-toast';
import { authService } from '@/services/auth';
import { useNavigate } from 'react-router-dom';
import { campusDetectionService } from '@/utils/campusDetection';

export const StudentDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  
  // Get current user from auth service
  const [user, setUser] = useState<any>(null);
  
  // Location state
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
    address?: string;
    campusStatus?: {
      status: 'IN_CAMPUS' | 'OUT_OF_CAMPUS';
      statusText: string;
      statusColor: string;
      campusName: string;
      distance?: number;
    };
  } | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);

  useEffect(() => {
    console.log('StudentDashboard: useEffect triggered');
    
    try {
      // Check for user and update state
      const currentUser = authService.getCurrentUser();
      console.log('StudentDashboard: Current user:', currentUser);
      
      if (!currentUser) {
        console.log('StudentDashboard: No user found, redirecting to login');
        navigate('/login', { replace: true });
        return;
      }
      
      setUser(currentUser);
      setError(null);
      
      // Simulate loading delay
      const timer = setTimeout(() => {
        console.log('StudentDashboard: Loading complete');
        setLoading(false);
      }, 1000);
      
      return () => clearTimeout(timer);
    } catch (err) {
      console.error('StudentDashboard: Error in useEffect:', err);
      setError('Failed to load user data');
      setLoading(false);
    }
  }, [navigate]);

  // Location functions
  const getCurrentLocation = async () => {
    setLocationLoading(true);
    try {
      if (!navigator.geolocation) {
        throw new Error('Geolocation is not supported by this browser');
      }

      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        });
      });

      const { latitude, longitude } = position.coords;
      
      // Get campus status
      const campusStatus = campusDetectionService.getCampusStatusDetails(latitude, longitude);
      
      // Try to get address from coordinates
      let address = 'Location detected';
      try {
        const response = await fetch(
          `https://api.opencagedata.com/geocode/v1/json?q=${latitude}+${longitude}&key=YOUR_API_KEY`
        );
        if (response.ok) {
          const data = await response.json();
          if (data.results && data.results[0]) {
            address = data.results[0].formatted;
          }
        }
      } catch (geocodeError) {
        console.log('Geocoding failed, using coordinates only');
        address = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
      }

      setLocation({ latitude, longitude, address, campusStatus });
      
      toast({
        title: "Location Updated",
        description: `Current location: ${address}`,
      });
    } catch (error) {
      console.error('Location error:', error);
      toast({
        title: "Location Error",
        description: "Failed to get current location. Please enable location services.",
        variant: "destructive",
      });
    } finally {
      setLocationLoading(false);
    }
  };

  // Auto-get location on component mount
  useEffect(() => {
    if (user && !location) {
      getCurrentLocation();
    }
  }, [user]);

  // Logout function
  const handleLogout = async () => {
    try {
      console.log('Logout process started');
      
      // Show immediate feedback
      toast({
        title: "Logging out...",
        description: "Signing you out of the system.",
      });
      
      // Clear auth service and localStorage
      await authService.signOut();
      
      // Clear all component state
      setUser(null);
      setLocation(null);
      setLoading(false);
      setLocationLoading(false);
      setAttendanceLoading(false);
      
      // Additional cleanup - remove any remaining auth data
      localStorage.removeItem('coal_worker_auth');
      localStorage.removeItem('registeredLocations');
      localStorage.removeItem('activeLocationId');
      
      console.log('Logout cleanup completed, navigating to login');
      
      // Navigate to login page
      navigate('/login', { replace: true });
      
      // Success message
      toast({
        title: "Logged out successfully",
        description: "You have been signed out. Redirecting to login page.",
      });
      
    } catch (error) {
      console.error('Logout error:', error);
      
      // Even if there's an error, clear everything and redirect
      setUser(null);
      localStorage.clear();
      navigate('/login', { replace: true });
      
      toast({
        title: "Logged out",
        description: "You have been signed out.",
      });
    }
  };

  // Mark attendance function
  const markAttendance = async () => {
    if (!location) {
      toast({
        title: "Location Required",
        description: "Please get your current location first.",
        variant: "destructive",
      });
      return;
    }

    setAttendanceLoading(true);
    try {
      const attendanceValidation = campusDetectionService.canMarkAttendance(
        location.latitude, 
        location.longitude
      );

      if (!attendanceValidation.canMark) {
        toast({
          title: "Cannot Mark Attendance",
          description: attendanceValidation.reason,
          variant: "destructive",
        });
        return;
      }

      // Create attendance record
      const attendanceRecord = {
        userId: user.id,
        userName: user.name,
        employeeId: user.employeeId,
        timestamp: new Date().toISOString(),
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          address: location.address,
          campusStatus: location.campusStatus
        },
        type: 'check-in',
        method: 'geolocation'
      };

      // Save to localStorage (in a real app, this would be sent to a server)
      const existingRecords = JSON.parse(localStorage.getItem('attendance_records') || '[]');
      existingRecords.push(attendanceRecord);
      localStorage.setItem('attendance_records', JSON.stringify(existingRecords));

      toast({
        title: "Attendance Marked",
        description: `Successfully marked attendance at ${location.campusStatus?.campusName}`,
      });

    } catch (error) {
      console.error('Attendance marking error:', error);
      toast({
        title: "Attendance Error",
        description: "Failed to mark attendance. Please try again.",
        variant: "destructive",
      });
    } finally {
      setAttendanceLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading student data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-primary text-white rounded"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">User not found</p>
          <button 
            onClick={() => navigate('/login', { replace: true })} 
            className="px-4 py-2 bg-primary text-white rounded"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  console.log('StudentDashboard: Rendering dashboard for user:', user);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <Card className="p-6 attendance-card">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="w-8 h-8 text-primary" />
              </div>
              <div className="flex-1">
                <h1 className="text-2xl font-bold mb-1">{user.name}</h1>
                <div className="flex items-center gap-4 text-muted-foreground">
                  <span>Employee ID: {user.employeeId}</span>
                  <span>•</span>
                  <span>Role: {user.role}</span>
                </div>
              </div>
              <div className="text-right space-y-2">
                <p className="text-sm text-muted-foreground">Today</p>
                <p className="text-lg font-semibold">{new Date().toLocaleDateString()}</p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={getCurrentLocation}
                    disabled={locationLoading}
                  >
                    {locationLoading ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
                    ) : (
                      <Navigation className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                  >
                    Logout
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Location & Attendance Card */}
          <Card className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <MapPin className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-semibold mb-1">Location & Attendance</h2>
                <p className="text-muted-foreground">Your current GPS location and campus status</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={getCurrentLocation}
                  disabled={locationLoading}
                >
                  {locationLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                      Getting Location...
                    </>
                  ) : (
                    <>
                      <Navigation className="w-4 h-4 mr-2" />
                      Refresh Location
                    </>
                  )}
                </Button>
                {location && location.campusStatus?.status === 'IN_CAMPUS' && (
                  <Button
                    onClick={markAttendance}
                    disabled={attendanceLoading}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {attendanceLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                        Marking...
                      </>
                    ) : (
                      <>
                        <Clock className="w-4 h-4 mr-2" />
                        Mark Attendance
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
            
            {location ? (
              <div className="bg-gray-50 rounded-lg p-4">
                {/* Campus Status */}
                <div className="mb-4 p-3 rounded-lg border-2 border-dashed" 
                     style={{
                       borderColor: location.campusStatus?.status === 'IN_CAMPUS' ? '#16a34a' : '#dc2626',
                       backgroundColor: location.campusStatus?.status === 'IN_CAMPUS' ? '#f0fdf4' : '#fef2f2'
                     }}>
                  <div className="flex items-center gap-3">
                    {location.campusStatus?.status === 'IN_CAMPUS' ? (
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-600" />
                    )}
                    <div className="flex-1">
                      <p className={`font-semibold ${location.campusStatus?.statusColor}`}>
                        {location.campusStatus?.statusText}
                      </p>
                      <p className="text-sm text-gray-600">
                        {location.campusStatus?.status === 'IN_CAMPUS' 
                          ? `You are inside ${location.campusStatus.campusName}` 
                          : `You are ${location.campusStatus?.distance}m away from ${location.campusStatus?.campusName}`
                        }
                      </p>
                    </div>
                    {location.campusStatus?.status === 'IN_CAMPUS' && (
                      <div className="text-green-600 text-sm font-medium">
                        ✓ Can mark attendance
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Address</p>
                    <p className="text-gray-900">{location.address || 'Address not available'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Coordinates</p>
                    <p className="text-gray-900 font-mono text-sm">
                      {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                    </p>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <a
                    href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    <MapPin className="w-4 h-4 mr-1" />
                    View on Google Maps
                  </a>
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <MapPin className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600">Location not detected</p>
                <p className="text-sm text-gray-500 mt-1">
                  Click "Refresh Location" to get your current position
                </p>
              </div>
            )}
          </Card>

          <AttendanceReportButton />
          
          <AttendanceHistory studentId={user?.id || ''} />
        </div>
      </div>
    </div>
  );
};