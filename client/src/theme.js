import { createTheme } from '@mui/material/styles';

const theme = createTheme({
	palette: {
		mode: 'dark',
		background: {
			default: '#050505',
			paper: '#0a0a0a',
		},
		text: {
			primary: '#ffffff',
			secondary: '#9e9e9e',
		},
	},
	shape: {
		borderRadius: 14,
	},
	typography: {
		fontFamily: 'Inter, Segoe UI, Roboto, Arial, sans-serif',
	},
});

export default theme;
