import React, { useState, useEffect } from 'react';
import {
  Card,
  Title,
  Text,
  Group,
  Stack,
  Table,
  Badge,
  Loader,
  Center,
  Pagination,
  Select,
  Button,
  Paper,
  ThemeIcon,
  Grid,
  Tooltip,
  ActionIcon,
  Modal,
  ScrollArea,
  SimpleGrid,
} from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useMediaQuery } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import {
  IconHistory,
  IconEye,
  IconFilter,
  IconDownload,
  IconRefresh,
  IconUser,
  IconEdit,
  IconTrash,
  IconPlus,
  IconLogin,
  IconLogout,
} from '@tabler/icons-react';
import axios from 'axios';
import dayjs from 'dayjs';

interface AuditLogProps {
  token: string;
}

const AuditLog: React.FC<AuditLogProps> = ({ token }) => {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [stats, setStats] = useState<any>(null);
  
  // Filtres
  const [filters, setFilters] = useState({
    action: '',
    entite: '',
    date_debut: null as Date | null,
    date_fin: null as Date | null,
  });

  useEffect(() => {
    fetchLogs();
    fetchStats();
  }, [currentPage, filters.action, filters.entite, filters.date_debut, filters.date_fin]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('limit', '50');
      if (filters.action) params.append('action', filters.action);
      if (filters.entite) params.append('entite', filters.entite);
      if (filters.date_debut) params.append('date_debut', dayjs(filters.date_debut).format('YYYY-MM-DD'));
      if (filters.date_fin) params.append('date_fin', dayjs(filters.date_fin).format('YYYY-MM-DD'));
      
      const response = await axios.get(`http://192.168.100.140:5000/api/audit/logs?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data && Array.isArray(response.data.data)) {
        setLogs(response.data.data);
        setTotal(response.data.pagination?.total || 0);
        setTotalPages(response.data.pagination?.totalPages || 0);
      } else if (Array.isArray(response.data)) {
        setLogs(response.data);
        setTotal(response.data.length);
        setTotalPages(1);
      } else {
        setLogs([]);
      }
    } catch (error) {
      console.error('Erreur chargement logs:', error);
      notifications.show({
        title: 'Erreur',
        message: 'Impossible de charger les logs d\'audit',
        color: 'red',
      });
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/audit/stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (error) {
      console.error('Erreur chargement stats:', error);
    }
  };

  const exportLogs = async (format: 'json' | 'csv') => {
    try {
      const params = new URLSearchParams();
      params.append('format', format);
      if (filters.date_debut) params.append('date_debut', dayjs(filters.date_debut).format('YYYY-MM-DD'));
      if (filters.date_fin) params.append('date_fin', dayjs(filters.date_fin).format('YYYY-MM-DD'));
      
      const response = await axios.get(`http://192.168.100.140:5000/api/audit/export?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: format === 'csv' ? 'blob' : 'json'
      });
      
      if (format === 'csv') {
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `audit_logs_${dayjs().format('YYYY-MM-DD')}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        const dataStr = JSON.stringify(response.data, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `audit_logs_${dayjs().format('YYYY-MM-DD')}.json`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
      
      notifications.show({
        title: 'Succès',
        message: `Export ${format.toUpperCase()} effectué`,
        color: 'green',
      });
    } catch (error) {
      notifications.show({
        title: 'Erreur',
        message: 'Erreur lors de l\'export',
        color: 'red',
      });
    }
  };

  const getActionIcon = (action: string) => {
    switch(action) {
      case 'CREATE': return <IconPlus size={14} color="#10b981" />;
      case 'UPDATE': return <IconEdit size={14} color="#3b82f6" />;
      case 'DELETE': return <IconTrash size={14} color="#ef4444" />;
      case 'LOGIN': return <IconLogin size={14} color="#06b6d4" />;
      case 'LOGOUT': return <IconLogout size={14} color="#f59e0b" />;
      default: return <IconHistory size={14} color="#6b7280" />;
    }
  };

  const getActionColor = (action: string) => {
    switch(action) {
      case 'CREATE': return 'green';
      case 'UPDATE': return 'blue';
      case 'DELETE': return 'red';
      case 'LOGIN': return 'cyan';
      case 'LOGOUT': return 'yellow';
      default: return 'gray';
    }
  };

  const resetFilters = () => {
    setFilters({
      action: '',
      entite: '',
      date_debut: null,
      date_fin: null,
    });
    setCurrentPage(1);
  };

  return (
    <Stack gap="md">
      {/* En-tête */}
      <Group justify="space-between" wrap="wrap">
        <div>
          <Title order={2}>📋 Journal d'audit</Title>
          <Text c="dimmed" size="sm">Traçabilité complète des actions utilisateurs</Text>
        </div>
        <Group>
          <Tooltip label="Exporter JSON">
            <ActionIcon variant="light" color="blue" onClick={() => exportLogs('json')}>
              <IconDownload size={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Exporter CSV">
            <ActionIcon variant="light" color="green" onClick={() => exportLogs('csv')}>
              <IconDownload size={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Actualiser">
            <ActionIcon variant="light" onClick={() => { fetchLogs(); fetchStats(); }}>
              <IconRefresh size={18} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>

      {/* Statistiques */}
      {stats && (
        <SimpleGrid cols={{ base: 2, sm: 4, md: 6 }} spacing="sm">
          <Card withBorder p="xs" radius="md">
            <Text size="xs" c="dimmed">Total actions</Text>
            <Text fw={700} size="xl">{stats.stats?.total_actions || 0}</Text>
          </Card>
          <Card withBorder p="xs" radius="md">
            <Text size="xs" c="dimmed">Utilisateurs actifs</Text>
            <Text fw={700} size="xl">{stats.stats?.utilisateurs_actifs || 0}</Text>
          </Card>
          <Card withBorder p="xs" radius="md">
            <Text size="xs" c="dimmed">Créations</Text>
            <Text fw={700} size="xl" c="green">{stats.stats?.creations || 0}</Text>
          </Card>
          <Card withBorder p="xs" radius="md">
            <Text size="xs" c="dimmed">Modifications</Text>
            <Text fw={700} size="xl" c="blue">{stats.stats?.modifications || 0}</Text>
          </Card>
          <Card withBorder p="xs" radius="md">
            <Text size="xs" c="dimmed">Suppressions</Text>
            <Text fw={700} size="xl" c="red">{stats.stats?.suppressions || 0}</Text>
          </Card>
          <Card withBorder p="xs" radius="md">
            <Text size="xs" c="dimmed">Aujourd'hui</Text>
            <Text fw={700} size="xl">{stats.stats?.aujourdhui || 0}</Text>
          </Card>
        </SimpleGrid>
      )}

      {/* Filtres */}
      <Card withBorder p="md" radius="md">
        <Group justify="space-between" mb="md">
          <Group gap="xs">
            <IconFilter size={18} />
            <Text fw={600}>Filtres</Text>
          </Group>
          <Button variant="subtle" size="xs" onClick={resetFilters}>
            Réinitialiser
          </Button>
        </Group>
        <Grid>
          <Grid.Col span={isMobile ? 12 : 3}>
            <Select
              label="Action"
              placeholder="Toutes"
              data={[
                { value: '', label: 'Toutes' },
                { value: 'CREATE', label: 'Création' },
                { value: 'UPDATE', label: 'Modification' },
                { value: 'DELETE', label: 'Suppression' },
                { value: 'LOGIN', label: 'Connexion' },
                { value: 'LOGOUT', label: 'Déconnexion' },
              ]}
              value={filters.action}
              onChange={(val: string | null) => setFilters({ ...filters, action: val || '' })}
              clearable
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 12 : 3}>
            <Select
              label="Entité"
              placeholder="Toutes"
              data={[
                { value: '', label: 'Toutes' },
                { value: 'courrier', label: 'Courriers' },
                { value: 'dossier', label: 'Dossiers' },
                { value: 'utilisateur', label: 'Utilisateurs' },
                { value: 'rendez_vous', label: 'Rendez-vous' },
              ]}
              value={filters.entite}
              onChange={(val: string | null) => setFilters({ ...filters, entite: val || '' })}
              clearable
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 12 : 3}>
            <DatePickerInput
              label="Date début"
              placeholder="Sélectionner"
              value={filters.date_debut}
              onChange={(val: Date | null) => setFilters({ ...filters, date_debut: val })}
              clearable
            />
          </Grid.Col>
          <Grid.Col span={isMobile ? 12 : 3}>
            <DatePickerInput
              label="Date fin"
              placeholder="Sélectionner"
              value={filters.date_fin}
              onChange={(val: Date | null) => setFilters({ ...filters, date_fin: val })}
              clearable
            />
          </Grid.Col>
        </Grid>
      </Card>

      {/* Tableau des logs */}
      <Card withBorder p="md" radius="md">
        <Group justify="space-between" mb="md">
          <Text fw={600}>{total} action(s) trouvée(s)</Text>
        </Group>

        {loading ? (
          <Center py={60}><Loader size="xl" /></Center>
        ) : logs.length === 0 ? (
          <Center py={60}>
            <Stack align="center">
              <IconHistory size={48} stroke={1} color="gray" />
              <Text c="dimmed">Aucun log d'audit trouvé</Text>
            </Stack>
          </Center>
        ) : (
          <>
            <ScrollArea h={500}>
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Date</Table.Th>
                    <Table.Th>Utilisateur</Table.Th>
                    <Table.Th>Action</Table.Th>
                    <Table.Th>Entité</Table.Th>
                    <Table.Th>IP</Table.Th>
                    <Table.Th></Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {logs.map((log) => (
                    <Table.Tr key={log.id}>
                      <Table.Td>
                        <Tooltip label={new Date(log.timestamp).toLocaleString('fr-FR')}>
                          <Text size="sm">
                            {dayjs(log.timestamp).format('DD/MM/YYYY HH:mm')}
                          </Text>
                        </Tooltip>
                      </Table.Td>
                      <Table.Td>
                        <Group gap="xs">
                          <IconUser size={14} color="gray" />
                          <Text size="sm">
                            {log.prenom || ''} {log.nom || ''}
                          </Text>
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        <Badge color={getActionColor(log.action)} variant="light" size="sm">
                          <Group gap={4}>
                            {getActionIcon(log.action)}
                            <Text size="xs">{log.action}</Text>
                          </Group>
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Badge size="xs" variant="light">
                          {log.entite || '-'}
                          {log.entite_id && ` #${log.entite_id}`}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Text size="xs" c="dimmed">{log.ip_address || '-'}</Text>
                      </Table.Td>
                      <Table.Td>
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          onClick={() => {
                            setSelectedLog(log);
                            setModalOpen(true);
                          }}
                        >
                          <IconEye size={16} />
                        </ActionIcon>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </ScrollArea>

            {totalPages > 1 && (
              <Group justify="center" mt="md">
                <Pagination
                  total={totalPages}
                  value={currentPage}
                  onChange={setCurrentPage}
                  size="sm"
                />
              </Group>
            )}
          </>
        )}
      </Card>

      {/* Modal détails */}
      <Modal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Détails de l'action"
        size="lg"
      >
        {selectedLog && (
          <Stack gap="md">
            <Group justify="apart">
              <Text fw={600}>ID: {selectedLog.id}</Text>
              <Badge color={getActionColor(selectedLog.action)}>
                {selectedLog.action}
              </Badge>
            </Group>
            
            <Grid>
              <Grid.Col span={6}>
                <Text size="xs" c="dimmed">Utilisateur</Text>
                <Text size="sm">{selectedLog.prenom || ''} {selectedLog.nom || ''}</Text>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="xs" c="dimmed">Rôle</Text>
                <Text size="sm">{selectedLog.role || '-'}</Text>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="xs" c="dimmed">IP Address</Text>
                <Text size="sm">{selectedLog.ip_address || '-'}</Text>
              </Grid.Col>
              <Grid.Col span={6}>
                <Text size="xs" c="dimmed">Date</Text>
                <Text size="sm">{new Date(selectedLog.timestamp).toLocaleString('fr-FR')}</Text>
              </Grid.Col>
              <Grid.Col span={12}>
                <Text size="xs" c="dimmed">Description</Text>
                <Paper withBorder p="xs" radius="sm">
                  <Text size="xs">{selectedLog.description || '-'}</Text>
                </Paper>
              </Grid.Col>
              {selectedLog.details && (
                <Grid.Col span={12}>
                  <Text size="xs" c="dimmed">Détails</Text>
                  <Paper withBorder p="xs" radius="sm">
                    <Text size="xs">{selectedLog.details}</Text>
                  </Paper>
                </Grid.Col>
              )}
            </Grid>
          </Stack>
        )}
      </Modal>
    </Stack>
  );
};

export default AuditLog;
