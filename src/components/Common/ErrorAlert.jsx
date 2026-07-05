import React from 'react';
import { Box, Alert, Button } from '@mui/material';

const ErrorAlert = ({ message, onRetry }) => (
  <Box sx={{ p: 3 }}>
    <Alert
      severity="error"
      sx={{ borderRadius: '10px', border: '1px solid #FECACA', fontSize: '0.875rem' }}
      action={onRetry && (
        <Button size="small" onClick={onRetry} sx={{ fontWeight: 600, color: '#B91C1C', fontSize: '0.8125rem' }}>
          Retry
        </Button>
      )}
    >
      {message || 'Something went wrong. Please try again.'}
    </Alert>
  </Box>
);

export default ErrorAlert;