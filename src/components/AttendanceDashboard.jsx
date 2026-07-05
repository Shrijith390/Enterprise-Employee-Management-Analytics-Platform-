// src/components/AttendanceDashboard.jsx
import React, { useState, useEffect } from 'react';
import {
  Grid, Paper, Typography, Box, Card, CardContent,
  Chip, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, LineChart, Line,
  ResponsiveContainer
} from 'recharts';
import { format } from 'date-fns';
import { getDashboard, getAbsenteesByDate, getEmployeeHistory, getAttendanceByDate } from '../services/api';
import AbsenteesModal from './Modals/AbsenteesModal';
import EmployeeHistoryModal from './Modals/EmployeeHistoryModal';
import LoadingSpinner from './Common/LoadingSpinner';
import ErrorAlert from './Common/ErrorAlert';

const CHART_COLORS = {
  present: '#16A34A',  // Green for Present
  absent: '#DC2626',   // Red for Absent
  late: '#D97706',     // Yellow/Amber for Late
  teal: '#0EA5A0',
};

// 20 different colors for groups
const GROUP_COLORS = [
  '#6366f1', '#f59e0b', '#10b981', '#f43f5e', '#8b5cf6',
  '#22d3ee', '#f472b6', '#34d399', '#fb923c', '#a78bfa',
  '#2dd4bf', '#f87171', '#60a5fa', '#fbbf24', '#e879f9',
  '#34a853', '#ea4335', '#4285f4', '#fbbc04', '#9aa0a6'
];

const PIE_COLORS = ['#16A34A', '#DC2626', '#D97706', '#0EA5A0'];

// Status colors for badges
const STATUS_COLORS = {
  Present: '#16A34A',
  Absent: '#DC2626',
  Late: '#D97706'
};

const StatCard = ({ label, value, sub, accentColor, icon, bgColor }) => (
  <Card sx={{ height: '100%', position: 'relative', overflow: 'hidden', border: '1px solid #E2E8F0' }}>
    <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, backgroundColor: accentColor }} />
    <CardContent sx={{ py: 1.5, px: 2, '&:last-child': { pb: 1.5 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Box>
          <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B', mb: 0.5 }}>
            {label}
          </Typography>
          <Typography sx={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A' }}>
            {value}
          </Typography>
          {sub && <Typography sx={{ fontSize: '0.65rem', color: '#64748B', mt: 0.5 }}>{sub}</Typography>}
        </Box>
        <Box sx={{ width: 36, height: 36, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: bgColor, flexShrink: 0 }}>
          <Box sx={{ color: accentColor, fontSize: '1rem', display: 'flex' }}>{icon}</Box>
        </Box>
      </Box>
    </CardContent>
  </Card>
);

const SectionPaper = ({ title, children }) => (
  <Paper sx={{ p: 2, borderRadius: '12px', height: '100%' }}>
    <Typography sx={{ fontWeight: 700, fontSize: '0.8125rem', color: '#0F172A', mb: 1.5 }}>{title}</Typography>
    {children}
  </Paper>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  
  const displayLabel = payload[0]?.payload?.dayName || 
                       payload[0]?.payload?.groupName || 
                       payload[0]?.payload?.name || 
                       label;
  
  return (
    <Box sx={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', p: 1, pointerEvents: 'none' }}>
      <Typography sx={{ fontSize: '0.7rem', fontWeight: 600, color: '#475569', mb: 0.5 }}>
        {displayLabel}
      </Typography>
      {payload.map((p, i) => (
        <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25 }}>
          <Box sx={{ width: 6, height: 6, borderRadius: '50%', background: p.color, flexShrink: 0 }} />
          <Typography sx={{ fontSize: '0.7rem', color: '#334155' }}>
            {p.name}: <strong>{typeof p.value === 'number' && p.value % 1 !== 0 ? p.value.toFixed(1) : p.value}</strong>
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

// Custom tooltip for group pie chart
const GroupPieTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  return (
    <Box sx={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', p: 1.5, boxShadow: '0 4px 16px rgba(15,23,42,0.12)' }}>
      <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#0F172A' }}>
        {data.groupName}
      </Typography>
      <Typography sx={{ fontSize: '0.7rem', color: '#64748B', mt: 0.5 }}>
        Present: <strong style={{ color: '#16A34A' }}>{data.presentCount}</strong> / {data.totalEmployees}
      </Typography>
      <Typography sx={{ fontSize: '0.7rem', color: '#64748B' }}>
        Absent: <strong style={{ color: '#DC2626' }}>{data.absentCount}</strong>
      </Typography>
      <Typography sx={{ fontSize: '0.7rem', color: '#64748B' }}>
        Attendance: <strong>{data.value.toFixed(1)}%</strong>
      </Typography>
    </Box>
  );
};

const AttendanceDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [absenteesModalOpen, setAbsenteesModalOpen] = useState(false);
  const [selectedAbsentDate, setSelectedAbsentDate] = useState(null);
  const [selectedTitle, setSelectedTitle] = useState('');
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [selectedEmployeeName, setSelectedEmployeeName] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await getDashboard();
      if (response.success) {
        setDashboardData(response.data);
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError('Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = async (newDate) => {
    setSelectedDate(newDate);
    setLoading(true);
    try {
      const formattedDate = format(newDate, 'yyyy-MM-dd');
      const response = await getAttendanceByDate(formattedDate);
      if (response.success) {
        setDashboardData(prev => ({
          ...prev,
          todaySummary: response.data.todaySummary,
          weeklyTrend: response.data.weeklyTrend,
          groupSummary: response.data.groupSummary,
          employmentTypeSummary: response.data.employmentTypeSummary
        }));
      }
    } catch (err) {
      console.error('Failed to fetch attendance for selected date:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBarClick = (data) => {
    if (data && data.activePayload && data.activePayload[0]) {
      const payload = data.activePayload[0].payload;
      if (payload && payload.date) {
        setSelectedAbsentDate(payload.date);
        setSelectedTitle(`Absent employees — ${new Date(payload.date).toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric' })}`);
        setSelectedGroupId(null);
        setAbsenteesModalOpen(true);
      }
    }
  };

  const handlePieClick = (data) => {
    if (data && data.name === 'Absent') {
      setSelectedAbsentDate(format(selectedDate, 'yyyy-MM-dd'));
      setSelectedTitle(`Absent employees on ${format(selectedDate, 'dd MMM yyyy')}`);
      setSelectedGroupId(null);
      setAbsenteesModalOpen(true);
    }
  };

  const handleGroupPieClick = (entry, index) => {
    if (entry && entry.payload) {
      const group = entry.payload;
      setSelectedGroupId(group.groupId);
      setSelectedAbsentDate(format(selectedDate, 'yyyy-MM-dd'));
      setSelectedTitle(`Absent employees in ${group.groupName} on ${format(selectedDate, 'dd MMM yyyy')}`);
      setAbsenteesModalOpen(true);
    }
  };

  const handleEmployeeClick = (id, name) => {
    setSelectedEmployeeId(id);
    setSelectedEmployeeName(name);
    setEmployeeModalOpen(true);
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} onRetry={fetchDashboardData} />;
  if (!dashboardData) return null;

  const { todaySummary, weeklyTrend, groupSummary, employmentTypeSummary, upcomingLeaves } = dashboardData;

  const pieData = [
    { name: 'Present', value: todaySummary?.presentCount || 0 },
    { name: 'Absent', value: todaySummary?.absentCount || 0 },
  ];

  // Weekly Trend - Show dates instead of day names
  const barData = weeklyTrend?.map(day => ({
    day: format(new Date(day.date), 'dd/MM'),
    date: day.date,
    dayName: day.dayName,
    Present: day.present,
    Absent: day.absent,
    Late: day.late,
  })) || [];

  // Attendance Rate - Show dates instead of day names
  const lineData = weeklyTrend?.map(day => ({
    day: format(new Date(day.date), 'dd/MM'),
    date: day.date,
    dayName: day.dayName,
    attendanceRate: day.attendanceRate,
  })) || [];

  // Group Pie Data - From database (group names come from comm_organization_mstr)
  const groupPieData = groupSummary?.filter(g => g.totalEmployees > 0).map(g => ({
    groupId: g.groupId,
    groupName: g.groupName,  // This comes from comm_organization_mstr via backend
    presentCount: g.presentCount,
    absentCount: g.absentCount,
    totalEmployees: g.totalEmployees,
    value: g.attendancePercentage,
    displayLabel: `${g.presentCount}/${g.totalEmployees}`
  })) || [];

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };

  // Custom label for group pie chart - prevents overlapping
  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name, payload }) => {
    const RADIAN = Math.PI / 180;
    const radius = outerRadius + 20;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    
    // Only show label if slice is big enough (more than 3%)
    if (percent < 0.03) return null;
    
    // Truncate long names
    const displayName = name.length > 15 ? name.substring(0, 13) + '...' : name;
    const displayCount = `${payload.presentCount}/${payload.totalEmployees}`;
    
    return (
      <text 
        x={x} 
        y={y} 
        fill="#1F2937" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize="9"
        fontWeight="500"
      >
        {displayName}
        <tspan x={x} dy="12" fontSize="8" fill="#6B7280" fontWeight="400">
          {displayCount}
        </tspan>
      </text>
    );
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box>
        {/* Header with Date Picker */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#0F172A', fontSize: '1.25rem' }}>Attendance Overview</Typography>
            <Typography sx={{ color: '#64748B', fontSize: '0.75rem' }}>
              {format(selectedDate, 'EEEE, dd MMMM yyyy')}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Button size="small" variant="outlined" onClick={() => handleDateChange(new Date())} sx={{ textTransform: 'none', borderRadius: '8px', fontSize: '0.7rem' }}>
              Today
            </Button>
            <DatePicker label="Select Date" value={selectedDate} onChange={handleDateChange} slotProps={{ textField: { size: 'small', sx: { width: 140 } } }} />
          </Box>
        </Box>

        {/* Stats Cards Row */}
        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          <Grid item xs={6} sm={3} md={3}>
            <StatCard label="Total Employees" value={todaySummary?.totalEmployees || 0} icon={<span>👥</span>} accentColor="#1B4FD8" bgColor="#EEF2FF" />
          </Grid>
          <Grid item xs={6} sm={3} md={3}>
            <StatCard label="Present" value={todaySummary?.presentCount || 0} sub={`${todaySummary?.presentPercentage?.toFixed(1) || 0}%`} icon={<span>✓</span>} accentColor={STATUS_COLORS.Present} bgColor="#DCFCE7" />
          </Grid>
          <Grid item xs={6} sm={3} md={3}>
            <StatCard label="Absent" value={todaySummary?.absentCount || 0} icon={<span>✗</span>} accentColor={STATUS_COLORS.Absent} bgColor="#FEE2E2" />
          </Grid>
          <Grid item xs={6} sm={3} md={3}>
            <StatCard label="Late" value={todaySummary?.lateCount || 0} icon={<span>⏰</span>} accentColor={STATUS_COLORS.Late} bgColor="#FEF3C7" />
          </Grid>
        </Grid>

        {/* Weekly Bar Chart */}
        <Box sx={{ mb: 2 }}>
          <SectionPaper title="Weekly Attendance Trend">
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barData}
                  onClick={handleBarClick}
                  barGap={4}
                  barCategoryGap="20%"
                  isAnimationActive={false}
                  margin={{ top: 5, right: 20, left: 20, bottom: 45 }}
                >
                  <CartesianGrid strokeDasharray="0" vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 500 }}
                    label={{
                      value: 'Date',
                      position: 'insideBottom',
                      offset: -30,
                      fontSize: 11,
                      fill: '#334155',
                      fontWeight: 700
                    }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#94A3B8' }}
                    label={{
                      value: 'Number of Employees',
                      angle: -90,
                      position: 'insideLeft',
                      offset: 10,
                      fontSize: 11,
                      fill: '#334155',
                      fontWeight: 700
                    }}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F8FAFC' }} />
                  <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: '10px' }} />
                  <Bar dataKey="Present" fill={CHART_COLORS.present} radius={[4, 4, 0, 0]} cursor="pointer" isAnimationActive={false} />
                  <Bar dataKey="Absent" fill={CHART_COLORS.absent} radius={[4, 4, 0, 0]} cursor="pointer" isAnimationActive={false} />
                  <Bar dataKey="Late" fill={CHART_COLORS.late} radius={[4, 4, 0, 0]} cursor="pointer" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionPaper>
        </Box>

        {/* Pie Chart + Upcoming Leaves */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
          <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
            <SectionPaper title="Today's Distribution">
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value" onClick={handlePieClick} cursor="pointer" isAnimationActive={false}>
                      {pieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={index === 0 ? CHART_COLORS.present : CHART_COLORS.absent} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: '10px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </SectionPaper>
          </Box>

          <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
            <SectionPaper title="Upcoming Leaves (Next 7 Days)">
              {upcomingLeaves?.length > 0 ? (
                <TableContainer sx={{ maxHeight: 240 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Employee</TableCell>
                        <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>From</TableCell>
                        <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>To</TableCell>
                        <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Days</TableCell>
                        <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {upcomingLeaves.slice(0, 6).map((leave, idx) => (
                        <TableRow key={idx} hover onClick={() => handleEmployeeClick(leave.employeeId, leave.employeeName)} sx={{ cursor: 'pointer' }}>
                          <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>{leave.employeeName}</TableCell>
                          <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>{new Date(leave.fromDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</TableCell>
                          <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>{new Date(leave.toDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</TableCell>
                          <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>{leave.totalDays}</TableCell>
                          <TableCell sx={{ py: 1 }}>
                            <Chip label={leave.statusText} size="small" sx={{ height: 18, fontSize: '0.6rem', fontWeight: 600, background: '#DCFCE7', color: '#15803D' }} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 240 }}>
                  <Typography sx={{ color: '#94A3B8', fontSize: '0.75rem' }}>No upcoming leaves</Typography>
                </Box>
              )}
            </SectionPaper>
          </Box>
        </Box>

        {/* Line Chart - Attendance Rate */}
        <Box sx={{ mb: 2 }}>
          <SectionPaper title="Attendance Rate (%)">
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={lineData}
                  isAnimationActive={false}
                  margin={{ top: 5, right: 20, left: 20, bottom: 45 }}
                >
                  <CartesianGrid strokeDasharray="0" vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 500 }}
                    label={{
                      value: 'Date',
                      position: 'insideBottom',
                      offset: -30,
                      fontSize: 11,
                      fill: '#334155',
                      fontWeight: 700
                    }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#94A3B8' }}
                    tickFormatter={(v) => `${v}%`}
                    label={{
                      value: 'Attendance Rate (%)',
                      angle: -90,
                      position: 'insideLeft',
                      offset: 10,
                      fontSize: 11,
                      fill: '#334155',
                      fontWeight: 700
                    }}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#E2E8F0', strokeWidth: 2 }} />
                  <Line type="monotone" dataKey="attendanceRate" stroke={CHART_COLORS.present} name="Attendance Rate" strokeWidth={2.5} dot={{ r: 3, fill: '#fff', stroke: CHART_COLORS.present, strokeWidth: 2 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </SectionPaper>
        </Box>

        {/* Group Summary - Pie Chart with Non-Overlapping Labels */}
        <Box sx={{ mb: 2 }}>
          <SectionPaper title="Attendance by Group">
            {groupPieData.length > 0 ? (
              <div style={{ width: '100%', height: 360 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={groupPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={90}
                      dataKey="value"
                      nameKey="groupName"
                      isAnimationActive={false}
                      onClick={handleGroupPieClick}
                      cursor="pointer"
                      label={renderCustomLabel}
                      labelLine={true}
                    >
                      {groupPieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={GROUP_COLORS[index % GROUP_COLORS.length]} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip content={<GroupPieTooltip />} />
                    <Legend 
                      iconType="circle" 
                      iconSize={8} 
                      wrapperStyle={{ 
                        fontSize: '10px',
                        paddingTop: '10px',
                        maxHeight: '100px',
                        overflowY: 'auto',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '4px 12px'
                      }}
                      formatter={(value, entry) => {
                        const data = entry.payload;
                        return `${value} (${data.presentCount}/${data.totalEmployees})`;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 260 }}>
                <Typography sx={{ color: '#94A3B8', fontSize: '0.75rem' }}>No data available</Typography>
              </Box>
            )}
          </SectionPaper>
        </Box>

        {/* Employment Type Breakdown */}
        <Box>
          <SectionPaper title="Employment Type Breakdown">
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie 
                    data={employmentTypeSummary} 
                    cx="50%" 
                    cy="50%" 
                    innerRadius={50} 
                    outerRadius={80} 
                    paddingAngle={2} 
                    dataKey="totalEmployees" 
                    nameKey="employmentTypeName"
                    isAnimationActive={false}
                  >
                    {employmentTypeSummary?.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </SectionPaper>
        </Box>

        <AbsenteesModal 
          open={absenteesModalOpen} 
          onClose={() => {
            setAbsenteesModalOpen(false);
            setSelectedGroupId(null);
          }} 
          date={selectedAbsentDate} 
          title={selectedTitle}
          groupId={selectedGroupId}
          onEmployeeClick={handleEmployeeClick} 
        />
        <EmployeeHistoryModal 
          open={employeeModalOpen} 
          onClose={() => setEmployeeModalOpen(false)} 
          employeeId={selectedEmployeeId} 
          employeeName={selectedEmployeeName} 
        />
      </Box>
    </LocalizationProvider>
  );
};

export default AttendanceDashboard;