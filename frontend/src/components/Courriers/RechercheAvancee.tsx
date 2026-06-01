import React, { useState, useEffect } from 'react';
import {
  Card,
  Grid,
  TextInput,
  Select,
  Button,
  Group,
  Stack,
  Badge,
  Text,
  Paper,
  Box,
  Loader,
  Center,
  Pagination,
  Table,
  ActionIcon,
  Tooltip,
  Chip,
  Drawer,
  ScrollArea,
} from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useMediaQuery } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import {
  IconSearch,
  IconFilter,
  IconX,
  IconFileText,
  IconCalendar,
  IconUser,
  IconMail,
  IconAlertCircle,
  IconCheck,
  IconClock,
  IconEye,
} from '@tabler/icons-react';
import dayjs from 'dayjs';
import axios from 'axios';
import { error } from 'console';

interface RechercheAvanceeProps {
  token: string;
  onCourrierClick?: (id: number) => void;
}

interface FiltersType {
  q: string;
  type: string;
  statut: string;
  urgence: string;
  confidential: string;
  expediteur: string;
  destinataire: string;
  date_debut: Date | null;
  date_fin: Date | null;
  dossier_id: string;
  assigne_a_id: string;
}

const RechercheAvancee: React.FC<RechercheAvanceeProps> = ({ token, onCourrierClick }) => {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [loading, setLoading] = useState(false);
  const [drawerOpened, setDrawerOpened] = useState(false);
  const [resultats, setResultats] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filtresDisponibles, setFiltresDisponibles] = useState<any>({});
  
  // État des filtres
  const [filters, setFilters] = useState<FiltersType>({
    q: '',
    type: '',
    statut: '',
    urgence: '',
    confidential: '',
    expediteur: '',
    destinataire: '',
    date_debut: null,
    date_fin: null,
    dossier_id: '',
    assigne_a_id: '',
  });

  const [activeFilters, setActiveFilters] = useState<string[]>([]);

  useEffect(() => {
    fetchFiltresDisponibles();
  }, []);

  const fetchFiltresDisponibles = async () => {
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/recherche/filtres', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFiltresDisponibles(response.data);
    } catch (error) {
      console.error('Erreur chargement filtres:', error);
    }
  };

  const rechercher = async (page: number = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', '20');
      
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== '' && value !== null) {
          if (key === 'date_debut' || key === 'date_fin') {
            if (value instanceof Date) {
              params.append(key, dayjs(value).format('YYYY-MM-DD'));
            }
          } else {
            params.append(key, value.toString());
          }
        }
      });
      
      const response = await axios.get(`http://192.168.100.140:5000/api/recherche/courriers?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setResultats(response.data.data);
      setPagination(response.data.pagination);
      
      // Mettre à jour les filtres actifs
      const actifs = Object.entries(filters)
        .filter(([_, v]) => v && v !== '' && v !== null)
        .map(([k, _]) => k);
      setActiveFilters(actifs);
      
      if (response.data.data.length === 0 && page === 1) {
        notifications.show({
          title: 'Aucun résultat',
          message: 'Aucun courrier ne correspond à vos critères',
          color: 'yellow',
        });
      }
    } catch (error: any) {
      console.error('Erreur recherche:', error);
      notifications.show({
        title: 'Erreur',
        message: error.response?.data?.error || 'Impossible d\'effectuer la recherche',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  const resetFilters = () => {
    setFilters({
      q: '',
      type: '',
      statut: '',
      urgence: '',
      confidential: '',
      expediteur: '',
      destinataire: '',
      date_debut: null,
      date_fin: null,
      dossier_id: '',
      assigne_a_id: '',
    });
    setActiveFilters([]);
    rechercher(1);
  };

  const removeFilter = (key: string) => {
    setFilters(prev => ({ ...prev, [key]: '' }));
    setTimeout(() => rechercher(1), 100);
  };

  const getStatutColor = (statut: string) => {
    const colors: any = {
      'Nouveau': 'blue',
      'En attente': 'orange',
      'En cours': 'yellow',
      'Traité': 'green',
      'Validé': 'teal',
    };
    return colors[statut] || 'gray';
  };

  const getUrgenceColor = (urgence: string) => {
    const colors: any = {
      'Critique': 'red',
      'Haute': 'orange',
      'Normale': 'blue',
      'Basse': 'gray',
    };
    return colors[urgence] || 'gray';
  };

  return (
    <Stack gap="md">
      {/* Barre de recherche principale */}
      <Card withBorder shadow="sm" radius="md" p="md">
        <Group grow align="flex-end">
          <TextInput
            placeholder="Rechercher par numéro, objet, contenu, expéditeur..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.currentTarget.value })}
            onKeyPress={(e) => e.key === 'Enter' && rechercher(1)}
            leftSection={<IconSearch size={16} />}
            radius="md"
            size="md"
            label="Recherche"
          />
          <Button
            variant="light"
            leftSection={<IconFilter size={16} />}
            onClick={() => setDrawerOpened(true)}
            size="md"
            radius="md"
          >
            Filtres {activeFilters.length > 0 && `(${activeFilters.length})`}
          </Button>
          <Button
            variant="filled"
            onClick={() => rechercher(1)}
            loading={loading}
            radius="md"
            size="md"
          >
            Rechercher
          </Button>
        </Group>

        {/* Filtres actifs */}
        {activeFilters.length > 0 && (
          <Group gap="xs" mt="md" wrap="wrap">
            {filters.q && (
              <Chip checked={false} onClick={() => removeFilter('q')} size="xs">
                Recherche: {filters.q}
              </Chip>
            )}
            {filters.type && (
              <Chip checked={false} onClick={() => removeFilter('type')} size="xs">
                Type: {filters.type === 'ENT' ? 'Entrant' : 'Sortant'}
              </Chip>
            )}
            {filters.statut && (
              <Chip checked={false} onClick={() => removeFilter('statut')} size="xs">
                Statut: {filters.statut}
              </Chip>
            )}
            {filters.urgence && (
              <Chip checked={false} onClick={() => removeFilter('urgence')} size="xs">
                Urgence: {filters.urgence}
              </Chip>
            )}
            {filters.confidential && (
              <Chip checked={false} onClick={() => removeFilter('confidential')} size="xs">
                {filters.confidential === 'true' ? 'Confidentiel' : 'Non confidentiel'}
              </Chip>
            )}
            {filters.date_debut && filters.date_fin && (
              <Chip checked={false} onClick={() => {
                removeFilter('date_debut');
                removeFilter('date_fin');
              }} size="xs">
                Période: {dayjs(filters.date_debut).format('DD/MM/YYYY')} - {dayjs(filters.date_fin).format('DD/MM/YYYY')}
              </Chip>
            )}
            <Button variant="subtle" size="xs" onClick={resetFilters} color="red">
              Effacer tout
            </Button>
          </Group>
        )}
      </Card>

      {/* Résultats */}
      <Card withBorder shadow="sm" radius="md" p="md">
        <Group justify="space-between" mb="md">
          <Text fw={600} size="sm">
            {pagination.total > 0 ? `${pagination.total} résultat(s) trouvé(s)` : 'Aucun résultat'}
          </Text>
          {pagination.total > 0 && (
            <Text size="xs" c="dimmed">
              Page {pagination.page} / {pagination.totalPages}
            </Text>
          )}
        </Group>

        {loading ? (
          <Center py={60}>
            <Loader size="xl" />
          </Center>
        ) : resultats.length === 0 ? (
          <Center py={60}>
            <Stack align="center">
              <IconSearch size={48} stroke={1} color="gray" />
              <Text c="dimmed">Aucun courrier trouvé</Text>
              <Button variant="subtle" size="xs" onClick={resetFilters}>
                Effacer les filtres
              </Button>
            </Stack>
          </Center>
        ) : (
          <>
            <ScrollArea h={500}>
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>N°</Table.Th>
                    {!isMobile && <Table.Th>Type</Table.Th>}
                    <Table.Th>Objet</Table.Th>
                    {!isMobile && <Table.Th>Expéditeur</Table.Th>}
                    <Table.Th>Statut</Table.Th>
                    <Table.Th>Urgence</Table.Th>
                    <Table.Th>Actions</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {resultats.map((courrier) => (
                    <Table.Tr key={courrier.id}>
                      <Table.Td fw={500}>{courrier.numero}</Table.Td>
                      {!isMobile && (
                        <Table.Td>
                          <Badge size="sm" variant="light" color={courrier.type === 'ENT' ? 'blue' : 'green'}>
                            {courrier.type === 'ENT' ? 'ENT' : 'SOR'}
                          </Badge>
                        </Table.Td>
                      )}
                      <Table.Td>
                        <Text size="sm" lineClamp={2} maw={250}>
                          {courrier.objet}
                        </Text>
                      </Table.Td>
                      {!isMobile && (
                        <Table.Td>
                          <Text size="xs" c="dimmed" lineClamp={1} maw={150}>
                            {courrier.expediteur}
                          </Text>
                        </Table.Td>
                      )}
                      <Table.Td>
                        <Badge color={getStatutColor(courrier.statut)} size="sm" variant="light">
                          {courrier.statut}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Badge color={getUrgenceColor(courrier.urgence)} size="sm" variant="light">
                          {courrier.urgence}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Tooltip label="Voir le détail">
                          <ActionIcon
                            variant="light"
                            color="blue"
                            onClick={() => onCourrierClick?.(courrier.id)}
                          >
                            <IconEye size={16} />
                          </ActionIcon>
                        </Tooltip>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </ScrollArea>

            {pagination.totalPages > 1 && (
              <Group justify="center" mt="md">
                <Pagination
                  total={pagination.totalPages}
                  value={pagination.page}
                  onChange={(page: number) => rechercher(page)}
                  size="sm"
                />
              </Group>
            )}
          </>
        )}
      </Card>

      {/* Drawer des filtres avancés */}
      <Drawer
        opened={drawerOpened}
        onClose={() => setDrawerOpened(false)}
        title="Filtres avancés"
        position="right"
        size={isMobile ? '100%' : 400}
        padding="md"
      >
        <Stack gap="md">
          <Select
            label="Type de courrier"
            placeholder="Tous"
            data={[
              { value: '', label: 'Tous' },
              ...(filtresDisponibles.types || []).map((t: string) => ({
                value: t,
                label: t === 'ENT' ? 'Entrant' : 'Sortant',
              }))
            ]}
            value={filters.type}
            onChange={(val: string | null) => setFilters({ ...filters, type: val || '' })}
          />
          
          <Select
            label="Statut"
            placeholder="Tous"
            data={[
              { value: '', label: 'Tous' },
              ...(filtresDisponibles.statuts || []).map((s: string) => ({ value: s, label: s }))
            ]}
            value={filters.statut}
            onChange={(val: string | null) => setFilters({ ...filters, statut: val || '' })}
          />
          
          <Select
            label="Urgence"
            placeholder="Toutes"
            data={[
              { value: '', label: 'Toutes' },
              ...(filtresDisponibles.urgences || []).map((u: string) => ({ value: u, label: u }))
            ]}
            value={filters.urgence}
            onChange={(val: string | null) => setFilters({ ...filters, urgence: val || '' })}
          />
          
          <Select
            label="Confidentialité"
            placeholder="Tous"
            data={[
              { value: '', label: 'Tous' },
              { value: 'true', label: 'Confidentiel' },
              { value: 'false', label: 'Non confidentiel' },
            ]}
            value={filters.confidential}
            onChange={(val: string | null) => setFilters({ ...filters, confidential: val || '' })}
          />
          
          <DatePickerInput
            type="range"
            label="Période de création"
            placeholder="Sélectionnez une période"
            value={[filters.date_debut, filters.date_fin]}
            onChange={(val: [Date | null, Date | null]) => {
              setFilters({
                ...filters,
                date_debut: val[0],
                date_fin: val[1],
              });
            }}
          />
          
          <Select
            label="Expéditeur"
            placeholder="Tous"
            data={[
              { value: '', label: 'Tous' },
              ...(filtresDisponibles.expediteurs || []).map((e: string) => ({ value: e, label: e }))
            ]}
            value={filters.expediteur}
            onChange={(val: string | null) => setFilters({ ...filters, expediteur: val || '' })}
            searchable
          />
          
          <Select
            label="Destinataire"
            placeholder="Tous"
            data={[
              { value: '', label: 'Tous' },
              ...(filtresDisponibles.destinataires || []).map((d: string) => ({ value: d, label: d }))
            ]}
            value={filters.destinataire}
            onChange={(val: string | null) => setFilters({ ...filters, destinataire: val || '' })}
            searchable
          />

          <Group grow mt="md">
            <Button variant="default" onClick={resetFilters}>
              Réinitialiser
            </Button>
            <Button
              variant="gradient"
              gradient={{ from: '#1a365d', to: '#2c5282' }}
              onClick={() => {
                rechercher(1);
                setDrawerOpened(false);
              }}
            >
              Appliquer les filtres
            </Button>
          </Group>
        </Stack>
      </Drawer>
    </Stack>
  );
};

export default RechercheAvancee;
