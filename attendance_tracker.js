import fs from 'fs';
import path from 'path';

// File path for storing attendance data
const DATA_FILE = path.join(process.cwd(), 'attendance_records.json');

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, '[]');
}

// Function to record check-in/check-out
export function recordAttendance(user_id, name, role, action) {
    // Read existing data
    let records = [];
    try {
        records = JSON.parse(fs.readFileSync(DATA_FILE));
    } catch (err) {
        console.error('Error reading data file:', err);
    }

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    
    // Find existing record without checkout
    const openRecordIndex = records.findIndex(r => 
        r.user_id === user_id && r.check_out_timestamp === null
    );

    if (action === 'checkin') {
        if (openRecordIndex !== -1) {
            console.log(`User ${name} already checked in. Cannot check in again.`);
            return;
        }
        
        // Create new check-in record
        records.push({
            user_id,
            name,
            role,
            check_in_timestamp: timestamp,
            check_out_timestamp: null
        });
        console.log(`Checked in: ${name} at ${timestamp}`);
    } 
    else if (action === 'checkout') {
        if (openRecordIndex === -1) {
            console.log(`No open session found for ${name}. Cannot check out.`);
            return;
        }
        
        // Update existing record with checkout time
        records[openRecordIndex].check_out_timestamp = timestamp;
        console.log(`Checked out: ${name} at ${timestamp}`);
    }

    // Save updated records
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 4));
        console.log('Attendance records updated successfully!');
    } catch (err) {
        console.error('Error saving data:', err);
    }
}

// Function to get all attendance records
export function getAllRecords() {
    try {
        return JSON.parse(fs.readFileSync(DATA_FILE));
    } catch (err) {
        console.error('Error reading data:', err);
        return [];
    }
}

// Example usage:
// Check in a user
recordAttendance('S101', 'E. Student', 'student', 'checkin');

// Check out the same user after some time
setTimeout(() => {
    recordAttendance('S101', 'E. Student', 'student', 'checkout');
}, 5000);

// Get all records after 6 seconds
setTimeout(() => {
    console.log('All Attendance Records:');
    console.log(getAllRecords());
}, 6000);
