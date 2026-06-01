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
  ScrollArea,
  Avatar,
  Button,
  Textarea,
  Tooltip,
  Alert,
  Loader,
  Center,
  ActionIcon,
} from '@mantine/core';
import {
  IconLock,
  IconLockOpen,
  IconCalendar,
  IconUser,
  IconMessage,
  IconSend,
  IconEye,
  IconCheck,
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconDownload,
  IconEdit,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';

interface Commentaire {
  id: number;
  message: string;
  type: string;
  nom: string;
  prenom: string;
  role: string;
  created_at: string;
  destinataire_nom?: string;
  destinataire_prenom?: string;
  destinataire_id?: number;  // AJOUTER CETTE LIGNE
  est_lu: boolean;
}

interface CourrierDetailProps {
  opened: boolean;
  onClose: () => void;
  courrier: any;
  token: string;
  userRole?: string;
  userId?: number;
  onRefresh?: () => void;
}

const CourrierDetail: React.FC<CourrierDetailProps> = ({ 
  opened, 
  onClose, 
  courrier, 
  token,
  userRole = 'agent',
  userId = 1,
  onRefresh 
}) => {
  const [commentaires, setCommentaires] = useState<Commentaire[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [destinataireId, setDestinataireId] = useState<number | null>(null);
  const [type, setType] = useState<'commentaire' | 'instruction'>('commentaire');
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [commentLoading, setCommentLoading] = useState(false);

  useEffect(() => {
    if (opened && courrier) {
      fetchCommentaires();
      fetchUsers();
    }
  }, [opened, courrier]);

  const fetchCommentaires = async () => {
    if (!courrier) return;
    try {
      const response = await axios.get(`http://192.168.100.140:5000/api/courriers/${courrier.id}/commentaires`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCommentaires(response.data);
    } catch (error) {
      console.error('Erreur chargement commentaires:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get('http://192.168.100.140:5000/api/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error) {
      console.error('Erreur chargement utilisateurs:', error);
    }
  };

  const handleSubmitComment = async () => {
    if (!newMessage.trim()) return;
    
    setCommentLoading(true);
    try {
      await axios.post(`http://192.168.100.140:5000/api/courriers/${courrier.id}/commentaires`, {
        message: newMessage,
        type: type,
        destinataire_id: destinataireId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setNewMessage('');
      setDestinataireId(null);
      fetchCommentaires();
      
      notifications.show({
        title: 'Succès',
        message: type === 'instruction' ? 'Instruction envoyée' : 'Commentaire ajouté',
        color: 'green',
      });
    } catch (error) {
      notifications.show({
        title: 'Erreur',
        message: 'Impossible d\'ajouter le commentaire',
        color: 'red',
      });
    } finally {
      setCommentLoading(false);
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
      case 'Clôturé': return 'blue';
      case 'En cours': return 'yellow';
      default: return 'gray';
    }
  };

  const getRoleLabel = (role: string) => {
    switch(role) {
      case 'directeur': return 'Directeur';
      case 'admin': return 'Administrateur';
      case 'secretaire': return 'Secrétaire';
      default: return 'Agent';
    }
  };

  const getRoleColor = (role: string) => {
    switch(role) {
      case 'directeur': return 'red';
      case 'admin': return 'violet';
      case 'secretaire': return 'blue';
      default: return 'gray';
    }
  };

  if (!courrier) return null;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Détails du courrier"
      size="xl"
      centered
      radius="lg"
      padding="xl"
    >
      <ScrollArea h="calc(90vh - 100px)" type="auto">
        <Stack gap="md">
          {/* En-tête */}
          <Card withBorder radius="md" p="md">
            <Group justify="apart" mb="md">
              <Group>
                <Text fw={700} size="xl">{courrier.numero}</Text>
                {courrier.confidential ? (
                  <Badge color="red" leftSection={<IconLock size={12} />}>Confidentiel</Badge>
                ) : (
                  <Badge color="green" leftSection={<IconLockOpen size={12} />}>Ordinaire</Badge>
                )}
              </Group>
              <Group>
                <Badge color={getUrgencyColor(courrier.urgence)} size="lg">
                  {courrier.urgence}
                </Badge>
                <Badge color={getStatusColor(courrier.statut)} variant="light" size="lg">
                  {courrier.statut}
                </Badge>
              </Group>
            </Group>

            <Divider my="sm" />

            <Grid>
              <Grid.Col span={6}>
                <Paper p="sm" withBorder radius="md">
                  <Text size="xs" c="dimmed">Type</Text>
                  <Text fw={500}>{courrier.type === 'ENT' ? '📥 Entrant' : '📤 Sortant'}</Text>
                </Paper>
              </Grid.Col>
              <Grid.Col span={6}>
                <Paper p="sm" withBorder radius="md">
                  <Text size="xs" c="dimmed">Date de création</Text>
                  <Group gap="xs">
                    <IconCalendar size={14} />
                    <Text>{new Date(courrier.created_at).toLocaleDateString('fr-FR')}</Text>
                  </Group>
                </Paper>
              </Grid.Col>
              <Grid.Col span={6}>
                <Paper p="sm" withBorder radius="md">
                  <Text size="xs" c="dimmed">Expéditeur</Text>
                  <Text fw={500}>{courrier.expediteur}</Text>
                </Paper>
              </Grid.Col>
              <Grid.Col span={6}>
                <Paper p="sm" withBorder radius="md">
                  <Text size="xs" c="dimmed">Destinataire</Text>
                  <Text fw={500}>{courrier.destinataire}</Text>
                </Paper>
              </Grid.Col>
            </Grid>

            <Paper p="sm" withBorder radius="md" mt="md">
              <Text size="xs" c="dimmed">Objet</Text>
              <Text fw={500} size="lg">{courrier.objet}</Text>
            </Paper>

            {courrier.contenu && (
              <Paper p="sm" withBorder radius="md" mt="md">
                <Text size="xs" c="dimmed">Contenu</Text>
                <Text style={{ whiteSpace: 'pre-wrap' }}>{courrier.contenu}</Text>
              </Paper>
            )}

            {courrier.agent_nom && (
              <Paper p="sm" withBorder radius="md" mt="md">
                <Text size="xs" c="dimmed">Créé par</Text>
                <Group gap="xs">
                  <IconUser size={14} />
                  <Text>{courrier.agent_prenom} {courrier.agent_nom}</Text>
                </Group>
              </Paper>
            )}
          </Card>

          {/* Section Commentaires et Instructions */}
          <Card withBorder radius="md" p="md">
            <Group justify="space-between" mb="md">
              <Group gap="xs">
                <IconMessage size={20} />
                <Text fw={600}>Commentaires et instructions</Text>
              </Group>
              <Badge size="sm" variant="light" color="blue">
                {commentaires.filter(c => c.type === 'instruction').length} instruction(s)
              </Badge>
            </Group>

            <Divider mb="md" />

            {/* Formulaire d'ajout */}
            <Card withBorder radius="md" p="md" mb="md" bg="gray.0">
              <Group gap="md" mb="sm">
                <Badge 
                  color={type === 'instruction' ? 'red' : 'blue'} 
                  size="lg"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setType(type === 'instruction' ? 'commentaire' : 'instruction')}
                >
                  {type === 'instruction' ? '📋 Instruction' : '💬 Commentaire'}
                </Badge>
                {type === 'instruction' && (userRole === 'directeur' || userRole === 'admin') && (
                  <select 
                    style={{ 
                      padding: '6px 12px', 
                      borderRadius: '8px', 
                      border: '1px solid #ddd',
                      fontSize: '14px',
                      flex: 1
                    }}
                    value={destinataireId || ''}
                    onChange={(e) => setDestinataireId(Number(e.target.value) || null)}
                  >
                    <option value="">👥 À qui s'adresse cette instruction ?</option>
                    {users.filter(u => u.id !== userId).map(u => (
                      <option key={u.id} value={u.id}>
                        {u.prenom} {u.nom} ({getRoleLabel(u.role)})
                      </option>
                    ))}
                  </select>
                )}
              </Group>
              
              <Textarea
                placeholder={type === 'instruction' 
                  ? "📝 Rédigez votre instruction (ex: Merci de traiter ce dossier en priorité avant le 15/06/2026...)" 
                  : "💬 Ajouter un commentaire..."}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                minRows={2}
                autosize
              />
              
              <Group justify="flex-end" mt="sm">
                <Button 
                  onClick={handleSubmitComment} 
                  loading={commentLoading}
                  variant={type === 'instruction' ? 'gradient' : 'light'}
                  gradient={{ from: 'red', to: 'orange' }}
                  leftSection={<IconSend size={16} />}
                >
                  {type === 'instruction' ? 'Envoyer l\'instruction' : 'Commenter'}
                </Button>
              </Group>
            </Card>

            {/* Liste des commentaires */}
            <ScrollArea h={400}>
              <Stack gap="sm">
                {commentaires.length === 0 ? (
                  <Text ta="center" c="dimmed" py={40}>
                    💬 Aucun commentaire ou instruction pour le moment
                  </Text>
                ) : (
                  commentaires.map((com) => (
                    <Paper 
                      key={com.id} 
                      withBorder 
                      p="md" 
                      radius="md" 
                      style={{
                        backgroundColor: com.type === 'instruction' ? '#fff5f5' : 'white',
                        borderLeft: com.type === 'instruction' ? '4px solid #ef4444' : 'none',
                      }}
                    >
                      <Group justify="space-between" mb="xs">
                        <Group gap="xs">
                          <Avatar size="sm" color={getRoleColor(com.role)} radius="xl">
                            {com.prenom?.charAt(0)}{com.nom?.charAt(0)}
                          </Avatar>
                          <Text fw={600} size="sm">{com.prenom} {com.nom}</Text>
                          <Badge size="xs" color={getRoleColor(com.role)}>
                            {getRoleLabel(com.role)}
                          </Badge>
                          {com.type === 'instruction' && (
                            <Badge size="xs" color="red" variant="light">📋 Instruction</Badge>
                          )}
                          {com.destinataire_nom && (
                            <Badge size="xs" color="green" variant="light">
                              → Pour: {com.destinataire_prenom} {com.destinataire_nom}
                            </Badge>
                          )}
                        </Group>
                        <Text size="xs" c="dimmed">
                          {new Date(com.created_at).toLocaleString('fr-FR')}
                        </Text>
                      </Group>
                      
                      <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>{com.message}</Text>
                      
                      {!com.est_lu && com.destinataire_id === userId && (
                        <Alert color="blue" mt="sm" p="xs" icon={<IconEye size={14} />}>
                          📌 Nouvelle instruction à lire
                        </Alert>
                      )}
                    </Paper>
                  ))
                )}
              </Stack>
            </ScrollArea>
          </Card>

          {/* Actions */}
          <Group justify="flex-end" gap="sm">
            <Button variant="light" onClick={onClose} leftSection={<IconArrowLeft size={16} />}>
              Fermer
            </Button>
            {(userRole === 'directeur' || userRole === 'admin') && (
              <Button 
                variant="gradient" 
                gradient={{ from: '#1a365d', to: '#2c5282' }}
                leftSection={<IconEdit size={16} />}
                onClick={() => {
                  onClose();
                  if (onRefresh) onRefresh();
                }}
              >
                Modifier
              </Button>
            )}
          </Group>
        </Stack>
      </ScrollArea>
    </Modal>
  );
};

export default CourrierDetail;
