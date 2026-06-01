import React, { useState, useEffect, useRef } from 'react';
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
  Textarea,
  Stack,
  Loader,
  Center,
  Box,
  ScrollArea,
  Title,
  Divider,
  ThemeIcon,
  Grid,
  Select,
  Flex,
  Pagination,
  Paper,
  RingProgress,
  SimpleGrid,
  Progress,
  Menu,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  IconEdit,
  IconTrash,
  IconEye,
  IconSearch,
  IconPlus,
  IconFolder,
  IconRefresh,
  IconAlertCircle,
  IconCheck,
  IconClock,
  IconTrendingUp,
  IconCalendar,
  IconCategory,
  IconUser,
  IconFileText,
  IconSend,
  IconLock,
  IconLockOpen,
  IconDotsVertical,
  IconPrinter,
  IconFileSpreadsheet,
  IconFileTypeCsv,
  IconDownload,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

interface DossierListProps {
  token: string;
}

// Catégories prédéfinies
const CATEGORIES = [
  { value: 'securite', label: '🔒 Sécurité' },
  { value: 'administration', label: '📋 Administration' },
  { value: 'reforme', label: '🔄 Réforme' },
  { value: 'formation', label: '📚 Formation' },
  { value: 'personnel', label: '👥 Personnel' },
  { value: 'finances', label: '💰 Finances' },
  { value: 'juridique', label: '⚖️ Juridique' },
  { value: 'communication', label: '📢 Communication' },
  { value: 'infrastructure', label: '🏗️ Infrastructure' },
  { value: 'materiel', label: '📦 Matériel' },
  { value: 'audit', label: '📊 Audit' },
  { value: 'enquete', label: '🔍 Enquête' },
  { value: 'urgence', label: '🚨 Urgence' },
  { value: 'projet', label: '📐 Projet' },
  { value: 'partenariat', label: '🤝 Partenariat' },
  { value: 'autre', label: '📌 Autre' },
];

const DossierList: React.FC<DossierListProps> = ({ token }) => {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const isTablet = useMediaQuery('(max-width: 1024px)');
  
  const [dossiers, setDossiers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [prioriteFilter, setPrioriteFilter] = useState<string | null>(null);
  const [formOpened, setFormOpened] = useState(false);
  const [detailOpened, setDetailOpened] = useState(false);
  const [selectedDossier, setSelectedDossier] = useState<any>(null);
  const [editingDossier, setEditingDossier] = useState<any>(null);
  const [deleteModalOpened, setDeleteModalOpened] = useState(false);
  const [dossierToDelete, setDossierToDelete] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [formData, setFormData] = useState({
    titre: '',
    description: '',
    categorie: '',
    priorite: 'Normale',
    statut: 'Nouveau',
    date_echeance: null as Date | null,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formLoading, setFormLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const itemsPerPage = isMobile ? 5 : 10;

  useEffect(() => {
    fetchDossiers();
  }, []);

  const fetchDossiers = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/dossiers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDossiers(response.data);
    } catch (error) {
      notifications.show({
        title: 'Erreur',
        message: 'Impossible de charger les dossiers',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!dossierToDelete) return;
    try {
      await axios.delete(`http://192.168.100.140:5000/api/dossiers/${dossierToDelete.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      notifications.show({
        title: 'Succès',
        message: 'Dossier supprimé avec succès',
        color: 'green',
      });
      fetchDossiers();
      setDeleteModalOpened(false);
      setDossierToDelete(null);
    } catch (error) {
      notifications.show({
        title: 'Erreur',
        message: 'Impossible de supprimer le dossier',
        color: 'red',
      });
    }
  };

  const openForm = (dossier?: any) => {
    if (dossier) {
      setEditingDossier(dossier);
      setFormData({
        titre: dossier.titre || '',
        description: dossier.description || '',
        categorie: dossier.categorie || '',
        priorite: dossier.priorite || 'Normale',
        statut: dossier.statut || 'Nouveau',
        date_echeance: dossier.date_echeance ? new Date(dossier.date_echeance) : null,
      });
    } else {
      setEditingDossier(null);
      setFormData({
        titre: '',
        description: '',
        categorie: '',
        priorite: 'Normale',
        statut: 'Nouveau',
        date_echeance: null,
      });
    }
    setFormErrors({});
    setFormOpened(true);
  };

  const closeForm = () => {
    setFormOpened(false);
    setEditingDossier(null);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.titre.trim()) newErrors.titre = 'Le titre est requis';
    if (!formData.categorie.trim()) newErrors.categorie = 'La catégorie est requise';
    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmitForm = async () => {
    if (!validateForm()) return;

    setFormLoading(true);
    try {
      const dataToSend = {
        titre: formData.titre,
        description: formData.description,
        categorie: formData.categorie,
        priorite: formData.priorite,
        statut: formData.statut,
        date_echeance: formData.date_echeance instanceof Date ? formData.date_echeance.toISOString().split('T')[0] : null,
      };

      if (editingDossier) {
        await axios.put(`http://192.168.100.140:5000/api/dossiers/${editingDossier.id}`, dataToSend, {
          headers: { Authorization: `Bearer ${token}` }
        });
        notifications.show({
          title: 'Succès',
          message: 'Dossier modifié avec succès',
          color: 'green',
        });
      } else {
        await axios.post('http://192.168.100.140:5000/api/dossiers', dataToSend, {
          headers: { Authorization: `Bearer ${token}` }
        });
        notifications.show({
          title: 'Succès',
          message: 'Dossier créé avec succès',
          color: 'green',
        });
      }
      fetchDossiers();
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

  const openDetail = async (dossier: any) => {
    setSelectedDossier(dossier);
    setDetailOpened(true);
    setDetailLoading(true);
    try {
      const response = await axios.get(`http://192.168.100.140:5000/api/dossiers/${dossier.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedDossier(response.data);
    } catch (error) {
      console.error(error);
    } finally {
      setDetailLoading(false);
    }
  };

  const getPrioriteConfig = (priorite: string) => {
    switch (priorite) {
      case 'Critique': return { color: 'red', label: 'Critique' };
      case 'Urgente': return { color: 'orange', label: 'Urgente' };
      case 'Haute': return { color: 'yellow', label: 'Haute' };
      default: return { color: 'blue', label: 'Normale' };
    }
  };

  const getStatusConfig = (statut: string) => {
    switch (statut) {
      case 'Clôturé': return { color: 'green', label: 'Clôturé' };
      case 'En cours': return { color: 'yellow', label: 'En cours' };
      case 'En attente': return { color: 'orange', label: 'En attente' };
      default: return { color: 'blue', label: 'Nouveau' };
    }
  };

  // Export vers Excel
  const exportToExcel = () => {
    const exportData = filteredDossiers.map(d => ({
      'N°': d.numero,
      'Titre': d.titre,
      'Description': d.description || '',
      'Catégorie': d.categorie || '',
      'Priorité': d.priorite,
      'Statut': d.statut,
      'Nombre courriers': d.nb_courriers || 0,
      'Date d\'échéance': d.date_echeance ? new Date(d.date_echeance).toLocaleDateString('fr-FR') : '-',
      'Date de création': new Date(d.created_at).toLocaleDateString('fr-FR'),
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Dossiers');
    XLSX.writeFile(wb, `dossiers_${new Date().toISOString().split('T')[0]}.xlsx`);
    
    notifications.show({ title: 'Succès', message: 'Export Excel effectué', color: 'green' });
  };

  // Export vers CSV
  const exportToCSV = () => {
    const exportData = filteredDossiers.map(d => ({
      'N°': d.numero,
      'Titre': d.titre,
      'Description': d.description || '',
      'Catégorie': d.categorie || '',
      'Priorité': d.priorite,
      'Statut': d.statut,
      'Nombre courriers': d.nb_courriers || 0,
      'Date échéance': d.date_echeance ? new Date(d.date_echeance).toLocaleDateString('fr-FR') : '-',
      'Date création': new Date(d.created_at).toLocaleDateString('fr-FR'),
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Dossiers');
    XLSX.writeFile(wb, `dossiers_${new Date().toISOString().split('T')[0]}.csv`, { bookType: 'csv' });
    
    notifications.show({ title: 'Succès', message: 'Export CSV effectué', color: 'green' });
  };

  // Export vers Word
  const exportToWord = () => {
    let htmlContent = `
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Liste des dossiers</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          h1 { color: #1a365d; text-align: center; }
          .header { text-align: center; margin-bottom: 30px; }
          .header p { color: #666; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background-color: #1a365d; color: white; padding: 12px; text-align: left; }
          td { padding: 10px; border-bottom: 1px solid #ddd; }
          .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>MINISTÈRE DE LA SÉCURITÉ</h1>
          <h2>Liste des dossiers</h2>
          <p>Généré le ${new Date().toLocaleDateString('fr-FR')}</p>
        </div>
        <table>
          <thead>
            <tr><th>N°</th><th>Titre</th><th>Catégorie</th><th>Priorité</th><th>Statut</th><th>Courriers</th><th>Échéance</th></tr>
          </thead>
          <tbody>
            ${filteredDossiers.map(d => `
              <tr><td>${d.numero}</td><td>${d.titre}</td><td>${d.categorie || '-'}</td><td>${d.priorite}</td><td>${d.statut}</td><td>${d.nb_courriers || 0}</td><td>${d.date_echeance ? new Date(d.date_echeance).toLocaleDateString('fr-FR') : '-'}</td></tr>
            `).join('')}
          </tbody>
        </table>
        <div class="footer"><p>Ministère de la Sécurité - Cabinet</p></div>
      </body>
      </html>
    `;
    
    const blob = new Blob([htmlContent], { type: 'application/msword' });
    saveAs(blob, `dossiers_${new Date().toISOString().split('T')[0]}.doc`);
    
    notifications.show({ title: 'Succès', message: 'Export Word effectué', color: 'green' });
  };

  // Impression
  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    const styles = `
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        h1 { color: #1a365d; text-align: center; }
        .header { text-align: center; margin-bottom: 30px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background-color: #1a365d; color: white; padding: 12px; text-align: left; }
        td { padding: 10px; border-bottom: 1px solid #ddd; }
        @media print {
          body { margin: 0; padding: 20px; }
          .no-print { display: none; }
        }
      </style>
    `;
    
    let tableContent = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="UTF-8"><title>Liste des dossiers</title>${styles}</head>
      <body>
        <div class="header"><h1>MINISTÈRE DE LA SÉCURITÉ</h1><h2>Liste des dossiers</h2><p>Généré le ${new Date().toLocaleDateString('fr-FR')}</p></div>
        <table><thead><tr><th>N°</th><th>Titre</th><th>Catégorie</th><th>Priorité</th><th>Statut</th><th>Courriers</th><th>Échéance</th></tr></thead><tbody>
          ${filteredDossiers.map(d => `<tr><td>${d.numero}</td><td>${d.titre}</td><td>${d.categorie || '-'}</td><td>${d.priorite}</td><td>${d.statut}</td><td>${d.nb_courriers || 0}</td><td>${d.date_echeance ? new Date(d.date_echeance).toLocaleDateString('fr-FR') : '-'}</td></tr>`).join('')}
        </tbody></table>
        <div class="no-print" style="text-align: center; margin-top: 20px;">
          <button onclick="window.print()">Imprimer</button>
          <button onclick="window.close()">Fermer</button>
        </div>
      </body>
      </html>
    `;
    
    printWindow.document.write(tableContent);
    printWindow.document.close();
  };

  const total = dossiers.length;
  const enCoursCount = dossiers.filter(d => d.statut === 'En cours').length;
  const cloturesCount = dossiers.filter(d => d.statut === 'Clôturé').length;
  const urgentCount = dossiers.filter(d => d.priorite === 'Critique' || d.priorite === 'Urgente').length;
  const tauxRealisation = total > 0 ? Math.round((cloturesCount / total) * 100) : 0;

  const filteredDossiers = dossiers.filter((d) => {
    const matchSearch = d.titre?.toLowerCase().includes(search.toLowerCase()) ||
      d.numero?.toLowerCase().includes(search.toLowerCase()) ||
      d.categorie?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter ? d.statut === statusFilter : true;
    const matchPriorite = prioriteFilter ? d.priorite === prioriteFilter : true;
    return matchSearch && matchStatus && matchPriorite;
  });

  const paginatedDossiers = filteredDossiers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredDossiers.length / itemsPerPage);

  if (loading) {
    return (
      <Center h={400}>
        <Loader size="xl" variant="dots" />
      </Center>
    );
  }

  return (
    <Box>
      {/* En-tête avec gradient - Version compacte */}
      <Paper
        p={isMobile ? 'sm' : 'md'}
        radius="lg"
        mb="md"
        style={{
          background: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Flex 
          direction={isMobile ? 'column' : 'row'}
          justify="space-between" 
          align={isMobile ? 'flex-start' : 'center'} 
          gap="sm"
          style={{ position: 'relative', zIndex: 1 }}
        >
          <Box>
            <Badge size="sm" variant="light" color="white" style={{ backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 8 }}>
              DOSSIERS
            </Badge>
            <Title order={2} c="white" style={{ fontSize: isMobile ? 22 : 28, fontWeight: 700 }}>
              Suivi des dossiers
            </Title>
            {!isMobile && (
              <Text c="gray.3" size="xs" mt={4}>
                Gérez l'ensemble des dossiers et leur suivi
              </Text>
            )}
          </Box>
          
          <Group gap="xs">
            {/* Menu export */}
            <Menu shadow="md" width={150} position="bottom-end">
              <Menu.Target>
                <Button 
                  leftSection={<IconDownload size={14} />} 
                  size="sm"
                  radius="xl"
                  variant="white"
                >
                  Exporter
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item leftSection={<IconFileSpreadsheet size={14} />} onClick={exportToExcel}>Excel</Menu.Item>
                <Menu.Item leftSection={<IconFileTypeCsv size={14} />} onClick={exportToCSV}>CSV</Menu.Item>
                <Menu.Item leftSection={<IconFileText size={14} />} onClick={exportToWord}>Word</Menu.Item>
                <Menu.Divider />
                <Menu.Item leftSection={<IconPrinter size={14} />} onClick={handlePrint}>Imprimer</Menu.Item>
              </Menu.Dropdown>
            </Menu>
            
            <Button 
              leftSection={<IconPlus size={16} />} 
              size="sm"
              radius="xl"
              variant="white"
              style={{ fontWeight: 600 }}
              onClick={() => openForm()}
            >
              {isMobile ? 'Nouveau' : 'Nouveau dossier'}
            </Button>
          </Group>
        </Flex>
      </Paper>

      {/* Cartes statistiques - Version compacte */}
      <SimpleGrid cols={isMobile ? 1 : isTablet ? 2 : 4} spacing="md" mb="md">
        <Card withBorder p="sm" radius="md" style={{ borderLeft: '4px solid #3b82f6' }}>
          <Group justify="apart" align="center">
            <Box>
              <Text size="xs" c="dimmed" tt="uppercase" fw={600}>Total dossiers</Text>
              <Text fw={800} style={{ fontSize: 24 }}>{total}</Text>
            </Box>
            <ThemeIcon size="md" radius="xl" variant="gradient" gradient={{ from: '#3b82f6', to: '#60a5fa' }}>
              <IconFolder size={18} />
            </ThemeIcon>
          </Group>
        </Card>

        <Card withBorder p="sm" radius="md" style={{ borderLeft: '4px solid #f59e0b' }}>
          <Group justify="apart" align="center">
            <Box>
              <Text size="xs" c="dimmed" tt="uppercase" fw={600}>En cours</Text>
              <Text fw={800} style={{ fontSize: 24 }} c="yellow">{enCoursCount}</Text>
            </Box>
            <ThemeIcon size="md" radius="xl" variant="gradient" gradient={{ from: '#f59e0b', to: '#fbbf24' }}>
              <IconClock size={18} />
            </ThemeIcon>
          </Group>
        </Card>

        <Card withBorder p="sm" radius="md" style={{ borderLeft: '4px solid #10b981' }}>
          <Group justify="apart" align="center">
            <Box>
              <Text size="xs" c="dimmed" tt="uppercase" fw={600}>Clôturés</Text>
              <Text fw={800} style={{ fontSize: 24 }} c="green">{cloturesCount}</Text>
            </Box>
            <ThemeIcon size="md" radius="xl" variant="gradient" gradient={{ from: '#10b981', to: '#34d399' }}>
              <IconCheck size={18} />
            </ThemeIcon>
          </Group>
        </Card>

        <Card withBorder p="sm" radius="md" style={{ background: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)', color: 'white' }}>
          <Group justify="apart" align="center">
            <Box>
              <Text size="xs" c="rgba(255,255,255,0.7)" tt="uppercase" fw={600}>Taux</Text>
              <Text fw={800} style={{ fontSize: 24 }} c="white">{tauxRealisation}%</Text>
            </Box>
            <RingProgress
              size={50}
              thickness={4}
              sections={[{ value: tauxRealisation, color: '#10b981' }]}
              label={<Text fw={700} size="sm" ta="center" c="white">{tauxRealisation}%</Text>}
            />
          </Group>
        </Card>
      </SimpleGrid>

      {/* Filtres - Version compacte */}
      <Card withBorder shadow="sm" radius="md" p="sm" mb="md">
        <Flex justify="space-between" align="center" mb="sm" wrap="wrap" gap="sm">
          <Group gap="xs">
            <Title order={5} style={{ fontSize: 14 }}>Liste des dossiers</Title>
            {!isMobile && <Text c="dimmed" size="xs">{filteredDossiers.length} résultat(s)</Text>}
          </Group>
          <Tooltip label="Actualiser">
            <ActionIcon size="sm" variant="light" color="blue" onClick={fetchDossiers}>
              <IconRefresh size={14} />
            </ActionIcon>
          </Tooltip>
        </Flex>

        <Divider mb="sm" />

        <Grid gutter="xs">
          <Grid.Col span={isMobile ? 12 : 5}>
            <TextInput
              placeholder="Rechercher..."
              leftSection={<IconSearch size={14} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              radius="md"
              size="xs"
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 6 : 3}>
            <Select
              placeholder="Statut"
              data={[
                { value: 'Nouveau', label: '📋 Nouveau' },
                { value: 'En cours', label: '🟡 En cours' },
                { value: 'En attente', label: '🟠 En attente' },
                { value: 'Clôturé', label: '✅ Clôturé' },
              ]}
              clearable
              value={statusFilter}
              onChange={setStatusFilter}
              radius="md"
              size="xs"
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 6 : 3}>
            <Select
              placeholder="Priorité"
              data={[
                { value: 'Critique', label: '🔴 Critique' },
                { value: 'Urgente', label: '🟠 Urgente' },
                { value: 'Haute', label: '🟡 Haute' },
                { value: 'Normale', label: '🔵 Normale' },
              ]}
              clearable
              value={prioriteFilter}
              onChange={setPrioriteFilter}
              radius="md"
              size="xs"
            />
          </Grid.Col>
          {!isMobile && (
            <Grid.Col span={1}>
              <Button variant="light" color="gray" radius="md" fullWidth size="xs" onClick={() => {
                setSearch('');
                setStatusFilter(null);
                setPrioriteFilter(null);
              }}>
                Reset
              </Button>
            </Grid.Col>
          )}
        </Grid>
        {isMobile && (
          <Button variant="light" color="gray" radius="md" fullWidth size="xs" mt="xs" onClick={() => {
            setSearch('');
            setStatusFilter(null);
            setPrioriteFilter(null);
          }}>
            Réinitialiser
          </Button>
        )}
      </Card>

      {/* Tableau des dossiers - Version compacte */}
      <Card withBorder shadow="sm" radius="md" p="sm">
        <ScrollArea>
          <Table striped highlightOnHover horizontalSpacing="xs" verticalSpacing="xs" style={{ fontSize: 13 }}>
            <Table.Thead>
              <Table.Tr style={{ backgroundColor: '#f8f9fa' }}>
                <Table.Th>N°</Table.Th>
                <Table.Th>Titre</Table.Th>
                <Table.Th>Catégorie</Table.Th>
                <Table.Th>Priorité</Table.Th>
                <Table.Th>Statut</Table.Th>
                <Table.Th>Cour.</Table.Th>
                <Table.Th style={{ textAlign: 'center' }}>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {paginatedDossiers.map((d) => {
                const prioriteConfig = getPrioriteConfig(d.priorite);
                const statusConfig = getStatusConfig(d.statut);

                return (
                  <Table.Tr key={d.id}>
                    <Table.Td><Text fw={600} size="xs">{d.numero}</Text></Table.Td>
                    <Table.Td>
                      <Text fw={500} size="xs">{d.titre}</Text>
                      {d.description && !isMobile && (
                        <Text size="xs" c="dimmed" lineClamp={1}>{d.description}</Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      {d.categorie ? (
                        <Badge variant="light" radius="sm" size="xs">{d.categorie}</Badge>
                      ) : '-'}
                    </Table.Td>
                    <Table.Td>
                      <Badge color={prioriteConfig.color} variant="light" size="xs">
                        {prioriteConfig.label}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Badge color={statusConfig.color} variant="dot" size="xs">
                        {statusConfig.label}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Badge variant="light" radius="xl" size="xs">
                        {d.nb_courriers || 0}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs" justify="center" wrap="nowrap">
                        <Tooltip label="Voir détails">
                          <ActionIcon variant="light" color="blue" radius="md" size="sm" onClick={() => openDetail(d)}>
                            <IconEye size={14} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Modifier">
                          <ActionIcon variant="light" color="yellow" radius="md" size="sm" onClick={() => openForm(d)}>
                            <IconEdit size={14} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Supprimer">
                          <ActionIcon
                            variant="light"
                            color="red"
                            radius="md"
                            size="sm"
                            onClick={() => {
                              setDossierToDelete(d);
                              setDeleteModalOpened(true);
                            }}
                          >
                            <IconTrash size={14} />
                          </ActionIcon>
                        </Tooltip>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </ScrollArea>

        {filteredDossiers.length === 0 && (
          <Box ta="center" py={40}>
            <ThemeIcon size={40} radius="xl" color="gray" variant="light" mx="auto">
              <IconFolder size={20} />
            </ThemeIcon>
            <Title order={4} mt="md" c="dimmed">Aucun dossier trouvé</Title>
            <Text c="dimmed" size="xs" mt="xs">
              Aucun dossier ne correspond à vos critères
            </Text>
          </Box>
        )}

        {totalPages > 1 && (
          <Group justify="center" mt="md">
            <Pagination total={totalPages} value={currentPage} onChange={setCurrentPage} radius="xl" size="sm" />
          </Group>
        )}
      </Card>

      {/* Modal de création/édition - Version compacte */}
      <Modal
        opened={formOpened}
        onClose={closeForm}
        fullScreen={isMobile}
        size="md"
        centered={!isMobile}
        radius="lg"
        padding={0}
        lockScroll={false}
        styles={{
          body: { padding: 0 },
          header: { display: 'none' },
        }}
      >
        <Box
          style={{
            background: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)',
            padding: '12px 16px',
            borderRadius: '12px 12px 0 0',
          }}
        >
          <Group justify="space-between">
            <Group gap="sm">
              <ThemeIcon size="sm" radius="xl" variant="white" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                {editingDossier ? <IconEdit size={14} color="white" /> : <IconFolder size={14} color="white" />}
              </ThemeIcon>
              <Text fw={600} size="sm" c="white">{editingDossier ? 'Modifier' : 'Nouveau dossier'}</Text>
            </Group>
            <ActionIcon variant="subtle" onClick={closeForm} style={{ color: 'white' }}>
              <IconDotsVertical size={14} />
            </ActionIcon>
          </Group>
        </Box>

        <Box p="md">
          <Stack gap="sm">
            <TextInput
              label="Titre"
              placeholder="Titre du dossier"
              value={formData.titre}
              onChange={(e) => setFormData({ ...formData, titre: e.target.value })}
              error={formErrors.titre}
              size="xs"
              required
            />

            <Grid gutter="xs">
              <Grid.Col span={6}>
                <Select
                  label="Catégorie"
                  placeholder="Catégorie"
                  data={CATEGORIES}
                  value={formData.categorie}
                  onChange={(val) => setFormData({ ...formData, categorie: val || '' })}
                  error={formErrors.categorie}
                  size="xs"
                  searchable
                  clearable
                />
              </Grid.Col>
              <Grid.Col span={6}>
                <Select
                  label="Priorité"
                  data={[
                    { value: 'Critique', label: '🔴 Critique' },
                    { value: 'Urgente', label: '🟠 Urgente' },
                    { value: 'Haute', label: '🟡 Haute' },
                    { value: 'Normale', label: '🔵 Normale' },
                  ]}
                  value={formData.priorite}
                  onChange={(val) => setFormData({ ...formData, priorite: val || 'Normale' })}
                  size="xs"
                />
              </Grid.Col>
            </Grid>

            <Grid gutter="xs">
              <Grid.Col span={6}>
                <Select
                  label="Statut"
                  data={[
                    { value: 'Nouveau', label: '📋 Nouveau' },
                    { value: 'En cours', label: '🟡 En cours' },
                    { value: 'En attente', label: '🟠 En attente' },
                    { value: 'Clôturé', label: '🔒 Clôturé' },
                  ]}
                  value={formData.statut}
                  onChange={(val) => setFormData({ ...formData, statut: val || 'Nouveau' })}
                  size="xs"
                />
              </Grid.Col>
              <Grid.Col span={6}>
                <TextInput
                  label="Échéance"
                  type="date"
                  value={formData.date_echeance instanceof Date ? formData.date_echeance.toISOString().split('T')[0] : ''}
                  onChange={(e) => setFormData({ ...formData, date_echeance: e.target.value ? new Date(e.target.value) : null })}
                  size="xs"
                />
              </Grid.Col>
            </Grid>

            <Textarea
              label="Description"
              placeholder="Description..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              minRows={2}
              size="xs"
            />

            <Group justify="flex-end" mt="xs">
              <Button variant="subtle" size="xs" onClick={closeForm}>Annuler</Button>
              <Button size="xs" onClick={handleSubmitForm} loading={formLoading} variant="filled" color="blue">
                {editingDossier ? 'Modifier' : 'Créer'}
              </Button>
            </Group>
          </Stack>
        </Box>
      </Modal>

      {/* Modal de détails */}
      <Modal
        opened={detailOpened}
        onClose={() => {
          setDetailOpened(false);
          setSelectedDossier(null);
        }}
        fullScreen={isMobile}
        size="lg"
        centered={!isMobile}
        radius="lg"
        padding={0}
        lockScroll={false}
        styles={{
          body: { padding: 0 },
          header: { display: 'none' },
          content: { maxHeight: '85vh', display: 'flex', flexDirection: 'column' },
        }}
      >
        {detailLoading ? (
          <Center h={400}>
            <Loader size="xl" variant="dots" />
          </Center>
        ) : selectedDossier && (
          <>
            <Box
              style={{
                background: (() => {
                  switch (selectedDossier.priorite) {
                    case 'Critique': return 'linear-gradient(135deg, #8b0000 0%, #dc143c 100%)';
                    case 'Urgente': return 'linear-gradient(135deg, #d35400 0%, #e67e22 100%)';
                    case 'Haute': return 'linear-gradient(135deg, #d4ac0d 0%, #f1c40f 100%)';
                    default: return 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)';
                  }
                })(),
                padding: '12px 16px',
                borderRadius: '12px 12px 0 0',
                flexShrink: 0,
              }}
            >
              <Group justify="space-between" align="center" wrap="wrap">
                <Group gap="sm" wrap="wrap">
                  <ThemeIcon size="md" radius="xl" variant="white" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                    <IconFolder size={16} color="white" />
                  </ThemeIcon>
                  <Box>
                    <Text size="xs" c="gray.3">{selectedDossier.numero}</Text>
                    <Text fw={700} size="md" c="white">{selectedDossier.titre}</Text>
                  </Box>
                </Group>
                <Group>
                  <Badge size="md" variant="white" style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white' }}>
                    {getPrioriteConfig(selectedDossier.priorite).label}
                  </Badge>
                  <Badge size="md" variant="white" style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white' }}>
                    {getStatusConfig(selectedDossier.statut).label}
                  </Badge>
                </Group>
              </Group>
            </Box>

            <Box p="md" style={{ maxHeight: 'calc(85vh - 60px)', overflowY: 'auto' }}>
              <Stack gap="sm">
                <SimpleGrid cols={isMobile ? 1 : 2} spacing="sm">
                  <Paper p="xs" withBorder radius="md">
                    <Text size="xs" c="dimmed">Catégorie</Text>
                    <Text fw={500} size="sm">{selectedDossier.categorie || '-'}</Text>
                  </Paper>
                  <Paper p="xs" withBorder radius="md">
                    <Text size="xs" c="dimmed">Date échéance</Text>
                    <Text fw={500} size="sm">
                      {selectedDossier.date_echeance ? new Date(selectedDossier.date_echeance).toLocaleDateString('fr-FR') : '-'}
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder radius="md">
                    <Text size="xs" c="dimmed">Créé par</Text>
                    <Text fw={500} size="sm">{selectedDossier.agent_prenom || 'Admin'} {selectedDossier.agent_nom || ''}</Text>
                  </Paper>
                  <Paper p="xs" withBorder radius="md">
                    <Text size="xs" c="dimmed">Créé le</Text>
                    <Text fw={500} size="sm">{new Date(selectedDossier.created_at).toLocaleDateString('fr-FR')}</Text>
                  </Paper>
                </SimpleGrid>

                {selectedDossier.description && (
                  <>
                    <Divider my="xs" />
                    <Paper p="xs" withBorder radius="md">
                      <Text size="xs" c="dimmed">Description</Text>
                      <Text size="sm">{selectedDossier.description}</Text>
                    </Paper>
                  </>
                )}

                <Divider my="xs" />
                <Group justify="flex-end" gap="sm">
                  <Button variant="light" size="xs" onClick={() => setDetailOpened(false)}>Fermer</Button>
                  <Button
                    variant="gradient"
                    gradient={{ from: '#1a365d', to: '#2c5282' }}
                    size="xs"
                    onClick={() => {
                      setDetailOpened(false);
                      openForm(selectedDossier);
                    }}
                  >
                    Modifier
                  </Button>
                </Group>
              </Stack>
            </Box>
          </>
        )}
      </Modal>

      {/* Modal de suppression */}
      <Modal
        opened={deleteModalOpened}
        onClose={() => setDeleteModalOpened(false)}
        title="Confirmer la suppression"
        centered
        size="sm"
        radius="lg"
        padding="md"
      >
        <Stack align="center" gap="sm">
          <ThemeIcon size={50} radius="xl" color="red" variant="light">
            <IconTrash size={24} />
          </ThemeIcon>
          <Title order={4} ta="center">Supprimer ce dossier ?</Title>
          <Text ta="center" size="sm" c="dimmed">
            Supprimer <strong>{dossierToDelete?.titre}</strong> ?
          </Text>
          <Text size="xs" c="red">⚠️ Action irréversible</Text>
          <Group mt="sm">
            <Button variant="default" size="xs" onClick={() => setDeleteModalOpened(false)}>Annuler</Button>
            <Button color="red" size="xs" onClick={handleDelete}>Confirmer</Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
};

export default DossierList;
