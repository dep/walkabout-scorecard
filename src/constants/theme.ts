import { MD3LightTheme } from 'react-native-paper';

export const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#2E7D32',
    primaryContainer: '#A5D6A7',
    secondary: '#1B5E20',
    secondaryContainer: '#C8E6C9',
    tertiary: '#FF8F00',
    tertiaryContainer: '#FFE082',
    surface: '#FFFFFF',
    background: '#F1F8E9',
    error: '#D32F2F',
    onPrimary: '#FFFFFF',
    onSecondary: '#FFFFFF',
    onBackground: '#212121',
    onSurface: '#212121',
    outline: '#6B9B6E',
    surfaceVariant: '#DCE9DC',
    onSurfaceVariant: '#3D5E40',
  },
};

export type AppTheme = typeof theme;
