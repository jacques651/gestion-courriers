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
  SimpleGrid,
  Menu,
  Tabs,
  Avatar,
  Chip,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  IconEdit,
  IconTrash,
  IconEye,
  IconSearch,
  IconPlus,
  IconCalendar,
  IconRefresh,
  IconAlertCircle,
  IconCheck,
  IconClock,
  IconUser,
  IconUsers,
  IconMapPin,
  IconNotes,
  IconDownload,
  IconFileSpreadsheet,
  IconFileText,
  IconX,
  IconUserCircle,
  IconBriefcase,
  IconPhone,
  IconMail,
  IconBuilding,
  IconFileDescription,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

interface RendezVousListProps {
  token: string;
}

const RendezVousList: React.FC<RendezVousListProps> = ({ token }) => {
  const isMobile = useMediaQuery('(max-width: 768px)');
  
  const [rendezVous, setRendezVous] = useState<any[]>([]);
  const [personnes, setPersonnes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [statutFilter, setStatutFilter] = useState<string | null>(null);
  const [formOpened, setFormOpened] = useState(false);
  const [detailOpened, setDetailOpened] = useState(false);
  const [selectedRendezVous, setSelectedRendezVous] = useState<any>(null);
  const [editingRendezVous, setEditingRendezVous] = useState<any>(null);
  const [deleteModalOpened, setDeleteModalOpened] = useState(false);
  const [rendezVousToDelete, setRendezVousToDelete] = useState<any>(null);
  const [personneModalOpened, setPersonneModalOpened] = useState(false);
  const [editingPersonne, setEditingPersonne] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [formData, setFormData] = useState({
    titre: '',
    description: '',
    type: 'audience',
    statut: 'programme',
    priorite: 'Normale',
    date_debut: '',
    date_fin: '',
    lieu: '',
    motif: '',
    objet: '',
    duree_prevue: 30,
    personne_id: null as number | null,
    notes: '',
  });
  const [personneFormData, setPersonneFormData] = useState({
    civilite: 'M.',
    nom: '',
    prenom: '',
    fonction: '',
    structure: '',
    email: '',
    telephone: '',
    adresse: '',
    notes: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formLoading, setFormLoading] = useState(false);
  const [personneLoading, setPersonneLoading] = useState(false);
  const itemsPerPage = isMobile ? 5 : 10;

  useEffect(() => {
    fetchRendezVous();
    fetchPersonnes();
  }, []);

  const fetchRendezVous = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/rendez-vous', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRendezVous(response.data);
    } catch (error) {
      notifications.show({ title: 'Erreur', message: 'Impossible de charger les rendez-vous', color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const fetchPersonnes = async () => {
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/personnes', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPersonnes(response.data);
    } catch (error) {
      console.error('Erreur chargement personnes:', error);
    }
  };

  const handleDelete = async () => {
    if (!rendezVousToDelete) return;
    try {
      await axios.delete(`http://192.168.100.140:5000/api/rendez-vous/${rendezVousToDelete.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      notifications.show({ title: 'Succès', message: 'Rendez-vous supprimé', color: 'green' });
      fetchRendezVous();
      setDeleteModalOpened(false);
      setRendezVousToDelete(null);
    } catch (error) {
      notifications.show({ title: 'Erreur', message: 'Impossible de supprimer', color: 'red' });
    }
  };

  const handleDeletePersonne = async (personneId: number) => {
    try {
      await axios.delete(`http://192.168.100.140:5000/api/personnes/${personneId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      notifications.show({ title: 'Succès', message: 'Personne supprimée', color: 'green' });
      fetchPersonnes();
    } catch (error) {
      notifications.show({ title: 'Erreur', message: 'Impossible de supprimer', color: 'red' });
    }
  };

  const openForm = (rdv?: any) => {
    if (rdv) {
      setEditingRendezVous(rdv);
      setFormData({
        titre: rdv.titre || '',
        description: rdv.description || '',
        type: rdv.type || 'audience',
        statut: rdv.statut || 'programme',
        priorite: rdv.priorite || 'Normale',
        date_debut: rdv.date_debut || '',
        date_fin: rdv.date_fin || '',
        lieu: rdv.lieu || '',
        motif: rdv.motif || '',
        objet: rdv.objet || '',
        duree_prevue: rdv.duree_prevue || 30,
        personne_id: rdv.personne_id || null,
        notes: rdv.notes || '',
      });
    } else {
      setEditingRendezVous(null);
      setFormData({
        titre: '',
        description: '',
        type: 'audience',
        statut: 'programme',
        priorite: 'Normale',
        date_debut: '',
        date_fin: '',
        lieu: '',
        motif: '',
        objet: '',
        duree_prevue: 30,
        personne_id: null,
        notes: '',
      });
    }
    setFormErrors({});
    setFormOpened(true);
  };

  const openPersonneForm = (personne?: any) => {
    if (personne) {
      setEditingPersonne(personne);
      setPersonneFormData({
        civilite: personne.civilite || 'M.',
        nom: personne.nom || '',
        prenom: personne.prenom || '',
        fonction: personne.fonction || '',
        structure: personne.structure || '',
        email: personne.email || '',
        telephone: personne.telephone || '',
        adresse: personne.adresse || '',
        notes: personne.notes || '',
      });
    } else {
      setEditingPersonne(null);
      setPersonneFormData({
        civilite: 'M.',
        nom: '',
        prenom: '',
        fonction: '',
        structure: '',
        email: '',
        telephone: '',
        adresse: '',
        notes: '',
      });
    }
    setPersonneModalOpened(true);
  };

  const closeForm = () => {
    setFormOpened(false);
    setEditingRendezVous(null);
  };

  const closePersonneForm = () => {
    setPersonneModalOpened(false);
    setEditingPersonne(null);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.titre.trim()) newErrors.titre = 'Le titre est requis';
    if (!formData.date_debut) newErrors.date_debut = 'La date de début est requise';
    if ((formData.type === 'audience' || formData.type === 'visite') && !formData.personne_id) {
      newErrors.personne_id = 'Veuillez sélectionner une personne';
    }
    if (!formData.motif.trim()) newErrors.motif = 'Le motif est requis';
    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePersonneForm = () => {
    const newErrors: Record<string, string> = {};
    if (!personneFormData.nom.trim()) newErrors.nom = 'Le nom est requis';
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmitPersonne = async () => {
    if (!validatePersonneForm()) return;
    setPersonneLoading(true);
    try {
      if (editingPersonne) {
        await axios.put(`http://192.168.100.140:5000/api/personnes/${editingPersonne.id}`, personneFormData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        notifications.show({ title: 'Succès', message: 'Personne modifiée', color: 'green' });
      } else {
        const response = await axios.post('http://192.168.100.140:5000/api/personnes', personneFormData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setFormData({ ...formData, personne_id: response.data.id });
        notifications.show({ title: 'Succès', message: 'Personne créée', color: 'green' });
      }
      fetchPersonnes();
      closePersonneForm();
    } catch (error: any) {
      notifications.show({ title: 'Erreur', message: error.response?.data?.error || 'Une erreur est survenue', color: 'red' });
    } finally {
      setPersonneLoading(false);
    }
  };

  const handleSubmitForm = async () => {
    if (!validateForm()) return;
    setFormLoading(true);
    try {
      const dataToSend = { ...formData };

      if (editingRendezVous) {
        await axios.put(`http://192.168.100.140:5000/api/rendez-vous/${editingRendezVous.id}`, dataToSend, {
          headers: { Authorization: `Bearer ${token}` }
        });
        notifications.show({ title: 'Succès', message: 'Rendez-vous modifié', color: 'green' });
      } else {
        await axios.post('http://192.168.100.140:5000/api/rendez-vous', dataToSend, {
          headers: { Authorization: `Bearer ${token}` }
        });
        notifications.show({ title: 'Succès', message: 'Rendez-vous créé', color: 'green' });
      }
      fetchRendezVous();
      closeForm();
    } catch (error: any) {
      notifications.show({ title: 'Erreur', message: error.response?.data?.error || 'Une erreur est survenue', color: 'red' });
    } finally {
      setFormLoading(false);
    }
  };

  const openDetail = (rdv: any) => {
    setSelectedRendezVous(rdv);
    setDetailOpened(true);
  };

  const getTypeConfig = (type: string) => {
    switch(type) {
      case 'audience': return { color: 'blue', label: '🎭 Audience', icon: IconUsers };
      case 'reunion': return { color: 'green', label: '🤝 Réunion', icon: IconUsers };
      case 'entretien': return { color: 'orange', label: '💬 Entretien', icon: IconUser };
      case 'visite': return { color: 'violet', label: '🏛️ Visite', icon: IconUserCircle };
      default: return { color: 'gray', label: '📅 Rendez-vous', icon: IconCalendar };
    }
  };

  const getStatutConfig = (statut: string) => {
    switch(statut) {
      case 'programme': return { color: 'blue', label: 'Programmé' };
      case 'confirme': return { color: 'green', label: 'Confirmé' };
      case 'en_cours': return { color: 'yellow', label: 'En cours' };
      case 'termine': return { color: 'gray', label: 'Terminé' };
      case 'annule': return { color: 'red', label: 'Annulé' };
      case 'reporte': return { color: 'orange', label: 'Reporté' };
      default: return { color: 'gray', label: 'Programmé' };
    }
  };

  const getPrioriteColor = (priorite: string) => {
    switch(priorite) {
      case 'Critique': return 'red';
      case 'Haute': return 'orange';
      case 'Normale': return 'blue';
      default: return 'gray';
    }
  };

  const total = rendezVous.length;
  const aVenirCount = rendezVous.filter(r => new Date(r.date_debut) > new Date()).length;
  const aujourdHuiCount = rendezVous.filter(r => {
    const today = new Date().toDateString();
    return new Date(r.date_debut).toDateString() === today;
  }).length;
  const terminesCount = rendezVous.filter(r => r.statut === 'termine').length;

  const filteredRendezVous = rendezVous.filter(r => {
    const matchSearch = r.titre?.toLowerCase().includes(search.toLowerCase()) ||
      r.reference?.toLowerCase().includes(search.toLowerCase()) ||
      r.lieu?.toLowerCase().includes(search.toLowerCase()) ||
      r.motif?.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter ? r.type === typeFilter : true;
    const matchStatut = statutFilter ? r.statut === statutFilter : true;
    return matchSearch && matchType && matchStatut;
  });

  const paginatedRendezVous = filteredRendezVous.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredRendezVous.length / itemsPerPage);

  const exportToExcel = () => {
    const exportData = filteredRendezVous.map(r => ({
      'Référence': r.reference,
      'Titre': r.titre,
      'Type': r.type,
      'Statut': r.statut,
      'Priorité': r.priorite,
      'Motif': r.motif,
      'Objet': r.objet,
      'Date début': new Date(r.date_debut).toLocaleString('fr-FR'),
      'Date fin': r.date_fin ? new Date(r.date_fin).toLocaleString('fr-FR') : '-',
      'Lieu': r.lieu || '-',
      'Personne': r.personne_nom ? `${r.personne_prenom || ''} ${r.personne_nom}` : '-',
      'Structure': r.personne_structure || '-',
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rendez-vous');
    XLSX.writeFile(wb, `rendez_vous_${new Date().toISOString().split('T')[0]}.xlsx`);
    notifications.show({ title: 'Succès', message: 'Export Excel effectué', color: 'green' });
  };

  if (loading) {
    return <Center h={400}><Loader size="xl" variant="dots" /></Center>;
  }

  return (
    <Box>
      {/* En-tête */}
      <Paper p={isMobile ? 'sm' : 'md'} radius="lg" mb="md" style={{ background: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)' }}>
        <Flex justify="space-between" align="center" wrap="wrap" gap="sm">
          <Box>
            <Title order={2} c="white" style={{ fontSize: isMobile ? 20 : 24, fontWeight: 700 }}>
              Agenda / Audiences
            </Title>
            <Text c="gray.3" size="xs">Gestion des rendez-vous, audiences et visites</Text>
          </Box>
          <Group gap="xs">
            <Menu shadow="md" width={150}>
              <Menu.Target>
                <Button leftSection={<IconDownload size={14} />} size="sm" radius="xl" variant="white">Exporter</Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item leftSection={<IconFileSpreadsheet size={14} />} onClick={exportToExcel}>Excel</Menu.Item>
              </Menu.Dropdown>
            </Menu>
            <Button leftSection={<IconPlus size={16} />} size="sm" radius="xl" variant="white" onClick={() => openForm()}>
              Nouveau rendez-vous
            </Button>
          </Group>
        </Flex>
      </Paper>

      {/* Statistiques */}
      <SimpleGrid cols={isMobile ? 2 : 4} spacing="sm" mb="md">
        <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #3b82f6' }}>
          <Group justify="space-between"><Box><Text size="xs" c="dimmed">Total</Text><Text fw={800} size="xl">{total}</Text></Box><ThemeIcon size="sm" radius="xl" color="blue" variant="light"><IconCalendar size={14} /></ThemeIcon></Group>
        </Card>
        <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #10b981' }}>
          <Group justify="space-between"><Box><Text size="xs" c="dimmed">À venir</Text><Text fw={800} size="xl" c="green">{aVenirCount}</Text></Box><ThemeIcon size="sm" radius="xl" color="green" variant="light"><IconClock size={14} /></ThemeIcon></Group>
        </Card>
        <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #f59e0b' }}>
          <Group justify="space-between"><Box><Text size="xs" c="dimmed">Aujourd'hui</Text><Text fw={800} size="xl" c="orange">{aujourdHuiCount}</Text></Box><ThemeIcon size="sm" radius="xl" color="orange" variant="light"><IconCalendar size={14} /></ThemeIcon></Group>
        </Card>
        <Card withBorder p="xs" radius="md" style={{ borderLeft: '4px solid #6b7280' }}>
          <Group justify="space-between"><Box><Text size="xs" c="dimmed">Terminés</Text><Text fw={800} size="xl" c="gray">{terminesCount}</Text></Box><ThemeIcon size="sm" radius="xl" color="gray" variant="light"><IconCheck size={14} /></ThemeIcon></Group>
        </Card>
      </SimpleGrid>

      {/* Filtres */}
      <Card withBorder shadow="sm" radius="md" p="sm" mb="md">
        <Grid gutter="xs">
          <Grid.Col span={isMobile ? 12 : 4}>
            <TextInput placeholder="Rechercher..." leftSection={<IconSearch size={14} />} value={search} onChange={(e) => setSearch(e.target.value)} size="xs" radius="md" />
          </Grid.Col>
          <Grid.Col span={isMobile ? 6 : 3}>
            <Select placeholder="Type" data={[{ value: 'audience', label: 'Audience' }, { value: 'reunion', label: 'Réunion' }, { value: 'entretien', label: 'Entretien' }, { value: 'visite', label: 'Visite' }]} clearable value={typeFilter} onChange={setTypeFilter} size="xs" radius="md" />
          </Grid.Col>
          <Grid.Col span={isMobile ? 6 : 3}>
            <Select placeholder="Statut" data={[{ value: 'programme', label: 'Programmé' }, { value: 'confirme', label: 'Confirmé' }, { value: 'en_cours', label: 'En cours' }, { value: 'termine', label: 'Terminé' }, { value: 'annule', label: 'Annulé' }]} clearable value={statutFilter} onChange={setStatutFilter} size="xs" radius="md" />
          </Grid.Col>
          <Grid.Col span={isMobile ? 12 : 2}>
            <Button variant="light" color="gray" radius="md" fullWidth size="xs" onClick={() => { setSearch(''); setTypeFilter(null); setStatutFilter(null); }}>Reset</Button>
          </Grid.Col>
        </Grid>
      </Card>

      {/* Tableau des rendez-vous */}
      <Card withBorder shadow="sm" radius="md" p="sm">
        <ScrollArea>
          <Table striped highlightOnHover style={{ fontSize: 12 }}>
            <Table.Thead>
              <Table.Tr style={{ backgroundColor: '#f8f9fa' }}>
                <Table.Th>Réf.</Table.Th>
                <Table.Th>Titre / Motif</Table.Th>
                <Table.Th>Type</Table.Th>
                <Table.Th>Personne</Table.Th>
                <Table.Th>Date</Table.Th>
                <Table.Th>Statut</Table.Th>
                <Table.Th style={{ textAlign: 'center' }}>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {paginatedRendezVous.map((r) => {
                const typeConfig = getTypeConfig(r.type);
                const statutConfig = getStatutConfig(r.statut);
                return (
                  <Table.Tr key={r.id}>
                    <Table.Td><Text fw={600} size="xs">{r.reference}</Text></Table.Td>
                    <Table.Td>
                      <Text size="xs" fw={500}>{r.titre}</Text>
                      <Text size="xs" c="dimmed">{r.motif}</Text>
                    </Table.Td>
                    <Table.Td><Badge color={typeConfig.color} size="xs">{typeConfig.label}</Badge></Table.Td>
                    <Table.Td>
                      {r.personne_nom && (
                        <Group gap={4}>
                          <Avatar size="xs" radius="xl" color="blue">{r.personne_prenom?.charAt(0)}{r.personne_nom?.charAt(0)}</Avatar>
                          <Text size="xs">{r.personne_prenom} {r.personne_nom}</Text>
                        </Group>
                      )}
                    </Table.Td>
                    <Table.Td><Text size="xs">{new Date(r.date_debut).toLocaleDateString('fr-FR')}</Text></Table.Td>
                    <Table.Td><Badge color={statutConfig.color} variant="dot" size="xs">{statutConfig.label}</Badge></Table.Td>
                    <Table.Td>
                      <Group gap={4} justify="center">
                        <Tooltip label="Détails"><ActionIcon size="sm" variant="light" color="blue" onClick={() => openDetail(r)}><IconEye size={14} /></ActionIcon></Tooltip>
                        <Tooltip label="Modifier"><ActionIcon size="sm" variant="light" color="yellow" onClick={() => openForm(r)}><IconEdit size={14} /></ActionIcon></Tooltip>
                        <Tooltip label="Supprimer"><ActionIcon size="sm" variant="light" color="red" onClick={() => { setRendezVousToDelete(r); setDeleteModalOpened(true); }}><IconTrash size={14} /></ActionIcon></Tooltip>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </ScrollArea>
        {filteredRendezVous.length === 0 && <Text ta="center" c="dimmed" py={40}>Aucun rendez-vous trouvé</Text>}
        {totalPages > 1 && <Group justify="center" mt="md"><Pagination total={totalPages} value={currentPage} onChange={setCurrentPage} radius="xl" size="sm" /></Group>}
      </Card>

      {/* Modal de création/édition de rendez-vous */}
      <Modal opened={formOpened} onClose={closeForm} fullScreen={isMobile} size="lg" centered={!isMobile} radius="lg" padding={0} lockScroll={false}>
        <Box style={{ background: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)', padding: '12px 16px', borderRadius: '12px 12px 0 0' }}>
          <Group justify="space-between">
            <Group gap="sm">
              <ThemeIcon size="sm" radius="xl" variant="white" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                {editingRendezVous ? <IconEdit size={14} color="white" /> : <IconCalendar size={14} color="white" />}
              </ThemeIcon>
              <Text fw={600} size="sm" c="white">{editingRendezVous ? 'Modifier' : 'Nouveau rendez-vous'}</Text>
            </Group>
            <ActionIcon variant="subtle" onClick={closeForm} style={{ color: 'white' }}><IconX size={14} /></ActionIcon>
          </Group>
        </Box>
        <Box p="md" style={{ maxHeight: 'calc(90vh - 60px)', overflowY: 'auto' }}>
          <Tabs defaultValue="general">
            <Tabs.List grow>
              <Tabs.Tab value="general">Général</Tabs.Tab>
              <Tabs.Tab value="personne">Personne concernée</Tabs.Tab>
              <Tabs.Tab value="details">Détails</Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="general" pt="md">
              <Stack gap="sm">
                <TextInput label="Titre" placeholder="Titre du rendez-vous" value={formData.titre} onChange={(e) => setFormData({ ...formData, titre: e.target.value })} error={formErrors.titre} size="xs" required />
                <TextInput label="Motif" placeholder="Motif de l'audience/visite" value={formData.motif} onChange={(e) => setFormData({ ...formData, motif: e.target.value })} error={formErrors.motif} size="xs" required />
                <Grid gutter="xs">
                  <Grid.Col span={6}><Select label="Type" data={[{ value: 'audience', label: 'Audience' }, { value: 'reunion', label: 'Réunion' }, { value: 'entretien', label: 'Entretien' }, { value: 'visite', label: 'Visite' }]} value={formData.type} onChange={(val) => setFormData({ ...formData, type: val || 'audience' })} size="xs" /></Grid.Col>
                  <Grid.Col span={6}><Select label="Priorité" data={[{ value: 'Critique', label: 'Critique' }, { value: 'Haute', label: 'Haute' }, { value: 'Normale', label: 'Normale' }]} value={formData.priorite} onChange={(val) => setFormData({ ...formData, priorite: val || 'Normale' })} size="xs" /></Grid.Col>
                </Grid>
                <Grid gutter="xs">
                  <Grid.Col span={6}>
                    <TextInput label="Date de début" type="datetime-local" value={formData.date_debut} onChange={(e) => setFormData({ ...formData, date_debut: e.target.value })} size="xs" required />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <TextInput label="Date de fin" type="datetime-local" value={formData.date_fin} onChange={(e) => setFormData({ ...formData, date_fin: e.target.value })} size="xs" />
                  </Grid.Col>
                </Grid>
                <TextInput label="Lieu" placeholder="Lieu du rendez-vous" value={formData.lieu} onChange={(e) => setFormData({ ...formData, lieu: e.target.value })} size="xs" />
                <Select label="Statut" data={[{ value: 'programme', label: 'Programmé' }, { value: 'confirme', label: 'Confirmé' }, { value: 'en_cours', label: 'En cours' }, { value: 'termine', label: 'Terminé' }, { value: 'annule', label: 'Annulé' }]} value={formData.statut} onChange={(val) => setFormData({ ...formData, statut: val || 'programme' })} size="xs" />
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="personne" pt="md">
              <Stack gap="sm">
                <Group align="flex-end">
                  <Box style={{ flex: 1 }}>
                    <Select
                      label="Personne concernée"
                      placeholder="Sélectionner une personne"
                      data={personnes.map(p => ({ value: String(p.id), label: `${p.civilite} ${p.prenom} ${p.nom} - ${p.structure || p.fonction || ''}` }))}
                      value={formData.personne_id ? String(formData.personne_id) : null}
                      onChange={(val) => setFormData({ ...formData, personne_id: val ? parseInt(val) : null })}
                      error={formErrors.personne_id}
                      size="xs"
                      searchable
                      clearable
                    />
                  </Box>
                  <Button size="xs" variant="light" color="green" onClick={() => openPersonneForm()} leftSection={<IconPlus size={12} />}>Nouvelle</Button>
                </Group>
                {formData.personne_id && (
                  <Card withBorder p="xs" radius="md" style={{ backgroundColor: '#f8f9fa' }}>
                    <Group justify="space-between">
                      <Group gap="xs">
                        <Avatar size="sm" radius="xl" color="blue">
                          {personnes.find(p => p.id === formData.personne_id)?.prenom?.charAt(0)}
                          {personnes.find(p => p.id === formData.personne_id)?.nom?.charAt(0)}
                        </Avatar>
                        <Box>
                          <Text size="xs" fw={500}>
                            {personnes.find(p => p.id === formData.personne_id)?.civilite} {personnes.find(p => p.id === formData.personne_id)?.prenom} {personnes.find(p => p.id === formData.personne_id)?.nom}
                          </Text>
                          <Text size="xs" c="dimmed">{personnes.find(p => p.id === formData.personne_id)?.fonction} - {personnes.find(p => p.id === formData.personne_id)?.structure}</Text>
                        </Box>
                      </Group>
                      <ActionIcon size="sm" variant="subtle" color="red" onClick={() => setFormData({ ...formData, personne_id: null })}>
                        <IconX size={12} />
                      </ActionIcon>
                    </Group>
                  </Card>
                )}
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="details" pt="md">
              <Stack gap="sm">
                <TextInput label="Objet" placeholder="Objet détaillé" value={formData.objet} onChange={(e) => setFormData({ ...formData, objet: e.target.value })} size="xs" />
                <Textarea label="Description" placeholder="Description..." value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} minRows={2} size="xs" />
                <Textarea label="Notes" placeholder="Notes supplémentaires..." value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} minRows={2} size="xs" />
              </Stack>
            </Tabs.Panel>
          </Tabs>

          <Group justify="flex-end" mt="md">
            <Button variant="subtle" size="xs" onClick={closeForm}>Annuler</Button>
            <Button size="xs" onClick={handleSubmitForm} loading={formLoading} variant="filled" color="blue">
              {editingRendezVous ? 'Modifier' : 'Créer'}
            </Button>
          </Group>
        </Box>
      </Modal>

      {/* Modal de gestion des personnes */}
      <Modal opened={personneModalOpened} onClose={closePersonneForm} title={editingPersonne ? 'Modifier la personne' : 'Nouvelle personne'} size="md" centered radius="lg">
        <Stack gap="sm">
          <Grid gutter="xs">
            <Grid.Col span={4}>
              <Select label="Civilité" data={[{ value: 'M.', label: 'M.' }, { value: 'Mme', label: 'Mme' }, { value: 'Mlle', label: 'Mlle' }]} value={personneFormData.civilite} onChange={(val) => setPersonneFormData({ ...personneFormData, civilite: val || 'M.' })} size="xs" />
            </Grid.Col>
            <Grid.Col span={4}>
              <TextInput label="Nom" placeholder="Nom" value={personneFormData.nom} onChange={(e) => setPersonneFormData({ ...personneFormData, nom: e.target.value })} size="xs" required />
            </Grid.Col>
            <Grid.Col span={4}>
              <TextInput label="Prénom" placeholder="Prénom" value={personneFormData.prenom} onChange={(e) => setPersonneFormData({ ...personneFormData, prenom: e.target.value })} size="xs" />
            </Grid.Col>
          </Grid>
          <TextInput label="Fonction" placeholder="Fonction" value={personneFormData.fonction} onChange={(e) => setPersonneFormData({ ...personneFormData, fonction: e.target.value })} size="xs" />
          <TextInput label="Structure/Organisme" placeholder="Structure" value={personneFormData.structure} onChange={(e) => setPersonneFormData({ ...personneFormData, structure: e.target.value })} size="xs" />
          <Grid gutter="xs">
            <Grid.Col span={6}>
              <TextInput label="Email" placeholder="Email" value={personneFormData.email} onChange={(e) => setPersonneFormData({ ...personneFormData, email: e.target.value })} size="xs" />
            </Grid.Col>
            <Grid.Col span={6}>
              <TextInput label="Téléphone" placeholder="Téléphone" value={personneFormData.telephone} onChange={(e) => setPersonneFormData({ ...personneFormData, telephone: e.target.value })} size="xs" />
            </Grid.Col>
          </Grid>
          <Textarea label="Adresse" placeholder="Adresse" value={personneFormData.adresse} onChange={(e) => setPersonneFormData({ ...personneFormData, adresse: e.target.value })} minRows={2} size="xs" />
          <Textarea label="Notes" placeholder="Notes" value={personneFormData.notes} onChange={(e) => setPersonneFormData({ ...personneFormData, notes: e.target.value })} minRows={2} size="xs" />
          <Group justify="flex-end" mt="sm">
            <Button variant="subtle" size="xs" onClick={closePersonneForm}>Annuler</Button>
            <Button size="xs" onClick={handleSubmitPersonne} loading={personneLoading} variant="filled" color="blue">
              {editingPersonne ? 'Modifier' : 'Créer'}
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Modal de détails */}
      <Modal opened={detailOpened} onClose={() => setDetailOpened(false)} fullScreen={isMobile} size="md" centered={!isMobile} radius="lg" padding={0} lockScroll={false}>
        {selectedRendezVous && (
          <>
            <Box style={{ background: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)', padding: '12px 16px', borderRadius: '12px 12px 0 0' }}>
              <Group justify="space-between">
                <Group gap="sm">
                  <ThemeIcon size="sm" radius="xl" variant="white" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}><IconCalendar size={14} color="white" /></ThemeIcon>
                  <Text fw={600} size="sm" c="white">{selectedRendezVous.titre}</Text>
                </Group>
                <Badge size="sm" variant="white" style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white' }}>{selectedRendezVous.reference}</Badge>
              </Group>
            </Box>
            <Box p="md">
              <Stack gap="sm">
                <Group><IconCalendar size={14} color="gray" /><Text size="sm">Date: {new Date(selectedRendezVous.date_debut).toLocaleString('fr-FR')}</Text></Group>
                <Group><IconAlertCircle size={14} color="gray" /><Text size="sm">Motif: {selectedRendezVous.motif}</Text></Group>
                {selectedRendezVous.lieu && <Group><IconMapPin size={14} color="gray" /><Text size="sm">Lieu: {selectedRendezVous.lieu}</Text></Group>}
                {selectedRendezVous.personne_nom && (
                  <Card withBorder p="xs" radius="md" style={{ backgroundColor: '#f8f9fa' }}>
                    <Group gap="sm">
                      <Avatar size="md" radius="xl" color="blue">{selectedRendezVous.personne_prenom?.charAt(0)}{selectedRendezVous.personne_nom?.charAt(0)}</Avatar>
                      <Box>
                        <Text fw={500} size="sm">{selectedRendezVous.personne_civilite} {selectedRendezVous.personne_prenom} {selectedRendezVous.personne_nom}</Text>
                        <Text size="xs" c="dimmed">{selectedRendezVous.personne_fonction} - {selectedRendezVous.personne_structure}</Text>
                        {selectedRendezVous.personne_email && <Text size="xs"><IconMail size={10} /> {selectedRendezVous.personne_email}</Text>}
                        {selectedRendezVous.personne_telephone && <Text size="xs"><IconPhone size={10} /> {selectedRendezVous.personne_telephone}</Text>}
                      </Box>
                    </Group>
                  </Card>
                )}
                <Group><Badge color={getTypeConfig(selectedRendezVous.type).color}>{getTypeConfig(selectedRendezVous.type).label}</Badge><Badge color={getStatutConfig(selectedRendezVous.statut).color} variant="dot">{getStatutConfig(selectedRendezVous.statut).label}</Badge></Group>
                {selectedRendezVous.description && <><Divider /><Text size="xs" c="dimmed">Description</Text><Text size="sm">{selectedRendezVous.description}</Text></>}
                {selectedRendezVous.notes && <><Divider /><Text size="xs" c="dimmed">Notes</Text><Text size="sm">{selectedRendezVous.notes}</Text></>}
                <Divider />
                <Group justify="flex-end"><Button variant="subtle" size="xs" onClick={() => setDetailOpened(false)}>Fermer</Button><Button size="xs" variant="filled" color="blue" onClick={() => { setDetailOpened(false); openForm(selectedRendezVous); }}>Modifier</Button></Group>
              </Stack>
            </Box>
          </>
        )}
      </Modal>

      {/* Modal de suppression */}
      <Modal opened={deleteModalOpened} onClose={() => setDeleteModalOpened(false)} title="Confirmer la suppression" centered size="sm" radius="lg" padding="md">
        <Stack align="center">
          <ThemeIcon size={50} radius="xl" color="red" variant="light"><IconTrash size={24} /></ThemeIcon>
          <Text ta="center" size="sm">Supprimer <strong>{rendezVousToDelete?.titre}</strong> ?</Text>
          <Text size="xs" c="red">⚠️ Action irréversible</Text>
          <Group><Button variant="default" size="xs" onClick={() => setDeleteModalOpened(false)}>Annuler</Button><Button color="red" size="xs" onClick={handleDelete}>Confirmer</Button></Group>
        </Stack>
      </Modal>
    </Box>
  );
};

export default RendezVousList;
