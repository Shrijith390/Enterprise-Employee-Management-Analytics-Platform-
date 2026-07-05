// src/services/api.js
import { format } from 'date-fns';  // ← ADD THIS IMPORT

const API_BASE_URL = '/api';

const fetchAPI = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error);
    throw error;
  }
};

// ==================== ATTENDANCE APIS ====================
export const getDashboard = () => fetchAPI('/attendance/dashboard');
export const getTodayAttendance = () => fetchAPI('/attendance/today');
export const getWeeklyTrend = (days = 7) => fetchAPI(`/attendance/weekly-trend?days=${days}`);
export const getMonthlyTrend = (year, month) => fetchAPI(`/attendance/monthly-trend?year=${year}&month=${month}`);
export const getGroupSummary = () => fetchAPI('/attendance/group-summary');
export const getEmploymentTypeSummary = () => fetchAPI('/attendance/employment-type-summary');
export const getUpcomingLeaves = (days = 7) => fetchAPI(`/attendance/upcoming-leaves?days=${days}`);
export const getAbsenteesByDate = (date) => fetchAPI(`/attendance/absentees/${date}`);
export const getAbsenteesByGroup = (groupId, date) => fetchAPI(`/attendance/absentees-by-group/${groupId}/${date}`);
export const getAbsenteesByEmploymentType = (typeId, date) => fetchAPI(`/attendance/absentees-by-type/${typeId}/${date}`);
export const getEmployeeHistory = (employeeId, days = 30) => fetchAPI(`/attendance/employee-history/${employeeId}?days=${days}`);
export const searchEmployees = (term) => fetchAPI(`/attendance/search?term=${term}`);
export const getAttendanceByDate = (date) => fetchAPI(`/attendance/by-date/${date}`);

// ==================== TOUR APIS ====================
export const getTourDashboard = () => fetchAPI('/tour/dashboard');
export const getTourSummary = () => fetchAPI('/tour/summary');
export const getToursByDestination = () => fetchAPI('/tour/by-destination');
export const getToursByGroup = () => fetchAPI('/tour/by-group');
export const getUpcomingTours = (days = 30) => fetchAPI(`/tour/upcoming?days=${days}`);
export const getTourStatus = () => fetchAPI('/tour/status');
export const getRecentTours = (count = 10) => fetchAPI(`/tour/recent?count=${count}`);
export const getTourDetail = (tourPlanId) => fetchAPI(`/tour/detail/${tourPlanId}`);
export const getEmployeeTours = (employeeId) => fetchAPI(`/tour/employee-tours/${employeeId}`);
export const getToursByGroupId = (groupId) => fetchAPI(`/tour/by-group/${groupId}`);
export const getToursByDestinationName = (destination) => fetchAPI(`/tour/by-destination/${encodeURIComponent(destination)}`);
export const getToursByStatus = (status) => fetchAPI(`/tour/by-status/${encodeURIComponent(status)}`);

// ==================== MOVEMENT APIS ====================
export const getMovementDashboard = () => fetchAPI('/movement/dashboard');
export const getVisitorsByTimeSlot = (timeSlot, type) => fetchAPI(`/movement/visitors-by-timeslot/${encodeURIComponent(timeSlot)}/${type}`);
export const getInCampusVisitors = () => fetchAPI('/movement/in-campus');
export const getVisitorDetail = (passId) => fetchAPI(`/movement/visitor-detail/${passId}`);
export const getTodayTimeSlot = () => fetchAPI('/movement/today-timeslot');
export const getDailyTrend = (days = 7) => fetchAPI(`/movement/daily-trend?days=${days}`);
export const getVisitorType = () => fetchAPI('/movement/visitor-type');
export const getLocationMovement = () => fetchAPI('/movement/location-movement');
export const getRecentVisitors = () => fetchAPI('/movement/recent-visitors');
// src/services/api.js - Add new function

export const getMovementDashboardByDate = (date) => fetchAPI(`/movement/dashboard-by-date/${date}`);
// ==================== TOUR DATE FILTER APIS ====================
export const getTourDashboardByDate = (fromDate, toDate) => 
    fetchAPI(`/tour/dashboard-by-date?fromDate=${format(fromDate, 'yyyy-MM-dd')}&toDate=${format(toDate, 'yyyy-MM-dd')}`);

export const getToursByDateRange = (fromDate, toDate) => 
    fetchAPI(`/tour/tours-by-date?fromDate=${format(fromDate, 'yyyy-MM-dd')}&toDate=${format(toDate, 'yyyy-MM-dd')}`);
// src/services/api.js - Add this function

export const getVisitorsByPassType = (passTypeId, date) => {
    if (date) {
        return fetchAPI(`/movement/visitors-by-type/${passTypeId}?date=${date}`);
    }
    return fetchAPI(`/movement/visitors-by-type/${passTypeId}`);
};
// src/services/api.js - Add these functions

export const getVisitorGroupDistribution = (date) => {
    if (date) {
        return fetchAPI(`/movement/visitor-group-distribution?date=${date}`);
    }
    return fetchAPI('/movement/visitor-group-distribution');
};

export const getVisitorsByGroup = (groupId, date) => {
    if (date) {
        return fetchAPI(`/movement/visitors-by-group/${groupId}?date=${date}`);
    }
    return fetchAPI(`/movement/visitors-by-group/${groupId}`);
};
// src/services/api.js - Add this function

export const getFrequentVisitors = (date, days = 30, minVisits = 2) => {
    const params = new URLSearchParams();
    if (date) params.append('date', date);
    params.append('days', days);
    params.append('minVisits', minVisits);
    return fetchAPI(`/movement/frequent-visitors?${params.toString()}`);
};
// src/services/api.js - Add this function

export const getVisitorAllVisits = (visitorName, date, days = 90) => {
    const params = new URLSearchParams();
    params.append('visitorName', visitorName);
    if (date) params.append('date', date);
    params.append('days', days);
    return fetchAPI(`/movement/visitor-all-visits?${params.toString()}`);
};

// ==================== DEFAULT EXPORT ====================
export default {
  // Attendance
  getDashboard,
  getTodayAttendance,
  getWeeklyTrend,
  getMonthlyTrend,
  getGroupSummary,
  getEmploymentTypeSummary,
  getUpcomingLeaves,
  getAbsenteesByDate,
  getAbsenteesByGroup,
  getAbsenteesByEmploymentType,
  getEmployeeHistory,
  searchEmployees,
  getAttendanceByDate,
  // Tour
  getTourDashboard,
  getTourSummary,
  getToursByDestination,
  getToursByGroup,
  getUpcomingTours,
  getTourStatus,
  getRecentTours,
  getTourDetail,
  getEmployeeTours,
  getToursByGroupId,
  getToursByDestinationName,
  getToursByStatus,
  getTourDashboardByDate,
  getToursByDateRange,
  // Movement
  getMovementDashboard,
  getVisitorsByTimeSlot,
  getInCampusVisitors,
  getVisitorDetail,
  getTodayTimeSlot,
  getDailyTrend,
  getVisitorType,
  getLocationMovement,
  getRecentVisitors,
  getMovementDashboardByDate,
    getVisitorsByPassType,
getVisitorGroupDistribution,
getVisitorsByGroup,
getFrequentVisitors,
getVisitorAllVisits,
};