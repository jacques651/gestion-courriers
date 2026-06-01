import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Badge,
  Button,
  Group,
  Text,
  ActionIcon,
  Tooltip,
  Modal,
  TextInput,
  Select,
  PasswordInput,
  Switch,
  Stack,
  Loader,
  Center,
  Box,
  Title,
  Paper,
  Divider,
  ScrollArea,
  Grid,
  Pagination,
  Avatar,
  ThemeIcon,
  SimpleGrid,
  Tabs,
  NumberInput,
  ColorInput,
  Flex,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  IconEdit,
  IconTrash,
  IconEye,
  IconSearch,
  IconPlus,
  IconUsers,
  IconRefresh,
  IconUserCheck,
  IconUserX,
  IconShield,
  IconLock,
  IconMail,
  IconUser,
  IconCheck,
  IconKey,
  IconPhone,
  IconCalendar,
  IconX,
  IconSettings,
  IconDatabase,
  IconBell,
  IconPalette,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';

interface AdministrationProps {
  token: string;
  currentUser?: {
    id: number;
    role: string;
    nom: string;
    prenom: string;
  };
}

// Liste des fonctionnalités disponibles
const FONCTIONNALITES = [
  { id: 'dashboard', label: '📊 Tableau de bord' },
  { id: 'courriers', label: '📧 Courriers' },
  { id: 'dossiers', label: '📁 Dossiers' },
  { id: 'confidentiels', label: '🔒 Confidentiels' },
  { id: 'rapports', label: '📈 Rapports' },
  { id: 'administration', label: '⚙️ Administration' },
  { id: 'audit', label: '📋 Journal d\'audit' },
  { id: 'parametres', label: '🔧 Paramètres' },
];

// Paramètres système par défaut
const DEFAULT_SYSTEM_SETTINGS = {
  general: {
    appName: 'Gestion des Courriers',
    appVersion: '1.0.0',
    maintenanceMode: false,
    debugMode: false,
  },
  security: {
    passwordMinLength: 8,
    sessionTimeout: 30,
    maxLoginAttempts: 5,
    twoFactorAuth: false,
  },
  notifications: {
    emailNotifications: true,
    pushNotifications: false,
    dailyDigest: true,
    weeklyReport: true,
  },
  appearance: {
    primaryColor: '#1a365d',
    darkMode: false,
    compactMode: false,
  },
  backup: {
    autoBackup: true,
    backupFrequency: 'daily',
    retentionDays: 30,
  },
};

const Administration: React.FC<AdministrationProps> = ({ token, currentUser }) => {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [activeTab, setActiveTab] = useState<string | null>('users');

  // États pour les utilisateurs
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [formOpened, setFormOpened] = useState(false);
  const [detailOpened, setDetailOpened] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showCreateRole, setShowCreateRole] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    password: '',
    role: 'agent',
    telephone: '',
    actif: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formLoading, setFormLoading] = useState(false);
  const [permissions, setPermissions] = useState<Record<string, { lecture: boolean; ecriture: boolean }>>({});
  const [customRoles, setCustomRoles] = useState<string[]>(['agent', 'directeur', 'admin']);
  const [role, setRole] = useState('agent');

  // États pour les paramètres système
  const [systemSettings, setSystemSettings] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [settingsLoading, setSettingsLoading] = useState(false);

  const itemsPerPage = isMobile ? 5 : 10;

  useEffect(() => {
    fetchUsers();
    loadSystemSettings();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/users/admin', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error) {
      notifications.show({ title: 'Erreur', message: 'Impossible de charger les utilisateurs', color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const loadSystemSettings = async () => {
    try {
      const savedSettings = localStorage.getItem('system_settings');
      if (savedSettings) {
        setSystemSettings(JSON.parse(savedSettings));
      }
    } catch (error) {
      console.error('Erreur chargement paramètres:', error);
    }
  };

  const saveSystemSettings = async () => {
    setSettingsLoading(true);
    try {
      localStorage.setItem('system_settings', JSON.stringify(systemSettings));
      notifications.show({ title: 'Succès', message: 'Paramètres sauvegardés', color: 'green' });

      if (systemSettings.appearance.darkMode) {
        document.documentElement.setAttribute('data-mantine-color-scheme', 'dark');
      } else {
        document.documentElement.setAttribute('data-mantine-color-scheme', 'light');
      }
    } catch (error) {
      notifications.show({ title: 'Erreur', message: 'Erreur lors de la sauvegarde', color: 'red' });
    } finally {
      setSettingsLoading(false);
    }
  };

  const resetSystemSettings = () => {
    setSystemSettings(DEFAULT_SYSTEM_SETTINGS);
    notifications.show({ title: 'Succès', message: 'Paramètres réinitialisés', color: 'green' });
  };

  const loadPermissions = async (userId: number, userRole: string) => {
    try {
      const response = await axios.get(`http://192.168.100.140:5000/api/admin/users/${userId}/permissions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const perms = response.data;
      const map: Record<string, { lecture: boolean; ecriture: boolean }> = {};

      FONCTIONNALITES.forEach(f => {
        const p = perms.find((x: any) => x.fonctionnalite === f.id);
        map[f.id] = {
          lecture: p?.lecture === 1,
          ecriture: p?.ecriture === 1
        };
      });
      setPermissions(map);
    } catch (error) {
      // Permissions par défaut selon le rôle
      const defaultPerms = getDefaultPermissionsByRole(userRole);
      setPermissions(defaultPerms);
    }
  };

  // Fonction utilitaire pour les permissions par défaut
  const getDefaultPermissionsByRole = (role: string) => {
    const perms: Record<string, { lecture: boolean; ecriture: boolean }> = {};

    switch (role) {
      case 'admin':
        // Admin a tous les droits
        FONCTIONNALITES.forEach(f => {
          perms[f.id] = { lecture: true, ecriture: true };
        });
        break;

      case 'directeur':
        // Directeur a EXACTEMENT les mêmes droits qu'un Admin
        FONCTIONNALITES.forEach(f => {
          perms[f.id] = { lecture: true, ecriture: true };
        });
        break;

      case 'secretaire':
        FONCTIONNALITES.forEach(f => {
          if (f.id === 'courriers' || f.id === 'dossiers') {
            perms[f.id] = { lecture: true, ecriture: true };
          } else if (f.id === 'dashboard' || f.id === 'rendezvous') {
            perms[f.id] = { lecture: true, ecriture: false };
          } else {
            perms[f.id] = { lecture: false, ecriture: false };
          }
        });
        break;

      case 'agent':
        FONCTIONNALITES.forEach(f => {
          if (f.id === 'dashboard' || f.id === 'courriers') {
            perms[f.id] = { lecture: true, ecriture: true };
          } else {
            perms[f.id] = { lecture: false, ecriture: false };
          }
        });
        break;

      default:
        FONCTIONNALITES.forEach(f => {
          perms[f.id] = { lecture: false, ecriture: false };
        });
        break;
    }

    return perms;
  };

  const openForm = (user?: any) => {
    setShowCreateRole(false);
    setNewRoleName('');

    if (user) {
      setEditingUser(user);
      setFormData({
        nom: user.nom || '',
        prenom: user.prenom || '',
        email: user.email || '',
        password: '',
        role: user.role || 'agent',
        telephone: user.telephone || '',
        actif: user.actif === true,
      });
      setRole(user.role || 'agent');
      loadPermissions(user.id, user.role);
    } else {
      setEditingUser(null);
      setFormData({
        nom: '',
        prenom: '',
        email: '',
        password: '',
        role: 'agent',
        telephone: '',
        actif: true,
      });
      setRole('agent');
      const defaultPerms: Record<string, { lecture: boolean; ecriture: boolean }> = {};
      FONCTIONNALITES.forEach(f => {
        defaultPerms[f.id] = { lecture: f.id !== 'administration' && f.id !== 'audit', ecriture: false };
      });
      setPermissions(defaultPerms);
    }
    setFormErrors({});
    setFormOpened(true);
  };

  const handleRoleChange = (value: string | null) => {
    if (value === 'nouveau_role') {
      setShowCreateRole(true);
    } else if (value) {
      setRole(value);
      setFormData({ ...formData, role: value });
      setShowCreateRole(false);
    }
  };

  const handleCreateRole = () => {
    if (newRoleName.trim() && !customRoles.includes(newRoleName.trim())) {
      setCustomRoles([...customRoles, newRoleName.trim()]);
      setRole(newRoleName.trim());
      setFormData({ ...formData, role: newRoleName.trim() });
      setShowCreateRole(false);
      setNewRoleName('');
      notifications.show({
        title: 'Succès',
        message: `Rôle "${newRoleName}" créé`,
        color: 'green',
      });
    }
  };

  const openDetail = (user: any) => {
    setSelectedUser(user);
    setDetailOpened(true);
  };

  const closeForm = () => {
    setFormOpened(false);
    setEditingUser(null);
    setShowCreateRole(false);
    setNewRoleName('');
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.nom.trim()) newErrors.nom = 'Le nom est requis';
    if (!formData.prenom.trim()) newErrors.prenom = 'Le prénom est requis';
    if (!formData.email.trim()) newErrors.email = "L'email est requis";
    if (!formData.email.includes('@')) newErrors.email = "Email invalide";
    if (!editingUser && !formData.password) newErrors.password = 'Le mot de passe est requis';
    if (formData.password && formData.password.length < systemSettings.security.passwordMinLength) {
      newErrors.password = `Le mot de passe doit contenir au moins ${systemSettings.security.passwordMinLength} caractères`;
    }
    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const togglePermission = (fonctionnalite: string, type: 'lecture' | 'ecriture') => {
    setPermissions(prev => ({
      ...prev,
      [fonctionnalite]: {
        ...prev[fonctionnalite],
        [type]: !prev[fonctionnalite]?.[type],
      },
    }));
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setFormLoading(true);
    try {
      const dataToSend = {
        nom: formData.nom,
        prenom: formData.prenom,
        email: formData.email,
        role: role,
        telephone: formData.telephone,
        actif: formData.actif,
      };

      if (editingUser) {
        await axios.put(`http://192.168.100.140:5000/api/admin/users/${editingUser.id}`, dataToSend, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const permsArray = Object.entries(permissions).map(([key, val]) => ({
          fonctionnalite: key,
          lecture: val.lecture ? 1 : 0,
          ecriture: val.ecriture ? 1 : 0,
        }));

        await axios.put(`http://192.168.100.140:5000/api/admin/users/${editingUser.id}/permissions`, { permissions: permsArray }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        notifications.show({ title: 'Succès', message: 'Utilisateur modifié', color: 'green' });
      } else {
        const createData = { ...dataToSend, password: formData.password };
        const response = await axios.post('http://192.168.100.140:5000/api/users/admin', createData, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const permsArray = Object.entries(permissions).map(([key, val]) => ({
          fonctionnalite: key,
          lecture: val.lecture ? 1 : 0,
          ecriture: val.ecriture ? 1 : 0,
        }));

        await axios.put(`http://192.168.100.140:5000/api/admin/users/${response.data.id}/permissions`, { permissions: permsArray }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        notifications.show({ title: 'Succès', message: 'Utilisateur créé', color: 'green' });
      }
      fetchUsers();
      closeForm();
    } catch (error: any) {
      notifications.show({
        title: 'Erreur',
        message: error.response?.data?.error || 'Une erreur est survenue',
        color: 'red',
      });
    } finally {
      setFormLoading(false);
    }
  };

  const toggleUserStatus = async (user: any) => {
    try {
      await axios.put(`http://192.168.100.140:5000/api/admin/users/${user.id}`, { ...user, actif: !user.actif }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      notifications.show({
        title: 'Succès',
        message: `Utilisateur ${user.actif ? 'désactivé' : 'activé'}`,
        color: 'green',
      });
      fetchUsers();
    } catch (error) {
      notifications.show({ title: 'Erreur', message: 'Impossible de modifier le statut', color: 'red' });
    }
  };

  const handleDelete = async (user: any) => {
    // Seul un admin ne peut pas être supprimé
    if (user.role === 'admin') {
      notifications.show({
        title: 'Erreur',
        message: 'Impossible de supprimer un administrateur',
        color: 'red'
      });
      return;
    }

    // Confirmation avant suppression
    if (!window.confirm(`Voulez-vous vraiment supprimer ${user.prenom} ${user.nom} ?`)) {
      return;
    }

    try {
      await axios.delete(`http://192.168.100.140:5000/api/admin/users/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      notifications.show({
        title: 'Succès',
        message: 'Utilisateur supprimé',
        color: 'green'
      });
      fetchUsers();
    } catch (error) {
      notifications.show({
        title: 'Erreur',
        message: 'Impossible de supprimer l\'utilisateur',
        color: 'red'
      });
    }
  };
  const getRoleOptions = () => {
    const options = [
      { value: 'admin', label: '👑 Administrateur', description: 'Accès total au système' },
      { value: 'directeur', label: '🎩 Directeur', description: 'Gestion et validation des courriers' },
      { value: 'secretaire', label: '📝 Secrétaire', description: 'Saisie et classement des courriers' },
      { value: 'agent', label: '👤 Agent', description: 'Traitement des courriers affectés' },
    ];

    // Ajouter les rôles personnalisés
    customRoles.forEach(role => {
      if (!['admin', 'directeur', 'secretaire', 'agent'].includes(role)) {
        options.push({
          value: role,
          label: `👥 ${role.charAt(0).toUpperCase() + role.slice(1)}`,
          description: 'Rôle personnalisé'
        });
      }
    });

    // Ajouter l'option pour créer un nouveau rôle
    options.push({
      value: 'nouveau_role',
      label: '+ Créer un nouveau rôle',
      description: 'Créer un rôle avec des permissions personnalisées'
    });

    return options;
  };

  const total = users.length;
  const adminsCount = users.filter(u => u.role === 'admin').length;
  const actifsCount = users.filter(u => u.actif).length;
  const inactifsCount = users.filter(u => !u.actif).length;

  const filteredUsers = users.filter(u =>
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.nom?.toLowerCase().includes(search.toLowerCase()) ||
    u.prenom?.toLowerCase().includes(search.toLowerCase())
  );

  const paginatedUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);

  const renderSystemSettings = () => (
    <Stack gap="md">
      {/* ... (garder le même contenu que précédemment) ... */}
      <Card withBorder shadow="sm" radius="md" p="md">
        <Group justify="space-between" mb="md">
          <Group gap="xs">
            <ThemeIcon size="sm" radius="xl" color="blue" variant="light">
              <IconSettings size={14} />
            </ThemeIcon>
            <Title order={5}>Paramètres généraux</Title>
          </Group>
          <Group gap="xs">
            <Button size="xs" variant="light" color="red" onClick={resetSystemSettings}>Réinitialiser</Button>
            <Button size="xs" variant="filled" color="blue" onClick={saveSystemSettings} loading={settingsLoading}>Enregistrer</Button>
          </Group>
        </Group>
        <Divider mb="md" />

        <Grid gutter="md">
          <Grid.Col span={isMobile ? 12 : 6}>
            <TextInput
              label="Nom de l'application"
              value={systemSettings.general.appName}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                general: { ...systemSettings.general, appName: e.target.value }
              })}
              size="xs"
              radius="md"
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 12 : 6}>
            <TextInput
              label="Version"
              value={systemSettings.general.appVersion}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                general: { ...systemSettings.general, appVersion: e.target.value }
              })}
              size="xs"
              radius="md"
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <Switch
              label="Mode maintenance"
              checked={systemSettings.general.maintenanceMode}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                general: { ...systemSettings.general, maintenanceMode: e.currentTarget.checked }
              })}
              size="xs"
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <Switch
              label="Mode debug"
              checked={systemSettings.general.debugMode}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                general: { ...systemSettings.general, debugMode: e.currentTarget.checked }
              })}
              size="xs"
            />
          </Grid.Col>
        </Grid>
      </Card>

      <Card withBorder shadow="sm" radius="md" p="md">
        <Group gap="xs" mb="md">
          <ThemeIcon size="sm" radius="xl" color="red" variant="light">
            <IconLock size={14} />
          </ThemeIcon>
          <Title order={5}>Sécurité</Title>
        </Group>
        <Divider mb="md" />

        <Grid gutter="md">
          <Grid.Col span={isMobile ? 12 : 6}>
            <NumberInput
              label="Longueur minimale du mot de passe"
              value={systemSettings.security.passwordMinLength}
              onChange={(val) => setSystemSettings({
                ...systemSettings,
                security: { ...systemSettings.security, passwordMinLength: typeof val === 'number' ? val : 8 }
              })}
              min={4}
              max={20}
              size="xs"
              radius="md"
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 12 : 6}>
            <NumberInput
              label="Délai d'inactivité (minutes)"
              value={systemSettings.security.sessionTimeout}
              onChange={(val) => setSystemSettings({
                ...systemSettings,
                security: { ...systemSettings.security, sessionTimeout: typeof val === 'number' ? val : 30 }
              })}
              min={5}
              max={120}
              size="xs"
              radius="md"
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <NumberInput
              label="Tentatives de connexion max"
              value={systemSettings.security.maxLoginAttempts}
              onChange={(val) => setSystemSettings({
                ...systemSettings,
                security: { ...systemSettings.security, maxLoginAttempts: typeof val === 'number' ? val : 5 }
              })}
              min={3}
              max={10}
              size="xs"
              radius="md"
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <Switch
              label="Double authentification"
              checked={systemSettings.security.twoFactorAuth}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                security: { ...systemSettings.security, twoFactorAuth: e.currentTarget.checked }
              })}
              size="xs"
            />
          </Grid.Col>
        </Grid>
      </Card>

      <Card withBorder shadow="sm" radius="md" p="md">
        <Group gap="xs" mb="md">
          <ThemeIcon size="sm" radius="xl" color="teal" variant="light">
            <IconBell size={14} />
          </ThemeIcon>
          <Title order={5}>Notifications</Title>
        </Group>
        <Divider mb="md" />

        <Grid gutter="md">
          <Grid.Col span={6}>
            <Switch
              label="Notifications email"
              checked={systemSettings.notifications.emailNotifications}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                notifications: { ...systemSettings.notifications, emailNotifications: e.currentTarget.checked }
              })}
              size="xs"
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <Switch
              label="Notifications push"
              checked={systemSettings.notifications.pushNotifications}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                notifications: { ...systemSettings.notifications, pushNotifications: e.currentTarget.checked }
              })}
              size="xs"
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <Switch
              label="Résumé quotidien"
              checked={systemSettings.notifications.dailyDigest}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                notifications: { ...systemSettings.notifications, dailyDigest: e.currentTarget.checked }
              })}
              size="xs"
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <Switch
              label="Rapport hebdomadaire"
              checked={systemSettings.notifications.weeklyReport}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                notifications: { ...systemSettings.notifications, weeklyReport: e.currentTarget.checked }
              })}
              size="xs"
            />
          </Grid.Col>
        </Grid>
      </Card>

      <Card withBorder shadow="sm" radius="md" p="md">
        <Group gap="xs" mb="md">
          <ThemeIcon size="sm" radius="xl" color="violet" variant="light">
            <IconPalette size={14} />
          </ThemeIcon>
          <Title order={5}>Apparence</Title>
        </Group>
        <Divider mb="md" />

        <Grid gutter="md">
          <Grid.Col span={isMobile ? 12 : 6}>
            <ColorInput
              label="Couleur principale"
              value={systemSettings.appearance.primaryColor}
              onChange={(val) => setSystemSettings({
                ...systemSettings,
                appearance: { ...systemSettings.appearance, primaryColor: val }
              })}
              size="xs"
              radius="md"
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <Switch
              label="Mode sombre"
              checked={systemSettings.appearance.darkMode}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                appearance: { ...systemSettings.appearance, darkMode: e.currentTarget.checked }
              })}
              size="xs"
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <Switch
              label="Mode compact"
              checked={systemSettings.appearance.compactMode}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                appearance: { ...systemSettings.appearance, compactMode: e.currentTarget.checked }
              })}
              size="xs"
            />
          </Grid.Col>
        </Grid>
      </Card>

      <Card withBorder shadow="sm" radius="md" p="md">
        <Group gap="xs" mb="md">
          <ThemeIcon size="sm" radius="xl" color="grape" variant="light">
            <IconDatabase size={14} />
          </ThemeIcon>
          <Title order={5}>Sauvegarde</Title>
        </Group>
        <Divider mb="md" />

        <Grid gutter="md">
          <Grid.Col span={6}>
            <Switch
              label="Sauvegarde automatique"
              checked={systemSettings.backup.autoBackup}
              onChange={(e) => setSystemSettings({
                ...systemSettings,
                backup: { ...systemSettings.backup, autoBackup: e.currentTarget.checked }
              })}
              size="xs"
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <Select
              label="Fréquence"
              data={[
                { value: 'daily', label: 'Quotidienne' },
                { value: 'weekly', label: 'Hebdomadaire' },
                { value: 'monthly', label: 'Mensuelle' },
              ]}
              value={systemSettings.backup.backupFrequency}
              onChange={(val) => setSystemSettings({
                ...systemSettings,
                backup: { ...systemSettings.backup, backupFrequency: val || 'daily' }
              })}
              size="xs"
              radius="md"
              disabled={!systemSettings.backup.autoBackup}
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <NumberInput
              label="Jours de rétention"
              value={systemSettings.backup.retentionDays}
              onChange={(val) => setSystemSettings({
                ...systemSettings,
                backup: { ...systemSettings.backup, retentionDays: typeof val === 'number' ? val : 30 }
              })}
              min={7}
              max={365}
              size="xs"
              radius="md"
              disabled={!systemSettings.backup.autoBackup}
            />
          </Grid.Col>
          <Grid.Col span={6}>
            <Button size="xs" variant="light" color="blue" fullWidth mt={28}>
              Effectuer une sauvegarde
            </Button>
          </Grid.Col>
        </Grid>
      </Card>
    </Stack>
  );

  if (loading && activeTab === 'users') {
    return (
      <Center h={400}>
        <Loader size="xl" variant="dots" />
      </Center>
    );
  }

  return (
    <Box>
      {/* En-tête compact */}
      <Paper
        p={isMobile ? 'sm' : 'md'}
        radius="lg"
        mb="md"
        style={{
          background: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)',
        }}
      >
        <Flex justify="space-between" align="center" wrap="wrap" gap="sm">
          <Group gap="xs">
            <ThemeIcon size="md" radius="xl" variant="white" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
              <IconShield size={16} color="white" />
            </ThemeIcon>
            <Title order={2} c="white" style={{ fontSize: isMobile ? 20 : 24, fontWeight: 700 }}>
              Administration
            </Title>
            {!isMobile && (
              <Text c="gray.3" size="xs">Gestion des utilisateurs et paramètres</Text>
            )}
          </Group>
        </Flex>
      </Paper>

      {/* Onglets */}
      <Tabs value={activeTab} onChange={setActiveTab} mb="md">
        <Tabs.List grow={isMobile}>
          <Tabs.Tab value="users" leftSection={<IconUsers size={16} />}>
            Utilisateurs
          </Tabs.Tab>
          <Tabs.Tab value="settings" leftSection={<IconSettings size={16} />}>
            Paramètres
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="users" pt="md">
          {/* Statistiques compactes */}
          <SimpleGrid cols={isMobile ? 2 : 4} spacing="sm" mb="md">
            <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #3b82f6' }}>
              <Group justify="space-between">
                <Box>
                  <Text size="xs" c="dimmed">Total</Text>
                  <Text fw={800} size="xl">{total}</Text>
                </Box>
                <ThemeIcon size="sm" radius="xl" color="blue" variant="light">
                  <IconUsers size={14} />
                </ThemeIcon>
              </Group>
            </Card>
            <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #ef4444' }}>
              <Group justify="space-between">
                <Box>
                  <Text size="xs" c="dimmed">Admins</Text>
                  <Text fw={800} size="xl" c="red">{adminsCount}</Text>
                </Box>
                <ThemeIcon size="sm" radius="xl" color="red" variant="light">
                  <IconShield size={14} />
                </ThemeIcon>
              </Group>
            </Card>
            <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #10b981' }}>
              <Group justify="space-between">
                <Box>
                  <Text size="xs" c="dimmed">Actifs</Text>
                  <Text fw={800} size="xl" c="green">{actifsCount}</Text>
                </Box>
                <ThemeIcon size="sm" radius="xl" color="green" variant="light">
                  <IconUserCheck size={14} />
                </ThemeIcon>
              </Group>
            </Card>
            <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #f59e0b' }}>
              <Group justify="space-between">
                <Box>
                  <Text size="xs" c="dimmed">Inactifs</Text>
                  <Text fw={800} size="xl" c="orange">{inactifsCount}</Text>
                </Box>
                <ThemeIcon size="sm" radius="xl" color="orange" variant="light">
                  <IconUserX size={14} />
                </ThemeIcon>
              </Group>
            </Card>
          </SimpleGrid>

          {/* Liste des utilisateurs */}
          <Card withBorder shadow="sm" radius="md" p="sm">
            <Flex justify="space-between" align="center" mb="sm" wrap="wrap" gap="sm">
              <Title order={5}>Utilisateurs</Title>
              <Group gap="sm">
                <TextInput
                  placeholder="Rechercher..."
                  leftSection={<IconSearch size={14} />}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  radius="md"
                  size="xs"
                  style={{ width: isMobile ? '100%' : 200 }}
                />
                <Button leftSection={<IconPlus size={14} />} size="xs" radius="xl" onClick={() => openForm()}>
                  Ajouter
                </Button>
              </Group>
            </Flex>

            <ScrollArea>
              <Table striped highlightOnHover horizontalSpacing="xs" verticalSpacing="xs" style={{ fontSize: 12 }}>
                <Table.Thead>
                  <Table.Tr style={{ backgroundColor: '#f8f9fa' }}>
                    <Table.Th>Nom</Table.Th>
                    <Table.Th>Email</Table.Th>
                    <Table.Th>Rôle</Table.Th>
                    <Table.Th>Statut</Table.Th>
                    {!isMobile && <Table.Th>Tél.</Table.Th>}
                    <Table.Th style={{ textAlign: 'center' }}>Actions</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {paginatedUsers.map((u) => (
                    <Table.Tr key={u.id}>
                      <Table.Td><Text fw={500} size="xs">{u.prenom} {u.nom}</Text></Table.Td>
                      <Table.Td><Text size="xs">{u.email}</Text></Table.Td>
                      <Table.Td>
                        <Badge color={u.role === 'admin' ? 'red' : u.role === 'directeur' ? 'yellow' : 'blue'} size="xs">
                          {u.role === 'admin' ? '👑' : u.role === 'directeur' ? '🎩' : '👤'} {u.role}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Badge color={u.actif ? 'green' : 'red'} variant="dot" size="xs">
                          {u.actif ? 'Actif' : 'Inactif'}
                        </Badge>
                      </Table.Td>
                      {!isMobile && <Table.Td><Text size="xs">{u.telephone || '-'}</Text></Table.Td>}
                      <Table.Td>
                        <Group gap={4} justify="center">
                          <Tooltip label="Détails">
                            <ActionIcon size="sm" variant="light" color="blue" onClick={() => openDetail(u)}>
                              <IconEye size={14} />
                            </ActionIcon>
                          </Tooltip>
                          <Tooltip label="Modifier">
                            <ActionIcon
                              size="sm"
                              variant="light"
                              color="yellow"
                              onClick={() => openForm(u)}
                              disabled={currentUser?.role === 'directeur' && u.role === 'admin'}
                            >
                              <IconEdit size={14} />
                            </ActionIcon>
                          </Tooltip>
                          <Tooltip label={u.actif ? 'Désactiver' : 'Activer'}>
                            <ActionIcon size="sm" variant="light" color={u.actif ? 'orange' : 'green'} onClick={() => toggleUserStatus(u)}>
                              {u.actif ? <IconUserX size={14} /> : <IconUserCheck size={14} />}
                            </ActionIcon>
                          </Tooltip>
                          {u.role !== 'admin' && (
                            <Tooltip label="Supprimer">
                              <ActionIcon size="sm" variant="light" color="red" onClick={() => handleDelete(u)}>
                                <IconTrash size={14} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </ScrollArea>

            {filteredUsers.length === 0 && (
              <Box ta="center" py={40}>
                <ThemeIcon size={40} radius="xl" color="gray" variant="light" mx="auto">
                  <IconUsers size={20} />
                </ThemeIcon>
                <Title order={4} mt="md" c="dimmed">Aucun utilisateur</Title>
              </Box>
            )}

            {totalPages > 1 && (
              <Group justify="center" mt="md">
                <Pagination total={totalPages} value={currentPage} onChange={setCurrentPage} radius="xl" size="sm" />
              </Group>
            )}
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="settings" pt="md">
          {renderSystemSettings()}
        </Tabs.Panel>
      </Tabs>

      {/* Modal de formulaire utilisateur */}
      <Modal
        opened={formOpened}
        onClose={closeForm}
        title={editingUser ? 'Modifier l\'utilisateur' : 'Ajouter un utilisateur'}
        size="xl"
        centered
        radius="lg"
      >
        <Stack gap="md">
          <Grid>
            <Grid.Col span={6}>
              <TextInput
                label="Prénom"
                value={formData.prenom}
                onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                error={formErrors.prenom}
                radius="md"
                size="sm"
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <TextInput
                label="Nom"
                value={formData.nom}
                onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                error={formErrors.nom}
                radius="md"
                size="sm"
              />
            </Grid.Col>
          </Grid>

          <TextInput
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            error={formErrors.email}
            radius="md"
            size="sm"
          />

          {!editingUser && (
            <PasswordInput
              label="Mot de passe"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              error={formErrors.password}
              radius="md"
              size="sm"
            />
          )}

          <Grid>
            <Grid.Col span={6}>
              <Select
                label="Rôle"
                data={getRoleOptions()}
                value={role}
                onChange={(value) => {
                  if (value === 'nouveau_role') {
                    setShowCreateRole(true);
                  } else if (value) {
                    setRole(value);
                    setFormData({ ...formData, role: value });
                    const defaultPerms = getDefaultPermissionsByRole(value);
                    setPermissions(defaultPerms);
                    setShowCreateRole(false);
                  }
                }}
                radius="md"
                size="sm"
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <TextInput
                label="Téléphone"
                value={formData.telephone}
                onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                radius="md"
                size="sm"
              />
            </Grid.Col>
          </Grid>

          {showCreateRole && (
            <Group grow>
              <TextInput
                placeholder="Nom du nouveau rôle"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                radius="md"
                size="sm"
              />
              <Button onClick={handleCreateRole} variant="light" size="sm">
                Créer
              </Button>
            </Group>
          )}

          <Switch
            label="Compte actif"
            checked={formData.actif}
            onChange={(e) => setFormData({ ...formData, actif: e.currentTarget.checked })}
            size="sm"
          />

          <Divider label="Permissions" labelPosition="center" />

          <Grid gutter="sm">
            {FONCTIONNALITES.map((f) => (
              <Grid.Col span={6} key={f.id}>
                <Card withBorder p="xs" radius="md">
                  <Text size="xs" fw={500} mb="xs">{f.label}</Text>
                  <Group grow>
                    <Switch
                      label="Lecture"
                      size="xs"
                      checked={permissions[f.id]?.lecture || false}
                      onChange={() => togglePermission(f.id, 'lecture')}
                    />
                    <Switch
                      label="Écriture"
                      size="xs"
                      checked={permissions[f.id]?.ecriture || false}
                      onChange={() => togglePermission(f.id, 'ecriture')}
                      disabled={!permissions[f.id]?.lecture}
                    />
                  </Group>
                </Card>
              </Grid.Col>
            ))}
          </Grid>

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={closeForm}>Annuler</Button>
            <Button onClick={handleSubmit} loading={formLoading} variant="gradient" gradient={{ from: '#1a365d', to: '#2c5282' }}>
              {editingUser ? 'Modifier' : 'Créer'}
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Modal de détails utilisateur */}
      <Modal
        opened={detailOpened}
        onClose={() => { setDetailOpened(false); setSelectedUser(null); }}
        title="Détails de l'utilisateur"
        size="md"
        centered
        radius="lg"
      >
        {selectedUser && (
          <Stack gap="md">
            <Group justify="center">
              <Avatar size={80} radius="xl" color="blue">
                {selectedUser.prenom?.charAt(0)}{selectedUser.nom?.charAt(0)}
              </Avatar>
            </Group>
            <Divider />
            <Grid>
              <Grid.Col span={6}>
                <Text size="xs" c="dimmed">Prénom</Text>
                <Text size="sm" fw={500}>{selectedUser.prenom}</Text>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="xs" c="dimmed">Nom</Text>
                <Text size="sm" fw={500}>{selectedUser.nom}</Text>
              </Grid.Col>
              <Grid.Col span={12}>
                <Text size="xs" c="dimmed">Email</Text>
                <Text size="sm" fw={500}>{selectedUser.email}</Text>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="xs" c="dimmed">Rôle</Text>
                <Badge color={selectedUser.role === 'admin' ? 'red' : selectedUser.role === 'directeur' ? 'yellow' : 'blue'} size="sm">
                  {selectedUser.role}
                </Badge>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="xs" c="dimmed">Statut</Text>
                <Badge color={selectedUser.actif ? 'green' : 'red'} variant="dot">
                  {selectedUser.actif ? 'Actif' : 'Inactif'}
                </Badge>
              </Grid.Col>
              {selectedUser.telephone && (
                <Grid.Col span={12}>
                  <Text size="xs" c="dimmed">Téléphone</Text>
                  <Text size="sm" fw={500}>{selectedUser.telephone}</Text>
                </Grid.Col>
              )}
              <Grid.Col span={12}>
                <Text size="xs" c="dimmed">Date de création</Text>
                <Text size="sm" fw={500}>{new Date(selectedUser.created_at).toLocaleDateString('fr-FR')}</Text>
              </Grid.Col>
            </Grid>
          </Stack>
        )}
      </Modal>
    </Box>
  );
};

export default Administration;
