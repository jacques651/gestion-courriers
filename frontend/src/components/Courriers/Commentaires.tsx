import React, { useState, useEffect } from 'react';
import {
  Card,
  Text,
  Group,
  Stack,
  Textarea,
  Button,
  Avatar,
  Badge,
  Divider,
  Tooltip,
  Alert,
  Paper,
  ScrollArea,
  Select,
  Loader,
  Box,
} from '@mantine/core';
import {
  IconMessage,
  IconSend,
  IconUser,
  IconEye,
  IconCheck,
  IconAlertCircle,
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
  destinataire_id?: number;
  est_lu: boolean;
}

interface CommentairesProps {
  courrierId: number;
  token: string;
  userRole: string;
  userId: number;
  onInstructionAdded?: () => void;
}

const Commentaires: React.FC<CommentairesProps> = ({ 
  courrierId, 
  token, 
  userRole, 
  userId,
  onInstructionAdded 
}) => {
  const [commentaires, setCommentaires] = useState<Commentaire[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [destinataireId, setDestinataireId] = useState<string | null>(null);
  const [type, setType] = useState<'commentaire' | 'instruction'>('commentaire');
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    fetchCommentaires();
    fetchUsers();
  }, [courrierId]);

  const fetchCommentaires = async () => {
    try {
      const response = await axios.get(`http://192.168.100.140:5000/api/courriers/${courrierId}/commentaires`, {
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

  const handleSubmit = async () => {
    if (!newMessage.trim()) return;
    
    setLoading(true);
    try {
      await axios.post(`http://192.168.100.140:5000/api/courriers/${courrierId}/commentaires`, {
        message: newMessage,
        type: type,
        destinataire_id: destinataireId ? parseInt(destinataireId) : null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setNewMessage('');
      setDestinataireId(null);
      fetchCommentaires();
      
      if (onInstructionAdded) onInstructionAdded();
      
      notifications.show({
        title: 'Succès',
        message: type === 'instruction' ? 'Instruction ajoutée' : 'Commentaire ajouté',
        color: 'green',
      });
    } catch (error) {
      notifications.show({
        title: 'Erreur',
        message: 'Impossible d\'ajouter le commentaire',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  };

  const getRoleColor = (role: string): string => {
    switch(role) {
      case 'directeur': return 'red';
      case 'admin': return 'violet';
      case 'secretaire': return 'blue';
      default: return 'gray';
    }
  };

  const getRoleLabel = (role: string): string => {
    switch(role) {
      case 'directeur': return 'Directeur';
      case 'admin': return 'Admin';
      case 'secretaire': return 'Secrétaire';
      default: return 'Agent';
    }
  };

  const userOptions = users
    .filter(u => u.id !== userId)
    .map(u => ({
      value: String(u.id),
      label: `${u.prenom} ${u.nom} (${getRoleLabel(u.role)})`
    }));

  return (
    <Stack gap="md">
      {/* Formulaire d'ajout */}
      <Card withBorder radius="md" p="md">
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
            <Select
              placeholder="À qui s'adresse cette instruction ?"
              data={userOptions}
              value={destinataireId}
              onChange={setDestinataireId}
              clearable
              searchable
              style={{ flex: 1 }}
            />
          )}
        </Group>
        
        <Textarea
          placeholder={type === 'instruction' 
            ? "Rédigez votre instruction (ex: Merci de traiter ce dossier en priorité...)" 
            : "Ajouter un commentaire..."}
          value={newMessage}
          onChange={(event) => setNewMessage(event.currentTarget.value)}
          minRows={2}
          autosize
        />
        
        <Group justify="flex-end" mt="sm">
          <Button 
            onClick={handleSubmit} 
            loading={loading}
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
          {commentaires.map((com) => (
            <Paper key={com.id} withBorder p="md" radius="md" style={{
              backgroundColor: com.type === 'instruction' ? '#fff5f5' : 'white',
              borderLeft: com.type === 'instruction' ? '4px solid #ef4444' : 'none',
            }}>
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
                  Nouvelle instruction à lire
                </Alert>
              )}
            </Paper>
          ))}
          
          {commentaires.length === 0 && (
            <Text ta="center" c="dimmed" py={40}>
              Aucun commentaire ou instruction pour le moment
            </Text>
          )}
        </Stack>
      </ScrollArea>
    </Stack>
  );
};

export default Commentaires;
