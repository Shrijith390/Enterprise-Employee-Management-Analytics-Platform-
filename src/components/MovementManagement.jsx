// src/components/MovementManagement.jsx
import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Paper, Typography, Card, CardContent,
  Chip, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Dialog, DialogTitle,
  DialogContent, IconButton, Tabs, Tab, Button
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import CloseIcon from '@mui/icons-material/Close';
import { format } from 'date-fns';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, PieChart, Pie, Cell, LineChart, Line,
  ResponsiveContainer
} from 'recharts';
import { getMovementDashboardByDate, getVisitorsByTimeSlot, getVisitorDetail, getVisitorsByPassType, getVisitorsByGroup, getVisitorAllVisits } from '../services/api';
import LoadingSpinner from './Common/LoadingSpinner';
import ErrorAlert from './Common/ErrorAlert';

const CHART_COLORS = ['#1B4FD8', '#16A34A', '#D97706', '#DC2626', '#0EA5A0', '#8B5CF6'];
const STATUS_COLORS = {
  'In Campus': '#16A34A',
  'Exited': '#64748B'
};

const StatCard = ({ label, value, icon, color }) => (
  <Card sx={{ height: '100%', position: 'relative', overflow: 'hidden', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
    <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, backgroundColor: color }} />
    <CardContent sx={{ py: 1.5, px: 2, '&:last-child': { pb: 1.5 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Box>
          <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B', mb: 0.5 }}>
            {label}
          </Typography>
          <Typography sx={{ fontSize: '1.5rem', fontWeight: 700, color: '#0F172A' }}>
            {value}
          </Typography>
        </Box>
        <Box sx={{ fontSize: '1.5rem' }}>{icon}</Box>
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

  // Try to find full date from payload for daily trend chart
  const fullDate = payload[0]?.payload?.date;
  const displayLabel = fullDate ? new Date(fullDate).toLocaleDateString('en-IN', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric',
    year: 'numeric' 
  }) : label;

  return (
    <Box sx={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', p: 1 }}>
      <Typography sx={{ fontSize: '0.7rem', fontWeight: 600, color: '#475569' }}>
        {displayLabel}
      </Typography>
      {payload.map((p, i) => (
        <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
          <Box sx={{ width: 6, height: 6, borderRadius: '50%', background: p.color }} />
          <Typography sx={{ fontSize: '0.7rem', color: '#334155' }}>
            {p.name}: <strong>{p.value}</strong>
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

const MovementManagement = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [drillDownModalOpen, setDrillDownModalOpen] = useState(false);
  const [drillDownTitle, setDrillDownTitle] = useState('');
  const [drillDownData, setDrillDownData] = useState([]);
  const [drillDownTab, setDrillDownTab] = useState(0);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedVisitor, setSelectedVisitor] = useState(null);

  // Visitor Type Drill-Down States
  const [visitorTypeDrillDownOpen, setVisitorTypeDrillDownOpen] = useState(false);
  const [visitorTypeDrillDownData, setVisitorTypeDrillDownData] = useState([]);
  const [visitorTypeTitle, setVisitorTypeTitle] = useState('');

  // Visitor Group Drill-Down States
  const [groupDrillDownOpen, setGroupDrillDownOpen] = useState(false);
  const [groupDrillDownData, setGroupDrillDownData] = useState([]);
  const [groupDrillDownTitle, setGroupDrillDownTitle] = useState('');

  // Frequent Visitor Drill-Down States
  const [frequentVisitorDrillDownOpen, setFrequentVisitorDrillDownOpen] = useState(false);
  const [frequentVisitorDrillDownData, setFrequentVisitorDrillDownData] = useState([]);
  const [frequentVisitorDrillDownTitle, setFrequentVisitorDrillDownTitle] = useState('');

  useEffect(() => {
    fetchDashboardData(selectedDate);
  }, []);

  const fetchDashboardData = async (date) => {
    try {
      setLoading(true);
      const formattedDate = format(date, 'yyyy-MM-dd');
      const response = await getMovementDashboardByDate(formattedDate);
      if (response.success) {
        setDashboardData(response.data);
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError('Failed to fetch movement data');
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = async (newDate) => {
    setSelectedDate(newDate);
    await fetchDashboardData(newDate);
  };

  const handleTimeSlotClick = async (data) => {
    if (data && data.activePayload && data.activePayload[0]) {
      const payload = data.activePayload[0].payload;
      const timeSlot = payload.timeSlot;
      const type = data.activePayload[0].dataKey; // 'EntryCount' or 'ExitCount'
      
      try {
        const formattedDate = format(selectedDate, 'yyyy-MM-dd');
        const response = await getVisitorsByTimeSlot(timeSlot, type.toLowerCase());
        if (response.success) {
          // Filter visitors by the selected date
          const filtered = response.data.filter(v => {
            const entryDate = v.entryTime ? new Date(v.entryTime) : null;
            return entryDate && format(entryDate, 'yyyy-MM-dd') === formattedDate;
          });
          setDrillDownTitle(`${type} (${timeSlot}) - ${format(selectedDate, 'dd MMM yyyy')}`);
          setDrillDownData(filtered);
          setDrillDownTab(0);
          setDrillDownModalOpen(true);
        }
      } catch (err) {
        console.error('Failed to fetch visitors for time slot:', err);
      }
    }
  };

  const handleVisitorTypeClick = async (entry, index) => {
    if (entry && entry.payload) {
      const passTypeId = entry.payload.passTypeId;
      const passTypeName = entry.payload.name;
      
      try {
        const formattedDate = format(selectedDate, 'yyyy-MM-dd');
        const response = await getVisitorsByPassType(passTypeId, formattedDate);
        if (response.success) {
          setVisitorTypeTitle(`Visitors with ${passTypeName}`);
          setVisitorTypeDrillDownData(response.data);
          setVisitorTypeDrillDownOpen(true);
        }
      } catch (err) {
        console.error('Failed to fetch visitors by pass type:', err);
      }
    }
  };

  const handleGroupClick = async (entry, index) => {
    if (entry && entry.payload) {
      const groupId = entry.payload.groupId;
      const groupName = entry.payload.name;
      
      try {
        const formattedDate = format(selectedDate, 'yyyy-MM-dd');
        const response = await getVisitorsByGroup(groupId, formattedDate);
        if (response.success) {
          setGroupDrillDownTitle(`Visitors from ${groupName}`);
          setGroupDrillDownData(response.data);
          setGroupDrillDownOpen(true);
        }
      } catch (err) {
        console.error('Failed to fetch visitors by group:', err);
      }
    }
  };

  const handleFrequentVisitorClick = async (visitorName) => {
    try {
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      const response = await getVisitorAllVisits(visitorName, formattedDate, 90);
      if (response.success) {
        setFrequentVisitorDrillDownTitle(`All Visits: ${visitorName}`);
        setFrequentVisitorDrillDownData(response.data);
        setFrequentVisitorDrillDownOpen(true);
      }
    } catch (err) {
      console.error('Failed to fetch visitor visits:', err);
    }
  };

  const handleVisitorClick = async (passId) => {
    try {
      const response = await getVisitorDetail(passId);
      if (response.success && response.data.length > 0) {
        setSelectedVisitor(response.data[0]);
        setDetailModalOpen(true);
      }
    } catch (err) {
      console.error('Failed to fetch visitor detail:', err);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} onRetry={() => fetchDashboardData(selectedDate)} />;
  if (!dashboardData) return null;

  const { movementSummary, todayMovementByTimeSlot, dailyMovementTrend, visitorType, inCampusVisitors, frequentVisitors, visitorGroupDistribution } = dashboardData;

  // Prepare time slot chart data
  const timeSlotData = todayMovementByTimeSlot?.map(slot => ({
    timeSlot: slot.timeSlot,
    EntryCount: slot.entryCount,
    ExitCount: slot.exitCount,
  })) || [];

  // Prepare daily trend data - SHOW DATES INSTEAD OF DAY NAMES
  const dailyTrendData = dailyMovementTrend?.map(day => ({
    day: format(new Date(day.date), 'dd/MM'),
    date: day.date,
    Entries: day.entryCount,
    Exits: day.exitCount,
  })) || [];

  // Prepare visitor type pie data
  const visitorTypePieData = visitorType?.map(v => ({
    name: v.passTypeName,
    value: v.count,
    passTypeId: v.passTypeId
  })) || [];

  // Prepare visitor group pie data
  const visitorGroupPieData = visitorGroupDistribution?.map(v => ({
    name: v.groupName,
    value: v.visitorCount,
    groupId: v.groupId
  })) || [];

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTime = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box>
        {/* Header with Date Picker */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#0F172A', fontSize: '1.25rem' }}>
              Movement & Visitors
            </Typography>
            <Typography sx={{ color: '#64748B', fontSize: '0.75rem' }}>
              {format(selectedDate, 'EEEE, dd MMMM yyyy')}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button 
              size="small" 
              variant="outlined" 
              onClick={() => handleDateChange(new Date())}
              sx={{ textTransform: 'none', borderRadius: '8px' }}
            >
              Today
            </Button>
            <DatePicker
              label="Select Date"
              value={selectedDate}
              onChange={handleDateChange}
              slotProps={{ textField: { size: 'small', sx: { width: 150 } } }}
            />
          </Box>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          <Grid item xs={4} sm={2} md={2}>
            <StatCard label="Total Entries" value={movementSummary?.totalEntriesToday || 0} icon="🚪" color="#1B4FD8" />
          </Grid>
          <Grid item xs={4} sm={2} md={2}>
            <StatCard label="Total Exits" value={movementSummary?.totalExitsToday || 0} icon="🚶" color="#16A34A" />
          </Grid>
          <Grid item xs={4} sm={2} md={2}>
            <StatCard label="In Campus" value={movementSummary?.inCampusCount || 0} icon="📍" color="#D97706" />
          </Grid>
          <Grid item xs={4} sm={2} md={2}>
            <StatCard label="Total Visitors" value={movementSummary?.totalVisitorsToday || 0} icon="👥" color="#8B5CF6" />
          </Grid>
          <Grid item xs={4} sm={2} md={2}>
            <StatCard label="Unique Visitors" value={movementSummary?.uniqueVisitors || 0} icon="👤" color="#0EA5A0" />
          </Grid>
        </Grid>

        {/* Time Slot Bar Chart with Axis Labels */}
        <Box sx={{ mb: 2 }}>
          <SectionPaper title="Movement by Time Slot">
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={timeSlotData}
                  onClick={handleTimeSlotClick}
                  barGap={4}
                  barCategoryGap="20%"
                  isAnimationActive={false}
                  margin={{ top: 5, right: 20, left: 20, bottom: 45 }}
                >
                  <CartesianGrid strokeDasharray="0" vertical={false} stroke="#F1F5F9" />
                  <XAxis 
                    dataKey="timeSlot" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#94A3B8' }}
                    label={{ 
                      value: 'Time Slots', 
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
                      value: 'Number of Visitors', 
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
                  <Bar dataKey="EntryCount" fill="#1B4FD8" name="Entries" radius={[4, 4, 0, 0]} cursor="pointer" isAnimationActive={false} />
                  <Bar dataKey="ExitCount" fill="#16A34A" name="Exits" radius={[4, 4, 0, 0]} cursor="pointer" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionPaper>
        </Box>

        {/* Daily Trend + Visitor Type */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
          <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
            <SectionPaper title="Daily Trend (Last 7 Days)">
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={dailyTrendData}
                    isAnimationActive={false}
                    margin={{ top: 5, right: 20, left: 20, bottom: 45 }}
                  >
                    <CartesianGrid strokeDasharray="0" vertical={false} stroke="#F1F5F9" />
                    <XAxis 
                      dataKey="day" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 10, fill: '#94A3B8' }}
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
                        value: 'Number of Visitors', 
                        angle: -90, 
                        position: 'insideLeft', 
                        offset: 10,
                        fontSize: 11,
                        fill: '#334155',
                        fontWeight: 700
                      }}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#E2E8F0', strokeWidth: 2 }} />
                    <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: '10px' }} />
                    <Line type="monotone" dataKey="Entries" stroke="#1B4FD8" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
                    <Line type="monotone" dataKey="Exits" stroke="#16A34A" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </SectionPaper>
          </Box>
          <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
            <SectionPaper title="Visitor Types">
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={visitorTypePieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      dataKey="value"
                      nameKey="name"
                      isAnimationActive={false}
                      onClick={handleVisitorTypeClick}
                      cursor="pointer"
                    >
                      {visitorTypePieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: '10px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </SectionPaper>
          </Box>
        </Box>

        {/* Visitors by Group + In-Campus Table */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
          <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
            <SectionPaper title="Visitors by Group">
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={visitorGroupPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={85}
                      dataKey="value"
                      nameKey="name"
                      isAnimationActive={false}
                      onClick={handleGroupClick}
                      cursor="pointer"
                    >
                      {visitorGroupPieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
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
            <SectionPaper title="In Campus Now">
              <TableContainer sx={{ maxHeight: 240 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Name</TableCell>
                      <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Group</TableCell>
                      <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Entry Time</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {inCampusVisitors?.length > 0 ? (
                      inCampusVisitors.slice(0, 8).map((visitor, idx) => (
                        <TableRow
                          key={idx}
                          hover
                          onClick={() => handleVisitorClick(visitor.passId)}
                          sx={{ cursor: 'pointer' }}
                        >
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.visitorName}</TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.visitingGroup || '-'}</TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{formatTime(visitor.entryTime)}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={3} align="center" sx={{ py: 4, fontSize: '0.75rem' }}>No visitors in campus</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </SectionPaper>
          </Box>
        </Box>

        {/* Frequent Visitors Table */}
        <Box>
          <SectionPaper title="Frequent Visitors (Last 30 Days)">
            <TableContainer sx={{ maxHeight: 280 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Name</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Mobile</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Group</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Visit Count</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Last Visit</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Type</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {frequentVisitors?.length > 0 ? (
                    frequentVisitors.slice(0, 10).map((visitor, idx) => (
                      <TableRow
                        key={idx}
                        hover
                        onClick={() => handleFrequentVisitorClick(visitor.visitorName)}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.visitorName}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.mobileNumber || '-'}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.visitingGroup || '-'}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>
                          <Chip
                            label={visitor.visitCount}
                            size="small"
                            sx={{ 
                              height: 20, 
                              fontSize: '0.6rem', 
                              fontWeight: 600,
                              background: visitor.visitCount >= 5 ? '#FEE2E2' : visitor.visitCount >= 3 ? '#FEF3C7' : '#DCFCE7',
                              color: visitor.visitCount >= 5 ? '#B91C1C' : visitor.visitCount >= 3 ? '#B45309' : '#15803D'
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{formatDate(visitor.lastVisitDate)}</TableCell>
                        <TableCell sx={{ py: 1 }}>
                          <Chip
                            label={visitor.passTypeName || 'Unknown'}
                            size="small"
                            sx={{ height: 20, fontSize: '0.6rem', fontWeight: 600 }}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4, fontSize: '0.75rem' }}>
                        No frequent visitors found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </SectionPaper>
        </Box>

        {/* Drill-Down Modal for Time Slot */}
        <Dialog open={drillDownModalOpen} onClose={() => setDrillDownModalOpen(false)} maxWidth="lg" fullWidth>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
            <Typography variant="h6" component="div" sx={{ fontWeight: 700, fontSize: '1rem' }}>
              {drillDownTitle}
            </Typography>
            <IconButton onClick={() => setDrillDownModalOpen(false)} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ pt: 1 }}>
            <Tabs value={drillDownTab} onChange={(e, v) => setDrillDownTab(v)} sx={{ mb: 2 }}>
              <Tab label="Visitors" sx={{ fontSize: '0.75rem', minHeight: 36 }} />
            </Tabs>
            {drillDownTab === 0 && (
              <TableContainer sx={{ maxHeight: 400 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Name</TableCell>
                      <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Mobile</TableCell>
                      <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Organization</TableCell>
                      <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Purpose</TableCell>
                      <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Entry Time</TableCell>
                      <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Exit Time</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {drillDownData.length > 0 ? (
                      drillDownData.map((visitor, idx) => (
                        <TableRow
                          key={idx}
                          hover
                          onClick={() => { handleVisitorClick(visitor.passId); setDrillDownModalOpen(false); }}
                          sx={{ cursor: 'pointer' }}
                        >
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.visitorName}</TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.mobileNumber || '-'}</TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.visitorOrganization || '-'}</TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.purpose || '-'}</TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{formatTime(visitor.entryTime)}</TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{formatTime(visitor.exitTime)}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4, fontSize: '0.75rem' }}>No visitors found</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </DialogContent>
        </Dialog>

        {/* Visitor Type Drill-Down Modal */}
        <Dialog open={visitorTypeDrillDownOpen} onClose={() => setVisitorTypeDrillDownOpen(false)} maxWidth="lg" fullWidth>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
            <Typography variant="h6" component="div" sx={{ fontWeight: 700, fontSize: '1rem' }}>
              {visitorTypeTitle}
            </Typography>
            <IconButton onClick={() => setVisitorTypeDrillDownOpen(false)} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ pt: 1 }}>
            <TableContainer sx={{ maxHeight: 400 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Name</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Mobile</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Organization</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Place to Visit</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Entry Time</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visitorTypeDrillDownData.length > 0 ? (
                    visitorTypeDrillDownData.map((visitor, idx) => (
                      <TableRow
                        key={idx}
                        hover
                        onClick={() => { handleVisitorClick(visitor.passId); setVisitorTypeDrillDownOpen(false); }}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.visitorName}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.mobileNumber || '-'}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.visitorOrganization || '-'}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.placeToVisit || '-'}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{formatTime(visitor.entryTime)}</TableCell>
                        <TableCell sx={{ py: 1 }}>
                          <Chip
                            label={visitor.status}
                            size="small"
                            sx={{
                              height: 20,
                              fontSize: '0.6rem',
                              fontWeight: 600,
                              background: visitor.status === 'In Campus' ? '#DCFCE7' : '#F1F5F9',
                              color: visitor.status === 'In Campus' ? '#15803D' : '#475569'
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4, fontSize: '0.75rem' }}>
                        No visitors found for this pass type
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </DialogContent>
        </Dialog>

        {/* Visitor Group Drill-Down Modal */}
        <Dialog open={groupDrillDownOpen} onClose={() => setGroupDrillDownOpen(false)} maxWidth="lg" fullWidth>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
            <Typography variant="h6" component="div" sx={{ fontWeight: 700, fontSize: '1rem' }}>
              {groupDrillDownTitle}
            </Typography>
            <IconButton onClick={() => setGroupDrillDownOpen(false)} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ pt: 1 }}>
            <TableContainer sx={{ maxHeight: 400 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Name</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Mobile</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Organization</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Place to Visit</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Entry Time</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {groupDrillDownData.length > 0 ? (
                    groupDrillDownData.map((visitor, idx) => (
                      <TableRow
                        key={idx}
                        hover
                        onClick={() => { handleVisitorClick(visitor.passId); setGroupDrillDownOpen(false); }}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.visitorName}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.mobileNumber || '-'}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.visitorOrganization || '-'}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{visitor.placeToVisit || '-'}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{formatTime(visitor.entryTime)}</TableCell>
                        <TableCell sx={{ py: 1 }}>
                          <Chip
                            label={visitor.status}
                            size="small"
                            sx={{
                              height: 20,
                              fontSize: '0.6rem',
                              fontWeight: 600,
                              background: visitor.status === 'In Campus' ? '#DCFCE7' : '#F1F5F9',
                              color: visitor.status === 'In Campus' ? '#15803D' : '#475569'
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4, fontSize: '0.75rem' }}>
                        No visitors found for this group
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </DialogContent>
        </Dialog>

        {/* Frequent Visitor Drill-Down Modal */}
        <Dialog open={frequentVisitorDrillDownOpen} onClose={() => setFrequentVisitorDrillDownOpen(false)} maxWidth="lg" fullWidth>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
            <Typography variant="h6" component="div" sx={{ fontWeight: 700, fontSize: '1rem' }}>
              {frequentVisitorDrillDownTitle}
            </Typography>
            <IconButton onClick={() => setFrequentVisitorDrillDownOpen(false)} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ pt: 1 }}>
            <Box sx={{ mb: 2 }}>
              <Typography sx={{ fontSize: '0.75rem', color: '#64748B' }}>
                Total Visits: <strong>{frequentVisitorDrillDownData.length}</strong>
              </Typography>
            </Box>
            <TableContainer sx={{ maxHeight: 400 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Date</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Group</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Place to Visit</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Purpose</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Entry Time</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Exit Time</TableCell>
                    <TableCell sx={{ fontSize: '0.65rem', py: 1 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {frequentVisitorDrillDownData.length > 0 ? (
                    frequentVisitorDrillDownData.map((visit, idx) => (
                      <TableRow key={idx} hover>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>
                          {formatDate(visit.visitDate)}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>
                          {visit.visitingGroup || '-'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>
                          {visit.placeToVisit || '-'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>
                          {visit.purpose || '-'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>
                          {formatTime(visit.entryTime)}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>
                          {formatTime(visit.exitTime)}
                        </TableCell>
                        <TableCell sx={{ py: 1 }}>
                          <Chip
                            label={visit.status}
                            size="small"
                            sx={{
                              height: 20,
                              fontSize: '0.6rem',
                              fontWeight: 600,
                              background: visit.status === 'In Campus' ? '#DCFCE7' : '#F1F5F9',
                              color: visit.status === 'In Campus' ? '#15803D' : '#475569'
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 4, fontSize: '0.75rem' }}>
                        No visits found for this visitor
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </DialogContent>
        </Dialog>

        {/* Visitor Detail Modal */}
        <Dialog open={detailModalOpen} onClose={() => setDetailModalOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
            <Typography variant="h6" component="div" sx={{ fontWeight: 700, fontSize: '1rem' }}>
              Visitor Details
            </Typography>
            <IconButton onClick={() => setDetailModalOpen(false)} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ pt: 1 }}>
            {selectedVisitor && (
              <Box>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem' }}>{selectedVisitor.visitorName}</Typography>
                    <Typography sx={{ color: '#64748B', fontSize: '0.75rem' }}>Pass #: {selectedVisitor.passUserNo}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Mobile</Typography>
                    <Typography sx={{ fontSize: '0.8rem' }}>{selectedVisitor.mobileNumber || '-'}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Organization</Typography>
                    <Typography sx={{ fontSize: '0.8rem' }}>{selectedVisitor.visitorOrganization || '-'}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Visiting Group</Typography>
                    <Typography sx={{ fontSize: '0.8rem' }}>{selectedVisitor.visitingGroup || '-'}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Place to Visit</Typography>
                    <Typography sx={{ fontSize: '0.8rem' }}>{selectedVisitor.placeToVisit || '-'}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Entry Time</Typography>
                    <Typography sx={{ fontSize: '0.8rem' }}>{formatTime(selectedVisitor.entryTime)}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Exit Time</Typography>
                    <Typography sx={{ fontSize: '0.8rem' }}>{formatTime(selectedVisitor.exitTime)}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Status</Typography>
                    <Chip
                      label={selectedVisitor.status}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '0.65rem',
                        fontWeight: 600,
                        background: selectedVisitor.status === 'In Campus' ? '#DCFCE7' : '#F1F5F9',
                        color: selectedVisitor.status === 'In Campus' ? '#15803D' : '#475569'
                      }}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Issue By</Typography>
                    <Typography sx={{ fontSize: '0.8rem' }}>{selectedVisitor.issueBy || '-'}</Typography>
                  </Grid>
                  {selectedVisitor.purpose && (
                    <Grid item xs={12}>
                      <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Purpose</Typography>
                      <Typography sx={{ fontSize: '0.8rem' }}>{selectedVisitor.purpose}</Typography>
                    </Grid>
                  )}
                  {selectedVisitor.remarks && (
                    <Grid item xs={12}>
                      <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Remarks</Typography>
                      <Typography sx={{ fontSize: '0.8rem' }}>{selectedVisitor.remarks}</Typography>
                    </Grid>
                  )}
                </Grid>
              </Box>
            )}
          </DialogContent>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
};

export default MovementManagement;