import React, { useState, useEffect } from 'react';
import {
  Grid,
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
  Paper,
  Avatar,
} from '@mantine/core';
import {
  IconMail,
  IconPlus,
  IconCheck,
  IconClock,
  IconFileText,
  IconRefresh,
  IconSend,
  IconUser,
  IconCalendar,
  IconReport,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';
import * as XLSX from 'xlsx';

interface SecretaireDashboardProps {
  token: string;
}

const SecretaireDashboard: React.FC<SecretaireDashboardProps> = ({ token }) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    saisis: 0,
    enAttente: 0,
    traites: 0,
    aujourdhui: 0,
  });
  const [recentCourriers, setRecentCourriers] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://192.168.100.140:5000/api/courriers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      const data = res.data;
      const today = new Date().toDateString();
      
      setStats({
        saisis: data.length,
        enAttente: data.filter((c: any) => c.statut === 'En attente' || c.statut === 'Nouveau').length,
        traites: data.filter((c: any) => c.statut === 'Traité' || c.statut === 'Validé').length,
        aujourdhui: data.filter((c: any) => new Date(c.created_at).toDateString() === today).length,
      });
      
      setRecentCourriers(data.slice(0, 5));
    } catch (error: any) {
      notifications.show({ 
        title: 'Erreur', 
        message: error.response?.data?.error || 'Impossible de charger les données', 
        color: 'red' 
      });
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    const exportData = recentCourriers.map(c => ({
      'N°': c.numero,
      'Type': c.type === 'ENT' ? 'Entrant' : 'Sortant',
      'Objet': c.objet,
      'Expéditeur': c.expediteur,
      'Destinataire': c.destinataire,
      'Urgence': c.urgence,
      'Statut': c.statut,
      'Date création': new Date(c.created_at).toLocaleDateString('fr-FR'),
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Mes_Courriers');
    XLSX.writeFile(wb, `mes_courriers_${new Date().toISOString().split('T')[0]}.xlsx`);
    
    notifications.show({
      title: 'Succès',
      message: 'Export Excel effectué',
      color: 'green',
    });
  };

  // Fonctions de navigation sans useNavigate
  const goToNewCourrier = () => {
    window.location.href = '/courriers/nouveau';
  };

  const goToCourriers = () => {
    window.location.href = '/courriers';
  };

  const goToCourriersEnAttente = () => {
    window.location.href = '/courriers?statut=En%20attente';
  };

  const statCards = [
    { title: 'Courriers saisis', value: stats.saisis, icon: IconMail, color: 'blue', description: 'Total saisis' },
    { title: 'En attente', value: stats.enAttente, icon: IconClock, color: 'orange', description: 'À traiter' },
    { title: 'Traités', value: stats.traites, icon: IconCheck, color: 'green', description: 'Terminés' },
    { title: "Aujourd'hui", value: stats.aujourdhui, icon: IconCalendar, color: 'teal', description: 'Nouveaux' },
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
          <Title order={2} size="h2" style={{ fontWeight: 700 }}>Tableau de bord Secrétaire</Title>
          <Text c="dimmed" size="sm">Gestion et saisie des courriers</Text>
        </Box>
        <Group gap="sm">
          <Tooltip label="Actualiser">
            <ActionIcon size="lg" variant="light" color="blue" onClick={fetchData}>
              <IconRefresh size={20} />
            </ActionIcon>
          </Tooltip>
          <Button 
            variant="gradient" 
            gradient={{ from: '#1a365d', to: '#2c5282' }}
            leftSection={<IconPlus size={16} />}
            onClick={goToNewCourrier}
          >
            Nouveau courrier
          </Button>
          <Button 
            variant="light" 
            leftSection={<IconReport size={16} />}
            onClick={exportToExcel}
          >
            Exporter
          </Button>
        </Group>
      </Flex>

      {/* Cartes statistiques */}
      <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md">
        {statCards.map((card) => (
          <Card 
            key={card.title} 
            withBorder 
            shadow="sm" 
            radius="lg" 
            p="md"
            style={{ 
              borderTop: `3px solid ${card.color === 'blue' ? '#3b82f6' : card.color === 'orange' ? '#f59e0b' : card.color === 'green' ? '#10b981' : '#14b8a6'}`,
            }}
          >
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

      {/* Actions rapides */}
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <Card withBorder shadow="sm" radius="lg" p="xl">
          <Title order={4} mb="md">⚡ Actions rapides</Title>
          <Stack gap="sm">
            <Button 
              fullWidth 
              variant="light" 
              leftSection={<IconMail size={16} />}
              onClick={goToCourriers}
            >
              Voir tous mes courriers
            </Button>
            <Button 
              fullWidth 
              variant="light" 
              color="green"
              leftSection={<IconSend size={16} />}
              onClick={goToCourriersEnAttente}
            >
              Voir les courriers en attente
            </Button>
          </Stack>
        </Card>

        <Card withBorder shadow="sm" radius="lg" p="xl">
          <Title order={4} mb="md">📋 Conseils</Title>
          <Stack gap="xs">
            <Text size="sm">✓ Saisissez les courriers dès réception</Text>
            <Text size="sm">✓ Vérifiez les informations avant validation</Text>
            <Text size="sm">✓ Classez les courriers par urgence</Text>
            <Text size="sm">✓ Transmettez rapidement au directeur</Text>
          </Stack>
        </Card>
      </SimpleGrid>

      {/* Derniers courriers saisis */}
      <Card withBorder shadow="sm" radius="lg" p="xl">
        <Group justify="apart" mb="md">
          <Title order={4}>📝 Derniers courriers saisis</Title>
          <Button variant="subtle" size="sm" onClick={goToCourriers}>
            Voir tout
          </Button>
        </Group>
        <Divider />
        <ScrollArea h={400} mt="md">
          <Stack gap="sm">
            {recentCourriers.length > 0 ? (
              recentCourriers.map((c) => (
                <Card key={c.id} withBorder p="sm" radius="md">
                  <Group justify="apart" wrap="wrap">
                    <Group wrap="wrap">
                      <Avatar color="blue" radius="md" size={40}>
                        <IconFileText size={20} />
                      </Avatar>
                      <Box>
                        <Group gap="xs" wrap="wrap">
                          <Text fw={700} size="sm">{c.numero}</Text>
                          <Badge color={c.urgence === 'Urgente' ? 'red' : 'gray'} size="sm">
                            {c.urgence}
                          </Badge>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} lineClamp={1}>
                          {c.objet}
                        </Text>
                        <Group gap="xs" mt={2}>
                          <Group gap={3}>
                            <IconUser size={10} />
                            <Text size="xs">{c.expediteur}</Text>
                          </Group>
                          <Text size="xs" c="dimmed">•</Text>
                          <Text size="xs" c="dimmed">{new Date(c.created_at).toLocaleDateString()}</Text>
                        </Group>
                      </Box>
                    </Group>
                    <Badge color={c.statut === 'Traité' ? 'green' : 'yellow'} variant="light">
                      {c.statut}
                    </Badge>
                  </Group>
                </Card>
              ))
            ) : (
              <Box ta="center" py={60}>
                <ThemeIcon size={60} radius="xl" color="gray" variant="light" mx="auto">
                  <IconMail size={30} />
                </ThemeIcon>
                <Title order={4} mt="md" c="dimmed">Aucun courrier</Title>
                <Button mt="md" onClick={goToNewCourrier}>
                  Créer mon premier courrier
                </Button>
              </Box>
            )}
          </Stack>
        </ScrollArea>
      </Card>
    </Stack>
  );
};

export default SecretaireDashboard;
