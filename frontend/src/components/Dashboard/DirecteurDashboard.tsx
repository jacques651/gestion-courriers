import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  Text,
  Group,
  Stack,
  Title,
  RingProgress,
  Progress,
  SimpleGrid,
  Box,
  Center,
  Loader,
  Badge,
  ThemeIcon,
  Button,
  Paper,
  Divider,
  Avatar,
  ScrollArea,
  Flex,
  Tooltip,
  ActionIcon,
  Select,
} from '@mantine/core';
import {
  IconMail,
  IconAlertCircle,
  IconCheck,
  IconFolder,
  IconTrendingUp,
  IconTrendingDown,
  IconClock,
  IconFileText,
  IconRefresh,
  IconReport,
  IconDots,
  IconCalendar,
  IconUser,
  IconSend,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

interface DashboardProps {
  token: string;
}

const Dashboard: React.FC<DashboardProps> = ({ token }) => {
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<string>('month');
  const [stats, setStats] = useState({
    courriers: 0,
    urgents: 0,
    traites: 0,
    dossiers: 0,
    enCours: 0,
    tauxTraitement: 0,
  });
  const [recentCourriers, setRecentCourriers] = useState<any[]>([]);
  const [weeklyData, setWeeklyData] = useState<any[]>([]);
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [courriers, setCourriers] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      console.log('=== DÉBUT CHARGEMENT ===');
      console.log('Token:', token);
      
      const res = await axios.get('http://192.168.100.140:5000/api/courriers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      console.log('Réponse reçue:', res);
      console.log('Données:', res.data);
      
      const data = res.data;
      setCourriers(data);
      
      // Calculer les statistiques
      const total = data.length;
      const urgents = data.filter((c: any) => c.urgence === 'Urgente' || c.urgence === 'Critique').length;
      const traites = data.filter((c: any) => c.statut === 'Traité' || c.statut === 'Clôturé').length;
      const enCours = data.filter((c: any) => c.statut === 'En cours' || c.statut === 'Nouveau').length;
      const taux = total > 0 ? Math.round((traites / total) * 100) : 0;
      
      console.log('Statistiques calculées:', { total, urgents, traites, enCours, taux });
      
      setStats({
        courriers: total,
        urgents,
        traites,
        dossiers: 0,
        enCours,
        tauxTraitement: taux,
      });
      
      setRecentCourriers(data.slice(0, 5));
      
      // Générer les données hebdomadaires réelles
      const weekDays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
      const weeklyStats = weekDays.map((day, index) => {
        const dayData = data.filter((c: any) => {
          const date = new Date(c.created_at);
          return date.getDay() === index + 1;
        });
        return {
          jour: day,
          courriers: dayData.length,
          traites: dayData.filter((c: any) => c.statut === 'Traité' || c.statut === 'Clôturé').length,
        };
      });
      setWeeklyData(weeklyStats);
      
      // Générer les données mensuelles
      const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
      const monthlyStats = months.map((month, index) => {
        const monthData = data.filter((c: any) => {
          const date = new Date(c.created_at);
          return date.getMonth() === index;
        });
        return {
          mois: month,
          courriers: monthData.length,
          traites: monthData.filter((c: any) => c.statut === 'Traité' || c.statut === 'Clôturé').length,
        };
      });
      setMonthlyData(monthlyStats);
      
      console.log('Données chargées avec succès');
      
    } catch (error: any) {
      console.error('=== ERREUR COMPLÈTE ===');
      console.error('Message:', error.message);
      console.error('Response:', error.response);
      console.error('Status:', error.response?.status);
      console.error('Data:', error.response?.data);
      
      notifications.show({ 
        title: 'Erreur', 
        message: error.response?.data?.error || error.message || 'Impossible de charger les données', 
        color: 'red' 
      });
    } finally {
      setLoading(false);
    }
  };

  const getUrgencyColor = (urgence: string) => {
    switch (urgence) {
      case 'Critique': return 'red';
      case 'Urgente': return 'orange';
      case 'Haute': return 'yellow';
      default: return 'blue';
    }
  };

  const getStatusColor = (statut: string) => {
    switch (statut) {
      case 'Traité': return 'green';
      case 'Clôturé': return 'green';
      case 'En cours': return 'yellow';
      case 'Nouveau': return 'blue';
      default: return 'gray';
    }
  };

  const getChartData = () => {
    if (period === 'week') return weeklyData;
    return monthlyData;
  };

  const exportToExcel = () => {
    const exportData = courriers.map(c => ({
      'N°': c.numero,
      'Type': c.type === 'ENT' ? 'Entrant' : 'Sortant',
      'Objet': c.objet,
      'Expéditeur': c.expediteur,
      'Destinataire': c.destinataire,
      'Urgence': c.urgence,
      'Statut': c.statut,
      'Confidentiel': c.confidential ? 'Oui' : 'Non',
      'Date de création': new Date(c.created_at).toLocaleDateString('fr-FR'),
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Courriers');
    XLSX.writeFile(wb, `rapport_courriers_${new Date().toISOString().split('T')[0]}.xlsx`);
    
    notifications.show({
      title: 'Succès',
      message: 'Export Excel effectué',
      color: 'green',
    });
  };

  const statCards = [
    { 
      title: 'Total courriers', 
      value: stats.courriers, 
      icon: IconMail, 
      color: 'blue', 
      trend: stats.courriers > 0 ? '+12%' : '0%', 
      trendUp: true,
      description: 'Nombre total de courriers'
    },
    { 
      title: 'En attente urgente', 
      value: stats.urgents, 
      icon: IconAlertCircle, 
      color: 'red', 
      trend: stats.urgents > 0 ? '+5%' : '0%', 
      trendUp: true,
      description: 'Courriers prioritaires'
    },
    { 
      title: 'Traités', 
      value: stats.traites, 
      icon: IconCheck, 
      color: 'green', 
      trend: stats.traites > 0 ? '+8%' : '0%', 
      trendUp: true,
      description: 'Courriers clôturés'
    },
    { 
      title: 'Dossiers', 
      value: stats.dossiers, 
      icon: IconFolder, 
      color: 'violet', 
      trend: '0%', 
      trendUp: false,
      description: 'Dossiers actifs'
    },
  ];

  const pieData = [
    { name: 'Traités', value: stats.traites, color: '#10b981' },
    { name: 'En cours', value: stats.enCours, color: '#f59e0b' },
    { name: 'Non traités', value: Math.max(0, stats.courriers - stats.traites - stats.enCours), color: '#ef4444' },
  ].filter(item => item.value > 0);

  const chartData = getChartData();
  const xAxisKey = period === 'week' ? 'jour' : 'mois';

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
          <Title order={2} size="h2" style={{ fontWeight: 700 }}>Tableau de bord</Title>
          <Text c="dimmed" size="sm">Bienvenue sur votre espace de gestion des courriers</Text>
        </Box>
        <Group gap="sm">
          <Tooltip label="Actualiser les données">
            <ActionIcon size="lg" variant="light" color="blue" onClick={fetchData}>
              <IconRefresh size={20} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Exporter le rapport">
            <Button 
              variant="gradient" 
              gradient={{ from: '#1a365d', to: '#2c5282' }}
              leftSection={<IconReport size={16} />}
              onClick={exportToExcel}
            >
              Exporter
            </Button>
          </Tooltip>
        </Group>
      </Flex>

   {/* Cartes statistiques - Version corrigée */}
      <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md">
        {statCards.map((card, index) => (
          <Card 
            key={card.title} 
            withBorder 
            shadow="sm" 
            radius="lg" 
            p="md"
            style={{ 
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              cursor: 'pointer',
              background: `linear-gradient(135deg, white 0%, ${card.color === 'blue' ? '#eef3ff' : card.color === 'red' ? '#ffeef0' : card.color === 'green' ? '#eef8f0' : '#f5efff'} 100%)`,
              borderTop: `3px solid ${card.color === 'blue' ? '#3b82f6' : card.color === 'red' ? '#ef4444' : card.color === 'green' ? '#10b981' : '#8b5cf6'}`,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-8px)';
              e.currentTarget.style.boxShadow = '0 20px 25px -12px rgba(0,0,0,0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)';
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
                <Group gap={4} mt={8}>
                  {card.trendUp ? (
                    <IconTrendingUp size={14} color="green" />
                  ) : (
                    <IconTrendingDown size={14} color="red" />
                  )}
                  <Text size="xs" c={card.trendUp ? 'green' : 'red'} fw={500}>{card.trend}</Text>
                  <Text size="xs" c="dimmed">vs mois dernier</Text>
                </Group>
              </Box>
              <ThemeIcon 
                size="lg" 
                radius="xl" 
                color={card.color} 
                variant="gradient"
                gradient={{ from: card.color === 'blue' ? '#3b82f6' : card.color === 'red' ? '#ef4444' : card.color === 'green' ? '#10b981' : '#8b5cf6', to: '#fff' }}
                style={{ 
                  animation: 'pulse 2s infinite',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}
              >
                <card.icon size={24} stroke={1.5} />
              </ThemeIcon>
            </Group>
            <Progress 
              value={stats.courriers > 0 ? (card.value / stats.courriers) * 100 : 0} 
              mt="md" 
              size="sm" 
              color={card.color}
              radius="xl"
            />
          </Card>
        ))}
      </SimpleGrid>

      {/* Taux de traitement global */}
      <Card withBorder shadow="sm" radius="lg" p="xl" style={{ background: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)' }}>
        <Group justify="space-between" align="center" wrap="wrap">
          <Box>
            <Title order={3} c="white" mb="xs">Taux de traitement global</Title>
            <Text c="gray.3" size="sm">Performance globale du traitement des courriers</Text>
            <Group mt="md">
              <RingProgress
                size={120}
                thickness={10}
                sections={[{ value: stats.tauxTraitement, color: stats.tauxTraitement >= 70 ? 'green' : stats.tauxTraitement >= 40 ? 'orange' : 'red' }]}
                label={
                  <Text ta="center" fw={800} size="28" c="white">
                    {stats.tauxTraitement}%
                  </Text>
                }
              />
              <Box>
                <Text size="sm" c="gray.3">
                  <strong>{stats.traites}</strong> courriers traités sur <strong>{stats.courriers}</strong>
                </Text>
                <Text size="sm" c="gray.3" mt={4}>Objectif mensuel: 80%</Text>
                <Text size="sm" c="gray.3" mt={4}>
                  {stats.tauxTraitement >= 80 
                    ? '🎉 Objectif atteint !' 
                    : stats.tauxTraitement >= 60 
                    ? '📈 Bonne progression' 
                    : '⚠️ Attention, objectif à atteindre'}
                </Text>
              </Box>
            </Group>
          </Box>
          <Box ta="center">
            <Text size="xs" c="gray.3">Performance actuelle</Text>
            <Title order={1} c="white" style={{ fontSize: 48, fontWeight: 800 }}>
              {stats.tauxTraitement}%
            </Title>
            <Badge 
              size="lg" 
              color={stats.tauxTraitement >= 70 ? 'green' : stats.tauxTraitement >= 40 ? 'orange' : 'red'} 
              variant="light"
              mt="sm"
            >
              {stats.tauxTraitement >= 70 ? 'Excellent' : stats.tauxTraitement >= 40 ? 'Moyen' : 'Critique'}
            </Badge>
          </Box>
        </Group>
        <Progress 
          value={stats.tauxTraitement} 
          mt="md" 
          size="md" 
          color={stats.tauxTraitement >= 70 ? 'green' : stats.tauxTraitement >= 40 ? 'orange' : 'red'}
          radius="xl"
        />
      </Card>

      {/* Graphiques */}
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <Card withBorder shadow="sm" radius="lg" p="xl">
          <Group justify="space-between" mb="lg">
            <Title order={4}>Activité des courriers</Title>
            <Select
              value={period}
              onChange={(val) => setPeriod(val || 'month')}
              data={[
                { value: 'week', label: 'Cette semaine' },
                { value: 'month', label: 'Ce mois' },
              ]}
              size="sm"
              radius="md"
              style={{ width: 150 }}
            />
          </Group>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey={xAxisKey} />
              <YAxis />
              <RechartsTooltip />
              <Legend />
              <Bar dataKey="courriers" fill="#3b82f6" name="Courriers reçus" radius={[8, 8, 0, 0]} />
              <Bar dataKey="traites" fill="#10b981" name="Courriers traités" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card withBorder shadow="sm" radius="lg" p="xl">
          <Title order={4} mb="lg">Répartition des courriers</Title>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
                label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <RechartsTooltip />
            </PieChart>
          </ResponsiveContainer>
          <Stack gap="xs" mt="md">
            {pieData.map((item, index) => (
              <Group key={index} justify="apart">
                <Group gap="xs">
                  <Box w={14} h={14} style={{ backgroundColor: item.color, borderRadius: 4 }} />
                  <Text size="sm" fw={500}>{item.name}</Text>
                </Group>
                <Text size="sm" fw={700}>{item.value}</Text>
              </Group>
            ))}
          </Stack>
        </Card>
      </SimpleGrid>

      {/* Derniers courriers */}
      <Card withBorder shadow="sm" radius="lg" p="xl">
        <Group justify="apart" mb="md">
          <Title order={4}>Derniers courriers reçus</Title>
          <Button variant="subtle" size="sm" component="a" href="/courriers">
            Voir tout
          </Button>
        </Group>
        <Divider />
        <ScrollArea h={400} mt="md">
          <Stack gap="sm">
            {recentCourriers.length > 0 ? (
              recentCourriers.map((c) => (
                <Card key={c.id} withBorder p="sm" radius="md" style={{ transition: 'all 0.2s' }}>
                  <Group justify="apart" wrap="wrap">
                    <Group wrap="wrap">
                      <Avatar color={c.confidential ? 'red' : 'blue'} radius="md" size={48}>
                        <IconFileText size={24} />
                      </Avatar>
                      <Box>
                        <Group gap="xs" wrap="wrap">
                          <Text fw={700} size="sm">{c.numero}</Text>
                          <Badge color={getUrgencyColor(c.urgence)} size="sm" variant="light">
                            {c.urgence}
                          </Badge>
                          {c.confidential && (
                            <Badge color="red" size="sm" variant="filled">
                              Confidentiel
                            </Badge>
                          )}
                        </Group>
                        <Group gap="xs" mt={4} wrap="wrap">
                          <Group gap={4}>
                            <IconUser size={12} color="gray" />
                            <Text size="xs" c="dimmed">{c.expediteur}</Text>
                          </Group>
                          <Group gap={4}>
                            <IconSend size={12} color="gray" />
                            <Text size="xs" c="dimmed">{c.destinataire}</Text>
                          </Group>
                          <Group gap={4}>
                            <IconCalendar size={12} color="gray" />
                            <Text size="xs" c="dimmed">
                              {new Date(c.created_at).toLocaleDateString('fr-FR')}
                            </Text>
                          </Group>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} lineClamp={1}>
                          {c.objet}
                        </Text>
                      </Box>
                    </Group>
                    <Badge color={getStatusColor(c.statut)} variant="light" size="md">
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
                <Text c="dimmed" size="sm">Aucun courrier récent à afficher</Text>
              </Box>
            )}
          </Stack>
        </ScrollArea>
      </Card>
    </Stack>
  );
};

export default Dashboard;
