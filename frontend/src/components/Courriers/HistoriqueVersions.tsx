import React, { useState, useEffect } from 'react';
import {
  Modal,
  Timeline,
  Text,
  Group,
  Badge,
  Button,
  Stack,
  Paper,
  Code,
  ScrollArea,
  Alert,
  Loader,
  Center,
  Divider,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconHistory,
  IconRestore,
  IconGitBranch,
  IconCalendar,
  IconUser,
  IconMessage,
  IconGitCompare,
} from '@tabler/icons-react';
import axios from 'axios';

interface HistoriqueVersionsProps {
  opened: boolean;
  onClose: () => void;
  courrierId: number;
  courrierNumero: string;
  token: string;
  onRestore?: () => void;
}

const HistoriqueVersions: React.FC<HistoriqueVersionsProps> = ({
  opened,
  onClose,
  courrierId,
  courrierNumero,
  token,
  onRestore,
}) => {
  const [loading, setLoading] = useState(true);
  const [versions, setVersions] = useState<any[]>([]);
  const [restoring, setRestoring] = useState<number | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [selectedVersions, setSelectedVersions] = useState<number[]>([]);

  useEffect(() => {
    if (opened) {
      fetchVersions();
    }
  }, [opened, courrierId]);

  const fetchVersions = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `http://192.168.100.140:5000/api/courriers/${courrierId}/versions`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setVersions(response.data);
    } catch (error) {
      notifications.show({
        title: 'Erreur',
        message: 'Impossible de charger l\'historique',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (versionNumber: number) => {
    setRestoring(versionNumber);
    try {
      await axios.post(
        `http://192.168.100.140:5000/api/courriers/${courrierId}/restaurer/${versionNumber}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      notifications.show({
        title: 'Succès',
        message: `Courrier restauré à la version ${versionNumber}`,
        color: 'green',
      });
      
      onRestore?.();
      onClose();
    } catch (error: any) {
      notifications.show({
        title: 'Erreur',
        message: error.response?.data?.error || 'Erreur lors de la restauration',
        color: 'red',
      });
    } finally {
      setRestoring(null);
    }
  };

  const toggleVersionSelection = (versionNumber: number) => {
    if (selectedVersions.includes(versionNumber)) {
      setSelectedVersions(selectedVersions.filter(v => v !== versionNumber));
    } else {
      if (selectedVersions.length < 2) {
        setSelectedVersions([...selectedVersions, versionNumber]);
      }
    }
  };

  const clearSelection = () => {
    setSelectedVersions([]);
    setCompareMode(false);
  };

  const getActionColor = (commentaire: string) => {
    if (commentaire?.includes('Restauré')) return 'blue';
    if (commentaire?.includes('Création')) return 'green';
    if (commentaire?.includes('Sauvegarde auto')) return 'yellow';
    return 'gray';
  };

  return (
    <Modal
      opened={opened}
      onClose={() => {
        onClose();
        clearSelection();
      }}
      title={
        <Group gap="xs">
          <IconHistory size={20} />
          <Text fw={600}>Historique des versions</Text>
          <Badge size="lg" variant="light" color="blue">
            {courrierNumero}
          </Badge>
        </Group>
      }
      size="xl"
      centered
    >
      {loading ? (
        <Center h={300}>
          <Loader size="xl" />
        </Center>
      ) : versions.length === 0 ? (
        <Center h={300}>
          <Stack align="center">
            <IconHistory size={48} stroke={1} color="gray" />
            <Text c="dimmed">Aucun historique disponible</Text>
            <Text size="xs" c="dimmed">
              Les modifications seront automatiquement sauvegardées
            </Text>
          </Stack>
        </Center>
      ) : (
        <>
          {compareMode && selectedVersions.length === 2 && (
            <Alert
              icon={<IconGitCompare size={16} />}
              color="blue"
              mb="md"
              withCloseButton
              onClose={clearSelection}
            >
              Mode comparaison activé - Sélectionnez deux versions pour comparer
            </Alert>
          )}

          <ScrollArea h={500}>
            <Timeline active={versions.length - 1} bulletSize={24} lineWidth={2}>
              {versions.map((version, index) => (
                <Timeline.Item
                  key={version.id}
                  bullet={<IconGitBranch size={12} />}
                  color={getActionColor(version.commentaire)}
                >
                  <Paper p="md" radius="md" withBorder>
                    <Group justify="apart" mb="xs">
                      <Group gap="xs">
                        <Badge size="lg" color={getActionColor(version.commentaire)}>
                          Version {version.version_number}
                        </Badge>
                        {index === 0 && (
                          <Badge size="sm" color="green" variant="light">
                            Dernière
                          </Badge>
                        )}
                        {version.version_number === 1 && (
                          <Badge size="sm" color="blue" variant="light">
                            Originale
                          </Badge>
                        )}
                      </Group>
                      <Group gap="xs">
                        {!compareMode && (
                          <Button
                            size="xs"
                            variant="subtle"
                            color="blue"
                            leftSection={<IconGitCompare size={14} />}
                            onClick={() => {
                              setCompareMode(true);
                              toggleVersionSelection(version.version_number);
                            }}
                          >
                            Comparer
                          </Button>
                        )}
                        {compareMode && (
                          <Button
                            size="xs"
                            variant={selectedVersions.includes(version.version_number) ? 'filled' : 'outline'}
                            color="blue"
                            onClick={() => toggleVersionSelection(version.version_number)}
                            disabled={selectedVersions.length === 2 && !selectedVersions.includes(version.version_number)}
                          >
                            {selectedVersions.includes(version.version_number) ? 'Sélectionné' : 'Sélectionner'}
                          </Button>
                        )}
                        <Button
                          size="xs"
                          variant="subtle"
                          color="orange"
                          leftSection={<IconRestore size={14} />}
                          onClick={() => handleRestore(version.version_number)}
                          loading={restoring === version.version_number}
                        >
                          Restaurer
                        </Button>
                      </Group>
                    </Group>

                    <Stack gap="xs" mt="md">
                      <Group gap="md">
                        <Group gap="xs">
                          <IconCalendar size={14} color="gray" />
                          <Text size="xs" c="dimmed">
                            {new Date(version.created_at).toLocaleString('fr-FR')}
                          </Text>
                        </Group>
                        <Group gap="xs">
                          <IconUser size={14} color="gray" />
                          <Text size="xs" c="dimmed">
                            {version.modified_by_prenom} {version.modified_by_nom}
                          </Text>
                        </Group>
                      </Group>
                      
                      {version.commentaire && (
                        <Group gap="xs" align="flex-start">
                          <IconMessage size={14} color="gray" />
                          <Text size="sm" fs="italic">
                            {version.commentaire}
                          </Text>
                        </Group>
                      )}

                      {/* Aperçu des modifications */}
                      <Paper p="xs" radius="sm" bg="gray.0">
                        <Text size="xs" fw={500}>Objet:</Text>
                        <Text size="xs" lineClamp={2}>
                          {version.donnees?.objet || 'Sans objet'}
                        </Text>
                      </Paper>
                    </Stack>
                  </Paper>
                </Timeline.Item>
              ))}
            </Timeline>
          </ScrollArea>

          <Divider my="md" />

          <Alert color="blue" variant="light" icon={<IconHistory size={16} />}>
            <Text size="xs">
              Les modifications importantes sont automatiquement sauvegardées.
              Vous pouvez restaurer n'importe quelle version antérieure.
            </Text>
          </Alert>
        </>
      )}
    </Modal>
  );
};

export default HistoriqueVersions;
