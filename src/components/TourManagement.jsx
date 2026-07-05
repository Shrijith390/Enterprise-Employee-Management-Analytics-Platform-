// src/components/TourManagement.jsx
import React, { useState, useEffect } from 'react';
import {
  Grid, Paper, Typography, Box, Card, CardContent,
  Chip, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Dialog, DialogTitle,
  DialogContent, IconButton, Tabs, Tab, Button
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, PieChart, Pie, Cell, ResponsiveContainer
} from 'recharts';
import CloseIcon from '@mui/icons-material/Close';
import { format, subDays } from 'date-fns';
import { getTourDashboardByDate, getTourDetail, getEmployeeTours, getToursByGroupId, getToursByDestinationName, getToursByStatus } from '../services/api';
import LoadingSpinner from './Common/LoadingSpinner';
import ErrorAlert from './Common/ErrorAlert';

const CHART_COLORS = ['#1B4FD8', '#16A34A', '#D97706', '#DC2626', '#0EA5A0', '#8B5CF6'];
// src/components/TourManagement.jsx
// Update the STATUS_COLORS at the top of the file

const STATUS_COLORS = {
  Active: '#16A34A',     // Green for Active
  Completed: '#16A34A',  // Green for Completed
  Upcoming: '#D97706',   // Orange/Amber for Upcoming
  'Not Completed': '#DC2626', // Red for Not Completed
  Pending: '#D97706',    // Orange for Pending
  Cancelled: '#DC2626'   // Red for Cancelled
};

const StatCard = ({ label, value, sub, icon, color }) => (
  <Card sx={{ 
    height: '100%', 
    position: 'relative', 
    overflow: 'hidden', 
    border: '1px solid #E2E8F0',
    borderRadius: '10px'
  }}>
    <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, backgroundColor: color }} />
    <CardContent sx={{ py: 1, px: 1.5, '&:last-child': { pb: 1 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Box>
          <Typography sx={{ fontSize: '0.6rem', fontWeight: 600, color: '#64748B', mb: 0.25 }}>
            {label}
          </Typography>
          <Typography sx={{ fontSize: '1rem', fontWeight: 700, color: '#0F172A' }}>
            {value}
          </Typography>
          {sub && <Typography sx={{ fontSize: '0.55rem', color: '#64748B', mt: 0.25 }}>{sub}</Typography>}
        </Box>
        <Box sx={{ fontSize: '1rem' }}>{icon}</Box>
      </Box>
    </CardContent>
  </Card>
);

const SectionPaper = ({ title, children, action }) => (
  <Paper sx={{ p: 2, borderRadius: '12px', height: '100%' }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
      <Typography sx={{ fontWeight: 700, fontSize: '0.8125rem', color: '#0F172A' }}>{title}</Typography>
      {action}
    </Box>
    {children}
  </Paper>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <Box sx={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', p: 1 }}>
      <Typography sx={{ fontSize: '0.7rem', fontWeight: 600, color: '#475569' }}>{label}</Typography>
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

const TourManagement = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedTour, setSelectedTour] = useState(null);
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false);
  const [employeeTours, setEmployeeTours] = useState([]);
  const [selectedEmployeeName, setSelectedEmployeeName] = useState('');
  
  // Date range filter states
  const [fromDate, setFromDate] = useState(subDays(new Date(), 30));
  const [toDate, setToDate] = useState(new Date());
  
  // Filtered stats
  const [filteredStats, setFilteredStats] = useState({
    totalTours: 0,
    active: 0,
    completed: 0,
    upcoming: 0,
    sanctioned: 0,
    advance: 0
  });
  
  // Drill-down modal states
  const [drillDownModalOpen, setDrillDownModalOpen] = useState(false);
  const [drillDownTitle, setDrillDownTitle] = useState('');
  const [drillDownData, setDrillDownData] = useState([]);
  const [drillDownTab, setDrillDownTab] = useState(0);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const defaultFrom = subDays(new Date(), 30);
      const defaultTo = new Date();
      setFromDate(defaultFrom);
      setToDate(defaultTo);
      
      const response = await getTourDashboardByDate(
        format(defaultFrom, 'yyyy-MM-dd'), 
        format(defaultTo, 'yyyy-MM-dd')
      );
      if (response.success) {
        setDashboardData(response.data);
        updateStatsFromData(response.data);
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError('Failed to fetch tour dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const updateStatsFromData = (data) => {
    if (!data) return;
    
    const { tourSummary } = data;
    
    setFilteredStats({
      totalTours: tourSummary?.totalTours || 0,
      active: tourSummary?.activeTours || 0,
      completed: tourSummary?.completedTours || 0,
      upcoming: tourSummary?.upcomingTours || 0,
      sanctioned: tourSummary?.totalSanctionedAmount || 0,
      advance: tourSummary?.totalAdvanceAmount || 0
    });
  };

  const handleApplyFilter = async () => {
    setLoading(true);
    try {
      const response = await getTourDashboardByDate(
        format(fromDate, 'yyyy-MM-dd'), 
        format(toDate, 'yyyy-MM-dd')
      );
      if (response.success) {
        setDashboardData(response.data);
        updateStatsFromData(response.data);
      }
    } catch (err) {
      console.error('Failed to fetch filtered data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilter = () => {
    const defaultFrom = subDays(new Date(), 30);
    const defaultTo = new Date();
    setFromDate(defaultFrom);
    setToDate(defaultTo);
    fetchDashboardData();
  };

  // Drill-down: Click on Destination Pie Chart
  const handleDestinationClick = async (entry, index) => {
    if (entry && entry.payload) {
      const destination = entry.payload.fullName || entry.payload.name;
      
      setDrillDownTitle(`Tours to ${destination}`);
      setDrillDownTab(0);
      setDrillDownModalOpen(true);
      setLoading(true);
      
      try {
        const response = await getToursByDestinationName(destination);
        if (response.success) {
          // Apply date filter to drill-down data
          const filtered = response.data.filter(tour => {
            const tourDate = new Date(tour.fromDate);
            return tourDate >= fromDate && tourDate <= toDate;
          });
          setDrillDownData(filtered);
        } else {
          setDrillDownData([]);
        }
      } catch (err) {
        console.error('Failed to fetch tours by destination:', err);
        setDrillDownData([]);
      } finally {
        setLoading(false);
      }
    }
  };

  // Drill-down: Click on Status Pie Chart
  const handleStatusClick = async (entry, index) => {
    if (entry && entry.payload) {
      const status = entry.payload.name;
      
      setDrillDownTitle(`${status} Tours`);
      setDrillDownTab(0);
      setDrillDownModalOpen(true);
      setLoading(true);
      
      try {
        const response = await getToursByStatus(status);
        if (response.success) {
          // Apply date filter to drill-down data
          const filtered = response.data.filter(tour => {
            const tourDate = new Date(tour.fromDate);
            return tourDate >= fromDate && tourDate <= toDate;
          });
          setDrillDownData(filtered);
        } else {
          setDrillDownData([]);
        }
      } catch (err) {
        console.error('Failed to fetch tours by status:', err);
        setDrillDownData([]);
      } finally {
        setLoading(false);
      }
    }
  };

  // Drill-down: Click on Group Bar Chart
  const handleGroupBarClick = async (data) => {
    if (data && data.activePayload && data.activePayload[0]) {
      const payload = data.activePayload[0].payload;
      const groupName = payload.fullName || payload.name;
      const groupId = payload.groupId;
      
      if (groupId) {
        try {
          const response = await getToursByGroupId(groupId);
          if (response.success) {
            // Apply date filter to drill-down data
            const filtered = response.data.filter(tour => {
              const tourDate = new Date(tour.fromDate);
              return tourDate >= fromDate && tourDate <= toDate;
            });
            setDrillDownTitle(`Tours by ${groupName}`);
            setDrillDownData(filtered);
            setDrillDownTab(0);
            setDrillDownModalOpen(true);
          }
        } catch (err) {
          console.error('Failed to fetch tours by group:', err);
        }
      }
    }
  };

  const handleTourClick = async (tourPlanId) => {
    try {
      const response = await getTourDetail(tourPlanId);
      if (response.success) {
        setSelectedTour(response.data);
        setDetailModalOpen(true);
      }
    } catch (err) {
      console.error('Failed to fetch tour details:', err);
    }
  };

  const handleEmployeeClick = async (employeeId, employeeName) => {
    try {
      const response = await getEmployeeTours(employeeId);
      if (response.success) {
        setEmployeeTours(response.data);
        setSelectedEmployeeName(employeeName);
        setEmployeeModalOpen(true);
      }
    } catch (err) {
      console.error('Failed to fetch employee tours:', err);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} onRetry={fetchDashboardData} />;
  if (!dashboardData) return null;

  const { tourSummary, toursByDestination, toursByGroup, upcomingTours, tourStatus, recentTours } = dashboardData;

  // Prepare chart data
  const pieData = toursByDestination?.slice(0, 6).map(d => ({ 
    name: d.destination?.length > 12 ? d.destination.substring(0, 10) + '...' : d.destination, 
    value: d.count,
    fullName: d.destination
  })) || [];
  
  const statusData = tourStatus?.map(s => ({ name: s.statusText, value: s.count })) || [];
  const groupData = toursByGroup?.slice(0, 8).map(g => ({ 
    name: g.groupName?.length > 12 ? g.groupName.substring(0, 10) + '...' : g.groupName, 
    count: g.tourCount,
    fullName: g.groupName,
    groupId: g.groupId
  })) || [];

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#0F172A', fontSize: '1.25rem' }}>Tour Management</Typography>
            <Typography sx={{ color: '#64748B', fontSize: '0.75rem' }}>Track and manage employee tours</Typography>
          </Box>
        </Box>

        {/* Date Range Filter */}
        <Paper sx={{ p: 2, mb: 2, borderRadius: '12px' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 600, fontSize: '0.8rem', color: '#0F172A' }}>
              Filter by Date Range:
            </Typography>
            <DatePicker
              label="From Date"
              value={fromDate}
              onChange={(newValue) => setFromDate(newValue || new Date())}
              slotProps={{ textField: { size: 'small', sx: { width: 150 } } }}
            />
            <DatePicker
              label="To Date"
              value={toDate}
              onChange={(newValue) => setToDate(newValue || new Date())}
              slotProps={{ textField: { size: 'small', sx: { width: 150 } } }}
            />
            <Button 
              variant="contained" 
              size="small" 
              onClick={handleApplyFilter}
              sx={{ textTransform: 'none', borderRadius: '8px' }}
            >
              Apply Filter
            </Button>
            <Button 
              variant="outlined" 
              size="small" 
              onClick={handleResetFilter}
              sx={{ textTransform: 'none', borderRadius: '8px' }}
            >
              Reset
            </Button>
            <Typography sx={{ fontSize: '0.75rem', color: '#64748B' }}>
              Found: {filteredStats.totalTours} tours
            </Typography>
          </Box>
        </Paper>

        {/* Stats Cards Row - Using filtered stats */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
          <Box sx={{ flex: '1 1 0', minWidth: 80 }}>
            <StatCard label="Total Tours" value={filteredStats.totalTours} icon="✈️" color="#1B4FD8" />
          </Box>
          <Box sx={{ flex: '1 1 0', minWidth: 80 }}>
            <StatCard label="Active" value={filteredStats.active} icon="🟢" color="#16A34A" />
          </Box>
          <Box sx={{ flex: '1 1 0', minWidth: 80 }}>
            <StatCard label="Completed" value={filteredStats.completed} icon="✅" color="#1B4FD8" />
          </Box>
          <Box sx={{ flex: '1 1 0', minWidth: 80 }}>
            <StatCard label="Upcoming" value={filteredStats.upcoming} icon="📅" color="#D97706" />
          </Box>
          <Box sx={{ flex: '1 1 0', minWidth: 80 }}>
            <StatCard label="Sanctioned" value={formatCurrency(filteredStats.sanctioned)} icon="💰" color="#D97706" />
          </Box>
          <Box sx={{ flex: '1 1 0', minWidth: 80 }}>
            <StatCard label="Advance" value={formatCurrency(filteredStats.advance)} icon="💳" color="#0EA5A0" />
          </Box>
        </Box>

        {/* Three Charts Row */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
          <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
            <SectionPaper title="Tours by Destination">
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie 
                      data={pieData} 
                      cx="50%" 
                      cy="50%" 
                      innerRadius={45} 
                      outerRadius={75} 
                      dataKey="value" 
                      nameKey="name" 
                      isAnimationActive={false}
                      onClick={handleDestinationClick}
                      cursor="pointer"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: '10px', paddingTop: '8px', cursor: 'pointer' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </SectionPaper>
          </Box>

          <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
            <SectionPaper title="Tours by Status">
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie 
                      data={statusData} 
                      cx="50%" 
                      cy="50%" 
                      innerRadius={45} 
                      outerRadius={75} 
                      dataKey="value" 
                      nameKey="name" 
                      isAnimationActive={false}
                      onClick={handleStatusClick}
                      cursor="pointer"
                    >
                      {statusData.map((item, index) => (
                        <Cell key={`cell-${index}`} fill={STATUS_COLORS[item.name] || CHART_COLORS[index]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: '10px', paddingTop: '8px', cursor: 'pointer' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </SectionPaper>
          </Box>

          <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
            <SectionPaper title="Tours by Group">
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={groupData} 
                    layout="vertical" 
                    isAnimationActive={false}
                    onClick={handleGroupBarClick}
                  >
                    <CartesianGrid strokeDasharray="0" horizontal={false} stroke="#F1F5F9" />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                    <YAxis type="category" dataKey="name" width={70} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#475569' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar 
                      dataKey="count" 
                      fill="#1B4FD8" 
                      name="Tour Count" 
                      radius={[0, 4, 4, 0]} 
                      cursor="pointer"
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SectionPaper>
          </Box>
        </Box>

        {/* Upcoming Tours Table */}
        <Box sx={{ mb: 2 }}>
          <SectionPaper 
            title={`Upcoming Tours (${upcomingTours?.length || 0} found)`}
            action={
              <Typography sx={{ fontSize: '0.65rem', color: '#64748B' }}>
                {format(fromDate, 'dd MMM yyyy')} - {format(toDate, 'dd MMM yyyy')}
              </Typography>
            }
          >
            <TableContainer sx={{ maxHeight: 280 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Employee</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Destination</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>From Date</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>To Date</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Sanctioned</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {upcomingTours?.length > 0 ? (
                    upcomingTours.slice(0, 8).map((tour, idx) => (
                      <TableRow key={idx} hover onClick={() => handleTourClick(tour.tourPlanId)} sx={{ cursor: 'pointer' }}>
                        <TableCell 
                          onClick={(e) => { e.stopPropagation(); handleEmployeeClick(tour.employeeId, tour.employeeName); }}
                          sx={{ cursor: 'pointer', color: '#1B4FD8', fontWeight: 500, fontSize: '0.75rem', py: 1 }}
                        >
                          {tour.employeeName}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{tour.destination}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{new Date(tour.fromDate).toLocaleDateString()}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{new Date(tour.toDate).toLocaleDateString()}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{formatCurrency(tour.sanctionedAmount)}</TableCell>
                        <TableCell sx={{ py: 1 }}>
                          <Chip label={tour.statusText} size="small" sx={{ height: 20, fontSize: '0.65rem', fontWeight: 600, background: STATUS_COLORS[tour.statusText] + '20', color: STATUS_COLORS[tour.statusText] }} />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4, fontSize: '0.75rem' }}>No upcoming tours in this date range</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </SectionPaper>
        </Box>

        {/* Recent Tours Table */}
        <Box>
          <SectionPaper 
            title={`Recent Tours (${recentTours?.length || 0} found)`}
            action={
              <Typography sx={{ fontSize: '0.65rem', color: '#64748B' }}>
                {format(fromDate, 'dd MMM yyyy')} - {format(toDate, 'dd MMM yyyy')}
              </Typography>
            }
          >
            <TableContainer sx={{ maxHeight: 280 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Employee</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Destination</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>From Date</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>To Date</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Sanctioned</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentTours?.length > 0 ? (
                    recentTours.slice(0, 8).map((tour, idx) => (
                      <TableRow key={idx} hover onClick={() => handleTourClick(tour.tourPlanId)} sx={{ cursor: 'pointer' }}>
                        <TableCell 
                          onClick={(e) => { e.stopPropagation(); handleEmployeeClick(tour.employeeId, tour.employeeName); }}
                          sx={{ cursor: 'pointer', color: '#1B4FD8', fontWeight: 500, fontSize: '0.75rem', py: 1 }}
                        >
                          {tour.employeeName}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{tour.destination}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{new Date(tour.fromDate).toLocaleDateString()}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{new Date(tour.toDate).toLocaleDateString()}</TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{formatCurrency(tour.sanctionedAmount)}</TableCell>
                        <TableCell sx={{ py: 1 }}>
                          <Chip label={tour.statusText} size="small" sx={{ height: 20, fontSize: '0.65rem', fontWeight: 600, background: STATUS_COLORS[tour.statusText] + '20', color: STATUS_COLORS[tour.statusText] }} />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4, fontSize: '0.75rem' }}>No tours found in this date range</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </SectionPaper>
        </Box>

        {/* Modals */}
        <Dialog open={drillDownModalOpen} onClose={() => setDrillDownModalOpen(false)} maxWidth="lg" fullWidth>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
            <Typography variant="h6" component="div" sx={{ fontWeight: 700, fontSize: '1rem' }}>{drillDownTitle}</Typography>
            <IconButton onClick={() => setDrillDownModalOpen(false)} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ pt: 1 }}>
            <Tabs value={drillDownTab} onChange={(e, v) => setDrillDownTab(v)} sx={{ mb: 2 }}>
              <Tab label="Tour List" sx={{ fontSize: '0.75rem', minHeight: 36 }} />
              <Tab label="Summary" sx={{ fontSize: '0.75rem', minHeight: 36 }} />
            </Tabs>
            
            {drillDownTab === 0 && (
              <TableContainer sx={{ maxHeight: 400 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Employee</TableCell>
                      <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Destination</TableCell>
                      <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>From Date</TableCell>
                      <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>To Date</TableCell>
                      <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Sanctioned</TableCell>
                      <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {drillDownData.length > 0 ? (
                      drillDownData.map((tour, idx) => (
                        <TableRow key={idx} hover onClick={() => { handleTourClick(tour.tourPlanId); setDrillDownModalOpen(false); }} sx={{ cursor: 'pointer' }}>
                          <TableCell 
                            onClick={(e) => { e.stopPropagation(); handleEmployeeClick(tour.employeeId, tour.employeeName); }}
                            sx={{ cursor: 'pointer', color: '#1B4FD8', fontWeight: 500, fontSize: '0.75rem', py: 1 }}
                          >
                            {tour.employeeName}
                          </TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{tour.destination}</TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{new Date(tour.fromDate).toLocaleDateString()}</TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{new Date(tour.toDate).toLocaleDateString()}</TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{formatCurrency(tour.sanctionedAmount)}</TableCell>
                          <TableCell sx={{ py: 1 }}>
                            <Chip label={tour.statusText} size="small" sx={{ height: 20, fontSize: '0.65rem', fontWeight: 600 }} />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4, fontSize: '0.75rem' }}>No tours found</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            
            {drillDownTab === 1 && (
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 2 }}>
                <Card sx={{ flex: 1, p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#1B4FD8' }}>{drillDownData.length}</Typography>
                  <Typography sx={{ fontSize: '0.7rem', color: '#64748B' }}>Total Tours</Typography>
                </Card>
                <Card sx={{ flex: 1, p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#16A34A' }}>
                    {formatCurrency(drillDownData.reduce((sum, t) => sum + t.sanctionedAmount, 0))}
                  </Typography>
                  <Typography sx={{ fontSize: '0.7rem', color: '#64748B' }}>Total Sanctioned</Typography>
                </Card>
                <Card sx={{ flex: 1, p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#D97706' }}>
                    {drillDownData.filter(t => t.statusText === 'Upcoming').length}
                  </Typography>
                  <Typography sx={{ fontSize: '0.7rem', color: '#64748B' }}>Upcoming</Typography>
                </Card>
              </Box>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={detailModalOpen} onClose={() => setDetailModalOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
            <Typography variant="h6" component="div" sx={{ fontWeight: 700, fontSize: '1rem' }}>Tour Details</Typography>
            <IconButton onClick={() => setDetailModalOpen(false)} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ pt: 1 }}>
            {selectedTour && (
              <Box>
                <Grid container spacing={1.5}>
                  <Grid item xs={12}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0F172A', fontSize: '0.875rem' }}>{selectedTour.destination}</Typography>
                    <Typography sx={{ color: '#64748B', fontSize: '0.7rem' }}>{selectedTour.purpose}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Employee</Typography>
                    <Typography sx={{ fontWeight: 500, fontSize: '0.75rem' }}>{selectedTour.employeeName}</Typography>
                    <Typography sx={{ fontSize: '0.65rem', color: '#64748B' }}>{selectedTour.employeeCode}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Tour Period</Typography>
                    <Typography sx={{ fontSize: '0.75rem' }}>
                      {new Date(selectedTour.fromDate).toLocaleDateString()} - {new Date(selectedTour.toDate).toLocaleDateString()}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Sanctioned Amount</Typography>
                    <Typography sx={{ fontWeight: 700, color: '#16A34A', fontSize: '0.75rem' }}>{formatCurrency(selectedTour.sanctionAmount || 0)}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Total Advance</Typography>
                    <Typography sx={{ fontWeight: 700, color: '#D97706', fontSize: '0.75rem' }}>{formatCurrency(selectedTour.totalAdvance || 0)}</Typography>
                  </Grid>
                  {selectedTour.omNo && (
                    <Grid item xs={12}>
                      <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#64748B' }}>Order Number</Typography>
                      <Typography sx={{ fontSize: '0.75rem' }}>{selectedTour.omNo}</Typography>
                    </Grid>
                  )}
                </Grid>
              </Box>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={employeeModalOpen} onClose={() => setEmployeeModalOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
            <Typography variant="h6" component="div" sx={{ fontWeight: 700, fontSize: '1rem' }}>Tour History: {selectedEmployeeName}</Typography>
            <IconButton onClick={() => setEmployeeModalOpen(false)} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ pt: 1 }}>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Destination</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>From Date</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>To Date</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Sanctioned</TableCell>
                    <TableCell sx={{ fontSize: '0.7rem', py: 1 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {employeeTours.map((tour, idx) => (
                    <TableRow key={idx} hover onClick={() => { handleTourClick(tour.tourPlanId); setEmployeeModalOpen(false); }} sx={{ cursor: 'pointer' }}>
                      <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{tour.destination}</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{new Date(tour.fromDate).toLocaleDateString()}</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{new Date(tour.toDate).toLocaleDateString()}</TableCell>
                      <TableCell sx={{ fontSize: '0.75rem', py: 1 }}>{formatCurrency(tour.sanctionedAmount)}</TableCell>
                      <TableCell sx={{ py: 1 }}>
                        <Chip label={tour.statusText} size="small" sx={{ height: 20, fontSize: '0.65rem', fontWeight: 600 }} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </DialogContent>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
};

export default TourManagement;