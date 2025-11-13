import campusGeofence from '../config/campusGeofence.json';

export interface CampusLocation {
  latitude: number;
  longitude: number;
  timestamp: number;
  isInCampus: boolean;
  campusName?: string;
  distanceFromCampus?: number;
}

export interface CampusGeofence {
  type: string;
  features: Array<{
    type: string;
    properties: {
      name: string;
      description: string;
      campusId: string;
      isActive: boolean;
    };
    geometry: {
      type: string;
      coordinates: number[][][];
    };
  }>;
}

export class CampusDetectionService {
  private campusGeofence: CampusGeofence;

  constructor() {
    this.campusGeofence = campusGeofence as CampusGeofence;
  }

  /**
   * Check if a point is inside a polygon using ray casting algorithm
   */
  private isPointInPolygon(point: [number, number], polygon: number[][]): boolean {
    const [x, y] = point;
    let inside = false;

    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [xi, yi] = polygon[i];
      const [xj, yj] = polygon[j];

      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
        inside = !inside;
      }
    }

    return inside;
  }

  /**
   * Calculate distance from point to polygon boundary
   */
  private distanceToPolygon(point: [number, number], polygon: number[][]): number {
    let minDistance = Infinity;

    for (let i = 0; i < polygon.length - 1; i++) {
      const [x1, y1] = polygon[i];
      const [x2, y2] = polygon[i + 1];
      const distance = this.distanceToLineSegment(point, [x1, y1], [x2, y2]);
      minDistance = Math.min(minDistance, distance);
    }

    return minDistance * 111000; // Convert degrees to meters (approximate)
  }

  /**
   * Calculate distance from point to line segment
   */
  private distanceToLineSegment(point: [number, number], lineStart: [number, number], lineEnd: [number, number]): number {
    const [px, py] = point;
    const [x1, y1] = lineStart;
    const [x2, y2] = lineEnd;

    const A = px - x1;
    const B = py - y1;
    const C = x2 - x1;
    const D = y2 - y1;

    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    let param = -1;

    if (lenSq !== 0) {
      param = dot / lenSq;
    }

    let xx, yy;

    if (param < 0) {
      xx = x1;
      yy = y1;
    } else if (param > 1) {
      xx = x2;
      yy = y2;
    } else {
      xx = x1 + param * C;
      yy = y1 + param * D;
    }

    const dx = px - xx;
    const dy = py - yy;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Check if current location is within campus boundaries
   */
  checkCampusStatus(latitude: number, longitude: number): CampusLocation {
    const point: [number, number] = [longitude, latitude]; // Note: GeoJSON uses [lng, lat]
    const timestamp = Date.now();

    let closestCampus: CampusLocation | null = null;
    let minDistance = Infinity;

    for (const feature of this.campusGeofence.features) {
      if (!feature.properties.isActive) continue;

      const polygon = feature.geometry.coordinates[0]; // First ring of polygon
      const isInCampus = this.isPointInPolygon(point, polygon);
      
      if (isInCampus) {
        // If inside any campus, return immediately
        return {
          latitude,
          longitude,
          timestamp,
          isInCampus: true,
          campusName: feature.properties.name,
          distanceFromCampus: 0
        };
      }

      // Calculate distance to this campus
      const distanceFromCampus = this.distanceToPolygon(point, polygon);
      
      if (distanceFromCampus < minDistance) {
        minDistance = distanceFromCampus;
        closestCampus = {
          latitude,
          longitude,
          timestamp,
          isInCampus: false,
          campusName: feature.properties.name,
          distanceFromCampus: Math.round(distanceFromCampus)
        };
      }
    }

    // Return closest campus if outside all campuses
    return closestCampus || {
      latitude,
      longitude,
      timestamp,
      isInCampus: false,
      campusName: 'Unknown Campus',
      distanceFromCampus: 0
    };
  }

  /**
   * Get campus status with detailed information
   */
  getCampusStatusDetails(latitude: number, longitude: number): {
    status: 'IN_CAMPUS' | 'OUT_OF_CAMPUS';
    statusText: string;
    statusColor: string;
    campusName: string;
    distance?: number;
    coordinates: string;
  } {
    const campusLocation = this.checkCampusStatus(latitude, longitude);
    
    if (campusLocation.isInCampus) {
      return {
        status: 'IN_CAMPUS',
        statusText: 'Inside Campus',
        statusColor: 'text-green-600',
        campusName: campusLocation.campusName || 'Campus',
        coordinates: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
      };
    } else {
      return {
        status: 'OUT_OF_CAMPUS',
        statusText: 'Outside Campus',
        statusColor: 'text-red-600',
        campusName: campusLocation.campusName || 'Campus',
        distance: campusLocation.distanceFromCampus,
        coordinates: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
      };
    }
  }

  /**
   * Validate if attendance can be marked from current location
   */
  canMarkAttendance(latitude: number, longitude: number): {
    canMark: boolean;
    reason: string;
  } {
    const campusStatus = this.checkCampusStatus(latitude, longitude);
    
    if (campusStatus.isInCampus) {
      return {
        canMark: true,
        reason: 'You are within campus boundaries'
      };
    } else {
      const distance = campusStatus.distanceFromCampus || 0;
      return {
        canMark: false,
        reason: `You are ${Math.round(distance)}m away from campus. Please move closer to mark attendance.`
      };
    }
  }

  /**
   * Get campus boundary coordinates for map display
   */
  getCampusBoundary(): number[][][] {
    const activeCampus = this.campusGeofence.features.find(f => f.properties.isActive);
    return activeCampus ? activeCampus.geometry.coordinates : [];
  }
}

// Singleton instance
export const campusDetectionService = new CampusDetectionService();
