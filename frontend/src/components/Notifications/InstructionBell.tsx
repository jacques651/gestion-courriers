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
  Button, 
  ThemeIcon, 
  Box, 
  Paper, 
  CloseButton,
  Divider,
  Center,
  Loader,
  Avatar,
} from '@mantine/core';
import { 
  IconMessage, 
  IconEye, 
  IconCheck, 
  IconUserCheck, 
  IconAlertCircle,
  IconMailForward,
  IconX,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';
import io, { Socket } from 'socket.io-client';

interface Instruction {
  id: number;
  courrier_id: number;
  courrier_numero: string;
  courrier_objet: string;
  message: string;
  type: string;
  est_lu: boolean;
  created_at: string;
  instructeur_nom: string;
  instructeur_prenom: string;
  instructeur_role: string;
}

interface InstructionBellProps {
  token: string;
  onInstructionClick?: (courrierId: number) => void;
}

const InstructionBell: React.FC<InstructionBellProps> = ({ token, onInstructionClick }) => {
  const [instructions, setInstructions] = useState<Instruction[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [opened, setOpened] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showToast, setShowToast] = useState<Instruction | null>(null);
  const socketRef = useRef<Socket | null>(null);

  // Connexion WebSocket
  useEffect(() => {
    const socket = io('http://192.168.100.140:5000', {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log('🔔 WebSocket instructions connecté');
    });

    // Nouvelle instruction en temps réel
    socket.on('new_notification', (notification: any) => {
      if (notification.type === 'instruction') {
        console.log('📢 Nouvelle instruction temps réel:', notification);
        
        // Créer un objet instruction à partir de la notification
        const newInstruction: Instruction = {
          id: notification.reference_id,
          courrier_id: notification.reference_id,
          courrier_numero: notification.titre.split(' ').pop() || 'N/A',
          courrier_objet: notification.message,
          message: notification.message,
          type: 'instruction',
          est_lu: false,
          created_at: notification.date_creation,
          instructeur_nom: notification.expediteur_nom || 'Directeur',
          instructeur_prenom: notification.expediteur_prenom || '',
          instructeur_role: 'directeur',
        };
        
        // Ajouter à la liste
        setInstructions(prev => [newInstruction, ...prev]);
        setUnreadCount(prev => prev + 1);
        
        // Afficher le toast
        setShowToast(newInstruction);
        setTimeout(() => setShowToast(null), 5000);
        
        // Jouer un son spécifique pour les instructions
        const audio = new Audio('/sounds/instruction.mp3');
        audio.volume = 0.5;
        audio.play().catch(e => console.log('Son non disponible:', e));
        
        // Notification desktop
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('📝 Nouvelle instruction', {
            body: `De: ${newInstruction.instructeur_prenom} ${newInstruction.instructeur_nom}\n${notification.message.substring(0, 100)}`,
            icon: '/favicon.ico',
            tag: `instruction-${notification.reference_id}`,
          });
        }
      }
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [token]);

  const fetchInstructions = async () => {
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/instructions/non-lues', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInstructions(response.data);
      setUnreadCount(response.data.length);
    } catch (error) {
      console.error('Erreur chargement instructions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInstructions();
    const interval = setInterval(fetchInstructions, 30000);
    return () => clearInterval(interval);
  }, []);

  const markAsRead = async (instructionId: number) => {
    try {
      await axios.put(`http://192.168.100.140:5000/api/commentaires/${instructionId}/lu`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Mettre à jour l'état local
      setInstructions(prev => 
        prev.map(inst => inst.id === instructionId ? { ...inst, est_lu: true } : inst)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
      
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const unreadIds = instructions.filter(i => !i.est_lu).map(i => i.id);
      for (const id of unreadIds) {
        await axios.put(`http://192.168.100.140:5000/api/commentaires/${id}/lu`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      
      setInstructions(prev => prev.map(inst => ({ ...inst, est_lu: true })));
      setUnreadCount(0);
      
      notifications.show({
        title: 'Succès',
        message: 'Toutes les instructions marquées comme lues',
        color: 'green',
      });
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const getInstructorIcon = (role: string) => {
    switch(role) {
      case 'directeur':
        return <IconUserCheck size={16} color="#ef4444" />;
      case 'admin':
        return <IconUserCheck size={16} color="#8b5cf6" />;
      default:
        return <IconMailForward size={16} color="#3b82f6" />;
    }
  };

  const getInstructorColor = (role: string) => {
    switch(role) {
      case 'directeur': return 'red';
      case 'admin': return 'violet';
      default: return 'blue';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours} h`;
    if (diffDays === 1) return 'Hier';
    return date.toLocaleDateString('fr-FR');
  };

  return (
    <>
      {/* Toast notification pour les instructions */}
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
            borderLeft: '4px solid #ef4444',
          }}
          shadow="xl"
          radius="md"
          p="sm"
          bg="orange.0"
          onClick={() => {
            markAsRead(showToast.id);
            if (onInstructionClick) onInstructionClick(showToast.courrier_id);
            setShowToast(null);
            setOpened(false);
          }}
        >
          <Group gap="sm" align="flex-start">
            <ThemeIcon size="md" radius="xl" color="red" variant="light">
              <IconMessage size={16} />
            </ThemeIcon>
            <Box style={{ flex: 1 }}>
              <Text size="sm" fw={600}>📝 Nouvelle instruction</Text>
              <Text size="xs" c="dimmed">De: {showToast.instructeur_prenom} {showToast.instructeur_nom}</Text>
              <Text size="xs" mt={2} lineClamp={2}>{showToast.message}</Text>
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
        width={400} 
        position="bottom-end" 
        shadow="md" 
        radius="lg"
      >
        <Popover.Target>
          <Indicator 
            color="red" 
            processing={unreadCount > 0} 
            offset={4} 
            size={14} 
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
              <IconMessage size={22} />
            </ActionIcon>
          </Indicator>
        </Popover.Target>
        
        <Popover.Dropdown p={0}>
          <Box>
            <Group justify="space-between" p="sm" style={{ borderBottom: '1px solid #e9ecef' }}>
              <Group gap="xs">
                <IconMessage size={18} />
                <Text fw={600} size="sm">Instructions</Text>
                {unreadCount > 0 && (
                  <Badge size="sm" color="red" radius="xl" variant="filled">
                    {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
                  </Badge>
                )}
              </Group>
              {unreadCount > 0 && (
                <Button variant="subtle" size="xs" color="blue" onClick={markAllAsRead}>
                  Tout marquer lu
                </Button>
              )}
            </Group>

            <ScrollArea h={450} type="auto">
              {loading ? (
                <Center h={200}>
                  <Loader size="sm" />
                </Center>
              ) : instructions.length === 0 ? (
                <Center h={200}>
                  <Stack align="center" gap="xs">
                    <IconMessage size={40} stroke={1} color="gray" />
                    <Text size="sm" c="dimmed">Aucune instruction reçue</Text>
                    <Text size="xs" c="dimmed">Les instructions du directeur apparaîtront ici</Text>
                  </Stack>
                </Center>
              ) : (
                <Stack gap={0}>
                  {instructions.map((inst) => (
                    <Box
                      key={inst.id}
                      onClick={() => {
                        markAsRead(inst.id);
                        if (onInstructionClick) onInstructionClick(inst.courrier_id);
                        setOpened(false);
                      }}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: !inst.est_lu ? '#fff7ed' : 'white',
                        borderLeft: !inst.est_lu ? '3px solid #ef4444' : 'none',
                        borderBottom: '1px solid #e9ecef',
                        padding: '12px',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#fef3c7';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = !inst.est_lu ? '#fff7ed' : 'white';
                      }}
                    >
                      <Group justify="space-between" align="flex-start" wrap="nowrap">
                        <Group gap="sm" wrap="nowrap" style={{ flex: 1 }}>
                          <Avatar 
                            size="md" 
                            radius="xl" 
                            color={getInstructorColor(inst.instructeur_role)}
                            variant="light"
                          >
                            {getInstructorIcon(inst.instructeur_role)}
                          </Avatar>
                          <Box style={{ flex: 1 }}>
                            <Group gap="xs" mb={2}>
                              <Text size="sm" fw={!inst.est_lu ? 700 : 600}>
                                {inst.instructeur_prenom} {inst.instructeur_nom}
                              </Text>
                              {inst.instructeur_role === 'directeur' && (
                                <Badge size="xs" color="red" variant="light">Directeur</Badge>
                              )}
                              {!inst.est_lu && (
                                <Badge size="xs" circle color="red" variant="filled" />
                              )}
                            </Group>
                            <Text size="xs" c="dimmed" mb={2}>
                              Courrier: {inst.courrier_numero}
                            </Text>
                            <Text size="xs" lineClamp={2} fw={!inst.est_lu ? 500 : 400}>
                              {inst.message}
                            </Text>
                            <Text size="xs" c="dimmed" mt={4}>
                              {formatDate(inst.created_at)}
                            </Text>
                          </Box>
                        </Group>
                        {!inst.est_lu && (
                          <ThemeIcon size="sm" radius="xl" color="blue" variant="light">
                            <IconEye size={12} />
                          </ThemeIcon>
                        )}
                      </Group>
                    </Box>
                  ))}
                </Stack>
              )}
            </ScrollArea>

            <Divider />
            <Group justify="space-between" p="sm">
              <Text size="xs" c="dimmed">
                {unreadCount} instruction{unreadCount > 1 ? 's' : ''} non lue{unreadCount > 1 ? 's' : ''}
              </Text>
              <Text size="xs" c="dimmed">
                {instructions.length} totale{instructions.length > 1 ? 's' : ''}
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

export default InstructionBell;
