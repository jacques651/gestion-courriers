import React, { useState, useEffect } from 'react';
import {
  Card,
  Text,
  Group,
  Stack,
  Title,
  SimpleGrid,
  Box,
  Center,
  Loader,
  Badge,
  ThemeIcon,
  Button,
  Divider,
  ScrollArea,
  Flex,
  Tooltip,
  ActionIcon,
  Modal,
  Textarea,
  Progress,
} from '@mantine/core';
import {
  IconCheckbox,
  IconClock,
  IconCheck,
  IconFileText,
  IconRefresh,
  IconSend,
  IconUser,
  IconCalendar,
  IconAlertCircle,
  IconTrendingUp,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';

interface AgentDashboardProps {
  token: string;
}

const AgentDashboard: React.FC<AgentDashboardProps> = ({ token }) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    enCours: 0,
    traites: 0,
    total: 0,
    performance: 0,
  });
  const [mesTaches, setMesTaches] = useState<any[]>([]);
  const [traitementOpen, setTraitementOpen] = useState(false);
  const [selectedCourrier, setSelectedCourrier] = useState<any>(null);
  const [commentaire, setCommentaire] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Récupérer les courriers assignés à l'agent
      const res = await axios.get('http://192.168.100.140:5000/api/courriers/mes-taches', {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      const data = res.data;
      const enCours = data.filter((c: any) => c.statut === 'En cours').length;
      const traites = data.filter((c: any) => c.statut === 'Traité').length;
      const performance = data.length > 0 ? Math.round((traites / data.length) * 100) : 0;
      
      setStats({
        enCours,
        traites,
        total: data.length,
        performance,
      });
      
      setMesTaches(data.filter((c: any) => c.statut === 'En cours'));
    } catch (error: any) {
      notifications.show({ 
        title: 'Erreur', 
        message: error.response?.data?.error || 'Impossible de charger vos tâches', 
        color: 'red' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTraiter = async () => {
    if (!selectedCourrier) return;
    
    setSubmitting(true);
    try {
      await axios.put(
        `http://192.168.100.140:5000/api/courriers/${selectedCourrier.id}/traiter`,
        { commentaire_traitement: commentaire },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      notifications.show({
        title: 'Succès',
        message: 'Courrier marqué comme traité',
        color: 'green',
      });
      
      setTraitementOpen(false);
      setCommentaire('');
      fetchData();
    } catch (error: any) {
      notifications.show({
        title: 'Erreur',
        message: error.response?.data?.error || 'Erreur lors du traitement',
        color: 'red',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const statCards = [
    { title: 'En cours', value: stats.enCours, icon: IconClock, color: 'orange', description: 'À traiter' },
    { title: 'Traités', value: stats.traites, icon: IconCheck, color: 'green', description: 'Terminés' },
    { title: 'Total reçus', value: stats.total, icon: IconCheckbox, color: 'blue', description: 'Toutes missions' },
  ];

  if (loading) {
    return (
      <Center h={400}>
        <Loader size="xl" variant="dots" />
      </Center>
    );
  }

  return (
    <Stack gap="xl">
      {/* En-tête */}
      <Flex justify="space-between" align="center" wrap="wrap" gap="md">
        <Box>
          <Title order={2} size="h2" style={{ fontWeight: 700 }}>Mes Tâches</Title>
          <Text c="dimmed" size="sm">Gérez les courriers qui vous sont assignés</Text>
        </Box>
        <Tooltip label="Actualiser">
          <ActionIcon size="lg" variant="light" color="blue" onClick={fetchData}>
            <IconRefresh size={20} />
          </ActionIcon>
        </Tooltip>
      </Flex>

      {/* Performance */}
      <Card withBorder shadow="sm" radius="lg" p="xl" style={{ background: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)' }}>
        <Group justify="space-between" align="center" wrap="wrap">
          <Box>
            <Title order={3} c="white">Ma performance</Title>
            <Text c="gray.3" size="sm">Taux de complétion des tâches</Text>
            <Group mt="md">
              <Box ta="center">
                <Title order={1} c="white" style={{ fontSize: 48 }}>
                  {stats.performance}%
                </Title>
                <Badge color={stats.performance >= 70 ? 'green' : 'orange'} variant="light" size="lg" mt="xs">
                  {stats.performance >= 70 ? 'Excellent' : 'En progression'}
                </Badge>
              </Box>
            </Group>
          </Box>
          <Box>
            <Text size="sm" c="gray.3">
              <strong>{stats.traites}</strong> traités sur <strong>{stats.total}</strong>
            </Text>
          </Box>
        </Group>
        <Progress 
          value={stats.performance} 
          mt="md" 
          size="lg" 
          color={stats.performance >= 70 ? 'green' : 'orange'}
          radius="xl"
        />
      </Card>

      {/* Cartes statistiques */}
      <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
        {statCards.map((card) => (
          <Card key={card.title} withBorder shadow="sm" radius="lg" p="md">
            <Group justify="apart" align="flex-start">
              <Box>
                <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                  {card.title}
                </Text>
                <Text fw={800} style={{ fontSize: 32, lineHeight: 1.2 }} mt={4}>
                  {card.value}
                </Text>
                <Text size="xs" c="dimmed" mt={8}>{card.description}</Text>
              </Box>
              <ThemeIcon size="lg" radius="xl" color={card.color} variant="light">
                <card.icon size={24} stroke={1.5} />
              </ThemeIcon>
            </Group>
          </Card>
        ))}
      </SimpleGrid>

      {/* Tâches en cours */}
      <Card withBorder shadow="sm" radius="lg" p="xl">
        <Group justify="apart" mb="md">
          <Title order={4}>📋 Tâches à traiter</Title>
          <Badge size="lg" color="orange" variant="light">
            {stats.enCours} en attente
          </Badge>
        </Group>
        <Divider />
        <ScrollArea h={500} mt="md">
          <Stack gap="sm">
            {mesTaches.length > 0 ? (
              mesTaches.map((tache) => (
                <Card key={tache.id} withBorder p="md" radius="md">
                  <Group justify="apart" align="flex-start" wrap="wrap">
                    <Box style={{ flex: 1 }}>
                      <Group gap="xs" wrap="wrap" mb={4}>
                        <Text fw={700} size="md">{tache.numero}</Text>
                        <Badge color={tache.urgence === 'Urgente' ? 'red' : 'blue'} size="sm">
                          {tache.urgence}
                        </Badge>
                        {tache.confidential && (
                          <Badge color="red" size="sm">Confidentiel</Badge>
                        )}
                      </Group>
                      <Text size="sm" fw={500} mb={4}>{tache.objet}</Text>
                      
                      {tache.instruction_affectation && (
                        <Card withBorder bg="yellow.0" p="xs" mt="xs">
                          <Group gap="xs">
                            <IconAlertCircle size={14} color="orange" />
                            <Text size="xs" fw={500}>Instructions: {tache.instruction_affectation}</Text>
                          </Group>
                        </Card>
                      )}
                      
                      <Group gap="md" mt="sm">
                        <Group gap={4}>
                          <IconUser size={14} color="gray" />
                          <Text size="xs" c="dimmed">De: {tache.expediteur}</Text>
                        </Group>
                        <Group gap={4}>
                          <IconCalendar size={14} color="gray" />
                          <Text size="xs" c="dimmed">
                            Reçu le: {new Date(tache.date_affectation).toLocaleDateString()}
                          </Text>
                        </Group>
                      </Group>
                    </Box>
                    
                    <Button
                      variant="gradient"
                      gradient={{ from: 'green', to: 'teal' }}
                      leftSection={<IconSend size={16} />}
                      onClick={() => {
                        setSelectedCourrier(tache);
                        setTraitementOpen(true);
                      }}
                    >
                      Traiter
                    </Button>
                  </Group>
                </Card>
              ))
            ) : (
              <Box ta="center" py={60}>
                <ThemeIcon size={60} radius="xl" color="green" variant="light" mx="auto">
                  <IconCheck size={30} />
                </ThemeIcon>
                <Title order={4} mt="md" c="dimmed">🎉 Aucune tâche en attente</Title>
                <Text c="dimmed" size="sm">Bravo ! Vous êtes à jour dans vos tâches</Text>
              </Box>
            )}
          </Stack>
        </ScrollArea>
      </Card>

      {/* Modal de traitement */}
      <Modal
        opened={traitementOpen}
        onClose={() => {
          setTraitementOpen(false);
          setCommentaire('');
        }}
        title={`Traiter le courrier ${selectedCourrier?.numero}`}
        size="lg"
        centered
      >
        <Stack>
          <Card withBorder bg="blue.0" p="md">
            <Text fw={500} size="sm">Objet: {selectedCourrier?.objet}</Text>
            <Text size="xs" c="dimmed" mt={2}>
              Expéditeur: {selectedCourrier?.expediteur}
            </Text>
          </Card>
          
          {selectedCourrier?.instruction_affectation && (
            <Card withBorder bg="yellow.0">
              <Text size="sm" fw={500}>📝 Instructions du Directeur:</Text>
              <Text size="sm">{selectedCourrier.instruction_affectation}</Text>
            </Card>
          )}
          
          <Textarea
            label="Compte-rendu de traitement"
            placeholder="Décrivez les actions effectuées, les résultats obtenus..."
            minRows={4}
            value={commentaire}
            onChange={(e) => setCommentaire(e.currentTarget.value)}
            required
          />
          
          <Group justify="flex-end" mt="md">
            <Button variant="light" onClick={() => setTraitementOpen(false)}>
              Annuler
            </Button>
            <Button
              onClick={handleTraiter}
              loading={submitting}
              variant="gradient"
              gradient={{ from: 'green', to: 'teal' }}
            >
              Confirmer le traitement
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
};

export default AgentDashboard;
