const fs = require('fs');

// Input data
const attendanceData = [
    { "user_id": "S101", "name": "E. Student", "role": "student", "check_in_timestamp": "2025-11-13 08:00:00", "check_out_timestamp": "2025-11-13 16:00:00" },
    { "user_id": "A001", "name": "A. Admin", "role": "admin", "check_in_timestamp": "2025-11-13 09:05:00", "check_out_timestamp": "2025-11-13 17:05:00" },
    { "user_id": "A002", "name": "B. Manager", "role": "admin", "check_in_timestamp": "2025-11-13 09:15:00", "check_out_timestamp": null },
    { "user_id": "A001", "name": "A. Admin", "role": "admin", "check_in_timestamp": "2025-11-12 08:50:00", "check_out_timestamp": "2025-11-12 16:55:00" }
];

// Process data
const adminReport = attendanceData
    .filter(entry => entry.role === 'admin')
    .map(entry => ({
        admin_id: entry.user_id,
        name: entry.name,
        date: entry.check_in_timestamp.split(' ')[0],
        check_in: entry.check_in_timestamp.split(' ')[1],
        check_out: entry.check_out_timestamp ? 
                  entry.check_out_timestamp.split(' ')[1] : 
                  null
    }));

// Save to file
fs.writeFileSync(
    'admin_attendance_report.json',
    JSON.stringify(adminReport, null, 4)  // 4-space indentation
);

console.log('Admin attendance report generated successfully!');
