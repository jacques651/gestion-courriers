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
  Switch,
  alpha,
  useMantineTheme,
  SimpleGrid,
  FileInput,
  Progress,
  Menu,
  Alert,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  IconEdit,
  IconTrash,
  IconEye,
  IconSearch,
  IconPlus,
  IconMail,
  IconSend,
  IconAlertCircle,
  IconCheck,
  IconClock,
  IconLock,
  IconLockOpen,
  IconTrendingUp,
  IconUser,
  IconCalendar,
  IconRefresh,
  IconFileUpload,
  IconFile,
  IconDownload,
  IconX,
  IconFileText,
  IconInfoCircle,
  IconPaperclip,
  IconPrinter,
  IconFileSpreadsheet,
  IconFileTypeCsv,
  IconUserPlus,
  IconHistory,
  IconMessage,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import AffectationCourrier from './AffectationCourrier';
import HistoriqueVersions from './HistoriqueVersions';
import Commentaires from './Commentaires';

interface CourrierListProps {
  token: string;
  userRole?: string;
  userId?: number;
}

const CourrierList: React.FC<CourrierListProps> = ({ token, userRole = 'agent', userId = 1 }) => {
  const theme = useMantineTheme();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const isTablet = useMediaQuery('(max-width: 1024px)');

  const [courriers, setCourriers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [urgenceFilter, setUrgenceFilter] = useState<string | null>(null);
  const [formOpened, setFormOpened] = useState(false);
  const [detailOpened, setDetailOpened] = useState(false);
  const [selectedCourrier, setSelectedCourrier] = useState<any>(null);
  const [editingCourrier, setEditingCourrier] = useState<any>(null);
  const [deleteModalOpened, setDeleteModalOpened] = useState(false);
  const [courrierToDelete, setCourrierToDelete] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [affectationOpened, setAffectationOpened] = useState(false);
  const [courrierToAffect, setCourrierToAffect] = useState<any>(null);
  const [historiqueOpened, setHistoriqueOpened] = useState(false);
  const [selectedCourrierHistorique, setSelectedCourrierHistorique] = useState<any>(null);
  const [commentairesOpen, setCommentairesOpen] = useState(false);
  const [selectedCourrierComment, setSelectedCourrierComment] = useState<any>(null);
  const [validationModalOpen, setValidationModalOpen] = useState(false);
  const [rejetModalOpen, setRejetModalOpen] = useState(false);
  const [commentaire, setCommentaire] = useState('');
  const [motifRejet, setMotifRejet] = useState('');
  const [formData, setFormData] = useState({
    type: 'ENT',
    confidential: false,
    expediteur: '',
    destinataire: '',
    objet: '',
    urgence: 'Normale',
    contenu: '',
    piece_jointe: null as File | null,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formLoading, setFormLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const itemsPerPage = isMobile ? 5 : 10;

  useEffect(() => {
    fetchCourriers();
  }, []);

  const fetchCourriers = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/courriers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCourriers(response.data);
    } catch (error) {
      notifications.show({
        title: 'Erreur',
        message: 'Impossible de charger les courriers',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!courrierToDelete) return;
    try {
      await axios.delete(`http://192.168.100.140:5000/api/courriers/${courrierToDelete.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      notifications.show({
        title: 'Succès',
        message: 'Courrier supprimé avec succès',
        color: 'green',
      });
      fetchCourriers();
      setDeleteModalOpened(false);
      setCourrierToDelete(null);
    } catch (error) {
      notifications.show({
        title: 'Erreur',
        message: 'Impossible de supprimer le courrier',
        color: 'red',
      });
    }
  };

  const handleDownloadFile = async (courrier: any) => {
    if (!courrier.piece_jointe_url) {
      notifications.show({
        title: 'Information',
        message: 'Aucune pièce jointe disponible',
        color: 'blue',
      });
      return;
    }
    try {
      const response = await axios.get(`http://192.168.100.140:5000/api/courriers/${courrier.id}/download`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', courrier.piece_jointe_url.split('/').pop() || 'piece_jointe');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      notifications.show({
        title: 'Succès',
        message: 'Téléchargement démarré',
        color: 'green',
      });
    } catch (error) {
      notifications.show({
        title: 'Erreur',
        message: 'Impossible de télécharger le fichier',
        color: 'red',
      });
    }
  };

  const handleValider = async () => {
    if (!selectedCourrier) return;
    try {
      await axios.put(`http://192.168.100.140:5000/api/courriers/${selectedCourrier.id}/valider`, {
        commentaire_validation: commentaire
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      notifications.show({ title: 'Succès', message: 'Courrier validé', color: 'green' });
      setValidationModalOpen(false);
      setCommentaire('');
      fetchCourriers();
    } catch (error) {
      notifications.show({ title: 'Erreur', message: 'Erreur lors de la validation', color: 'red' });
    }
  };

  const handleRejeter = async () => {
    if (!selectedCourrier) return;
    try {
      await axios.put(`http://192.168.100.140:5000/api/courriers/${selectedCourrier.id}/rejeter`, {
        motif_rejet: motifRejet
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      notifications.show({ title: 'Info', message: 'Courrier renvoyé à l\'agent', color: 'orange' });
      setRejetModalOpen(false);
      setMotifRejet('');
      fetchCourriers();
    } catch (error) {
      notifications.show({ title: 'Erreur', message: 'Erreur lors du rejet', color: 'red' });
    }
  };

  const exportToExcel = () => {
    const exportData = filteredCourriers.map(c => ({
      'N°': c.numero,
      'Type': c.type === 'ENT' ? 'Entrant' : 'Sortant',
      'Objet': c.objet,
      'Expéditeur': c.expediteur,
      'Destinataire': c.destinataire,
      'Urgence': c.urgence,
      'Statut': c.statut,
      'Confidentiel': c.confidential ? 'Oui' : 'Non',
      'Date de création': new Date(c.created_at).toLocaleDateString('fr-FR'),
      'Contenu': c.contenu || '',
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Courriers');
    XLSX.writeFile(wb, `courriers_${new Date().toISOString().split('T')[0]}.xlsx`);

    notifications.show({
      title: 'Succès',
      message: 'Export Excel effectué',
      color: 'green',
    });
  };

  const exportToCSV = () => {
    const exportData = filteredCourriers.map(c => ({
      'N°': c.numero,
      'Type': c.type === 'ENT' ? 'Entrant' : 'Sortant',
      'Objet': c.objet,
      'Expéditeur': c.expediteur,
      'Destinataire': c.destinataire,
      'Urgence': c.urgence,
      'Statut': c.statut,
      'Confidentiel': c.confidential ? 'Oui' : 'Non',
      'Date de création': new Date(c.created_at).toLocaleDateString('fr-FR'),
      'Contenu': c.contenu || '',
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Courriers');
    XLSX.writeFile(wb, `courriers_${new Date().toISOString().split('T')[0]}.csv`, { bookType: 'csv' });

    notifications.show({
      title: 'Succès',
      message: 'Export CSV effectué',
      color: 'green',
    });
  };

  const exportToWord = () => {
    let htmlContent = `
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Liste des courriers</title>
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
          <h2>Liste des courriers</h2>
          <p>Généré le ${new Date().toLocaleDateString('fr-FR')}</p>
        </div>
        <table>
          <thead>
            <tr><th>N°</th><th>Type</th><th>Objet</th><th>Expéditeur</th><th>Urgence</th><th>Statut</th><th>Date</th></tr>
          </thead>
          <tbody>
            ${filteredCourriers.map(c => `
              <tr><td>${c.numero}</td><td>${c.type === 'ENT' ? 'Entrant' : 'Sortant'}</td><td>${c.objet}</td><td>${c.expediteur}</td><td>${c.urgence}</td><td>${c.statut}</td><td>${new Date(c.created_at).toLocaleDateString('fr-FR')}</td>
            `).join('')}
          </tbody>
        </table>
        <div class="footer"><p>Ministère de la Sécurité - Cabinet</p></div>
      </body>
      </html>
    `;

    const blob = new Blob([htmlContent], { type: 'application/msword' });
    saveAs(blob, `courriers_${new Date().toISOString().split('T')[0]}.doc`);

    notifications.show({
      title: 'Succès',
      message: 'Export Word effectué',
      color: 'green',
    });
  };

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
        }
      </style>
    `;

    let tableContent = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="UTF-8"><title>Liste des courriers</title>${styles}</head>
      <body>
        <div class="header"><h1>MINISTÈRE DE LA SÉCURITÉ</h1><h2>Liste des courriers</h2><p>Généré le ${new Date().toLocaleDateString('fr-FR')}</p></div>
        <table><thead><tr><th>N°</th><th>Type</th><th>Objet</th><th>Expéditeur</th><th>Urgence</th><th>Statut</th><th>Date</th></tr></thead><tbody>
          ${filteredCourriers.map(c => `<tr><td>${c.numero}</td><td>${c.type === 'ENT' ? 'Entrant' : 'Sortant'}</td><td>${c.objet}</td><td>${c.expediteur}</td><td>${c.urgence}</td><td>${c.statut}</td><td>${new Date(c.created_at).toLocaleDateString('fr-FR')}</td></tr>`).join('')}
        </tbody></table>
      </body>
      </html>
    `;

    printWindow.document.write(tableContent);
    printWindow.document.close();
    printWindow.print();
  };

  const openForm = (courrier?: any) => {
    if (courrier) {
      setEditingCourrier(courrier);
      setFormData({
        type: courrier.type || 'ENT',
        confidential: courrier.confidential || false,
        expediteur: courrier.expediteur || '',
        destinataire: courrier.destinataire || '',
        objet: courrier.objet || '',
        urgence: courrier.urgence || 'Normale',
        contenu: courrier.contenu || '',
        piece_jointe: null,
      });
    } else {
      setEditingCourrier(null);
      setFormData({
        type: 'ENT',
        confidential: false,
        expediteur: '',
        destinataire: '',
        objet: '',
        urgence: 'Normale',
        contenu: '',
        piece_jointe: null,
      });
    }
    setFormErrors({});
    setUploadProgress(0);
    setFormOpened(true);
  };

  const closeForm = () => {
    setFormOpened(false);
    setEditingCourrier(null);
    setUploadProgress(0);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.expediteur.trim()) newErrors.expediteur = "L'expéditeur est requis";
    if (!formData.destinataire.trim()) newErrors.destinataire = "Le destinataire est requis";
    if (!formData.objet.trim()) newErrors.objet = "L'objet est requis";
    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmitForm = async () => {
    if (!validateForm()) return;

    setFormLoading(true);
    setUploadProgress(0);

    try {
      const submitData = new FormData();
      submitData.append('type', formData.type);
      submitData.append('confidential', String(formData.confidential));
      submitData.append('expediteur', formData.expediteur);
      submitData.append('destinataire', formData.destinataire);
      submitData.append('objet', formData.objet);
      submitData.append('urgence', formData.urgence);
      submitData.append('contenu', formData.contenu);
      if (formData.piece_jointe) {
        submitData.append('piece_jointe', formData.piece_jointe);
      }

      if (editingCourrier) {
        await axios.put(`http://192.168.100.140:5000/api/courriers/${editingCourrier.id}`, submitData, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              setUploadProgress(percentCompleted);
            }
          },
        });
        notifications.show({
          title: 'Succès',
          message: 'Courrier modifié avec succès',
          color: 'green',
        });
      } else {
        await axios.post('http://192.168.100.140:5000/api/courriers', submitData, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              setUploadProgress(percentCompleted);
            }
          },
        });
        notifications.show({
          title: 'Succès',
          message: 'Courrier créé avec succès',
          color: 'green',
        });
      }
      fetchCourriers();
      closeForm();
    } catch (error: any) {
      notifications.show({
        title: 'Erreur',
        message: error.response?.data?.error || 'Une erreur est survenue',
        color: 'red',
      });
    } finally {
      setFormLoading(false);
      setUploadProgress(0);
    }
  };

  const openDetail = async (courrier: any) => {
    setSelectedCourrier(courrier);
    setDetailOpened(true);
    setDetailLoading(true);
    try {
      const response = await axios.get(`http://192.168.100.140:5000/api/courriers/${courrier.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedCourrier(response.data);
    } catch (error) {
      console.error(error);
    } finally {
      setDetailLoading(false);
    }
  };

  const getUrgenceConfig = (urgence: string) => {
    switch (urgence) {
      case 'Critique': return { color: 'red', icon: IconAlertCircle, label: 'Critique' };
      case 'Urgente': return { color: 'orange', icon: IconAlertCircle, label: 'Urgente' };
      case 'Haute': return { color: 'yellow', icon: IconClock, label: 'Haute' };
      default: return { color: 'blue', icon: IconMail, label: 'Normale' };
    }
  };

  const getStatutConfig = (statut: string) => {
    switch (statut) {
      case 'Traité': return { color: 'green', icon: IconCheck, label: 'Traité' };
      case 'Clôturé': return { color: 'teal', icon: IconCheck, label: 'Clôturé' };
      case 'En cours': return { color: 'blue', icon: IconClock, label: 'En cours' };
      default: return { color: 'gray', icon: IconMail, label: 'Nouveau' };
    }
  };

  const total = courriers.length;
  const urgentCount = courriers.filter(c => c.urgence === 'Critique' || c.urgence === 'Urgente').length;
  const traitesCount = courriers.filter(c => c.statut === 'Traité' || c.statut === 'Clôturé').length;
  const tauxTraitement = total > 0 ? Math.round((traitesCount / total) * 100) : 0;

  const filteredCourriers = courriers.filter((c) => {
    const matchSearch = c.objet?.toLowerCase().includes(search.toLowerCase()) ||
      c.numero?.toLowerCase().includes(search.toLowerCase()) ||
      c.expediteur?.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter ? c.type === typeFilter : true;
    const matchUrgence = urgenceFilter ? c.urgence === urgenceFilter : true;
    return matchSearch && matchType && matchUrgence;
  });

  const paginatedCourriers = filteredCourriers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredCourriers.length / itemsPerPage);

  if (loading) {
    return (
      <Center h={400}>
        <Loader size="xl" variant="dots" />
      </Center>
    );
  }

  return (
    <Box>
      {/* En-tête avec gradient responsive */}
      <Paper
        p={isMobile ? 'md' : 'xl'}
        radius="lg"
        mb="xl"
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
          gap="md"
          style={{ position: 'relative', zIndex: 1 }}
        >
          <Box>
            <Title order={1} c="white" style={{ fontSize: isMobile ? 28 : 36, fontWeight: 800 }}>
              Suivi des courriers
            </Title>
            <Text c="gray.3" style={{ fontSize: isMobile ? 12 : 14 }} mt="sm">
              Gérez l'ensemble des courriers entrants et sortants
            </Text>
          </Box>

          <Group gap="xs" wrap="wrap">
            {!isMobile && (
              <>
                <Button
                  leftSection={<IconFileSpreadsheet size={18} />}
                  size="md"
                  radius="xl"
                  variant="white"
                  style={{ backgroundColor: '#217346', color: 'white' }}
                  onClick={exportToExcel}
                >
                  Excel
                </Button>
                <Button
                  leftSection={<IconFileTypeCsv size={18} />}
                  size="md"
                  radius="xl"
                  variant="white"
                  style={{ backgroundColor: '#f4b400', color: 'white' }}
                  onClick={exportToCSV}
                >
                  CSV
                </Button>
                <Button
                  leftSection={<IconFileText size={18} />}
                  size="md"
                  radius="xl"
                  variant="white"
                  style={{ backgroundColor: '#2b5797', color: 'white' }}
                  onClick={exportToWord}
                >
                  Word
                </Button>
                <Button
                  leftSection={<IconPrinter size={18} />}
                  size="md"
                  radius="xl"
                  variant="white"
                  style={{ backgroundColor: '#6c757d', color: 'white' }}
                  onClick={handlePrint}
                >
                  Imprimer
                </Button>
              </>
            )}

            {isMobile && (
              <Menu shadow="md" width={200}>
                <Menu.Target>
                  <Button leftSection={<IconDownload size={18} />} size="md" radius="xl" variant="white">
                    Exporter
                  </Button>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item leftSection={<IconFileSpreadsheet size={16} />} onClick={exportToExcel}>Excel</Menu.Item>
                  <Menu.Item leftSection={<IconFileTypeCsv size={16} />} onClick={exportToCSV}>CSV</Menu.Item>
                  <Menu.Item leftSection={<IconFileText size={16} />} onClick={exportToWord}>Word</Menu.Item>
                  <Menu.Divider />
                  <Menu.Item leftSection={<IconPrinter size={16} />} onClick={handlePrint}>Imprimer</Menu.Item>
                </Menu.Dropdown>
              </Menu>
            )}

            <Button
              leftSection={<IconPlus size={20} />}
              size="md"
              radius="xl"
              variant="white"
              style={{ fontWeight: 600 }}
              onClick={() => openForm()}
            >
              {isMobile ? 'Nouveau' : 'Nouveau courrier'}
            </Button>
          </Group>
        </Flex>
      </Paper>

      {/* Cartes statistiques */}
      <SimpleGrid cols={isMobile ? 1 : isTablet ? 2 : 4} spacing="md" mb="xl">
        <Card withBorder shadow="sm" radius="lg" p="md" style={{ borderLeft: '4px solid #3b82f6' }}>
          <Group justify="apart" align="flex-start">
            <Box>
              <Text size="xs" c="dimmed" tt="uppercase" fw={700}>Total courriers</Text>
              <Text fw={800} style={{ fontSize: 32 }} mt={4}>{total}</Text>
              <Group gap={4} mt={8}>
                <IconTrendingUp size={14} color="green" />
                <Text size="xs" c="green">+12%</Text>
                <Text size="xs" c="dimmed">vs mois dernier</Text>
              </Group>
            </Box>
            <ThemeIcon size="lg" radius="xl" variant="gradient" gradient={{ from: '#3b82f6', to: '#60a5fa' }}>
              <IconMail size={22} />
            </ThemeIcon>
          </Group>
          <Progress value={total > 0 ? 100 : 0} mt="md" size="sm" color="blue" radius="xl" />
        </Card>

        <Card withBorder shadow="sm" radius="lg" p="md" style={{ borderLeft: '4px solid #ef4444' }}>
          <Group justify="apart" align="flex-start">
            <Box>
              <Text size="xs" c="dimmed" tt="uppercase" fw={700}>Urgents</Text>
              <Text fw={800} style={{ fontSize: 32 }} mt={4} c="red">{urgentCount}</Text>
              <Group gap={4} mt={8}>
                <IconTrendingUp size={14} color="red" />
                <Text size="xs" c="red">+5%</Text>
                <Text size="xs" c="dimmed">vs mois dernier</Text>
              </Group>
            </Box>
            <ThemeIcon size="lg" radius="xl" variant="gradient" gradient={{ from: '#ef4444', to: '#f87171' }}>
              <IconAlertCircle size={22} />
            </ThemeIcon>
          </Group>
          <Progress value={total > 0 ? (urgentCount / total) * 100 : 0} mt="md" size="sm" color="red" radius="xl" />
        </Card>

        <Card withBorder shadow="sm" radius="lg" p="md" style={{ borderLeft: '4px solid #10b981' }}>
          <Group justify="apart" align="flex-start">
            <Box>
              <Text size="xs" c="dimmed" tt="uppercase" fw={700}>Traités</Text>
              <Text fw={800} style={{ fontSize: 32 }} mt={4} c="green">{traitesCount}</Text>
              <Group gap={4} mt={8}>
                <IconTrendingUp size={14} color="green" />
                <Text size="xs" c="green">+8%</Text>
                <Text size="xs" c="dimmed">vs mois dernier</Text>
              </Group>
            </Box>
            <ThemeIcon size="lg" radius="xl" variant="gradient" gradient={{ from: '#10b981', to: '#34d399' }}>
              <IconCheck size={22} />
            </ThemeIcon>
          </Group>
          <Progress value={total > 0 ? (traitesCount / total) * 100 : 0} mt="md" size="sm" color="green" radius="xl" />
        </Card>

        <Card withBorder shadow="sm" radius="lg" p="md" style={{ background: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)', color: 'white' }}>
          <Group justify="apart" align="flex-start">
            <Box>
              <Text size="xs" c="rgba(255,255,255,0.7)" tt="uppercase" fw={700}>Taux traitement</Text>
              <Group align="flex-end" gap="xs" mt={4}>
                <Text fw={800} style={{ fontSize: 32 }} c="white">{tauxTraitement}%</Text>
                <Text size="sm" c="rgba(255,255,255,0.7)">/ 100%</Text>
              </Group>
              <Badge size="sm" color={tauxTraitement >= 70 ? 'green' : tauxTraitement >= 40 ? 'orange' : 'red'} variant="light" mt={8}>
                {tauxTraitement >= 70 ? 'Excellent' : tauxTraitement >= 40 ? 'Moyen' : 'Critique'}
              </Badge>
            </Box>
            <RingProgress
              size={70}
              thickness={6}
              sections={[{ value: tauxTraitement, color: tauxTraitement >= 70 ? '#10b981' : tauxTraitement >= 40 ? '#f59e0b' : '#ef4444' }]}
              label={<Text fw={800} size="lg" ta="center" c="white">{tauxTraitement}%</Text>}
            />
          </Group>
          <Progress value={tauxTraitement} mt="md" size="sm" color={tauxTraitement >= 70 ? 'green' : tauxTraitement >= 40 ? 'orange' : 'red'} radius="xl" />
        </Card>
      </SimpleGrid>

      {/* Filtres */}
      <Card withBorder shadow="md" radius="lg" p={isMobile ? 'sm' : 'md'} mb="md" style={{ borderTop: '3px solid #3b82f6', backgroundColor: '#f8fafc' }}>
        <Flex justify="space-between" align="center" mb="sm" wrap="wrap" gap="sm">
          <Group gap="xs">
            <ThemeIcon size="sm" radius="md" color="blue" variant="light">
              <IconSearch size={14} />
            </ThemeIcon>
            <Title order={5} style={{ fontSize: isMobile ? 14 : 16, fontWeight: 600 }}>Filtres de recherche</Title>
            <Badge size="sm" variant="light" color="gray">{filteredCourriers.length} résultat(s)</Badge>
          </Group>
          <Tooltip label="Actualiser">
            <ActionIcon size="md" variant="light" color="blue" onClick={fetchCourriers} radius="xl">
              <IconRefresh size={16} />
            </ActionIcon>
          </Tooltip>
        </Flex>
        <Divider mb="sm" />
        <Grid gutter="sm">
          <Grid.Col span={isMobile ? 12 : 5}>
            <TextInput
              placeholder="Rechercher par objet, numéro ou expéditeur..."
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              radius="xl"
              size="sm"
              styles={{ input: { backgroundColor: 'white' } }}
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 6 : 3}>
            <Select
              placeholder="Type"
              data={[{ value: 'ENT', label: '📥 Entrant' }, { value: 'SOR', label: '📤 Sortant' }]}
              clearable
              value={typeFilter}
              onChange={setTypeFilter}
              radius="xl"
              size="sm"
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 6 : 3}>
            <Select
              placeholder="Urgence"
              data={[{ value: 'Critique', label: '🔴 Critique' }, { value: 'Urgente', label: '🟠 Urgente' }, { value: 'Haute', label: '🟡 Haute' }, { value: 'Normale', label: '🔵 Normale' }]}
              clearable
              value={urgenceFilter}
              onChange={setUrgenceFilter}
              radius="xl"
              size="sm"
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 12 : 1}>
            <Button variant="light" color="red" radius="xl" fullWidth size="sm" leftSection={<IconRefresh size={14} />} onClick={() => {
              setSearch('');
              setTypeFilter(null);
              setUrgenceFilter(null);
            }}>Reset</Button>
          </Grid.Col>
        </Grid>
      </Card>

      {/* Tableau des courriers */}
      <Card withBorder shadow="sm" radius="lg" p={isMobile ? 'md' : 'xl'}>
        <ScrollArea style={{ width: '100%' }}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr style={{ backgroundColor: '#f8f9fa', borderRadius: 12 }}>
                <Table.Th style={{ fontWeight: 600, fontSize: 13 }}>N°</Table.Th>
                <Table.Th style={{ fontWeight: 600, fontSize: 13 }}>Type</Table.Th>
                <Table.Th style={{ fontWeight: 600, fontSize: 13 }}>Objet</Table.Th>
                <Table.Th style={{ fontWeight: 600, fontSize: 13 }}>Expéditeur</Table.Th>
                <Table.Th style={{ fontWeight: 600, fontSize: 13 }}>Urgence</Table.Th>
                <Table.Th style={{ fontWeight: 600, fontSize: 13 }}>Statut</Table.Th>
                <Table.Th style={{ fontWeight: 600, fontSize: 13 }}>Date</Table.Th>
                <Table.Th style={{ fontWeight: 600, fontSize: 13, textAlign: 'center' }}>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {paginatedCourriers.map((c) => {
                const urgenceConfig = getUrgenceConfig(c.urgence);
                const statutConfig = getStatutConfig(c.statut);
                const UrgenceIcon = urgenceConfig.icon;

                return (
                  <Table.Tr key={c.id} style={{ backgroundColor: c.confidential ? alpha(theme.colors.red?.[0] || '#fff0f0', 0.5) : 'inherit' }}>
                    <Table.Td>
                      <Group gap="xs" wrap="nowrap">
                        {c.confidential ? <IconLock size={14} color="red" /> : <IconLockOpen size={14} color="green" />}
                        <Text fw={600} size="sm">{c.numero}</Text>
                      </Group>
                    </Table.Td>
                    <Table.Td><Badge variant="light" radius="sm" size="md">{c.type === 'ENT' ? '📥 Entrant' : '📤 Sortant'}</Badge></Table.Td>
                    <Table.Td><Text fw={500} size="sm">{c.objet}</Text>{c.contenu && !isMobile && <Text size="xs" c="dimmed" lineClamp={1}>{c.contenu}</Text>}</Table.Td>
                    <Table.Td><Group gap="xs"><IconUser size={14} color="gray" /><Text size="sm">{c.expediteur}</Text></Group></Table.Td>
                    <Table.Td><Badge color={urgenceConfig.color} variant="light" leftSection={<UrgenceIcon size={12} />} radius="md" size="md">{urgenceConfig.label}</Badge></Table.Td>
                    <Table.Td><Badge color={statutConfig.color} variant="dot" size="md">{statutConfig.label}</Badge></Table.Td>
                    <Table.Td><Group gap="xs"><IconCalendar size={14} color="gray" /><Text size="sm">{new Date(c.created_at).toLocaleDateString('fr-FR')}</Text></Group></Table.Td>
                    <Table.Td>
                      <Group gap="xs" justify="center" wrap="nowrap">
                        <Tooltip label="Détails">
                          <ActionIcon variant="light" color="blue" radius="md" size={isMobile ? 'sm' : 'md'} onClick={() => openDetail(c)}>
                            <IconEye size={isMobile ? 16 : 18} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Modifier">
                          <ActionIcon variant="light" color="yellow" radius="md" size={isMobile ? 'sm' : 'md'} onClick={() => openForm(c)}>
                            <IconEdit size={isMobile ? 16 : 18} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Historique">
                          <ActionIcon variant="light" color="grape" radius="md" size={isMobile ? 'sm' : 'md'} onClick={() => {
                            setSelectedCourrierHistorique(c);
                            setHistoriqueOpened(true);
                          }}>
                            <IconHistory size={isMobile ? 16 : 18} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Instructions">
                          <ActionIcon
                            variant="light"
                            color="grape"
                            radius="md"
                            size={isMobile ? 'sm' : 'md'}
                            onClick={() => {
                              setSelectedCourrierComment(c);
                              setCommentairesOpen(true);
                            }}
                          >
                            <IconMessage size={isMobile ? 16 : 18} />
                          </ActionIcon>
                        </Tooltip>
                        {(userRole === 'directeur' || userRole === 'admin') && (
                          <>
                            <Tooltip label="Affecter">
                              <ActionIcon variant="light" color="green" radius="md" size={isMobile ? 'sm' : 'md'} onClick={() => {
                                setCourrierToAffect(c);
                                setAffectationOpened(true);
                              }}>
                                <IconUserPlus size={isMobile ? 16 : 18} />
                              </ActionIcon>
                            </Tooltip>
                            {c.statut === 'Traité' && (
                              <>
                                <Tooltip label="Valider">
                                  <ActionIcon
                                    variant="light"
                                    color="teal"
                                    radius="md"
                                    size={isMobile ? 'sm' : 'md'}
                                    onClick={() => {
                                      setSelectedCourrier(c);
                                      setValidationModalOpen(true);
                                    }}
                                  >
                                    <IconCheck size={isMobile ? 16 : 18} />
                                  </ActionIcon>
                                </Tooltip>
                                <Tooltip label="Rejeter">
                                  <ActionIcon
                                    variant="light"
                                    color="red"
                                    radius="md"
                                    size={isMobile ? 'sm' : 'md'}
                                    onClick={() => {
                                      setSelectedCourrier(c);
                                      setRejetModalOpen(true);
                                    }}
                                  >
                                    <IconX size={isMobile ? 16 : 18} />
                                  </ActionIcon>
                                </Tooltip>
                              </>
                            )}
                          </>
                        )}
                        {c.piece_jointe_url && (
                          <Tooltip label="Télécharger">
                            <ActionIcon variant="light" color="green" radius="md" size={isMobile ? 'sm' : 'md'} onClick={() => handleDownloadFile(c)}>
                              <IconDownload size={isMobile ? 16 : 18} />
                            </ActionIcon>
                          </Tooltip>
                        )}
                        <Tooltip label="Supprimer">
                          <ActionIcon variant="light" color="red" radius="md" size={isMobile ? 'sm' : 'md'} onClick={() => {
                            setCourrierToDelete(c);
                            setDeleteModalOpened(true);
                          }}>
                            <IconTrash size={isMobile ? 16 : 18} />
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

        {filteredCourriers.length === 0 && (
          <Box ta="center" py={60}>
            <ThemeIcon size={60} radius="xl" color="gray" variant="light" mx="auto"><IconMail size={30} /></ThemeIcon>
            <Title order={3} mt="md" c="dimmed">Aucun courrier trouvé</Title>
            <Text c="dimmed" size="sm" mt="xs">Aucun courrier ne correspond à vos critères de recherche</Text>
            <Button variant="light" mt="md" onClick={() => { setSearch(''); setTypeFilter(null); setUrgenceFilter(null); }}>Réinitialiser les filtres</Button>
          </Box>
        )}

        {totalPages > 1 && (
          <Group justify="center" mt="xl">
            <Pagination total={totalPages} value={currentPage} onChange={setCurrentPage} radius="xl" size={isMobile ? 'sm' : 'md'} />
          </Group>
        )}
      </Card>

      {/* Modal de création/édition */}
      <Modal opened={formOpened} onClose={closeForm} size="600px" fullScreen={isMobile} centered={!isMobile} radius="lg" padding={0} lockScroll={false} styles={{ body: { padding: 0 }, header: { display: 'none' }, content: { maxHeight: '90vh', display: 'flex', flexDirection: 'column' } }}>
        <Box style={{ background: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)', padding: '16px 20px', flexShrink: 0 }}>
          <Group justify="space-between">
            <Group gap="sm">
              <ThemeIcon size="md" radius="xl" variant="white" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                {editingCourrier ? <IconEdit size={18} color="white" /> : <IconMail size={18} color="white" />}
              </ThemeIcon>
              <Text fw={700} size="md" c="white">{editingCourrier ? 'Modifier le courrier' : 'Nouveau courrier'}</Text>
            </Group>
            <ActionIcon variant="subtle" onClick={closeForm} style={{ color: 'white' }}><IconX size={18} /></ActionIcon>
          </Group>
        </Box>
        <Box p="md" style={{ flex: 1, overflowY: 'auto', maxHeight: 'calc(90vh - 80px)' }}>
          <Stack gap="sm">
            <Grid>
              <Grid.Col span={isMobile ? 12 : 6}>
                <Select label="Type" data={[{ value: 'ENT', label: '📥 Entrant' }, { value: 'SOR', label: '📤 Sortant' }]} value={formData.type} onChange={(val) => setFormData({ ...formData, type: val || 'ENT' })} size="sm" />
              </Grid.Col>
              <Grid.Col span={isMobile ? 12 : 6}>
                <Switch label="Confidentiel" checked={formData.confidential} onChange={(e) => setFormData({ ...formData, confidential: e.currentTarget.checked })} size="sm" />
              </Grid.Col>
            </Grid>
            <Grid>
              <Grid.Col span={isMobile ? 12 : 6}>
                <TextInput label="Expéditeur" placeholder="Nom ou service" value={formData.expediteur} onChange={(e) => setFormData({ ...formData, expediteur: e.target.value })} error={formErrors.expediteur} size="sm" />
              </Grid.Col>
              <Grid.Col span={isMobile ? 12 : 6}>
                <TextInput label="Destinataire" placeholder="Nom ou service" value={formData.destinataire} onChange={(e) => setFormData({ ...formData, destinataire: e.target.value })} error={formErrors.destinataire} size="sm" />
              </Grid.Col>
            </Grid>
            <TextInput label="Objet" placeholder="Objet du courrier" value={formData.objet} onChange={(e) => setFormData({ ...formData, objet: e.target.value })} error={formErrors.objet} size="sm" />
            <Select label="Urgence" data={[{ value: 'Critique', label: '🔴 Critique' }, { value: 'Urgente', label: '🟠 Urgente' }, { value: 'Haute', label: '🟡 Haute' }, { value: 'Normale', label: '🔵 Normale' }]} value={formData.urgence} onChange={(val) => setFormData({ ...formData, urgence: val || 'Normale' })} size="sm" />
            <Textarea label="Contenu" placeholder="Contenu du courrier..." value={formData.contenu} onChange={(e) => setFormData({ ...formData, contenu: e.target.value })} minRows={3} autosize size="sm" />
            <FileInput label="Pièce jointe" placeholder="Cliquez pour sélectionner un fichier" value={formData.piece_jointe} onChange={(file) => setFormData({ ...formData, piece_jointe: file })} accept="image/png,image/jpeg,image/jpg,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" leftSection={<IconFileUpload size={16} />} clearable size="sm" description="Formats acceptés: PDF, DOC, DOCX, JPG, PNG" />
            {uploadProgress > 0 && uploadProgress < 100 && <Progress value={uploadProgress} size="sm" color="blue" />}
            <Group justify="flex-end" mt="sm">
              <Button variant="subtle" size="sm" onClick={closeForm}>Annuler</Button>
              <Button size="sm" onClick={handleSubmitForm} loading={formLoading} variant="filled" color="blue">{editingCourrier ? 'Modifier' : 'Créer'}</Button>
            </Group>
          </Stack>
        </Box>
      </Modal>

      {/* Modal de détails */}
      <Modal opened={detailOpened} onClose={() => { setDetailOpened(false); setSelectedCourrier(null); }} size="600px" fullScreen={isMobile} centered={!isMobile} radius="lg" padding={0} lockScroll={false} styles={{ body: { padding: 0 }, header: { display: 'none' }, content: { maxHeight: '85vh', display: 'flex', flexDirection: 'column' } }}>
        {selectedCourrier && (
          <>
            <Box style={{ background: selectedCourrier.confidential ? 'linear-gradient(135deg, #8b0000 0%, #dc143c 100%)' : 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)', padding: '20px 24px', borderRadius: '12px 12px 0 0', flexShrink: 0 }}>
              <Group justify="space-between" align="center" wrap="wrap">
                <Group gap="md" wrap="wrap">
                  <ThemeIcon size="xl" radius="xl" variant="white" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>{selectedCourrier.confidential ? <IconLock size={24} color="white" /> : <IconMail size={24} color="white" />}</ThemeIcon>
                  <Box>
                    <Text size="xs" c="gray.3">{selectedCourrier.numero}</Text>
                    <Text fw={700} size="xl" c="white">{selectedCourrier.objet}</Text>
                  </Box>
                </Group>
                <Badge size="xl" variant="white" color={getUrgenceConfig(selectedCourrier.urgence).color} style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 600, fontSize: 14, padding: '8px 16px' }}>{getUrgenceConfig(selectedCourrier.urgence).label}</Badge>
              </Group>
            </Box>
            <Box p="xl" style={{ maxHeight: 'calc(85vh - 90px)', overflowY: 'auto', scrollbarWidth: 'thin' }}>
              <Stack gap="md">
                <Group justify="space-between" wrap="wrap">
                  <Group wrap="wrap">
                    <Badge size="lg" variant="light" color={selectedCourrier.type === 'ENT' ? 'blue' : 'teal'}>{selectedCourrier.type === 'ENT' ? '📥 Courrier entrant' : '📤 Courrier sortant'}</Badge>
                    <Badge size="lg" variant="dot" color={getStatutConfig(selectedCourrier.statut).color}>{getStatutConfig(selectedCourrier.statut).label}</Badge>
                  </Group>
                  {selectedCourrier.confidential && <Badge size="lg" variant="filled" color="red" leftSection={<IconLock size={14} />}>Confidentiel</Badge>}
                </Group>
                <Divider label={<Group gap="xs"><IconInfoCircle size={16} /><Text fw={600} size="sm">📋 Informations détaillées</Text></Group>} labelPosition="center" />
                <SimpleGrid cols={isMobile ? 1 : 2} spacing="md">
                  <Card withBorder radius="md" p="md" style={{ backgroundColor: '#f8f9fa' }}>
                    <Group gap="xs" mb="xs"><IconUser size={16} color="#1a365d" /><Text size="xs" fw={600} c="blue" tt="uppercase">Expéditeur</Text></Group>
                    <Text fw={500} size="md">{selectedCourrier.expediteur}</Text>
                  </Card>
                  <Card withBorder radius="md" p="md" style={{ backgroundColor: '#f8f9fa' }}>
                    <Group gap="xs" mb="xs"><IconSend size={16} color="#1a365d" /><Text size="xs" fw={600} c="blue" tt="uppercase">Destinataire</Text></Group>
                    <Text fw={500} size="md">{selectedCourrier.destinataire}</Text>
                  </Card>
                  <Card withBorder radius="md" p="md" style={{ backgroundColor: '#f8f9fa' }}>
                    <Group gap="xs" mb="xs"><IconCalendar size={16} color="#1a365d" /><Text size="xs" fw={600} c="blue" tt="uppercase">Date de création</Text></Group>
                    <Text fw={500} size="md">{new Date(selectedCourrier.created_at).toLocaleDateString('fr-FR')}</Text>
                  </Card>
                  <Card withBorder radius="md" p="md" style={{ backgroundColor: '#f8f9fa' }}>
                    <Group gap="xs" mb="xs"><IconClock size={16} color="#1a365d" /><Text size="xs" fw={600} c="blue" tt="uppercase">Statut</Text></Group>
                    <Text fw={500} size="md">{selectedCourrier.statut}</Text>
                  </Card>
                </SimpleGrid>
                {selectedCourrier.piece_jointe_url && (
                  <>
                    <Divider label={<Group gap="xs"><IconPaperclip size={16} /><Text fw={600} size="sm">📎 Pièce jointe</Text></Group>} labelPosition="center" />
                    <Card withBorder radius="md" p="md" style={{ backgroundColor: '#fafafa' }}>
                      <Group justify="space-between" wrap="wrap">
                        <Group gap="xs"><IconFile size={20} color="#1a365d" /><Text size="sm" fw={500}>{selectedCourrier.piece_jointe_url.split('/').pop() || 'Document joint'}</Text></Group>
                        <Button size="xs" variant="light" color="blue" leftSection={<IconDownload size={14} />} onClick={() => handleDownloadFile(selectedCourrier)}>Télécharger</Button>
                      </Group>
                    </Card>
                  </>
                )}
                {selectedCourrier.contenu && (
                  <>
                    <Divider label={<Group gap="xs"><IconFileText size={16} /><Text fw={600} size="sm">📄 Contenu du courrier</Text></Group>} labelPosition="center" />
                    <Card withBorder radius="md" p="md" style={{ backgroundColor: '#fafafa' }}>
                      <Text size="sm" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{selectedCourrier.contenu}</Text>
                    </Card>
                  </>
                )}
                <Divider />
                <Group justify="flex-end" gap="md">
                  <Button variant="light" onClick={() => setDetailOpened(false)} radius="xl" leftSection={<IconEye size={16} />}>Fermer</Button>
                  <Button variant="gradient" gradient={{ from: '#1a365d', to: '#2c5282' }} radius="xl" leftSection={<IconEdit size={16} />} onClick={() => { setDetailOpened(false); openForm(selectedCourrier); }}>Modifier</Button>
                </Group>
              </Stack>
            </Box>
          </>
        )}
      </Modal>

      {/* Modal de suppression */}
      <Modal opened={deleteModalOpened} onClose={() => setDeleteModalOpened(false)} title="Confirmer la suppression" centered radius="lg" padding="xl" fullScreen={isMobile}>
        <Stack align="center">
          <ThemeIcon size={80} radius="xl" color="red" variant="light"><IconTrash size={40} /></ThemeIcon>
          <Title order={3} ta="center">Supprimer ce courrier ?</Title>
          <Text ta="center" c="dimmed">Supprimer <strong>{courrierToDelete?.numero}</strong> ?</Text>
          <Text size="sm" c="red" ta="center">⚠️ Action irréversible</Text>
          <Group mt="md">
            <Button variant="default" onClick={() => setDeleteModalOpened(false)}>Annuler</Button>
            <Button color="red" onClick={handleDelete}>Confirmer</Button>
          </Group>
        </Stack>
      </Modal>

      {/* Modal d'affectation */}
      <AffectationCourrier
        opened={affectationOpened}
        onClose={() => { setAffectationOpened(false); setCourrierToAffect(null); }}
        courrierId={courrierToAffect?.id}
        courrierNumero={courrierToAffect?.numero}
        token={token}
        onAffectationComplete={fetchCourriers}
      />

      {/* Modal d'historique des versions */}
      <HistoriqueVersions
        opened={historiqueOpened}
        onClose={() => { setHistoriqueOpened(false); setSelectedCourrierHistorique(null); }}
        courrierId={selectedCourrierHistorique?.id}
        courrierNumero={selectedCourrierHistorique?.numero}
        token={token}
        onRestore={fetchCourriers}
      />

      {/* Modal des commentaires/instructions */}
      <Modal
        opened={commentairesOpen}
        onClose={() => setCommentairesOpen(false)}
        title={`Instructions - ${selectedCourrierComment?.numero}`}
        size="lg"
        centered
        radius="lg"
      >
        <Commentaires
          courrierId={selectedCourrierComment?.id}
          token={token}
          userRole={userRole}
          userId={userId}
          onInstructionAdded={fetchCourriers}
        />
      </Modal>

      {/* Modal de validation */}
      <Modal
        opened={validationModalOpen}
        onClose={() => { setValidationModalOpen(false); setCommentaire(''); }}
        title="Valider le courrier"
        size="md"
        centered
      >
        <Stack>
          <Text>Confirmez-vous la validation de ce courrier ?</Text>
          <Textarea
            label="Commentaire (optionnel)"
            placeholder="Ajoutez un commentaire..."
            value={commentaire}
            onChange={(e) => setCommentaire(e.currentTarget.value)}
            minRows={2}
          />
          <Group justify="flex-end">
            <Button variant="light" onClick={() => setValidationModalOpen(false)}>Annuler</Button>
            <Button color="teal" onClick={handleValider}>Valider</Button>
          </Group>
        </Stack>
      </Modal>

      {/* Modal de rejet */}
      <Modal
        opened={rejetModalOpen}
        onClose={() => { setRejetModalOpen(false); setMotifRejet(''); }}
        title="Rejeter le courrier"
        size="md"
        centered
      >
        <Stack>
          <Alert color="red" title="⚠️ Attention">
            Le courrier sera retourné à l'agent pour correction.
          </Alert>
          <Textarea
            label="Motif du rejet *"
            placeholder="Expliquez pourquoi le courrier doit être repris..."
            value={motifRejet}
            onChange={(e) => setMotifRejet(e.currentTarget.value)}
            minRows={3}
            required
          />
          <Group justify="flex-end">
            <Button variant="light" onClick={() => setRejetModalOpen(false)}>Annuler</Button>
            <Button color="red" onClick={handleRejeter} disabled={!motifRejet.trim()}>Rejeter</Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
};

export default CourrierList;
