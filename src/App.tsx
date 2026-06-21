import React from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AppRouter } from './routes/AppRouter';
import './styles/global.css';

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppRouter />
    </ThemeProvider>
  );
};

export default App;