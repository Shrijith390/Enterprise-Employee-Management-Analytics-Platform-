import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { createTheme, ThemeProvider, CssBaseline } from '@mui/material';
import { Box, Typography, Button, ButtonGroup, Container } from '@mui/material';
import AttendanceDashboard from './components/AttendanceDashboard';
import TourManagement from './components/TourManagement';
import MovementHistory from './components/MovementManagement';
import MovementManagement from './components/MovementManagement';
import './App.css';
import NIOTLogo from './assets/images/niot-logo.png';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1B4FD8', light: '#3B6FF8', dark: '#1239A8', contrastText: '#fff' },
    secondary: { main: '#0EA5A0', contrastText: '#fff' },
    success: { main: '#16A34A', light: '#DCFCE7', dark: '#15803D' },
    error: { main: '#DC2626', light: '#FEE2E2', dark: '#B91C1C' },
    warning: { main: '#D97706', light: '#FEF3C7', dark: '#B45309' },
    info: { main: '#2563EB', light: '#DBEAFE', dark: '#1D4ED8' },
    background: { default: '#F3F6FB', paper: '#FFFFFF' },
    text: { primary: '#0F172A', secondary: '#475569', disabled: '#94A3B8' },
    divider: '#E2E8F0',
  },
  typography: {
    fontFamily: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
    h1: { fontSize: '2rem', fontWeight: 700, letterSpacing: '-0.025em' },
    h2: { fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em' },
    h3: { fontSize: '1.25rem', fontWeight: 600, letterSpacing: '-0.015em' },
    h4: { fontSize: '1.125rem', fontWeight: 600, letterSpacing: '-0.01em' },
    h5: { fontSize: '1rem', fontWeight: 600 },
    h6: { fontSize: '0.875rem', fontWeight: 600, letterSpacing: '0.025em', textTransform: 'uppercase', color: '#64748B' },
    body1: { fontSize: '0.9375rem', lineHeight: 1.6 },
    body2: { fontSize: '0.8125rem', lineHeight: 1.5 },
    subtitle1: { fontSize: '0.9375rem', fontWeight: 500 },
    subtitle2: { fontSize: '0.8125rem', fontWeight: 500, color: '#475569' },
  },
  shape: { borderRadius: 10 },
  shadows: [
    'none',
    '0 1px 2px rgba(15,23,42,0.06)',
    '0 1px 4px rgba(15,23,42,0.08)',
    '0 2px 8px rgba(15,23,42,0.08)',
    '0 4px 16px rgba(15,23,42,0.08)',
    '0 8px 24px rgba(15,23,42,0.10)',
    ...Array(19).fill('none'),
  ],
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid #E2E8F0',
          boxShadow: '0 1px 4px rgba(15,23,42,0.06)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          border: '1px solid #E2E8F0',
          boxShadow: '0 1px 4px rgba(15,23,42,0.06)',
          backgroundImage: 'none',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 600, fontSize: '0.75rem', letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B', backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' },
        body: { fontSize: '0.875rem', color: '#334155', borderBottom: '1px solid #F1F5F9' },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: { '&:hover': { backgroundColor: '#F8FAFC' }, '&:last-child td': { borderBottom: 0 } },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, fontSize: '0.6875rem', height: 22, letterSpacing: '0.03em' },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 14, border: '1px solid #E2E8F0' },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: { fontWeight: 700, fontSize: '1.0625rem', color: '#0F172A', padding: '20px 24px 12px' },
      },
    },
  },
});

function NavBar() {
  const location = useLocation();

  const tabs = [
    { label: 'Attendance', to: '/' },
    { label: 'Tours', to: '/tours' },
    { label: 'Movement', to: '/movement' }, 
  ];

  return (
    <Box
      component="header"
      sx={{
        position: 'sticky', top: 0, zIndex: 1200,
        borderBottom: '1px solid #E2E8F0',
        background: 'rgba(255,255,255,0.9)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <Container maxWidth="xl">
        <Box sx={{ display: 'flex', alignItems: 'center', height: 60, gap: 4 }}>
<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
  <img 
    src={NIOTLogo} 
    alt="NIOT Logo" 
    style={{ height: 40, width: 'auto', objectFit: 'contain' }} 
  />
  <Typography sx={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0F172A', letterSpacing: '-0.01em' }}>
    NIOT
  </Typography>
</Box>

          <Box sx={{ display: 'flex', gap: 0.5 }}>
            {tabs.map(({ label, to }) => {
              const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
              return (
                <Box
                  key={to}
                  component={NavLink}
                  to={to}
                  sx={{
                    px: 2, py: 0.75, borderRadius: '8px',
                    fontSize: '0.875rem', fontWeight: active ? 600 : 500,
                    color: active ? '#1B4FD8' : '#475569',
                    background: active ? '#EEF2FF' : 'transparent',
                    textDecoration: 'none',
                    transition: 'all 0.15s',
                    '&:hover': { background: active ? '#EEF2FF' : '#F1F5F9', color: active ? '#1B4FD8' : '#1e293b' },
                  }}
                >
                  {label}
                </Box>
              );
            })}
          </Box>

          <Box sx={{ ml: 'auto' }}>
            <Typography sx={{ fontSize: '0.8125rem', color: '#94A3B8', fontWeight: 500 }}>
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}
            </Typography>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box sx={{ minHeight: '100vh', background: '#F3F6FB' }}>
          <NavBar />
          <Container maxWidth="xl" sx={{ py: 4 }}>
            <Routes>
              <Route path="/" element={<AttendanceDashboard />} />
              <Route path="/tours" element={<TourManagement />} />
              <Route path="/movement" element={<MovementHistory />} />
              <Route path="/movement" element={<MovementManagement />} />
            </Routes>
          </Container>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;