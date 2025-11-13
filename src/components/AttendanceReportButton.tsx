import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Download, FileText, Users, Clock } from 'lucide-react';
import { AttendanceReportService } from '@/services/attendanceReport';
import { useToast } from '@/hooks/use-toast';

export const AttendanceReportButton: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const { toast } = useToast();

  const generateReport = async () => {
    setLoading(true);
    try {
      const report = await AttendanceReportService.generateAttendanceReport();
      setReportData(report);
      
      toast({
        title: "Report Generated",
        description: `Found ${report.totalSessions} attendance sessions for ${report.totalUsers} users.`,
      });
    } catch (error) {
      console.error('Error generating report:', error);
      toast({
        title: "Report Error",
        description: "Failed to generate attendance report.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async () => {
    try {
      await AttendanceReportService.exportAttendanceReport();
      toast({
        title: "Report Exported",
        description: "Attendance report has been downloaded as JSON file.",
      });
    } catch (error) {
      console.error('Error exporting report:', error);
      toast({
        title: "Export Error",
        description: "Failed to export attendance report.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
            <FileText className="w-6 h-6 text-green-600" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold mb-1">Attendance Report</h2>
            <p className="text-muted-foreground">Generate detailed check-in/check-out report</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={generateReport}
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 mr-2" />
                  Generate Report
                </>
              )}
            </Button>
            <Button
              onClick={exportReport}
              className="bg-green-600 hover:bg-green-700"
            >
              <Download className="w-4 h-4 mr-2" />
              Export JSON
            </Button>
          </div>
        </div>

        {reportData && (
          <div className="bg-gray-50 rounded-lg p-4">
            {reportData.totalSessions === 0 ? (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">No Attendance Records Found</h3>
                <p className="text-gray-500 mb-4">No users have logged in yet.</p>
                <div className="bg-blue-50 rounded-lg p-4 text-left">
                  <h4 className="font-semibold text-blue-800 mb-2">To generate real attendance data:</h4>
                  <ol className="text-sm text-blue-700 space-y-1">
                    <li>1. Login with any email + password "psnapsna"</li>
                    <li>2. Attendance will be recorded automatically</li>
                    <li>3. Generate report again to see real data</li>
                  </ol>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div className="text-center">
                <div className="flex items-center justify-center mb-2">
                  <Users className="w-5 h-5 text-blue-600 mr-1" />
                  <span className="font-semibold text-2xl text-blue-600">
                    {reportData.totalUsers}
                  </span>
                </div>
                <p className="text-sm text-gray-600">Total Users</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center mb-2">
                  <Clock className="w-5 h-5 text-green-600 mr-1" />
                  <span className="font-semibold text-2xl text-green-600">
                    {reportData.totalSessions}
                  </span>
                </div>
                <p className="text-sm text-gray-600">Total Sessions</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center mb-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full mr-1"></div>
                  <span className="font-semibold text-2xl text-green-600">
                    {reportData.completedSessions}
                  </span>
                </div>
                <p className="text-sm text-gray-600">Completed</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center mb-2">
                  <div className="w-3 h-3 bg-orange-500 rounded-full mr-1"></div>
                  <span className="font-semibold text-2xl text-orange-600">
                    {reportData.activeSessions}
                  </span>
                </div>
                <p className="text-sm text-gray-600">Active</p>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="font-semibold mb-2">Report Summary</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Avg Duration:</span>
                  <span className="ml-2 font-medium">{reportData.summary.averageSessionDuration}</span>
                </div>
                <div>
                  <span className="text-gray-600">Longest:</span>
                  <span className="ml-2 font-medium">{reportData.summary.longestSession}</span>
                </div>
                <div>
                  <span className="text-gray-600">Main Campus:</span>
                  <span className="ml-2 font-medium">{reportData.campusStatistics.mainCampusCheckIns}</span>
                </div>
                <div>
                  <span className="text-gray-600">Secondary:</span>
                  <span className="ml-2 font-medium">{reportData.campusStatistics.secondaryCampusCheckIns}</span>
                </div>
              </div>
            </div>

            <div className="border-t pt-4 mt-4">
              <h3 className="font-semibold mb-2">Recent Sessions</h3>
              <div className="max-h-40 overflow-y-auto">
                {reportData.attendanceRecords.slice(0, 5).map((record: any, index: number) => (
                  <div key={record.id} className="flex justify-between items-center py-2 border-b border-gray-200 last:border-b-0">
                    <div>
                      <p className="font-medium">{record.userName}</p>
                      <p className="text-sm text-gray-600">{record.email}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">
                        {new Date(record.checkInTime).toLocaleDateString()} 
                        {' '}
                        {new Date(record.checkInTime).toLocaleTimeString()}
                      </p>
                      <p className="text-sm text-gray-600">
                        {record.status === 'completed' ? `Duration: ${record.duration}` : 'Active Session'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
              </>
            )}
          </div>
        )}
      </Card>
    </div>
  );
};
