import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow,
  Typography, CircularProgress, Chip, IconButton, Box, Grid
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { getEmployeeHistory } from '../../services/api';

const SummaryTile = ({ value, label, color, bgColor }) => (
  <Box sx={{ background: bgColor, borderRadius: '10px', p: 2, textAlign: 'center' }}>
    <Typography sx={{ fontSize: '1.75rem', fontWeight: 700, color, letterSpacing: '-0.03em', lineHeight: 1 }}>{value}</Typography>
    <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color, opacity: 0.75, mt: 0.5 }}>{label}</Typography>
  </Box>
);

const EmployeeHistoryModal = ({ open, onClose, employeeId, employeeName }) => {
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open && employeeId) fetchHistory();
  }, [open, employeeId]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const response = await getEmployeeHistory(employeeId, 30);
      if (response.success) setHistory(response.data);
      else setError(response.message);
    } catch {
      setError('Failed to fetch employee history');
    } finally {
      setLoading(false);
    }
  };

  const statusStyles = {
    Present: { background: '#DCFCE7', color: '#15803D' },
    Late: { background: '#FEF3C7', color: '#B45309' },
    Absent: { background: '#FEE2E2', color: '#B91C1C' },
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #E2E8F0', pb: 2 }}>
        <Box>
          <Typography sx={{ fontSize: '1.0625rem', fontWeight: 700, color: '#0F172A' }}>{employeeName}</Typography>
          <Typography sx={{ fontSize: '0.8125rem', color: '#64748B', mt: 0.25 }}>Last 30 days attendance history</Typography>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#94A3B8', '&:hover': { color: '#0F172A', background: '#F1F5F9' } }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pb: 3 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress size={36} thickness={3} sx={{ color: '#1B4FD8' }} />
          </Box>
        ) : error ? (
          <Typography sx={{ color: '#DC2626', textAlign: 'center', py: 4, fontSize: '0.875rem' }}>{error}</Typography>
        ) : history ? (
          <>
            <Grid container spacing={2} sx={{ mt: 0.5, mb: 3 }}>
              <Grid item xs={6} md={3}>
                <SummaryTile value={history.summary?.presentDays || 0} label="Present" color="#15803D" bgColor="#DCFCE7" />
              </Grid>
              <Grid item xs={6} md={3}>
                <SummaryTile value={history.summary?.absentDays || 0} label="Absent" color="#B91C1C" bgColor="#FEE2E2" />
              </Grid>
              <Grid item xs={6} md={3}>
                <SummaryTile value={history.summary?.lateDays || 0} label="Late" color="#B45309" bgColor="#FEF3C7" />
              </Grid>
              <Grid item xs={6} md={3}>
                <SummaryTile value={`${history.summary?.attendancePercentage?.toFixed(1) || 0}%`} label="Rate" color="#1239A8" bgColor="#EEF2FF" />
              </Grid>
            </Grid>

            <TableContainer sx={{ border: '1px solid #E2E8F0', borderRadius: '8px', overflow: 'hidden', maxHeight: 380 }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Day</TableCell>
                    <TableCell>In time</TableCell>
                    <TableCell>Out time</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Working hours</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {history.attendanceRecords?.map((record, idx) => {
                    const s = statusStyles[record.status] || { background: '#F1F5F9', color: '#475569' };
                    return (
                      <TableRow key={idx}>
                        <TableCell sx={{ fontWeight: 500, color: '#0F172A' }}>
                          {new Date(record.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </TableCell>
                        <TableCell sx={{ color: '#64748B' }}>{record.dayName}</TableCell>
                        <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{record.inTime || '—'}</TableCell>
                        <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{record.outTime || '—'}</TableCell>
                        <TableCell>
                          <Chip label={record.status} size="small" sx={{ ...s, fontWeight: 600 }} />
                        </TableCell>
                        <TableCell sx={{ color: '#475569' }}>
                          {record.workingMinutes ? `${Math.floor(record.workingMinutes / 60)}h ${record.workingMinutes % 60}m` : '—'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};

export default EmployeeHistoryModal;