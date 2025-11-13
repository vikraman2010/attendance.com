import { Button } from "@/components/ui/button";
import { AttendanceHistoryService } from "@/services/attendanceHistory";

export const ExportButton = () => {
  const handleExport = async () => {
    try {
      await AttendanceHistoryService.exportHistory();
    } catch (error) {
      console.error("Failed to export attendance history:", error);
    }
  };

  return (
    <Button 
      variant="outline" 
      onClick={handleExport}
      className="mt-4"
    >
      Export Attendance History
    </Button>
  );
};
