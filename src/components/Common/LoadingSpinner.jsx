import React from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';

const LoadingSpinner = () => (
  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 400, gap: 2 }}>
    <CircularProgress size={40} thickness={3} sx={{ color: '#1B4FD8' }} />
    <Typography sx={{ color: '#94A3B8', fontSize: '0.875rem', fontWeight: 500 }}>Loading dashboard…</Typography>
  </Box>
);

export default LoadingSpinner;