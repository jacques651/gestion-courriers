import { createTheme } from '@mantine/core';

export const theme = createTheme({
  primaryColor: 'adminBlue',

  colors: {
    adminBlue: [
      '#eef3f9',
      '#d0deef',
      '#b0c7e4',
      '#90b0d9',
      '#7099ce',
      '#4f82c3',
      '#3669a9',
      '#295080',
      '#1b365d',
      '#12233c',
    ],
  },

  primaryShade: 7,

  fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontFamilyMonospace: 'Monaco, Courier, monospace',
  headings: {
    fontFamily: 'Inter, system-ui, sans-serif',
    fontWeight: '600',
  },

  defaultRadius: 'md',
  defaultGradient: { from: '#1b365d', to: '#2a4a7a', deg: 135 },

  shadows: {
    md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
    xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  },

  components: {
    AppShell: {
      styles: (theme: any) => ({
        main: {
          backgroundColor: '#f5f7fa',
          minHeight: '100vh',
        },
        navbar: {
          backgroundColor: theme.colors.adminBlue[7],
          borderRight: 'none',
        },
      }),
    },

    Card: {
      styles: () => ({
        root: {
          border: '1px solid #e5e7eb',
          backgroundColor: 'white',
          transition: 'transform 0.2s, box-shadow 0.2s',
          '&:hover': {
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
          },
        },
      }),
    },

    Paper: {
      styles: () => ({
        root: {
          border: '1px solid #e5e7eb',
          backgroundColor: 'white',
        },
      }),
    },

    Button: {
      styles: () => ({
        root: {
          borderRadius: '8px',
          fontWeight: 500,
          transition: 'all 0.2s',
          '&:hover': {
            transform: 'translateY(-1px)',
          },
        },
      }),
    },

    Table: {
      styles: (theme: any) => ({
        thead: {
          backgroundColor: theme.colors.adminBlue[7],
        },
        th: {
          color: 'white',
          fontWeight: 600,
          padding: '12px 16px',
          fontSize: '13px',
        },
        td: {
          borderBottom: '1px solid #f1f3f5',
          padding: '12px 16px',
        },
      }),
    },
  },
});