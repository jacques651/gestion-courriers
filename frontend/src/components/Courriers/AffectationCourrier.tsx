import React, { useState, useEffect } from 'react';
import {
  Modal,
  Select,
  Textarea,
  Button,
  Group,
  Stack,
  Text,
  Avatar,
  Alert,
  Loader,
} from '@mantine/core';
import { IconUserCheck, IconSend } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';

interface AffectationCourrierProps {
  opened: boolean;
  onClose: () => void;
  courrierId: number;
  courrierNumero: string;
  token: string;
  onAffectationComplete: () => void;
}

interface User {
  id: number;
  nom: string;
  prenom: string;
  role: string;
  email?: string;
}

const AffectationCourrier: React.FC<AffectationCourrierProps> = ({
  opened,
  onClose,
  courrierId,
  courrierNumero,
  token,
  onAffectationComplete,
}) => {
  const [agents, setAgents] = useState<User[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (opened) {
      fetchAgents();
    }
  }, [opened]);

  const fetchAgents = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Filtrer pour n'avoir que les agents (et secrétaires)
      const agentsList = response.data.filter(
        (u: User) => u.role === 'agent' || u.role === 'secretaire'
      );
      setAgents(agentsList);
    } catch (error) {
      notifications.show({
        title: 'Erreur',
        message: 'Impossible de charger la liste des agents',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedAgent) {
      notifications.show({
        title: 'Erreur',
        message: 'Veuillez sélectionner un agent',
        color: 'red',
      });
      return;
    }

    setSubmitting(true);
    try {
      await axios.put(`http://192.168.100.140:5000/api/courriers/${courrierId}/affecter`, {
        assigne_a_id: parseInt(selectedAgent),
        instruction: instruction,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      notifications.show({
        title: 'Succès',
        message: `Courrier ${courrierNumero} affecté avec succès`,
        color: 'green',
      });

      onAffectationComplete();
      onClose();
    } catch (error: any) {
      notifications.show({
        title: 'Erreur',
        message: error.response?.data?.error || 'Impossible d\'affecter le courrier',
        color: 'red',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getAgentAvatar = (agent: User) => {
    return `${agent.prenom?.charAt(0)}${agent.nom?.charAt(0)}`;
  };

  const getSelectedAgent = (): User | undefined => {
    return agents.find(a => String(a.id) === selectedAgent);
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`Affecter le courrier ${courrierNumero}`}
      size="md"
      centered
      radius="lg"
    >
      <Stack gap="md">
        <Alert color="blue" icon={<IconUserCheck size={16} />}>
          Sélectionnez l'agent qui va traiter ce courrier. Une notification lui sera envoyée.
        </Alert>

        {loading ? (
          <Loader mx="auto" />
        ) : (
          <>
            <Select
              label="Choisir un agent"
              placeholder="Sélectionnez un agent"
              data={agents.map(agent => ({
                value: String(agent.id),
                label: `${agent.prenom} ${agent.nom} (${agent.role === 'secretaire' ? 'Secrétaire' : 'Agent'})`,
              }))}
              value={selectedAgent}
              onChange={setSelectedAgent}
              required
              searchable
            />

            {selectedAgent && (
              <Alert color="green" variant="light" p="xs">
                <Group gap="sm">
                  <Avatar size="sm" color="blue" radius="xl">
                    {getAgentAvatar(getSelectedAgent()!)}
                  </Avatar>
                  <Text size="sm">
                    {getSelectedAgent()?.prenom} {getSelectedAgent()?.nom}
                  </Text>
                </Group>
              </Alert>
            )}

            <Textarea
              label="Instructions (optionnel)"
              placeholder="Ajoutez des instructions pour l'agent..."
              value={instruction}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => 
                setInstruction(e.currentTarget.value)
              }
              minRows={3}
            />

            <Group justify="flex-end" mt="md">
              <Button variant="light" onClick={onClose}>
                Annuler
              </Button>
              <Button
                onClick={handleSubmit}
                loading={submitting}
                variant="gradient"
                gradient={{ from: '#1a365d', to: '#2c5282' }}
                leftSection={<IconSend size={16} />}
              >
                Affecter
              </Button>
            </Group>
          </>
        )}
      </Stack>
    </Modal>
  );
};

export default AffectationCourrier;
