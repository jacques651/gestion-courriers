import React, { useState, useEffect } from 'react';
import {
  Card,
  Grid,
  Title,
  Text,
  Group,
  Button,
  Stack,
  Select,
  Paper,
  Table,
  Badge,
  Loader,
  Center,
  Box,
  ThemeIcon,
  Divider,
  Tabs,
  RingProgress,
  SimpleGrid,
  Flex,
  Tooltip,
  ActionIcon,
  ScrollArea,
  Menu,
  Alert,
  Progress,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import {
  IconFileExport,
  IconFileTypePdf,
  IconFileTypeXls,
  IconCalendar,
  IconChartBar,
  IconChartPie,
  IconDownload,
  IconPrinter,
  IconMail,
  IconRefresh,
  IconTrendingUp,
  IconAlertCircle,
  IconCheck,
  IconFileText,
  IconUserCheck,
  IconClock,
  IconSend,
} from '@tabler/icons-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import axios from 'axios';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface RapportsProps {
  token: string;
  userRole?: string;
}

const Rapports: React.FC<RapportsProps> = ({ token, userRole }) => {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [loading, setLoading] = useState(true);
  const [courriers, setCourriers] = useState<any[]>([]);
  const [statistiquesAvancees, setStatistiquesAvancees] = useState<any>(null);
  const [period, setPeriod] = useState<string>('month');
  const [reportType, setReportType] = useState<string>('activity');
  const [activeTab, setActiveTab] = useState<string | null>('overview');

  useEffect(() => {
    fetchData();
    if (userRole === 'directeur' || userRole === 'admin') {
      fetchStatistiquesAvancees();
    }
  }, [period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/courriers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCourriers(response.data);
    } catch (error) {
      notifications.show({ title: 'Erreur', message: 'Impossible de charger les données', color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistiquesAvancees = async () => {
    try {
      const response = await axios.get(
        `http://192.168.100.140:5000/api/statistiques/avancees?periode=${period}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setStatistiquesAvancees(response.data);
    } catch (error) {
      console.error('Erreur stats avancées:', error);
    }
  };

  const getPeriodData = () => {
    const now = new Date();
    let filtered = [...courriers];
    
    if (period === 'week') {
      const weekAgo = new Date(now.setDate(now.getDate() - 7));
      filtered = courriers.filter(c => new Date(c.created_at) >= weekAgo);
    } else if (period === 'month') {
      const monthAgo = new Date(now.setMonth(now.getMonth() - 1));
      filtered = courriers.filter(c => new Date(c.created_at) >= monthAgo);
    } else if (period === 'year') {
      const yearAgo = new Date(now.setFullYear(now.getFullYear() - 1));
      filtered = courriers.filter(c => new Date(c.created_at) >= yearAgo);
    } else if (period === 'quarter') {
      const quarterAgo = new Date(now.setMonth(now.getMonth() - 3));
      filtered = courriers.filter(c => new Date(c.created_at) >= quarterAgo);
    }
    
    return filtered;
  };

  const getStats = () => {
    const data = getPeriodData();
    const total = data.length;
    const entrants = data.filter(c => c.type === 'ENT').length;
    const sortants = data.filter(c => c.type === 'SOR').length;
    const urgents = data.filter(c => c.urgence === 'Critique' || c.urgence === 'Urgente').length;
    const traites = data.filter(c => c.statut === 'Traité' || c.statut === 'Validé').length;
    const enCours = data.filter(c => c.statut === 'En cours' || c.statut === 'Nouveau').length;
    const confidentiels = data.filter(c => c.confidential).length;
    const valides = data.filter(c => c.statut === 'Validé').length;
    
    return { 
      total, entrants, sortants, urgents, traites, enCours, confidentiels, valides,
      tauxTraitement: total > 0 ? Math.round((traites / total) * 100) : 0,
      tauxValidation: traites > 0 ? Math.round((valides / traites) * 100) : 0,
    };
  };

  const getChartData = () => {
    const stats = getStats();
    const pieData = [];
    if (stats.entrants > 0) pieData.push({ name: 'Entrants', value: stats.entrants, color: '#3b82f6' });
    if (stats.sortants > 0) pieData.push({ name: 'Sortants', value: stats.sortants, color: '#10b981' });
    if (stats.urgents > 0) pieData.push({ name: 'Urgents', value: stats.urgents, color: '#ef4444' });
    if (stats.confidentiels > 0) pieData.push({ name: 'Confidentiels', value: stats.confidentiels, color: '#8b5cf6' });
    return pieData;
  };

  const getWeeklyData = () => {
    const data = getPeriodData();
    const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    return days.map((day, index) => {
      const dayData = data.filter(c => {
        const date = new Date(c.created_at);
        return date.getDay() === index + 1;
      });
      return {
        jour: day,
        courriers: dayData.length,
        traites: dayData.filter(c => c.statut === 'Traité' || c.statut === 'Validé').length,
      };
    });
  };

  const exportToExcel = () => {
    const data = getPeriodData();
    const stats = getStats();
    
    // Créer plusieurs feuilles
    const wb = XLSX.utils.book_new();
    
    // Feuille 1: Résumé
    const resumeData = [
      { 'Indicateur': 'Total courriers', 'Valeur': stats.total },
      { 'Indicateur': 'Courriers entrants', 'Valeur': stats.entrants },
      { 'Indicateur': 'Courriers sortants', 'Valeur': stats.sortants },
      { 'Indicateur': 'Courriers urgents', 'Valeur': stats.urgents },
      { 'Indicateur': 'Courriers traités', 'Valeur': stats.traites },
      { 'Indicateur': 'Taux de traitement', 'Valeur': `${stats.tauxTraitement}%` },
      { 'Indicateur': 'Courriers confidentiels', 'Valeur': stats.confidentiels },
    ];
    const wsResume = XLSX.utils.json_to_sheet(resumeData);
    XLSX.utils.book_append_sheet(wb, wsResume, 'Résumé');
    
    // Feuille 2: Détail
    const detailData = data.map(c => ({
      'N°': c.numero,
      'Type': c.type === 'ENT' ? 'Entrant' : 'Sortant',
      'Objet': c.objet,
      'Expéditeur': c.expediteur,
      'Destinataire': c.destinataire,
      'Urgence': c.urgence,
      'Statut': c.statut,
      'Confidentiel': c.confidential ? 'Oui' : 'Non',
      'Date création': new Date(c.created_at).toLocaleDateString('fr-FR'),
      'Date traitement': c.date_traitement ? new Date(c.date_traitement).toLocaleDateString('fr-FR') : '-',
    }));
    const wsDetail = XLSX.utils.json_to_sheet(detailData);
    XLSX.utils.book_append_sheet(wb, wsDetail, 'Détail des courriers');
    
    // Sauvegarder
    XLSX.writeFile(wb, `rapport_courriers_${new Date().toISOString().split('T')[0]}.xlsx`);
    
    notifications.show({ title: 'Succès', message: 'Export Excel effectué', color: 'green' });
  };

  const exportToPDF = () => {
    const stats = getStats();
    const data = getPeriodData();
    const doc = new jsPDF();
    
    // En-tête
    doc.setFillColor(26, 54, 93);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('Rapport d\'activité - Cabinet', 14, 20);
    doc.setFontSize(10);
    doc.text(`Généré le ${new Date().toLocaleString('fr-FR')}`, 14, 30);
    
    // Période
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    const periodeText = period === 'week' ? 'Semaine' : period === 'month' ? 'Mois' : period === 'quarter' ? 'Trimestre' : 'Année';
    doc.text(`Période: ${periodeText}`, 14, 55);
    
    // Indicateurs clés
    doc.setFontSize(12);
    doc.text('Indicateurs clés', 14, 70);
    doc.setFontSize(10);
    doc.text(`Total courriers: ${stats.total}`, 20, 80);
    doc.text(`Entrants: ${stats.entrants}`, 20, 88);
    doc.text(`Sortants: ${stats.sortants}`, 20, 96);
    doc.text(`Urgents: ${stats.urgents}`, 20, 104);
    doc.text(`Traités: ${stats.traites} (${stats.tauxTraitement}%)`, 20, 112);
    
    // Tableau des derniers courriers
    doc.text('Derniers courriers', 14, 130);
    const tableData = data.slice(0, 10).map(c => [
      c.numero,
      c.type === 'ENT' ? 'ENT' : 'SOR',
      c.objet.substring(0, 30),
      c.statut,
      new Date(c.created_at).toLocaleDateString('fr-FR'),
    ]);
    
    (doc as any).autoTable({
      startY: 135,
      head: [['N°', 'Type', 'Objet', 'Statut', 'Date']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [26, 54, 93] },
    });
    
    doc.save(`rapport_${new Date().toISOString().split('T')[0]}.pdf`);
    notifications.show({ title: 'Succès', message: 'Export PDF effectué', color: 'green' });
  };

  const stats = getStats();
  const chartData = getChartData();
  const weeklyData = getWeeklyData();
  const COLORS = ['#3b82f6', '#10b981', '#ef4444', '#8b5cf6', '#f59e0b', '#06b6d4'];

  if (loading) {
    return (
      <Center h={400}>
        <Loader size="xl" variant="dots" />
      </Center>
    );
  }

  return (
    <Box>
      {/* En-tête */}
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
              <IconChartBar size={16} color="white" />
            </ThemeIcon>
            <Title order={2} c="white" style={{ fontSize: isMobile ? 20 : 24, fontWeight: 700 }}>
              Rapports & Statistiques
            </Title>
            {!isMobile && (
              <Text c="gray.3" size="xs">Analyse et export des données</Text>
            )}
          </Group>
          <Group gap="xs">
            <Menu shadow="md" width={200}>
              <Menu.Target>
                <Button size="xs" variant="white" leftSection={<IconDownload size={14} />} style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white' }}>
                  Exporter
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item leftSection={<IconFileTypeXls size={14} />} onClick={exportToExcel}>Excel (.xlsx)</Menu.Item>
                <Menu.Item leftSection={<IconFileTypePdf size={14} />} onClick={exportToPDF}>PDF (.pdf)</Menu.Item>
              </Menu.Dropdown>
            </Menu>
            <Tooltip label="Actualiser">
              <ActionIcon size="md" variant="white" onClick={fetchData} style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                <IconRefresh size={16} color="white" />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Flex>
      </Paper>

      {/* Filtres */}
      <Card withBorder shadow="sm" radius="md" p="sm" mb="md">
        <Grid gutter="sm">
          <Grid.Col span={isMobile ? 12 : 4}>
            <Select
              label="Période"
              value={period}
              onChange={(val) => setPeriod(val || 'month')}
              data={[
                { value: 'week', label: '7 derniers jours' },
                { value: 'month', label: '30 derniers jours' },
                { value: 'quarter', label: 'Ce trimestre' },
                { value: 'year', label: '12 derniers mois' },
              ]}
              size="xs"
              radius="md"
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 12 : 4}>
            <Select
              label="Type de rapport"
              value={reportType}
              onChange={(val) => setReportType(val || 'activity')}
              data={[
                { value: 'activity', label: 'Activité générale' },
                { value: 'performance', label: 'Performance' },
                { value: 'urgences', label: 'Analyse des urgences' },
              ]}
              size="xs"
              radius="md"
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 12 : 4}>
            <Button fullWidth mt={24} leftSection={<IconRefresh size={14} />} onClick={fetchData} variant="light" size="xs">
              Actualiser
            </Button>
          </Grid.Col>
        </Grid>
      </Card>

      {/* Cartes statistiques */}
      <SimpleGrid cols={isMobile ? 2 : 5} spacing="sm" mb="md">
        <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #3b82f6' }}>
          <Group justify="space-between">
            <Box>
              <Text size="xs" c="dimmed">Total</Text>
              <Text fw={800} size="xl">{stats.total}</Text>
            </Box>
            <ThemeIcon size="sm" radius="xl" color="blue" variant="light">
              <IconFileText size={14} />
            </ThemeIcon>
          </Group>
        </Card>
        <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #10b981' }}>
          <Group justify="space-between">
            <Box>
              <Text size="xs" c="dimmed">Traités</Text>
              <Text fw={800} size="xl" c="green">{stats.traites}</Text>
            </Box>
            <ThemeIcon size="sm" radius="xl" color="green" variant="light">
              <IconCheck size={14} />
            </ThemeIcon>
          </Group>
        </Card>
        <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #ef4444' }}>
          <Group justify="space-between">
            <Box>
              <Text size="xs" c="dimmed">Urgents</Text>
              <Text fw={800} size="xl" c="red">{stats.urgents}</Text>
            </Box>
            <ThemeIcon size="sm" radius="xl" color="red" variant="light">
              <IconAlertCircle size={14} />
            </ThemeIcon>
          </Group>
        </Card>
        <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #f59e0b' }}>
          <Group justify="space-between">
            <Box>
              <Text size="xs" c="dimmed">Taux</Text>
              <Text fw={800} size="xl" c="orange">{stats.tauxTraitement}%</Text>
            </Box>
            <ThemeIcon size="sm" radius="xl" color="orange" variant="light">
              <IconTrendingUp size={14} />
            </ThemeIcon>
          </Group>
        </Card>
        <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #8b5cf6' }}>
          <Group justify="space-between">
            <Box>
              <Text size="xs" c="dimmed">Validés</Text>
              <Text fw={800} size="xl" c="violet">{stats.valides}</Text>
            </Box>
            <ThemeIcon size="sm" radius="xl" color="violet" variant="light">
              <IconUserCheck size={14} />
            </ThemeIcon>
          </Group>
        </Card>
      </SimpleGrid>

      {/* Alertes si période sans données */}
      {stats.total === 0 && (
        <Alert icon={<IconAlertCircle size={16} />} title="Aucune donnée" color="yellow" mb="md">
          Aucun courrier trouvé pour la période sélectionnée. Essayez une autre période.
        </Alert>
      )}

      {/* Graphiques */}
      <Grid gutter="md">
        <Grid.Col span={isMobile ? 12 : 6}>
          <Card withBorder shadow="sm" radius="md" p="sm">
            <Title order={5} mb="sm">Répartition des courriers</Title>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {chartData.map((entry, index) => (<Cell key={index} fill={entry.color} />))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Center h={250}><Text c="dimmed">Aucune donnée</Text></Center>
            )}
          </Card>
        </Grid.Col>
        <Grid.Col span={isMobile ? 12 : 6}>
          <Card withBorder shadow="sm" radius="md" p="sm">
            <Title order={5} mb="sm">Activité hebdomadaire</Title>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="jour" fontSize={10} />
                <YAxis fontSize={10} />
                <RechartsTooltip />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="courriers" fill="#3b82f6" name="Reçus" radius={[4, 4, 0, 0]} />
                <Bar dataKey="traites" fill="#10b981" name="Traités" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Grid.Col>
      </Grid>

      {/* Section performance agents pour directeur */}
      {(userRole === 'directeur' || userRole === 'admin') && statistiquesAvancees && (
        <Card withBorder shadow="sm" radius="md" p="sm" mt="md">
          <Title order={5} mb="sm">Performance des agents</Title>
          <ScrollArea h={250}>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Agent</Table.Th>
                  <Table.Th>Assignés</Table.Th>
                  <Table.Th>Validés</Table.Th>
                  <Table.Th>Taux succès</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {statistiquesAvancees.performanceAgents?.slice(0, 5).map((agent: any) => (
                  <Table.Tr key={agent.id}>
                    <Table.Td>{agent.prenom} {agent.nom}</Table.Td>
                    <Table.Td>{agent.total_assignes}</Table.Td>
                    <Table.Td>{agent.valides}</Table.Td>
                    <Table.Td>
                      <Group gap="xs">
                        <Progress value={agent.taux_succes || 0} w={60} size="sm" color={agent.taux_succes >= 70 ? 'green' : 'orange'} />
                        <Text size="xs">{agent.taux_succes || 0}%</Text>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        </Card>
      )}
    </Box>
  );
};

export default Rapports;
