import React, { useState } from 'react';
import { 
  Drawer, 
  List, 
  ListItem, 
  ListItemIcon, 
  ListItemText, 
  Toolbar, 
  Box, 
  Typography, 
  Avatar, 
  Divider, 
  IconButton, 
  Tooltip, 
  Badge,
  Collapse,
  LinearProgress,
  Chip,
  Menu,
  MenuItem,
  Fade,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Mail as MailIcon,
  Folder as FolderIcon,
  Report as ReportIcon,
  AdminPanelSettings as AdminIcon,
  History as HistoryIcon,
  Logout as LogoutIcon,
  MenuOpen as MenuOpenIcon,
  Menu as MenuIcon,
  Assignment as AssignmentIcon,
  People as PeopleIcon,
  EventNote as EventNoteIcon,
  Settings as SettingsIcon,
  Notifications as NotificationsIcon,
  Help as HelpIcon,
  ExpandLess,
  ExpandMore,
  Brightness4 as DarkModeIcon,
  Brightness7 as LightModeIcon,
  Security as SecurityIcon,
  Storage as StorageIcon,
  Backup as BackupIcon,
  Description as DescriptionIcon,
  Group as GroupIcon,
  CalendarToday as CalendarIcon,
  Assessment as AssessmentIcon,
  BugReport as BugReportIcon,
} from '@mui/icons-material';
import { styled, useTheme } from '@mui/material/styles';
import { IconCalendar, IconCheckbox, IconFileDescription, IconChartBar, IconSettings, IconHistory as IconHistoryTab, IconBell, IconUserCheck } from '@tabler/icons-react';

interface NavbarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
  userName: string;
  userRole: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  availableTabs?: Array<{ id: string; label: string; icon?: React.ReactNode }>;
  notificationCount?: number;
  instructionCount?: number;
  onThemeToggle?: () => void;
  isDarkMode?: boolean;
}

const DrawerHeader = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: theme.spacing(0, 1),
  ...theme.mixins.toolbar,
  minHeight: '64px !important',
}));

const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  onLogout,
  userName,
  userRole,
  collapsed,
  onToggleCollapse,
  availableTabs,
  notificationCount = 0,
  instructionCount = 0,
  onThemeToggle,
  isDarkMode = false,
}) => {
  const theme = useTheme();
  const drawerWidth = collapsed ? 80 : 280;
  const [openSettingsMenu, setOpenSettingsMenu] = useState(false);
  const [openReportsMenu, setOpenReportsMenu] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  // Définition des menus selon le rôle et la configuration
  const getMenuItems = () => {
    if (availableTabs && availableTabs.length > 0) {
      return availableTabs.map(tab => {
        let icon;
        switch (tab.id) {
          case 'dashboard':
            icon = userRole === 'agent' ? <IconCheckbox size={22} /> : <DashboardIcon />;
            break;
          case 'courriers':
            icon = <MailIcon />;
            break;
          case 'dossiers':
            icon = <FolderIcon />;
            break;
          case 'rendezvous':
            icon = <IconCalendar size={22} />;
            break;
          case 'rapports':
            icon = <IconChartBar size={22} />;
            break;
          case 'administration':
            icon = <IconSettings size={22} />;
            break;
          case 'audit':
            icon = <IconHistoryTab size={22} />;
            break;
          default:
            icon = <DashboardIcon />;
        }
        return { ...tab, icon };
      });
    }

    // Configuration par défaut selon les rôles
    if (userRole === 'agent') {
      return [
        { id: 'dashboard', label: 'Mes Tâches', icon: <IconCheckbox size={22} /> },
        { id: 'courriers', label: 'Mes Courriers', icon: <IconFileDescription size={22} /> },
      ];
    }

    if (userRole === 'secretaire') {
      return [
        { id: 'dashboard', label: 'Tableau de bord', icon: <DashboardIcon /> },
        { id: 'courriers', label: 'Courriers', icon: <MailIcon /> },
        { id: 'dossiers', label: 'Dossiers', icon: <FolderIcon /> },
        { id: 'rendezvous', label: 'Agenda', icon: <IconCalendar size={22} /> },
      ];
    }

    if (userRole === 'directeur') {
      return [
        { id: 'dashboard', label: 'Tableau de bord', icon: <DashboardIcon /> },
        { id: 'courriers', label: 'Courriers', icon: <MailIcon /> },
        { id: 'dossiers', label: 'Dossiers', icon: <FolderIcon /> },
        { id: 'rendezvous', label: 'Agenda', icon: <IconCalendar size={22} /> },
        { id: 'rapports', label: 'Rapports', icon: <IconChartBar size={22} /> },
        { id: 'audit', label: 'Journal d\'audit', icon: <IconHistoryTab size={22} /> },
      ];
    }

    if (userRole === 'admin') {
      return [
        { id: 'dashboard', label: 'Tableau de bord', icon: <DashboardIcon /> },
        { id: 'courriers', label: 'Courriers', icon: <MailIcon /> },
        { id: 'dossiers', label: 'Dossiers', icon: <FolderIcon /> },
        { id: 'rendezvous', label: 'Agenda', icon: <IconCalendar size={22} /> },
        { id: 'rapports', label: 'Rapports', icon: <IconChartBar size={22} /> },
        { id: 'administration', label: 'Administration', icon: <IconSettings size={22} /> },
        { id: 'audit', label: 'Journal d\'audit', icon: <IconHistoryTab size={22} /> },
      ];
    }

    return [
      { id: 'dashboard', label: 'Tableau de bord', icon: <DashboardIcon /> },
      { id: 'courriers', label: 'Courriers', icon: <MailIcon /> },
    ];
  };

  const menuItems = getMenuItems();

  const getInitials = (name: string) => {
    return name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2);
  };

  const getRoleLabel = (role: string) => {
    switch(role) {
      case 'admin': return 'Administrateur';
      case 'directeur': return 'Directeur du Cabinet';
      case 'secretaire': return 'Secrétaire';
      case 'agent': return 'Agent de traitement';
      default: return 'Utilisateur';
    }
  };

  const getRoleColor = (role: string) => {
    switch(role) {
      case 'admin': return 'linear-gradient(135deg, #6b21a5 0%, #9333ea 100%)';
      case 'directeur': return 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)';
      case 'secretaire': return 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)';
      case 'agent': return 'linear-gradient(135deg, #65a30d 0%, #84cc16 100%)';
      default: return 'linear-gradient(135deg, #4b5563 0%, #6b7280 100%)';
    }
  };

  const getRoleIcon = (role: string) => {
    switch(role) {
      case 'admin': return <AdminIcon sx={{ fontSize: 14 }} />;
      case 'directeur': return <PeopleIcon sx={{ fontSize: 14 }} />;
      case 'secretaire': return <EventNoteIcon sx={{ fontSize: 14 }} />;
      case 'agent': return <AssignmentIcon sx={{ fontSize: 14 }} />;
      default: return null;
    }
  };

  const getStatusColor = () => {
    // Simuler un statut en ligne/hors ligne
    return '#4ade80';
  };

  const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
    setProfileMenuOpen(true);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
    setProfileMenuOpen(false);
  };

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          backgroundColor: '#0f2b3d',
          backgroundImage: 'linear-gradient(180deg, #0f2b3d 0%, #1a365d 100%)',
          color: 'white',
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          overflowX: 'hidden',
          borderRight: 'none',
          boxShadow: '4px 0 20px rgba(0,0,0,0.1)',
        },
      }}
    >
      <DrawerHeader>
        {!collapsed && (
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 800, 
              letterSpacing: 2,
              background: 'linear-gradient(135deg, #fff 0%, #a8c8e8 100%)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              color: 'transparent',
              fontSize: '1.25rem',
            }}
          >
            CABINET
          </Typography>
        )}
        <IconButton 
          onClick={onToggleCollapse} 
          sx={{ 
            color: 'white',
            ml: collapsed ? 'auto' : 0,
            mr: collapsed ? 'auto' : 0,
            '&:hover': { 
              backgroundColor: 'rgba(255,255,255,0.15)',
              transform: 'rotate(180deg)',
            },
            transition: 'all 0.3s ease',
          }}
        >
          {collapsed ? <MenuIcon /> : <MenuOpenIcon />}
        </IconButton>
      </DrawerHeader>
      
      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)', my: 1 }} />

      {/* Section utilisateur améliorée */}
      <Box sx={{ 
        p: 2, 
        textAlign: 'center',
        position: 'relative',
        mb: 1,
        cursor: 'pointer',
      }} onClick={handleProfileMenuOpen}>
        <Tooltip title={collapsed ? userName : ''} placement="right" arrow>
          <Badge
            overlap="circular"
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            badgeContent={getRoleIcon(userRole)}
            sx={{
              '& .MuiBadge-badge': {
                backgroundColor: 'white',
                color: '#1a365d',
                border: '2px solid white',
                borderRadius: '50%',
                width: 20,
                height: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }
            }}
          >
            <Badge
              overlap="circular"
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              variant="dot"
              sx={{
                '& .MuiBadge-badge': {
                  backgroundColor: getStatusColor(),
                  boxShadow: '0 0 0 2px #0f2b3d',
                  width: 12,
                  height: 12,
                  minWidth: 12,
                  borderRadius: '50%',
                  bottom: 0,
                  right: 0,
                }
              }}
            >
              <Avatar
                sx={{
                  width: collapsed ? 40 : 60,
                  height: collapsed ? 40 : 60,
                  background: getRoleColor(userRole),
                  margin: '0 auto',
                  fontSize: collapsed ? 16 : 24,
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
                  border: '2px solid rgba(255,255,255,0.2)',
                  '&:hover': {
                    transform: 'scale(1.05)',
                    boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
                  },
                }}
              >
                {getInitials(userName)}
              </Avatar>
            </Badge>
          </Badge>
        </Tooltip>
        {!collapsed && (
          <>
            <Typography variant="subtitle1" sx={{ mt: 1.5, fontWeight: 700, fontSize: '0.9rem' }}>
              {userName}
            </Typography>
            <Box sx={{ 
              display: 'inline-block',
              backgroundColor: 'rgba(255,255,255,0.15)',
              borderRadius: 2,
              px: 1.5,
              py: 0.5,
              mt: 0.5,
            }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 500 }}>
                {getRoleLabel(userRole)}
              </Typography>
            </Box>
            <Chip 
              size="small" 
              label="En ligne" 
              sx={{ 
                mt: 1, 
                backgroundColor: 'rgba(74,222,128,0.2)', 
                color: '#4ade80',
                height: 20,
                fontSize: 10,
                '& .MuiChip-label': { px: 1 }
              }} 
            />
          </>
        )}
      </Box>

      {/* Menu profil */}
      <Menu
        anchorEl={anchorEl}
        open={profileMenuOpen}
        onClose={handleProfileMenuClose}
        TransitionComponent={Fade}
        PaperProps={{
          sx: {
            mt: 1,
            backgroundColor: '#1e3a5f',
            color: 'white',
            borderRadius: 2,
            minWidth: 200,
          }
        }}
      >
        <MenuItem onClick={() => { handleProfileMenuClose(); onTabChange('mon-profil'); }}>
          <ListItemIcon><PeopleIcon sx={{ color: 'white', fontSize: 20 }} /></ListItemIcon>
          <ListItemText>Mon profil</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { handleProfileMenuClose(); onTabChange('parametres'); }}>
          <ListItemIcon><SettingsIcon sx={{ color: 'white', fontSize: 20 }} /></ListItemIcon>
          <ListItemText>Paramètres</ListItemText>
        </MenuItem>
        <Divider sx={{ backgroundColor: 'rgba(255,255,255,0.1)' }} />
        <MenuItem onClick={onThemeToggle}>
          <ListItemIcon>
            {isDarkMode ? <LightModeIcon sx={{ color: 'white', fontSize: 20 }} /> : <DarkModeIcon sx={{ color: 'white', fontSize: 20 }} />}
          </ListItemIcon>
          <ListItemText>{isDarkMode ? 'Mode clair' : 'Mode sombre'}</ListItemText>
        </MenuItem>
        <Divider sx={{ backgroundColor: 'rgba(255,255,255,0.1)' }} />
        <MenuItem onClick={onLogout} sx={{ color: '#f87171' }}>
          <ListItemIcon><LogoutIcon sx={{ color: '#f87171', fontSize: 20 }} /></ListItemIcon>
          <ListItemText>Déconnexion</ListItemText>
        </MenuItem>
      </Menu>
      
      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)', my: 1 }} />

      {/* Menu de navigation */}
      <List sx={{ flexGrow: 1, px: 1.5, py: 1 }}>
        {menuItems.map((item) => (
          <Tooltip key={item.id} title={collapsed ? item.label : ''} placement="right" arrow>
            <ListItem
              onClick={() => onTabChange(item.id)}
              sx={{
                cursor: 'pointer',
                backgroundColor: activeTab === item.id ? 'rgba(255,255,255,0.12)' : 'transparent',
                '&:hover': { backgroundColor: 'rgba(255,255,255,0.08)' },
                justifyContent: collapsed ? 'center' : 'flex-start',
                borderRadius: 2,
                mb: 0.5,
                transition: 'all 0.2s ease',
                '&:hover .MuiListItemIcon-root': {
                  transform: 'scale(1.05)',
                },
                position: 'relative',
              }}
            >
              <ListItemIcon sx={{ 
                color: activeTab === item.id ? 'white' : 'rgba(255,255,255,0.65)',
                minWidth: collapsed ? 0 : 40,
                justifyContent: 'center',
                transition: 'transform 0.2s ease',
              }}>
                {React.cloneElement(item.icon as React.ReactElement, { 
                  sx: { 
                    fontSize: collapsed ? 22 : 20,
                    transition: 'font-size 0.2s ease',
                  } 
                })}
              </ListItemIcon>
              {!collapsed && (
                <>
                  <ListItemText 
                    primary={item.label} 
                    primaryTypographyProps={{ 
                      fontSize: '0.85rem',
                      fontWeight: activeTab === item.id ? 600 : 400,
                      sx: { 
                        transition: 'font-weight 0.2s ease',
                        color: activeTab === item.id ? 'white' : 'rgba(255,255,255,0.8)',
                        letterSpacing: '0.3px',
                      }
                    }}
                  />
                  {/* Badge pour les notifications */}
                  {item.id === 'courriers' && notificationCount > 0 && (
                    <Badge 
                      badgeContent={notificationCount} 
                      color="error" 
                      sx={{ 
                        '& .MuiBadge-badge': { 
                          fontSize: 10, 
                          height: 18, 
                          minWidth: 18,
                          backgroundColor: '#ef4444',
                        } 
                      }}
                    />
                  )}
                  {item.id === 'dashboard' && instructionCount > 0 && userRole === 'agent' && (
                    <Badge 
                      badgeContent={instructionCount} 
                      color="warning" 
                      sx={{ 
                        '& .MuiBadge-badge': { 
                          fontSize: 10, 
                          height: 18, 
                          minWidth: 18,
                          backgroundColor: '#f59e0b',
                        } 
                      }}
                    />
                  )}
                </>
              )}
            </ListItem>
          </Tooltip>
        ))}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />

      {/* Section raccourcis */}
      {!collapsed && (
        <>
          <Box sx={{ p: 2 }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>
              Raccourcis
            </Typography>
            <List dense sx={{ mt: 1 }}>
              <Tooltip title="Nouveau courrier" placement="right">
                <ListItem
                  onClick={() => onTabChange('courriers')}
                  sx={{
                    cursor: 'pointer',
                    borderRadius: 2,
                    mb: 0.5,
                    '&:hover': { backgroundColor: 'rgba(255,255,255,0.08)' },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    <DescriptionIcon sx={{ color: 'rgba(255,255,255,0.6)', fontSize: 18 }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Nouveau courrier" 
                    primaryTypographyProps={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)' }}
                  />
                </ListItem>
              </Tooltip>
              <Tooltip title="Nouveau rendez-vous" placement="right">
                <ListItem
                  onClick={() => onTabChange('rendezvous')}
                  sx={{
                    cursor: 'pointer',
                    borderRadius: 2,
                    mb: 0.5,
                    '&:hover': { backgroundColor: 'rgba(255,255,255,0.08)' },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    <CalendarIcon sx={{ color: 'rgba(255,255,255,0.6)', fontSize: 18 }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Nouveau rendez-vous" 
                    primaryTypographyProps={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)' }}
                  />
                </ListItem>
              </Tooltip>
            </List>
          </Box>
          <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />
        </>
      )}

      {/* Statistiques rapides pour le directeur */}
      {!collapsed && userRole === 'directeur' && (
        <Box sx={{ p: 2, mt: 1 }}>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>
            Statistiques
          </Typography>
          <Box sx={{ mt: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Traitement</Typography>
              <Typography variant="caption" sx={{ color: '#4ade80', fontWeight: 600 }}>78%</Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={78} 
              sx={{ 
                height: 4, 
                borderRadius: 2, 
                backgroundColor: 'rgba(255,255,255,0.1)',
                '& .MuiLinearProgress-bar': { backgroundColor: '#4ade80', borderRadius: 2 }
              }} 
            />
          </Box>
          <Box sx={{ mt: 1.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Urgents</Typography>
              <Typography variant="caption" sx={{ color: '#f87171', fontWeight: 600 }}>12</Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={45} 
              sx={{ 
                height: 4, 
                borderRadius: 2, 
                backgroundColor: 'rgba(255,255,255,0.1)',
                '& .MuiLinearProgress-bar': { backgroundColor: '#f87171', borderRadius: 2 }
              }} 
            />
          </Box>
          <Box sx={{ mt: 1.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Agents actifs</Typography>
              <Typography variant="caption" sx={{ color: '#60a5fa', fontWeight: 600 }}>8</Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={80} 
              sx={{ 
                height: 4, 
                borderRadius: 2, 
                backgroundColor: 'rgba(255,255,255,0.1)',
                '& .MuiLinearProgress-bar': { backgroundColor: '#60a5fa', borderRadius: 2 }
              }} 
            />
          </Box>
        </Box>
      )}

      {/* Statistiques rapides pour l'agent */}
      {!collapsed && userRole === 'agent' && instructionCount > 0 && (
        <Box sx={{ p: 2, mt: 1 }}>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>
            Instructions
          </Typography>
          <Box sx={{ 
            mt: 1, 
            p: 1.5, 
            bgcolor: 'rgba(245,158,11,0.15)', 
            borderRadius: 2,
            border: '1px solid rgba(245,158,11,0.3)',
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <IconUserCheck size={16} color="#f59e0b" />
                <Typography variant="caption" sx={{ color: '#f59e0b', fontWeight: 500 }}>
                  {instructionCount} instruction{instructionCount > 1 ? 's' : ''} non lue{instructionCount > 1 ? 's' : ''}
                </Typography>
              </Box>
              <Badge badgeContent={instructionCount} color="warning" sx={{ '& .MuiBadge-badge': { backgroundColor: '#f59e0b' } }} />
            </Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: 10, mt: 1, display: 'block' }}>
              Instructions du directeur en attente
            </Typography>
          </Box>
        </Box>
      )}

      {/* Version et footer */}
      {!collapsed && (
        <Box sx={{ p: 2, textAlign: 'center', mt: 'auto' }}>
          <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)', mb: 1.5 }} />
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', fontSize: 9, letterSpacing: 0.5 }}>
            Cabinet Ministériel v2.0
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.2)', fontSize: 8, display: 'block', mt: 0.5 }}>
            © 2024 - Tous droits réservés
          </Typography>
          <Chip 
            size="small" 
            label="Sécurisé" 
            icon={<SecurityIcon sx={{ fontSize: 12 }} />}
            sx={{ 
              mt: 1, 
              backgroundColor: 'rgba(74,222,128,0.15)', 
              color: '#4ade80',
              height: 20,
              fontSize: 9,
            }} 
          />
        </Box>
      )}
    </Drawer>
  );
};

export default Navbar;