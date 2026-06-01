import React, { useState, useEffect } from 'react';
import { Box, AppBar, Toolbar, Typography, ThemeProvider, createTheme, CssBaseline, Badge, IconButton } from '@mui/material';
import { Notifications as NotificationsIcon, Message as MessageIcon } from '@mui/icons-material';
import Login from './components/Login';
// Import des dashboards par rôle
import DirecteurDashboard from './components/Dashboard/DirecteurDashboard';
import SecretaireDashboard from './components/Dashboard/SecretaireDashboard';
import AgentDashboard from './components/Dashboard/AgentDashboard';
import CourrierList from './components/Courriers/CourrierList';
import DossierList from './components/Dossiers/DossierList';
import Rapports from './components/Rapports/Rapports';
import Administration from './components/Administration/Administration';
import AuditLog from './components/Audit/AuditLog';
import Navbar from './components/Layout/Navbar';
import PageHeader from './components/Layout/PageHeader';
import RendezVousList from './components/RendezVous/RendezVousList';
import NotificationBell from './components/Notifications/NotificationBell';
import InstructionBell from './components/Notifications/InstructionBell';
import NotificationSettings from './components/Notifications/NotificationSettings';

const theme = createTheme({
  palette: {
    primary: { main: '#1a365d' },
  },
});

const getPageTitle = (tab: string, userRole?: string): string => {
  if (tab === 'dashboard') {
    switch (userRole) {
      case 'directeur': return 'Tableau de bord Directeur';
      case 'secretaire': return 'Tableau de bord Secrétaire';
      case 'agent': return 'Mes Tâches';
      default: return 'Tableau de bord';
    }
  }

  switch (tab) {
    case 'courriers': return 'Gestion des courriers';
    case 'dossiers': return 'Gestion des dossiers';
    case 'rapports': return 'Rapports et statistiques';
    case 'administration': return 'Administration du système';
    case 'audit': return "Journal d'audit";
    case 'rendezvous': return 'Agenda / Audiences';
    default: return 'Gestion des courriers';
  }
};

const getPageSubtitle = (tab: string, userRole?: string): string => {
  if (tab === 'dashboard') {
    switch (userRole) {
      case 'directeur': return 'Vue synthétique des performances et indicateurs clés';
      case 'secretaire': return 'Saisie et classement des courriers';
      case 'agent': return 'Gérez les courriers qui vous sont assignés';
      default: return 'Vue d\'ensemble et indicateurs clés';
    }
  }

  switch (tab) {
    case 'courriers': return 'Consulter, créer et gérer l\'ensemble des courriers';
    case 'dossiers': return 'Organisez vos courriers par dossiers thématiques';
    case 'rapports': return 'Analyse et export des données';
    case 'administration': return 'Gestion des utilisateurs et paramètres système';
    case 'audit': return 'Traçabilité complète des actions utilisateurs';
    case 'rendezvous': return 'Gestion des rendez-vous, audiences et visites';
    default: return 'Ministère de la Sécurité - Cabinet';
  }
};

// Fonction pour obtenir le composant dashboard selon le rôle
const getDashboardComponent = (role: string, token: string) => {
  switch (role) {
    case 'directeur':
    case 'admin':
      return <DirecteurDashboard token={token} />;
    case 'secretaire':
      return <SecretaireDashboard token={token} />;
    case 'agent':
      return <AgentDashboard token={token} />;
    default:
      return <DirecteurDashboard token={token} />;
  }
};

function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [instructionCount, setInstructionCount] = useState(0);

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
      setActiveTab('dashboard');
    }
  }, []);

  const handleLogin = (newToken: string, newUser: any) => {
    setToken(newToken);
    setUser(newUser);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setActiveTab('dashboard');
  };

  if (!token || !user) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Login onLogin={handleLogin} />
      </ThemeProvider>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return getDashboardComponent(user.role, token);
      case 'courriers':
        return <CourrierList token={token} userRole={user.role} userId={user.id} />;
      case 'dossiers':
        return <DossierList token={token} />;
      case 'rapports':
        // Seul le directeur peut voir les rapports
        return (user.role === 'directeur' || user.role === 'admin') ?
          <Rapports token={token} /> :
          getDashboardComponent(user.role, token);
      case 'administration':
        // Seul l'admin peut voir l'administration
        return (user.role === 'admin') ?
          <Administration token={token} /> :
          getDashboardComponent(user.role, token);
      case 'audit':
        // Seul l'admin peut voir l'audit
        return (user.role === 'admin') ?
          <AuditLog token={token} /> :
          getDashboardComponent(user.role, token);
      case 'rendezvous':
        return <RendezVousList token={token} />;
      case 'parametres':
        // Paramètres généraux - accessible par admin et directeur
        return (user.role === 'admin' || user.role === 'directeur') ?
          <NotificationSettings token={token} /> :
          getDashboardComponent(user.role, token);
      case 'notifications':
        // Paramètres des notifications - accessible par tous
        return <NotificationSettings token={token} />;
      default:
        return getDashboardComponent(user.role, token);
    }
  };

  const handleInstructionClick = (courrierId: number) => {
    setActiveTab('courriers');
    // Optionnel: ouvrir directement le détail du courrier
    // Vous pouvez passer l'ID via un état global ou context
  };

  // Filtrer les onglets selon le rôle
  const getAvailableTabs = () => {
    const allTabs = [
      { id: 'dashboard', label: 'Tableau de bord' },
      { id: 'courriers', label: 'Courriers' },
      { id: 'dossiers', label: 'Dossiers' },
      { id: 'rendezvous', label: 'Rendez-vous' },
      { id: 'rapports', label: 'Rapports' },
    ];

    // Admin ET Directeur voient l'administration et l'audit
    if (user.role === 'admin' || user.role === 'directeur') {
      allTabs.push({ id: 'administration', label: 'Administration' });
      allTabs.push({ id: 'audit', label: 'Audit' });
      allTabs.push({ id: 'parametres', label: 'Paramètres' });
      allTabs.push({ id: 'notifications', label: '🔔 Notifications' }); // ← AJOUTER CETTE LIGNE
    }

    if (user.role === 'agent') {
      return [
        { id: 'dashboard', label: 'Mes Tâches' },
        { id: 'courriers', label: 'Mes Courriers' },
      ];
    }

    if (user.role === 'secretaire') {
      return [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'courriers', label: 'Courriers' },
        { id: 'dossiers', label: 'Dossiers' },
        { id: 'rendezvous', label: 'Rendez-vous' },
      ];
    }

    return allTabs;
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex' }}>
        <Navbar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onLogout={handleLogout}
          userName={`${user.prenom} ${user.nom}`}
          userRole={user.role}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed(!collapsed)}
          availableTabs={getAvailableTabs()}
          instructionCount={instructionCount}
        />
        <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
          <AppBar position="static" color="default" elevation={1} sx={{ mb: 3, borderRadius: 2, backgroundColor: 'white' }}>
            <Toolbar>
              <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600, color: '#1a365d' }}>
                Gestion des Courriers - Cabinet Ministériel
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                {/* Badge de rôle */}
                <Badge
                  color={
                    user.role === 'directeur' ? 'error' :
                      user.role === 'admin' ? 'secondary' :
                        user.role === 'secretaire' ? 'primary' : 'warning'
                  }
                  variant="dot"
                  sx={{ mr: 1 }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 500, color: '#666' }}>
                    {user.role === 'directeur' ? 'Directeur' :
                      user.role === 'admin' ? 'Admin' :
                        user.role === 'secretaire' ? 'Secrétaire' : 'Agent'}
                  </Typography>
                </Badge>

                {/* Cloche de notifications générales */}
                <NotificationBell
                  token={token}
                  userRole={user.role}
                  onNotificationClick={(type, id) => {
                    if (type === 'courrier' || type === 'affectation' || type === 'instruction') {
                      setActiveTab('courriers');
                    } else if (type === 'dossier') {
                      setActiveTab('dossiers');
                    } else if (type === 'rendez_vous') {
                      setActiveTab('rendezvous');
                    }
                  }}
                />

                {/* Cloche d'instructions (pour les agents/secrétaires) */}
                {(user.role === 'agent' || user.role === 'secretaire') && (
                  <InstructionBell
                    token={token}
                    onInstructionClick={handleInstructionClick}
                  />
                )}
              </Box>
            </Toolbar>
          </AppBar>
          <PageHeader
            title={getPageTitle(activeTab, user.role)}
            subtitle={getPageSubtitle(activeTab, user.role)}
          />
          <Box sx={{ mt: 3 }}>
            {renderContent()}
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  );
}

export default App;