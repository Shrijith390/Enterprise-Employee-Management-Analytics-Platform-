// src/components/Modals/AbsenteesModal.jsx
import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow,
  Typography, CircularProgress, Chip, IconButton, Box
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { getAbsenteesByDate, getAbsenteesByGroup, getAbsenteesByEmploymentType } from '../../services/api';

const AbsenteesModal = ({ open, onClose, date, title, groupId, employmentTypeId, onEmployeeClick }) => {
  const [loading, setLoading] = useState(false);
  const [absentees, setAbsentees] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open && date) {
      fetchAbsentees();
    }
  }, [open, date, groupId, employmentTypeId]);

  const fetchAbsentees = async () => {
    try {
      setLoading(true);
      let response;
      
      // Check if groupId is provided - call group-specific API
      if (groupId) {
        console.log('Fetching absentees for group:', groupId, 'date:', date);
        response = await getAbsenteesByGroup(groupId, date);
      } 
      // Check if employmentTypeId is provided - call employment type specific API
      else if (employmentTypeId) {
        console.log('Fetching absentees for employment type:', employmentTypeId, 'date:', date);
        response = await getAbsenteesByEmploymentType(employmentTypeId, date);
      } 
      // Otherwise call the general date API
      else {
        console.log('Fetching absentees for date:', date);
        response = await getAbsenteesByDate(date);
      }
      
      if (response.success) {
        console.log('Absentees fetched:', response.data.length);
        setAbsentees(response.data);
      } else {
        setError(response.message);
      }
    } catch (err) {
      console.error('Failed to fetch absentees:', err);
      setError('Failed to fetch absentees');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {title}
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
        ) : absentees.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <Typography sx={{ color: '#94A3B8', fontSize: '0.9375rem' }}>No absent employees found</Typography>
          </Box>
        ) : (
          <>
            <Box sx={{ mb: 2 }}>
              <Chip 
                label={`${absentees.length} employee${absentees.length !== 1 ? 's' : ''} absent`} 
                size="small" 
                sx={{ background: '#FEE2E2', color: '#B91C1C', fontWeight: 600 }} 
              />
            </Box>
            <TableContainer sx={{ border: '1px solid #E2E8F0', borderRadius: '8px', overflow: 'hidden' }}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Employee Name</TableCell>
                    <TableCell>Code</TableCell>
                    <TableCell>Title</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {absentees.map((emp, idx) => (
                    <TableRow 
                      key={idx} 
                      hover 
                      onClick={() => { 
                        onEmployeeClick(emp.employeeId, emp.employeeName); 
                        onClose(); 
                      }} 
                      sx={{ cursor: 'pointer' }}
                    >
                      <TableCell sx={{ fontWeight: 500, color: '#0F172A' }}>{emp.employeeName}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8125rem', color: '#64748B' }}>{emp.employeeCode || '-'}</TableCell>
                      <TableCell>{emp.titleName || '—'}</TableCell>
                      <TableCell>
                        <Chip label={emp.status} size="small" sx={{ background: '#FEE2E2', color: '#B91C1C', fontWeight: 600 }} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AbsenteesModal;