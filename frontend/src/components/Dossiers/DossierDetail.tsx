import React, { useState, useEffect } from 'react';
import {
  Modal,
  Card,
  Text,
  Grid,
  Badge,
  Group,
  Divider,
  Stack,
  Paper,
  Box,
  Title,
  ThemeIcon,
  ScrollArea,
  Table,
  Loader,
  Center,
} from '@mantine/core';
import {
  IconFolder,
  IconCalendar,
  IconCategory,
  IconAlertCircle,
  IconFileText,
  IconUser,
  IconClock,
  IconCheck,
  IconMail,
} from '@tabler/icons-react';
import axios from 'axios';

interface DossierDetailProps {
  opened: boolean;
  onClose: () => void;
  dossierId: number | null;
  token: string;
}

const DossierDetail: React.FC<DossierDetailProps> = ({ opened, onClose, dossierId, token }) => {
  const [dossier, setDossier] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [courriers, setCourriers] = useState<any[]>([]);

  useEffect(() => {
    if (dossierId && opened) {
      fetchDossierDetail();
    }
  }, [dossierId, opened]);

  const fetchDossierDetail = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`http://192.168.100.140:5000/api/dossiers/${dossierId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDossier(response.data);
      setCourriers(response.data.courriers || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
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

  const getUrgenceColor = (urgence: string) => {
    switch (urgence) {
      case 'Critique': return 'red';
      case 'Urgente': return 'orange';
      case 'Haute': return 'yellow';
      default: return 'blue';
    }
  };

  if (loading) {
    return (
      <Modal opened={opened} onClose={onClose} title="Détails du dossier" size="xl" centered>
        <Center h={300}>
          <Loader size="xl" />
        </Center>
      </Modal>
    );
  }

  if (!dossier) return null;

  const prioriteConfig = getPrioriteConfig(dossier.priorite);
  const statusConfig = getStatusConfig(dossier.statut);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="xs">
          <IconFolder size={24} color="#1a365d" />
          <Title order={3}>Détails du dossier</Title>
        </Group>
      }
      size="xl"
      centered
      radius="lg"
      padding="xl"
    >
      <Card withBorder shadow="sm" radius="lg">
        {/* En-tête */}
        <Group justify="apart" mb="md">
          <Group>
            <ThemeIcon size="lg" radius="md" color="blue" variant="light">
              <IconFolder size={20} />
            </ThemeIcon>
            <Box>
              <Text size="xs" c="dimmed">{dossier.numero}</Text>
              <Text fw={700} size="xl">{dossier.titre}</Text>
            </Box>
          </Group>
          <Group>
            <Badge color={prioriteConfig.color} size="lg" variant="light">
              {prioriteConfig.label}
            </Badge>
            <Badge color={statusConfig.color} size="lg" variant="dot">
              {statusConfig.label}
            </Badge>
          </Group>
        </Group>

        <Divider my="md" />

        {/* Informations détaillées */}
        <Grid>
          <Grid.Col span={6}>
            <Paper p="md" withBorder radius="md">
              <Group gap="xs" mb="xs">
                <IconCategory size={16} color="gray" />
                <Text size="xs" c="dimmed">Catégorie</Text>
              </Group>
              <Text fw={500}>{dossier.categorie || '-'}</Text>
            </Paper>
          </Grid.Col>
          <Grid.Col span={6}>
            <Paper p="md" withBorder radius="md">
              <Group gap="xs" mb="xs">
                <IconCalendar size={16} color="gray" />
                <Text size="xs" c="dimmed">Date d'échéance</Text>
              </Group>
              <Text fw={500}>
                {dossier.date_echeance ? new Date(dossier.date_echeance).toLocaleDateString('fr-FR') : 'Non définie'}
              </Text>
            </Paper>
          </Grid.Col>
          <Grid.Col span={6}>
            <Paper p="md" withBorder radius="md">
              <Group gap="xs" mb="xs">
                <IconUser size={16} color="gray" />
                <Text size="xs" c="dimmed">Créé par</Text>
              </Group>
              <Text fw={500}>{dossier.agent_prenom} {dossier.agent_nom}</Text>
            </Paper>
          </Grid.Col>
          <Grid.Col span={6}>
            <Paper p="md" withBorder radius="md">
              <Group gap="xs" mb="xs">
                <IconClock size={16} color="gray" />
                <Text size="xs" c="dimmed">Date de création</Text>
              </Group>
              <Text fw={500}>{new Date(dossier.created_at).toLocaleDateString('fr-FR')}</Text>
            </Paper>
          </Grid.Col>
        </Grid>

        {/* Description */}
        {dossier.description && (
          <>
            <Divider my="md" />
            <Paper p="md" withBorder radius="md">
              <Group gap="xs" mb="xs">
                <IconFileText size={16} color="gray" />
                <Text size="xs" c="dimmed">Description</Text>
              </Group>
              <Text style={{ whiteSpace: 'pre-wrap' }}>{dossier.description}</Text>
            </Paper>
          </>
        )}

        {/* Courriers liés */}
        <Divider my="md" label="Courriers liés" labelPosition="center" />
        
        {courriers.length > 0 ? (
          <ScrollArea h={300}>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>N°</Table.Th>
                  <Table.Th>Type</Table.Th>
                  <Table.Th>Objet</Table.Th>
                  <Table.Th>Expéditeur</Table.Th>
                  <Table.Th>Urgence</Table.Th>
                  <Table.Th>Statut</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {courriers.map((c: any) => (
                  <Table.Tr key={c.id}>
                    <Table.Td>
                      <Text fw={500} size="sm">{c.numero}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge variant="light" size="sm">
                        {c.type === 'ENT' ? '📥 Entrant' : '📤 Sortant'}
                      </Badge>
                    </Table.Td>
                    <Table.Td>{c.objet}</Table.Td>
                    <Table.Td>{c.expediteur}</Table.Td>
                    <Table.Td>
                      <Badge color={getUrgenceColor(c.urgence)} size="sm">
                        {c.urgence}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Badge variant="outline" size="sm">{c.statut}</Badge>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        ) : (
          <Box ta="center" py={40}>
            <ThemeIcon size={50} radius="xl" color="gray" variant="light" mx="auto">
              <IconMail size={24} />
            </ThemeIcon>
            <Text ta="center" c="dimmed" mt="md">
              Aucun courrier lié à ce dossier
            </Text>
          </Box>
        )}
      </Card>
    </Modal>
  );
};

export default DossierDetail;
