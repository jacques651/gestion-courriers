import React, { useState, useEffect, useRef } from 'react';
import {
  Card,
  Switch,
  Stack,
  Text,
  Group,
  Title,
  Divider,
  Button,
  Alert,
  Select,
  Slider,
  Badge,
  LoadingOverlay,
  Tooltip,
  SegmentedControl,
  Progress,
  Box,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { 
  IconBell, 
  IconMail, 
  IconDeviceMobile, 
  IconSpeakerphone, 
  IconVolume, 
  IconVolumeOff,
  IconCheck,
  IconClock,
  IconBellRinging,
  IconInfoCircle,
} from '@tabler/icons-react';
import axios from 'axios';
import io, { Socket } from 'socket.io-client';

interface NotificationSettingsProps {
  token: string;
}

const NotificationSettings: React.FC<NotificationSettingsProps> = ({ token }) => {
  const [preferences, setPreferences] = useState({
    notifications_courriers: true,
    notifications_dossiers: true,
    notifications_rendez_vous: true,
    notifications_system: true,
    notification_email: false,
    notification_push: true,
    sound_enabled: true,
    desktop_notifications: true,
    sound_volume: 50,
    notification_duration: 5,
    quiet_hours_start: '22:00',
    quiet_hours_end: '08:00',
    quiet_hours_enabled: false,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [recentTests, setRecentTests] = useState<Array<{type: string, status: string, date: Date}>>([]);

  useEffect(() => {
    fetchPreferences();
    connectWebSocket();
    requestNotificationPermission();
    
    // Vérifier si les heures de silence sont actives
    const interval = setInterval(() => {
      // Forcer un re-render pour vérifier les heures de silence
      setPreferences(prev => ({ ...prev }));
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const connectWebSocket = () => {
    const newSocket = io('http://192.168.100.140:5000', {
      auth: { token },
      transports: ['websocket'],
    });
    
    newSocket.on('connect', () => {
      console.log('🔔 WebSocket préférences connecté');
    });
    
    setSocket(newSocket);
  };

  const checkQuietHours = () => {
    if (!preferences.quiet_hours_enabled) return false;
    
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    let isQuiet = false;
    if (preferences.quiet_hours_start <= preferences.quiet_hours_end) {
      isQuiet = currentTime >= preferences.quiet_hours_start && currentTime <= preferences.quiet_hours_end;
    } else {
      isQuiet = currentTime >= preferences.quiet_hours_start || currentTime <= preferences.quiet_hours_end;
    }
    
    return isQuiet;
  };

  const fetchPreferences = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/notifications/preferences', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPreferences(prev => ({ ...prev, ...response.data }));
    } catch (error) {
      console.error('Erreur chargement préférences:', error);
    } finally {
      setLoading(false);
    }
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        notifications.show({
          title: 'Notifications activées',
          message: 'Vous recevrez des notifications desktop',
          color: 'green',
        });
      }
    }
  };

  const savePreferences = async () => {
    setSaving(true);
    try {
      await axios.put('http://192.168.100.140:5000/api/notifications/preferences', preferences, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Notifier via WebSocket
      if (socket) {
        socket.emit('preferences_updated', preferences);
      }
      
      notifications.show({
        title: '✅ Succès',
        message: 'Préférences sauvegardées',
        color: 'green',
      });
    } catch (error) {
      notifications.show({
        title: '❌ Erreur',
        message: 'Impossible de sauvegarder les préférences',
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  };

  const testNotification = async (type: 'desktop' | 'sound' | 'push') => {
    const isQuiet = checkQuietHours();
    
    if (isQuiet && type !== 'push') {
      notifications.show({
        title: '🔇 Mode silencieux actif',
        message: 'Les notifications sont désactivées pendant les heures de silence',
        color: 'orange',
      });
      return;
    }
    
    try {
      // Tester via le backend
      await axios.post('http://192.168.100.140:5000/api/notifications/test', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Tester desktop
      if (type === 'desktop' && preferences.desktop_notifications && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification('🔔 Test de notification', {
            body: 'Vous recevrez des notifications comme celle-ci',
            icon: '/favicon.ico',
            tag: 'test-notification',
          });
        }
      }
      
      // Tester son
      if (type === 'sound' && preferences.sound_enabled) {
        const audio = new Audio('/sounds/notification.mp3');
        audio.volume = preferences.sound_volume / 100;
        audio.play().catch(e => console.log('Son non disponible:', e));
      }
      
      // Ajouter au journal des tests
      setRecentTests(prev => [
        { type: type === 'desktop' ? 'Desktop' : type === 'sound' ? 'Son' : 'Push', 
          status: 'Succès', 
          date: new Date() 
        },
        ...prev.slice(0, 4)
      ]);
      
      notifications.show({
        title: '📢 Test réussi',
        message: `${type === 'desktop' ? 'Notification desktop' : type === 'sound' ? 'Son' : 'Push'} envoyé avec succès`,
        color: 'green',
      });
    } catch (error) {
      notifications.show({
        title: '❌ Erreur',
        message: 'Erreur lors du test',
        color: 'red',
      });
    }
  };

  const getNotificationCount = () => {
    let count = 0;
    if (preferences.notifications_courriers) count++;
    if (preferences.notifications_dossiers) count++;
    if (preferences.notifications_rendez_vous) count++;
    if (preferences.notifications_system) count++;
    return count;
  };

  const isQuietHoursActive = checkQuietHours();

  return (
    <Card withBorder shadow="sm" radius="md" p="lg" style={{ position: 'relative' }}>
      <LoadingOverlay visible={loading} />
      
      {/* En-tête avec badge */}
      <Group justify="space-between" mb="md">
        <Group gap="xs">
          <IconBell size={24} color="#1a365d" />
          <Title order={3}>Paramètres des notifications</Title>
        </Group>
        {isQuietHoursActive && (
          <Badge color="orange" size="lg" leftSection={<IconClock size={12} />}>
            Mode silencieux actif
          </Badge>
        )}
      </Group>

      <Divider mb="lg" />

      <Stack gap="md">
        {/* Types de notifications */}
        <Card withBorder p="md" radius="md" style={{ backgroundColor: '#f8f9fa' }}>
          <Group justify="space-between" mb="sm">
            <Group gap="xs">
              <IconBellRinging size={20} color="#3b82f6" />
              <Text fw={600}>Types de notifications</Text>
            </Group>
            <Badge color="blue" variant="light">
              {getNotificationCount()} activé{getNotificationCount() > 1 ? 's' : ''}
            </Badge>
          </Group>
          <Stack gap="sm">
            <Group justify="space-between">
              <Group gap="xs">
                <Text size="sm">📋 Nouveaux courriers</Text>
                <Tooltip label="Notifications pour les affectations et traitements">
                  <IconBell size={12} color="gray" />
                </Tooltip>
              </Group>
              <Switch 
                checked={preferences.notifications_courriers} 
                onChange={(e) => setPreferences({ ...preferences, notifications_courriers: e.currentTarget.checked })} 
                color="blue"
              />
            </Group>
            <Group justify="space-between">
              <Text size="sm">📁 Nouveaux dossiers</Text>
              <Switch 
                checked={preferences.notifications_dossiers} 
                onChange={(e) => setPreferences({ ...preferences, notifications_dossiers: e.currentTarget.checked })} 
                color="blue"
              />
            </Group>
            <Group justify="space-between">
              <Text size="sm">📅 Rendez-vous / audiences</Text>
              <Switch 
                checked={preferences.notifications_rendez_vous} 
                onChange={(e) => setPreferences({ ...preferences, notifications_rendez_vous: e.currentTarget.checked })} 
                color="blue"
              />
            </Group>
            <Group justify="space-between">
              <Text size="sm">⚙️ Notifications système</Text>
              <Switch 
                checked={preferences.notifications_system} 
                onChange={(e) => setPreferences({ ...preferences, notifications_system: e.currentTarget.checked })} 
                color="blue"
              />
            </Group>
          </Stack>
        </Card>

        {/* Canaux de notification */}
        <Card withBorder p="md" radius="md">
          <Group justify="space-between" mb="sm">
            <Group gap="xs">
              <IconDeviceMobile size={20} color="#10b981" />
              <Text fw={600}>Canaux de notification</Text>
            </Group>
          </Group>
          <Stack gap="sm">
            <Group justify="space-between">
              <Group gap="xs">
                <Text size="sm">📧 Notifications email</Text>
                <Tooltip label="Recommandé pour les absences prolongées">
                  <IconMail size={12} color="gray" />
                </Tooltip>
              </Group>
              <Switch 
                checked={preferences.notification_email} 
                onChange={(e) => setPreferences({ ...preferences, notification_email: e.currentTarget.checked })} 
                color="green"
              />
            </Group>
            <Group justify="space-between">
              <Text size="sm">📱 Notifications push</Text>
              <Switch 
                checked={preferences.notification_push} 
                onChange={(e) => setPreferences({ ...preferences, notification_push: e.currentTarget.checked })} 
                color="green"
              />
            </Group>
            <Group justify="space-between">
              <Text size="sm">🔊 Son de notification</Text>
              <Switch 
                checked={preferences.sound_enabled} 
                onChange={(e) => setPreferences({ ...preferences, sound_enabled: e.currentTarget.checked })} 
                color="green"
              />
            </Group>
            {preferences.sound_enabled && (
              <Stack gap="xs" pl="md" mt="xs">
                <Group justify="space-between">
                  <Text size="xs" c="dimmed">Volume sonore</Text>
                  <Text size="xs">{preferences.sound_volume}%</Text>
                </Group>
                <Box>
                  <Slider
                    value={preferences.sound_volume}
                    onChange={(value) => setPreferences({ ...preferences, sound_volume: value })}
                    min={0}
                    max={100}
                    step={5}
                    color="green"
                  />
                  <Group justify="space-between" mt={4}>
                    <IconVolumeOff size={14} color="gray" />
                    <IconVolume size={14} color="gray" />
                  </Group>
                </Box>
              </Stack>
            )}
            <Group justify="space-between">
              <Text size="sm">💻 Notifications desktop</Text>
              <Switch 
                checked={preferences.desktop_notifications} 
                onChange={(e) => setPreferences({ ...preferences, desktop_notifications: e.currentTarget.checked })} 
                color="green"
              />
            </Group>
          </Stack>
        </Card>

        {/* Heures de silence */}
        <Card withBorder p="md" radius="md">
          <Group justify="space-between" mb="sm">
            <Group gap="xs">
              <IconClock size={20} color="#f59e0b" />
              <Text fw={600}>Heures de silence</Text>
            </Group>
            <Switch 
              checked={preferences.quiet_hours_enabled} 
              onChange={(e) => setPreferences({ ...preferences, quiet_hours_enabled: e.currentTarget.checked })} 
              color="orange"
            />
          </Group>
          
          {preferences.quiet_hours_enabled && (
            <Stack gap="sm" mt="md">
              <Group grow>
                <Select
                  label="Heure de début"
                  value={preferences.quiet_hours_start}
                  onChange={(value) => setPreferences({ ...preferences, quiet_hours_start: value || '22:00' })}
                  data={Array.from({ length: 24 }, (_, i) => {
                    const hour = i.toString().padStart(2, '0');
                    return `${hour}:00`;
                  })}
                  size="sm"
                />
                <Select
                  label="Heure de fin"
                  value={preferences.quiet_hours_end}
                  onChange={(value) => setPreferences({ ...preferences, quiet_hours_end: value || '08:00' })}
                  data={Array.from({ length: 24 }, (_, i) => {
                    const hour = i.toString().padStart(2, '0');
                    return `${hour}:00`;
                  })}
                  size="sm"
                />
              </Group>
              <Alert color="orange" variant="light">
                <Text size="xs">Pendant ces heures, seules les notifications prioritaires seront envoyées</Text>
              </Alert>
            </Stack>
          )}
        </Card>

        {/* Zone de test */}
        <Card withBorder p="md" radius="md" style={{ backgroundColor: '#f0f9ff' }}>
          <Group justify="space-between" mb="sm">
            <Group gap="xs">
              <IconSpeakerphone size={20} color="#8b5cf6" />
              <Text fw={600}>Test des notifications</Text>
            </Group>
          </Group>
          
          <Group grow mb="md">
            <Button 
              variant="light" 
              onClick={() => testNotification('desktop')}
              disabled={!preferences.desktop_notifications}
            >
              💻 Test Desktop
            </Button>
            <Button 
              variant="light" 
              onClick={() => testNotification('sound')}
              disabled={!preferences.sound_enabled || isQuietHoursActive}
            >
              🔊 Test Son
            </Button>
            <Button 
              variant="light" 
              onClick={() => testNotification('push')}
            >
              📱 Test Push
            </Button>
          </Group>
          
          {recentTests.length > 0 && (
            <Stack gap="xs">
              <Text size="xs" fw={500}>Derniers tests:</Text>
              {recentTests.map((test, idx) => (
                <Group key={idx} justify="space-between">
                  <Group gap="xs">
                    <IconCheck size={12} color="green" />
                    <Text size="xs">{test.type}</Text>
                  </Group>
                  <Text size="xs" c="dimmed">
                    {test.date.toLocaleTimeString()}
                  </Text>
                </Group>
              ))}
            </Stack>
          )}
        </Card>

        <Alert color="blue" variant="light" icon={<IconInfoCircle size={16} />}>
          <Stack gap={4}>
            <Text size="sm">• Les notifications urgentes sont toujours envoyées quel que soit vos paramètres</Text>
            <Text size="sm">• Les modifications sont appliquées immédiatement</Text>
            <Text size="sm">• Pendant les heures de silence, seules les notifications haute priorité sont diffusées</Text>
          </Stack>
        </Alert>

        {/* Boutons d'action */}
        <Group justify="flex-end">
          <Button 
            variant="default" 
            onClick={fetchPreferences}
            disabled={loading}
          >
            Annuler
          </Button>
          <Button 
            onClick={savePreferences} 
            loading={saving} 
            variant="gradient" 
            gradient={{ from: '#1a365d', to: '#2c5282' }}
            leftSection={<IconBell size={16} />}
          >
            Enregistrer les préférences
          </Button>
        </Group>
      </Stack>
    </Card>
  );
};

export default NotificationSettings;
