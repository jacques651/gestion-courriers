import React, { useState, useEffect, useRef } from 'react';
import {
  Popover,
  Indicator,
  ActionIcon,
  Badge,
  Text,
  Group,
  Stack,
  ScrollArea,
  Divider,
  Button,
  ThemeIcon,
  Box,
  Loader,
  Center,
  Paper,
  CloseButton,
  Tabs,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import {
  IconBell,
  IconMail,
  IconFolder,
  IconCalendar,
  IconX,
  IconAlertCircle,
  IconCheck,
  IconUserCheck,
  IconSend,
  IconMessage,
  IconEye,
} from '@tabler/icons-react';
import axios from 'axios';
import io, { Socket } from 'socket.io-client';

interface Notification {
  id: number;
  type: string;
  reference_id: number;
  titre: string;
  message: string;
  priorite: string;
  est_lu: boolean;
  date_creation: string;
  expediteur_nom?: string;
  expediteur_prenom?: string;
}

interface NotificationBellProps {
  token: string;
  userRole?: string;
  onNotificationClick?: (type: string, id: number) => void;
}

// Sons de notification
const SOUNDS = {
  affectation: '/sounds/assigned.mp3',
  traitement: '/sounds/done.mp3',
  validation: '/sounds/success.mp3',
  rejet: '/sounds/error.mp3',
  instruction: '/sounds/instruction.mp3',
  default: '/sounds/notification.mp3',
};

const NotificationBell: React.FC<NotificationBellProps> = ({ token, userRole = 'agent', onNotificationClick }) => {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [notificationsList, setNotificationsList] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [opened, setOpened] = useState(false);
  const [activeTab, setActiveTab] = useState<string | null>('all');
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadInstructionsCount, setUnreadInstructionsCount] = useState(0);
  const [showToast, setShowToast] = useState<Notification | null>(null);
  const socketRef = useRef<Socket | null>(null);

  // Connexion WebSocket
  useEffect(() => {
    const socket = io('http://192.168.100.140:5000', {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log('🔔 WebSocket notifications connecté');
    });

    socket.on('new_notification', (notification: Notification) => {
      console.log('📢 Nouvelle notification temps réel:', notification);
      
      setNotificationsList(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);
      
      if (notification.type === 'instruction') {
        setUnreadInstructionsCount(prev => prev + 1);
      }
      
      setShowToast(notification);
      setTimeout(() => setShowToast(null), 5000);
      
      playSoundForType(notification.type);
      
      if ('Notification' in window && Notification.permission === 'granted') {
        const icon = notification.type === 'instruction' ? '📝' : '🔔';
        new Notification(`${icon} ${notification.titre}`, {
          body: notification.message,
          icon: '/favicon.ico',
          tag: `notif-${notification.id}`,
        });
      }
    });

    socket.on('notification_count', (count: number) => {
      setUnreadCount(count);
    });

    socket.on('notifications_history', (history: Notification[]) => {
      if (history.length > 0) {
        setNotificationsList(prev => {
          const existingIds = new Set(prev.map(n => n.id));
          const newNotifs = history.filter(n => !existingIds.has(n.id));
          return [...newNotifs, ...prev];
        });
        const instructionsCount = history.filter(n => n.type === 'instruction' && !n.est_lu).length;
        setUnreadInstructionsCount(instructionsCount);
      }
    });

    socket.on('notification_read', ({ id }) => {
      setNotificationsList(prev => 
        prev.map(n => n.id === id ? { ...n, est_lu: true } : n)
      );
      const remainingUnread = notificationsList.filter(n => !n.est_lu && n.id !== id).length;
      setUnreadCount(remainingUnread);
      const remainingInstructions = notificationsList.filter(n => n.type === 'instruction' && !n.est_lu && n.id !== id).length;
      setUnreadInstructionsCount(remainingInstructions);
    });

    socket.on('all_notifications_read', () => {
      setNotificationsList(prev => prev.map(n => ({ ...n, est_lu: true })));
      setUnreadCount(0);
      setUnreadInstructionsCount(0);
    });

    socketRef.current = socket;

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    return () => {
      socket.disconnect();
    };
  }, [token]);

  const playSoundForType = (type: string) => {
    try {
      let soundUrl = SOUNDS.default;
      if (type === 'affectation') soundUrl = SOUNDS.affectation;
      else if (type === 'traitement') soundUrl = SOUNDS.traitement;
      else if (type === 'validation') soundUrl = SOUNDS.validation;
      else if (type === 'rejet') soundUrl = SOUNDS.rejet;
      else if (type === 'instruction') soundUrl = SOUNDS.instruction;
      
      const audio = new Audio(soundUrl);
      audio.volume = 0.5;
      audio.play().catch(e => console.log('Son non disponible:', e));
    } catch (e) {
      console.log('Erreur lecture son:', e);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = response.data;
      setNotificationsList(data);
      setUnreadCount(data.filter((n: Notification) => !n.est_lu).length);
      setUnreadInstructionsCount(data.filter((n: Notification) => n.type === 'instruction' && !n.est_lu).length);
    } catch (error) {
      console.error('Erreur chargement notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const markAsRead = async (notificationId: number) => {
    if (socketRef.current) {
      socketRef.current.emit('mark_read', notificationId);
    } else {
      try {
        await axios.put(`http://192.168.100.140:5000/api/notifications/${notificationId}/read`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setNotificationsList(prev =>
          prev.map(n => n.id === notificationId ? { ...n, est_lu: true } : n)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
        const wasInstruction = notificationsList.find(n => n.id === notificationId)?.type === 'instruction';
        if (wasInstruction) {
          setUnreadInstructionsCount(prev => Math.max(0, prev - 1));
        }
      } catch (error) {
        console.error('Erreur:', error);
      }
    }
  };

  const markAllAsRead = async () => {
    if (socketRef.current) {
      socketRef.current.emit('mark_all_read');
    } else {
      try {
        await axios.put('http://192.168.100.140:5000/api/notifications/read-all', {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setNotificationsList(prev => prev.map(n => ({ ...n, est_lu: true })));
        setUnreadCount(0);
        setUnreadInstructionsCount(0);
      } catch (error) {
        console.error('Erreur:', error);
      }
    }
    
    notifications.show({
      title: 'Succès',
      message: 'Toutes les notifications marquées comme lues',
      color: 'green',
    });
  };

  const deleteNotification = async (notificationId: number) => {
    try {
      await axios.delete(`http://192.168.100.140:5000/api/notifications/${notificationId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const deleted = notificationsList.find(n => n.id === notificationId);
      setNotificationsList(prev => prev.filter(n => n.id !== notificationId));
      if (deleted && !deleted.est_lu) {
        setUnreadCount(prev => Math.max(0, prev - 1));
        if (deleted.type === 'instruction') {
          setUnreadInstructionsCount(prev => Math.max(0, prev - 1));
        }
      }
      
      notifications.show({
        title: 'Supprimé',
        message: 'Notification supprimée',
        color: 'gray',
      });
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.est_lu) markAsRead(notification.id);
    if (onNotificationClick) onNotificationClick(notification.type, notification.reference_id);
    setOpened(false);
  };

  const getNotificationIcon = (type: string, priorite?: string) => {
    switch(type) {
      case 'affectation':
        return <IconUserCheck size={16} color="#3b82f6" />;
      case 'traitement':
        return <IconSend size={16} color="#10b981" />;
      case 'validation':
        return <IconCheck size={16} color="#06b6d4" />;
      case 'rejet':
        return <IconX size={16} color="#ef4444" />;
      case 'instruction':
        return <IconMessage size={16} color="#f59e0b" />;
      case 'courrier':
        return <IconMail size={16} color="#3b82f6" />;
      case 'dossier':
        return <IconFolder size={16} color="#10b981" />;
      case 'rendez_vous':
        return <IconCalendar size={16} color="#8b5cf6" />;
      default:
        return priorite === 'Haute' ? 
          <IconAlertCircle size={16} color="#ef4444" /> : 
          <IconBell size={16} color="#f59e0b" />;
    }
  };

  const getPriorityColor = (priorite: string) => {
    switch(priorite) {
      case 'Haute': return '#ef4444';
      case 'Normale': return '#3b82f6';
      case 'Basse': return '#10b981';
      default: return '#6b7280';
    }
  };

  const getFilteredNotifications = () => {
    if (activeTab === 'instructions') {
      return notificationsList.filter(n => n.type === 'instruction');
    }
    if (activeTab === 'unread') {
      return notificationsList.filter(n => !n.est_lu);
    }
    return notificationsList;
  };

  const filteredNotifications = getFilteredNotifications();
  const instructionsCount = notificationsList.filter(n => n.type === 'instruction').length;

  return (
    <>
      {/* Toast notification */}
      {showToast && (
        <Paper
          style={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            zIndex: 1000,
            maxWidth: 350,
            cursor: 'pointer',
            animation: 'slideInRight 0.3s ease-out',
            borderLeft: `4px solid ${showToast.type === 'instruction' ? '#f59e0b' : showToast.priorite === 'Haute' ? '#ef4444' : '#3b82f6'}`,
          }}
          shadow="xl"
          radius="md"
          p="sm"
          bg={showToast.type === 'instruction' ? 'yellow.0' : showToast.priorite === 'Haute' ? 'red.0' : 'blue.0'}
          onClick={() => {
            handleNotificationClick(showToast);
            setShowToast(null);
          }}
        >
          <Group gap="sm" align="flex-start">
            <ThemeIcon 
              size="md" 
              radius="xl" 
              color={showToast.type === 'instruction' ? 'yellow' : showToast.priorite === 'Haute' ? 'red' : 'blue'}
              variant="light"
            >
              {getNotificationIcon(showToast.type, showToast.priorite)}
            </ThemeIcon>
            <Box style={{ flex: 1 }}>
              <Text size="sm" fw={600}>{showToast.titre}</Text>
              <Text size="xs" c="dimmed">{showToast.message}</Text>
            </Box>
            <CloseButton size="sm" onClick={(e) => {
              e.stopPropagation();
              setShowToast(null);
            }} />
          </Group>
        </Paper>
      )}

      <Popover 
        opened={opened} 
        onChange={setOpened} 
        width={isMobile ? 350 : 420} 
        position="bottom-end" 
        shadow="md" 
        radius="lg"
      >
        <Popover.Target>
          <Indicator 
            color="red" 
            processing={unreadCount > 0} 
            offset={4} 
            size={12} 
            disabled={unreadCount === 0}
            withBorder
          >
            <ActionIcon 
              variant="subtle" 
              size="lg" 
              onClick={() => setOpened(!opened)}
              style={{
                animation: unreadCount > 0 ? 'ring 1s ease-in-out infinite' : 'none',
              }}
            >
              <IconBell size={22} />
            </ActionIcon>
          </Indicator>
        </Popover.Target>
        
        <Popover.Dropdown p={0}>
          <Box>
            <Group justify="space-between" p="sm" style={{ borderBottom: '1px solid #e9ecef' }}>
              <Group gap="xs">
                <IconBell size={18} />
                <Text fw={600} size="sm">Notifications</Text>
                {unreadCount > 0 && (
                  <Badge size="sm" color="red" radius="xl" variant="filled">
                    {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
                  </Badge>
                )}
                {unreadInstructionsCount > 0 && (
                  <Badge size="sm" color="yellow" radius="xl" variant="light">
                    📝 {unreadInstructionsCount} instruction{unreadInstructionsCount > 1 ? 's' : ''}
                  </Badge>
                )}
              </Group>
              {unreadCount > 0 && (
                <Button variant="subtle" size="xs" color="blue" onClick={markAllAsRead}>
                  Tout marquer lu
                </Button>
              )}
            </Group>

            <Tabs value={activeTab} onChange={setActiveTab}>
              <Tabs.List grow>
                <Tabs.Tab value="all" leftSection={<IconBell size={14} />}>
                  Toutes ({notificationsList.length})
                </Tabs.Tab>
                <Tabs.Tab value="instructions" leftSection={<IconMessage size={14} />}>
                  Instructions ({instructionsCount})
                  {unreadInstructionsCount > 0 && (
                    <Badge size="xs" color="red" ml={5} circle>{unreadInstructionsCount}</Badge>
                  )}
                </Tabs.Tab>
                <Tabs.Tab value="unread" leftSection={<IconEye size={14} />}>
                  Non lues ({unreadCount})
                </Tabs.Tab>
              </Tabs.List>
            </Tabs>

            <ScrollArea h={450} type="auto">
              {loading ? (
                <Center h={200}><Loader size="sm" /></Center>
              ) : filteredNotifications.length === 0 ? (
                <Center h={200}>
                  <Stack align="center" gap="xs">
                    {activeTab === 'instructions' ? (
                      <IconMessage size={40} stroke={1} color="gray" />
                    ) : (
                      <IconBell size={40} stroke={1} color="gray" />
                    )}
                    <Text size="sm" c="dimmed">
                      {activeTab === 'instructions' ? 'Aucune instruction reçue' : 'Aucune notification'}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {activeTab === 'instructions' 
                        ? 'Les instructions du directeur apparaîtront ici' 
                        : 'Les notifications apparaîtront ici'}
                    </Text>
                  </Stack>
                </Center>
              ) : (
                <Stack gap={0}>
                  {filteredNotifications.map((notif) => (
                    <Box
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: !notif.est_lu ? (notif.type === 'instruction' ? '#fff7ed' : '#f0f9ff') : 'white',
                        borderLeft: !notif.est_lu ? `3px solid ${notif.type === 'instruction' ? '#f59e0b' : getPriorityColor(notif.priorite)}` : 'none',
                        borderBottom: '1px solid #e9ecef',
                        padding: '12px',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = notif.type === 'instruction' ? '#fef3c7' : '#f8f9fa';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = !notif.est_lu 
                          ? (notif.type === 'instruction' ? '#fff7ed' : '#f0f9ff') 
                          : 'white';
                      }}
                    >
                      <Group justify="space-between" align="flex-start" wrap="nowrap">
                        <Group gap="sm" wrap="nowrap" style={{ flex: 1 }}>
                          <ThemeIcon 
                            size="md" 
                            radius="xl" 
                            variant="light" 
                            color={notif.type === 'instruction' ? 'yellow' : (notif.priorite === 'Haute' ? 'red' : 'blue')}
                          >
                            {getNotificationIcon(notif.type, notif.priorite)}
                          </ThemeIcon>
                          <Box style={{ flex: 1 }}>
                            <Group gap="xs" mb={2}>
                              <Text size="sm" fw={notif.est_lu ? 500 : 600} lineClamp={1}>
                                {notif.type === 'instruction' && '📝 '}
                                {notif.titre}
                              </Text>
                              {notif.priorite === 'Haute' && (
                                <Badge size="xs" color="red" variant="light">Urgent</Badge>
                              )}
                              {notif.type === 'instruction' && !notif.est_lu && (
                                <Badge size="xs" color="yellow" variant="light">Nouvelle</Badge>
                              )}
                            </Group>
                            <Text size="xs" c="dimmed" lineClamp={2}>
                              {notif.message}
                            </Text>
                            <Text size="xs" c="dimmed" mt={4}>
                              {new Date(notif.date_creation).toLocaleString('fr-FR', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </Text>
                          </Box>
                        </Group>
                        <Group gap={4}>
                          {!notif.est_lu && (
                            <Badge size="xs" circle color={notif.type === 'instruction' ? '#f59e0b' : getPriorityColor(notif.priorite)} variant="filled" />
                          )}
                          <ActionIcon
                            size="sm"
                            variant="subtle"
                            color="gray"
                            onClick={(e) => { e.stopPropagation(); deleteNotification(notif.id); }}
                          >
                            <IconX size={14} />
                          </ActionIcon>
                        </Group>
                      </Group>
                    </Box>
                  ))}
                </Stack>
              )}
            </ScrollArea>

            <Divider />
            <Group justify="space-between" p="sm">
              <Text size="xs" c="dimmed">
                {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
                {unreadInstructionsCount > 0 && ` • ${unreadInstructionsCount} instruction${unreadInstructionsCount > 1 ? 's' : ''} non lue${unreadInstructionsCount > 1 ? 's' : ''}`}
              </Text>
              <Text size="xs" c="dimmed">
                {notificationsList.length} totale{notificationsList.length > 1 ? 's' : ''}
              </Text>
            </Group>
          </Box>
        </Popover.Dropdown>
      </Popover>

      <style>
        {`
          @keyframes ring {
            0% { transform: rotate(0deg); }
            25% { transform: rotate(10deg); }
            50% { transform: rotate(-10deg); }
            75% { transform: rotate(5deg); }
            100% { transform: rotate(0deg); }
          }
          @keyframes slideInRight {
            from {
              transform: translateX(100%);
              opacity: 0;
            }
            to {
              transform: translateX(0);
              opacity: 1;
            }
          }
        `}
      </style>
    </>
  );
};

export default NotificationBell;
